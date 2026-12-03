/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 探店路线接口（算法 + 大模型建议 + 24 小时缓存 + 频率限制）
 */

const { qiOk, qiFail } = require('../utils/qi_response');
const { qiPlanRoute } = require('../services/qi_route_service');
const { qiGenerateAdvice } = require('../services/qi_llm_service');
const qi_route_model = require('../models/qi_route_model');

const QI_RATE_WINDOW = 60 * 1000;
const QI_RATE_MAX = 6;
const qi_rate_map = new Map();

// 同一用户每分钟最多 6 次
function qiRateLimit(qi_user_id) {
  const qi_now = Date.now();
  const qi_times = (qi_rate_map.get(qi_user_id) || []).filter(
    (qi_time) => qi_now - qi_time < QI_RATE_WINDOW
  );
  if (qi_times.length >= QI_RATE_MAX) {
    qi_rate_map.set(qi_user_id, qi_times);
    return false;
  }
  qi_times.push(qi_now);
  qi_rate_map.set(qi_user_id, qi_times);
  return true;
}

// 大模型不可用时的模板建议（基于算法事实拼接）
function qiBuildFallbackAdvice(qi_route, qi_params) {
  if (!qi_route.stops.length) {
    return `在当前 ${qi_params.budget} 元预算、${qi_params.totalMinutes} 分钟时长与口味偏好下暂未找到合适店铺，建议适当放宽预算或减少口味限制后重试。`;
  }

  const qi_names = qi_route.stops.map((qi_stop) => qi_stop.shopName).join(' → ');
  let qi_text = `为你规划了 ${qi_route.stops.length} 站路线：${qi_names}。全程约 ${qi_route.totalDistance} 公里，预计消费 ${qi_route.totalCost} 元，用时约 ${qi_route.totalMinutesUsed} 分钟。`;

  for (const qi_stop of qi_route.stops) {
    qi_text += `第 ${qi_stop.order} 站 ${qi_stop.shopName}，${qi_stop.reason}。`;
  }

  const qi_remain = qi_params.budget - qi_route.totalCost;
  if (qi_remain >= 0) {
    qi_text += `预算还剩约 ${qi_remain} 元，可留作加菜或饮品。`;
  } else {
    qi_text += '当前已超出预算，建议减少站点或选择人均更低的店铺。';
  }

  return qi_text;
}

// 解析 plan_json
function qiParsePlanJson(qi_text) {
  try {
    return JSON.parse(qi_text || '{}');
  } catch (qi_err) {
    return {};
  }
}

// POST /api/ai/route
async function qiAiRoute(qi_req, qi_res) {
  const qi_user_id = qi_req.qi_user.id;
  if (!qiRateLimit(qi_user_id)) {
    return qiFail(qi_res, 429, '操作过于频繁，请稍后再试');
  }

  const qi_body = qi_req.body || {};
  const qi_total_minutes = Number(qi_body.totalMinutes);
  const qi_budget = Number(qi_body.budget);
  const qi_start_x = Number(qi_body.startX);
  const qi_start_y = Number(qi_body.startY);
  const qi_start_time = qi_body.startTime ? String(qi_body.startTime) : '10:00';

  if (!Number.isFinite(qi_total_minutes) || qi_total_minutes < 60 || qi_total_minutes > 720) {
    return qiFail(qi_res, 1, '总时长需在 60~720 分钟之间');
  }
  if (!Number.isFinite(qi_budget) || qi_budget < 20 || qi_budget > 2000) {
    return qiFail(qi_res, 1, '预算需在 20~2000 元之间');
  }
  if (!Number.isFinite(qi_start_x) || !Number.isFinite(qi_start_y)) {
    return qiFail(qi_res, 1, '起点坐标不合法');
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(qi_start_time)) {
    return qiFail(qi_res, 1, '开始时间格式应为 HH:mm');
  }

  let qi_taste_tags = qi_body.tasteTags;
  if (typeof qi_taste_tags === 'string') qi_taste_tags = qi_taste_tags.split(',');
  if (!Array.isArray(qi_taste_tags)) qi_taste_tags = [];
  qi_taste_tags = Array.from(
    new Set(qi_taste_tags.map((qi_tag) => String(qi_tag).trim()).filter(Boolean))
  ).slice(0, 6);
  const qi_taste_tags_text = qi_taste_tags.join(',');

  // 24 小时同参数缓存
  const qi_cached = await qi_route_model.qiRouteFindCached(qi_user_id, {
    qi_start_x,
    qi_start_y,
    qi_total_minutes,
    qi_budget,
    qi_taste_tags: qi_taste_tags_text
  });
  if (qi_cached) {
    return qiOk(qi_res, {
      route: qiParsePlanJson(qi_cached.plan_json),
      aiAdvice: qi_cached.ai_advice || '',
      cached: true,
      fallback: false,
      planId: qi_cached.id
    });
  }

  // 算法规划
  const qi_shops = await qi_route_model.qiRouteActiveShops();
  const qi_route = await qiPlanRoute({
    startX: qi_start_x,
    startY: qi_start_y,
    totalMinutes: qi_total_minutes,
    budget: qi_budget,
    tasteTags: qi_taste_tags,
    startTime: qi_start_time,
    shops: qi_shops
  });

  // 每站推荐菜品
  const qi_shop_ids = qi_route.stops.map((qi_stop) => qi_stop.shopId);
  const qi_dish_rows = await qi_route_model.qiRouteRecommendedDishes(qi_shop_ids);
  const qi_dish_map = new Map();
  for (const qi_dish of qi_dish_rows) {
    if (!qi_dish_map.has(qi_dish.shop_id)) qi_dish_map.set(qi_dish.shop_id, []);
    qi_dish_map.get(qi_dish.shop_id).push(qi_dish.name);
  }

  const qi_llm_stops = qi_route.stops.map((qi_stop) => ({
    ...qi_stop,
    recommendDishes: qi_dish_map.get(qi_stop.shopId) || []
  }));

  // 大模型建议，失败则降级模板
  let qi_ai_advice = '';
  let qi_fallback = false;
  try {
    qi_ai_advice = await qiGenerateAdvice({
      userPreference: {
        tasteTags: qi_taste_tags,
        budget: qi_budget,
        totalMinutes: qi_total_minutes,
        startTime: qi_start_time
      },
      route: {
        totalDistance: qi_route.totalDistance,
        totalCost: qi_route.totalCost,
        totalMinutesUsed: qi_route.totalMinutesUsed,
        stops: qi_llm_stops
      }
    });
  } catch (qi_err) {
    console.error('[AI 建议降级]', qi_err.message);
    qi_ai_advice = qiBuildFallbackAdvice(qi_route, {
      budget: qi_budget,
      totalMinutes: qi_total_minutes
    });
    qi_fallback = true;
  }

  const qi_plan_id = await qi_route_model.qiRouteCreate({
    qi_user_id,
    qi_start_x,
    qi_start_y,
    qi_total_minutes,
    qi_budget,
    qi_taste_tags: qi_taste_tags_text,
    qi_plan_json: JSON.stringify(qi_route),
    qi_ai_advice
  });

  return qiOk(qi_res, {
    route: qi_route,
    aiAdvice: qi_ai_advice,
    cached: false,
    fallback: qi_fallback,
    planId: qi_plan_id
  });
}

// GET /api/routes
async function qiRouteList(qi_req, qi_res) {
  const qi_rows = await qi_route_model.qiRouteList(qi_req.qi_user.id);
  const qi_list = qi_rows.map((qi_row) => ({
    id: qi_row.id,
    total_minutes: qi_row.total_minutes,
    budget: qi_row.budget,
    taste_tags: qi_row.taste_tags,
    route: qiParsePlanJson(qi_row.plan_json),
    ai_advice: qi_row.ai_advice,
    created_at: qi_row.created_at
  }));
  return qiOk(qi_res, qi_list);
}

// GET /api/routes/:id
async function qiRouteDetail(qi_req, qi_res) {
  if (!/^\d+$/.test(String(qi_req.params.id))) return qiFail(qi_res, 404, '路线不存在');

  const qi_id = parseInt(qi_req.params.id, 10);
  const qi_row = await qi_route_model.qiRouteDetail(qi_req.qi_user.id, qi_id);
  if (!qi_row) return qiFail(qi_res, 404, '路线不存在');

  return qiOk(qi_res, {
    id: qi_row.id,
    start_x: qi_row.start_x,
    start_y: qi_row.start_y,
    total_minutes: qi_row.total_minutes,
    budget: qi_row.budget,
    taste_tags: qi_row.taste_tags,
    route: qiParsePlanJson(qi_row.plan_json),
    ai_advice: qi_row.ai_advice,
    created_at: qi_row.created_at
  });
}

module.exports = { qiAiRoute, qiRouteList, qiRouteDetail };
