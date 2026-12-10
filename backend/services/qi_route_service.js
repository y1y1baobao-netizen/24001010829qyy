/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：探店路线规划算法（多约束过滤 + 加权评分贪心 + 2-opt 优化）
 */

const { qiQuery } = require('../db');

const QI_MAX_STOPS = 5;      // 最多 5 站
const QI_MINUTES_PER_KM = 4; // 每公里行程 4 分钟
const QI_KM_PER_UNIT = 0.1;  // 平面坐标换算公里

function qiRound1(qi_num) {
  return Math.round(Number(qi_num) * 10) / 10;
}

// "HH:mm" 或 "HH:mm:ss" -> 分钟
function qiParseTimeToMinutes(qi_time) {
  if (qi_time === null || qi_time === undefined || qi_time === '') return null;
  const qi_match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(qi_time).trim());
  if (!qi_match) return null;
  const qi_hour = Number(qi_match[1]);
  const qi_minute = Number(qi_match[2]);
  if (qi_hour > 23 || qi_minute > 59) return null;
  return qi_hour * 60 + qi_minute;
}

// 分钟 -> "HH:mm"
function qiFormatTime(qi_total_minutes) {
  const qi_minutes = ((Math.round(qi_total_minutes) % 1440) + 1440) % 1440;
  const qi_hour = Math.floor(qi_minutes / 60);
  const qi_minute = qi_minutes % 60;
  return String(qi_hour).padStart(2, '0') + ':' + String(qi_minute).padStart(2, '0');
}

// x/y 平面欧氏距离换算公里，保留 1 位小数
function qiDistanceKm(qi_from, qi_to) {
  const qi_dx = Number(qi_from.x) - Number(qi_to.x);
  const qi_dy = Number(qi_from.y) - Number(qi_to.y);
  return qiRound1(Math.sqrt(qi_dx * qi_dx + qi_dy * qi_dy) * QI_KM_PER_UNIT);
}

// 行程分钟数：距离 * 4，向上取整
function qiTravelMinutes(qi_distance_km) {
  return Math.ceil(qi_distance_km * QI_MINUTES_PER_KM);
}

// 店铺营业时间窗（支持跨天，如 17:00~02:00）
function qiShopWindow(qi_shop) {
  const qi_open = qiParseTimeToMinutes(qi_shop.open_time);
  const qi_close = qiParseTimeToMinutes(qi_shop.close_time);
  if (qi_open === null || qi_close === null) return null;
  return { open: qi_open, close: qi_close <= qi_open ? qi_close + 1440 : qi_close };
}

// 到达与离开是否都落在营业时间窗内
function qiInWindow(qi_shop, qi_arrive, qi_leave) {
  const qi_window = qiShopWindow(qi_shop);
  if (!qi_window) return true;
  const qi_in_same_day = qi_arrive >= qi_window.open && qi_leave <= qi_window.close;
  const qi_in_next_day = qi_arrive + 1440 >= qi_window.open && qi_leave + 1440 <= qi_window.close;
  return qi_in_same_day || qi_in_next_day;
}

// 店铺标签与口味/类型偏好交集
// 匹配顺序：tags 精确包含 → category_name 包含（兜底）
function qiTasteMatch(qi_shop, qi_taste_tags) {
  if (!qi_taste_tags.length) return { matched: [], ratio: 1 };
  const qi_shop_tags = String(qi_shop.tags || '')
    .split(',')
    .map((qi_tag) => qi_tag.trim())
    .filter(Boolean);
  const qi_category_name = String(qi_shop.category_name || '').trim();

  const qi_matched = qi_taste_tags.filter((qi_tag) => {
    // 1. tags 精确匹配
    if (qi_shop_tags.includes(qi_tag)) return true;
    // 2. category_name 包含兜底（如用户选"电影"，店铺分类"猫眼电影"命中；选"足疗"，分类"按摩/足疗"命中）
    if (qi_category_name && qi_category_name.indexOf(qi_tag) > -1) return true;
    // 3. 反向兜底：标签包含分类（如用户选"按摩"，店铺 tags "按摩,足道,推拿" 已覆盖；此处用于选"足道"命中 tags 已覆盖的情况）
    for (const qi_st of qi_shop_tags) {
      if (qi_st.indexOf(qi_tag) > -1) return true;
    }
    return false;
  });

  return { matched: qi_matched, ratio: qi_matched.length / qi_taste_tags.length };
}

// 单店评分：0.35 评分 + 0.25 口味匹配 + 0.20 距离 + 0.20 预算余量
function qiScoreShop(qi_shop, qi_from, qi_budget, qi_taste_ratio) {
  const qi_rating_score = Math.min(Math.max(Number(qi_shop.rating) / 5, 0), 1);
  const qi_distance_km = qiDistanceKm(qi_from, qi_shop);
  const qi_distance_score = Math.max(0, 1 - qi_distance_km / 10);
  const qi_cost = Number(qi_shop.avg_cost) || 0;
  const qi_budget_score = qi_budget > 0 ? Math.max(0, 1 - qi_cost / qi_budget) : 0;
  return (
    qi_rating_score * 0.35 +
    qi_taste_ratio * 0.25 +
    qi_distance_score * 0.2 +
    qi_budget_score * 0.2
  );
}

// 整条路线可行性计算：时间窗、总时长、总预算
function qiEvaluateOrder(qi_order, qi_ctx) {
  let qi_time = qi_ctx.start_minutes;
  let qi_cost = 0;
  let qi_distance = 0;
  let qi_prev = qi_ctx.start_point;
  const qi_legs = [];

  for (const qi_shop of qi_order) {
    const qi_km = qiDistanceKm(qi_prev, qi_shop);
    const qi_arrive = qi_time + qiTravelMinutes(qi_km);
    const qi_stay = Math.max(1, Number(qi_shop.stay_minutes) || 60);
    const qi_leave = qi_arrive + qi_stay;

    if (qi_leave > qi_ctx.start_minutes + qi_ctx.total_minutes) return null;
    if (!qiInWindow(qi_shop, qi_arrive, qi_leave)) return null;

    const qi_shop_cost = Number(qi_shop.avg_cost) || 0;
    if (qi_cost + qi_shop_cost > qi_ctx.budget) return null;

    qi_cost += qi_shop_cost;
    qi_distance = qiRound1(qi_distance + qi_km);
    qi_legs.push({ shop: qi_shop, km: qi_km, arrive: qi_arrive, leave: qi_leave, stay: qi_stay });
    qi_time = qi_leave;
    qi_prev = qi_shop;
  }

  return {
    legs: qi_legs,
    cost: qi_cost,
    distance: qi_distance,
    minutesUsed: qi_time - qi_ctx.start_minutes
  };
}

// 2-opt：反转两站之间的子路径，距离缩短且仍可行则接受，最多 50 次
function qiTwoOpt(qi_order, qi_best_eval, qi_ctx) {
  let qi_order_now = qi_order.slice();
  let qi_eval_now = qi_best_eval;

  for (let qi_iter = 0; qi_iter < 50; qi_iter++) {
    let qi_improved = false;

    for (let qi_i = 0; qi_i < qi_order_now.length - 1; qi_i++) {
      for (let qi_j = qi_i + 1; qi_j < qi_order_now.length; qi_j++) {
        const qi_trial = qi_order_now
          .slice(0, qi_i)
          .concat(qi_order_now.slice(qi_i, qi_j + 1).reverse(), qi_order_now.slice(qi_j + 1));
        const qi_trial_eval = qiEvaluateOrder(qi_trial, qi_ctx);

        if (qi_trial_eval && qi_trial_eval.distance < qi_eval_now.distance - 1e-9) {
          qi_order_now = qi_trial;
          qi_eval_now = qi_trial_eval;
          qi_improved = true;
        }
      }
    }

    if (!qi_improved) break;
  }

  return { order: qi_order_now, evaluation: qi_eval_now };
}

// 生成每站推荐理由（仅使用算法事实）
function qiBuildReason(qi_shop, qi_leg, qi_index, qi_taste_tags) {
  const qi_parts = [];
  qi_parts.push(
    qi_index === 0
      ? `距起点 ${qi_leg.km.toFixed(1)} 公里`
      : `距离上一站 ${qi_leg.km.toFixed(1)} 公里`
  );
  qi_parts.push(`评分 ${Number(qi_shop.rating).toFixed(1)}`);
  const qi_match = qiTasteMatch(qi_shop, qi_taste_tags);
  if (qi_match.matched.length) qi_parts.push(`符合${qi_match.matched.join('、')}偏好`);
  qi_parts.push(`人均 ${Number(qi_shop.avg_cost)} 元`);
  if (qi_shop.close_time) qi_parts.push(`营业至 ${String(qi_shop.close_time).slice(0, 5)}`);
  return qi_parts.join('，');
}

// 主函数
async function qiPlanRoute(qi_params = {}) {
  const qi_start_x = Number.isFinite(Number(qi_params.startX)) ? Number(qi_params.startX) : 50;
  const qi_start_y = Number.isFinite(Number(qi_params.startY)) ? Number(qi_params.startY) : 50;
  const qi_total_minutes = Math.max(1, Number(qi_params.totalMinutes) || 240);
  const qi_budget = Math.max(0, Number(qi_params.budget) || 0);
  const qi_start_minutes = qiParseTimeToMinutes(qi_params.startTime || '10:00');
  const qi_taste_tags = (Array.isArray(qi_params.tasteTags) ? qi_params.tasteTags : [])
    .map((qi_tag) => String(qi_tag).trim())
    .filter(Boolean);

  let qi_shops = Array.isArray(qi_params.shops) ? qi_params.shops : null;
  if (!qi_shops) {
    qi_shops = await qiQuery(
      `SELECT s.*, c.name AS category_name
         FROM qi_shop s
         LEFT JOIN qi_category c ON c.id = s.category_id
         WHERE s.status = 1`
    );
  }

  // 候选过滤：预算、口味交集
  const qi_candidates = qi_shops.filter((qi_shop) => {
    if (Number(qi_shop.avg_cost) > qi_budget) return false;
    if (qi_taste_tags.length) {
      const qi_match = qiTasteMatch(qi_shop, qi_taste_tags);
      if (!qi_match.matched.length) return false;
    }
    return true;
  });

  const qi_ctx = {
    start_point: { x: qi_start_x, y: qi_start_y },
    start_minutes: qi_start_minutes === null ? 600 : qi_start_minutes,
    total_minutes: qi_total_minutes,
    budget: qi_budget,
    taste_tags: qi_taste_tags
  };

  // 贪心：每步选择得分最高且时间窗、时长、预算均可行的店铺
  let qi_order = [];
  let qi_best_eval = qiEvaluateOrder(qi_order, qi_ctx);

  while (qi_order.length < QI_MAX_STOPS) {
    let qi_best_shop = null;
    let qi_best_score = -1;
    let qi_best_next_eval = null;

    for (const qi_shop of qi_candidates) {
      if (qi_order.includes(qi_shop)) continue;

      const qi_next_eval = qiEvaluateOrder([...qi_order, qi_shop], qi_ctx);
      if (!qi_next_eval) continue;

      const qi_from = qi_order.length ? qi_order[qi_order.length - 1] : qi_ctx.start_point;
      const qi_match = qiTasteMatch(qi_shop, qi_taste_tags);
      const qi_score = qiScoreShop(qi_shop, qi_from, qi_budget, qi_match.ratio);

      if (qi_score > qi_best_score) {
        qi_best_score = qi_score;
        qi_best_shop = qi_shop;
        qi_best_next_eval = qi_next_eval;
      }
    }

    if (!qi_best_shop) break;
    qi_order.push(qi_best_shop);
    qi_best_eval = qi_best_next_eval;
  }

  // 2-opt 优化顺序
  if (qi_order.length >= 2 && qi_best_eval) {
    const qi_optimized = qiTwoOpt(qi_order, qi_best_eval, qi_ctx);
    qi_order = qi_optimized.order;
    qi_best_eval = qi_optimized.evaluation;
  }

  if (!qi_order.length || !qi_best_eval) {
    return { totalDistance: 0, totalCost: 0, totalMinutesUsed: 0, stops: [] };
  }

  const qi_stops = qi_best_eval.legs.map((qi_leg, qi_index) => ({
    order: qi_index + 1,
    shopId: qi_leg.shop.id,
    shopName: qi_leg.shop.name,
    address: qi_leg.shop.address,
    x: Number(qi_leg.shop.x),
    y: Number(qi_leg.shop.y),
    arriveTime: qiFormatTime(qi_leg.arrive),
    leaveTime: qiFormatTime(qi_leg.leave),
    stayMinutes: qi_leg.stay,
    cost: Number(qi_leg.shop.avg_cost),
    rating: Number(qi_leg.shop.rating),
    reason: qiBuildReason(qi_leg.shop, qi_leg, qi_index, qi_taste_tags)
  }));

  return {
    totalDistance: qi_best_eval.distance,
    totalCost: qi_best_eval.cost,
    totalMinutesUsed: qi_best_eval.minutesUsed,
    stops: qi_stops
  };
}

module.exports = { qiPlanRoute };
