/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 * 说明：口味画像与个性化推荐控制器——依据收藏/评价行为构建标签偏好、价位习惯与五维口味画像，
 *       再对全部在架店铺做加权打分排序，输出可解释的推荐理由
 */

const { qiOk } = require('../utils/qi_response');
const qi_recommend_model = require('../models/qi_recommend_model');

// 五维口味画像的关键词字典（命中标签即加分）
const QI_RADAR_KW = [
  { name: '麻辣重口', kws: ['麻辣', '辣', '火锅', '川菜', '烧烤', '串串', '毛血旺'] },
  { name: '清淡养生', kws: ['清淡', '粤菜', '日料', '汤', '蒸', '粥', '家常', '海鲜'] },
  { name: '甜品咖啡', kws: ['甜品', '咖啡', '烘焙', '蛋糕', '奶茶', '甜'] },
  { name: '性价比', kws: [] }, // 由人均消费反推
  { name: '口碑热度', kws: [] } // 由评分与评价数反推
];

// 标签串 -> 数组（兼容中英文逗号、顿号、斜杠与空格）
function qiSplitTags(qi_tags) {
  if (!qi_tags) return [];
  return String(qi_tags)
    .split(/[,，、\/\s]+/)
    .map(function (qi_t) { return qi_t.trim(); })
    .filter(function (qi_t) { return qi_t.length > 0; });
}

function qiClamp(qi_n, qi_min, qi_max) {
  if (qi_n < qi_min) return qi_min;
  if (qi_n > qi_max) return qi_max;
  return qi_n;
}

// 人均 -> 性价比得分（越便宜越高）
function qiCostScore(qi_cost) {
  const qi_c = Number(qi_cost) || 0;
  if (qi_c <= 0) return 60;
  if (qi_c <= 50) return 95;
  if (qi_c <= 80) return 85;
  if (qi_c <= 120) return 70;
  if (qi_c <= 200) return 50;
  return 30;
}

// 人均 -> 价位区间文案
function qiPriceBand(qi_cost) {
  const qi_c = Number(qi_cost) || 0;
  if (qi_c <= 50) return '50 元以内';
  if (qi_c <= 100) return '50 - 100 元';
  if (qi_c <= 200) return '100 - 200 元';
  return '200 元以上';
}

// 汇总行为 -> 偏好画像
function qiBuildProfile(qi_favs, qi_comments) {
  const qi_tag_weight = {};
  const qi_cat_weight = {};
  let qi_cost_sum = 0;
  let qi_cost_weight = 0;
  let qi_rating_sum = 0;
  let qi_rating_weight = 0;

  function qiCollect(qi_shop, qi_w, qi_is_comment, qi_comment_rating) {
    // 标签权重：收藏 +3，好评 +2，差评 -1，中评 +1
    let qi_eff = qi_w;
    if (qi_is_comment) {
      const qi_r = Number(qi_comment_rating) || 3;
      qi_eff = qi_r >= 4 ? 2 : (qi_r <= 2 ? -1 : 1);
    }
    qiSplitTags(qi_shop.tags).forEach(function (qi_t) {
      qi_tag_weight[qi_t] = (qi_tag_weight[qi_t] || 0) + qi_eff;
    });
    const qi_cat = qi_shop.category_name || '其他';
    qi_cat_weight[qi_cat] = (qi_cat_weight[qi_cat] || 0) + qi_eff;

    if (qi_eff > 0 && Number(qi_shop.avg_cost) > 0) {
      qi_cost_sum += Number(qi_shop.avg_cost) * qi_eff;
      qi_cost_weight += qi_eff;
    }
    if (qi_eff > 0 && Number(qi_shop.rating) > 0) {
      qi_rating_sum += Number(qi_shop.rating) * qi_eff;
      qi_rating_weight += qi_eff;
    }
  }

  qi_favs.forEach(function (qi_s) { qiCollect(qi_s, 3, false, 0); });
  qi_comments.forEach(function (qi_s) { qiCollect(qi_s, 0, true, qi_s.rating); });

  const qi_tags_sorted = Object.keys(qi_tag_weight)
    .filter(function (qi_k) { return qi_tag_weight[qi_k] > 0; })
    .sort(function (qi_a, qi_b) { return qi_tag_weight[qi_b] - qi_tag_weight[qi_a]; });
  const qi_cats_sorted = Object.keys(qi_cat_weight)
    .filter(function (qi_k) { return qi_cat_weight[qi_k] > 0; })
    .sort(function (qi_a, qi_b) { return qi_cat_weight[qi_b] - qi_cat_weight[qi_a]; });

  return {
    tagWeight: qi_tag_weight,
    catWeight: qi_cat_weight,
    topTags: qi_tags_sorted.slice(0, 8),
    topCats: qi_cats_sorted.slice(0, 5),
    avgCost: qi_cost_weight ? Math.round(qi_cost_sum / qi_cost_weight) : 0,
    avgRating: qi_rating_weight ? qi_rating_sum / qi_rating_weight : 0,
    maxTagWeight: qi_tags_sorted.length ? qi_tag_weight[qi_tags_sorted[0]] : 0,
    maxCatWeight: qi_cats_sorted.length ? qi_cat_weight[qi_cats_sorted[0]] : 0
  };
}

// 生成五维雷达数据
function qiBuildRadar(qi_profile, qi_all, qi_cold_start) {
  const qi_pool = qi_cold_start ? qi_all.slice(0, 12) : null;
  const qi_result = [];

  QI_RADAR_KW.forEach(function (qi_axis) {
    if (qi_axis.name === '性价比') {
      let qi_sum = 0;
      if (qi_cold_start) {
        qi_pool.forEach(function (qi_s) { qi_sum += qiCostScore(qi_s.avg_cost); });
        qi_result.push({ name: qi_axis.name, value: Math.round(qi_sum / Math.max(1, qi_pool.length)) });
      } else {
        qi_result.push({ name: qi_axis.name, value: qiCostScore(qi_profile.avgCost) });
      }
      return;
    }
    if (qi_axis.name === '口碑热度') {
      if (qi_cold_start) {
        let qi_r = 0;
        qi_pool.forEach(function (qi_s) { qi_r += Number(qi_s.rating) || 0; });
        qi_result.push({ name: qi_axis.name, value: Math.round((qi_r / Math.max(1, qi_pool.length)) / 5 * 100) });
      } else {
        const qi_v = (qi_profile.avgRating || 4) / 5 * 100;
        qi_result.push({ name: qi_axis.name, value: Math.round(qiClamp(qi_v, 20, 100)) });
      }
      return;
    }

    // 关键词维度：命中标签的权重占比
    let qi_hit = 0;
    let qi_total = 0;
    Object.keys(qi_profile.tagWeight).forEach(function (qi_tag) {
      qi_total += Math.abs(qi_profile.tagWeight[qi_tag]);
      qi_axis.kws.forEach(function (qi_kw) {
        if (qi_tag.indexOf(qi_kw) > -1) qi_hit += qi_profile.tagWeight[qi_tag];
      });
    });
    if (qi_total === 0) {
      qi_result.push({ name: qi_axis.name, value: 40 });
    } else {
      qi_result.push({ name: qi_axis.name, value: Math.round(qiClamp(40 + 60 * (qi_hit / qi_total), 8, 100)) });
    }
  });

  return qi_result;
}

// 候选店铺打分
function qiScoreShop(qi_shop, qi_profile) {
  const qi_tokens = qiSplitTags(qi_shop.tags);
  let qi_tag_hit = 0;
  const qi_matched = [];
  qi_tokens.forEach(function (qi_t) {
    if (qi_profile.tagWeight[qi_t] > 0) {
      qi_tag_hit += qi_profile.tagWeight[qi_t];
      qi_matched.push(qi_t);
    }
  });
  const qi_tag_sim = qi_profile.maxTagWeight ? qiClamp(qi_tag_hit / qi_profile.maxTagWeight, 0, 1) : 0;

  const qi_cat_name = qi_shop.category_name || '其他';
  const qi_cat_w = qi_profile.catWeight[qi_cat_name] || 0;
  const qi_cat_sim = qi_profile.maxCatWeight ? qiClamp(qi_cat_w / qi_profile.maxCatWeight, 0, 1) : 0;

  const qi_rating_sim = qiClamp((Number(qi_shop.rating) || 0) / 5, 0, 1);

  const qi_price_ref = qi_profile.avgCost || 80;
  const qi_price_sim = qiClamp(1 - Math.abs((Number(qi_shop.avg_cost) || 0) - qi_price_ref) / Math.max(qi_price_ref, 50), 0, 1);

  const qi_score = (0.4 * qi_tag_sim + 0.2 * qi_cat_sim + 0.25 * qi_rating_sim + 0.15 * qi_price_sim) * 100;

  // 可解释理由
  const qi_reasons = [];
  if (qi_matched.length) qi_reasons.push('口味标签「' + qi_matched.slice(0, 2).join('、') + '」与你常吃的一致');
  if (qi_cat_w > 0 && qi_profile.topCats[0] === qi_cat_name) qi_reasons.push('你收藏最多的是' + qi_cat_name);
  if (qi_price_sim >= 0.75) qi_reasons.push('人均 ' + qi_shop.avg_cost + ' 元贴近你的 ' + qi_price_ref + ' 元习惯');
  if ((Number(qi_shop.rating) || 0) >= 4.6) qi_reasons.push('口碑 ' + Number(qi_shop.rating).toFixed(1) + ' 分，排在全城前列');
  if (!qi_reasons.length) qi_reasons.push('全城高分店铺，适合作为尝鲜第一站');

  return {
    id: qi_shop.id,
    name: qi_shop.name,
    summary: qi_shop.summary,
    cover: qi_shop.cover,
    category_name: qi_cat_name,
    avg_cost: qi_shop.avg_cost,
    rating: qi_shop.rating,
    tags: qi_shop.tags,
    address: qi_shop.address,
    score: Math.round(qi_score * 10) / 10,
    matched_tags: qi_matched.slice(0, 3),
    reasons: qi_reasons.slice(0, 3)
  };
}

// GET /api/recommend/taste —— 口味画像
async function qiTasteProfile(qi_req, qi_res) {
  const qi_user_id = qi_req.qi_user.id;
  const qi_favs = await qi_recommend_model.qiUserFavoriteShops(qi_user_id);
  const qi_comments = await qi_recommend_model.qiUserCommentShops(qi_user_id);
  const qi_all = await qi_recommend_model.qiAllActiveShops();

  const qi_cold_start = qi_favs.length === 0 && qi_comments.length === 0;
  const qi_profile = qiBuildProfile(qi_favs, qi_comments);
  const qi_radar = qiBuildRadar(qi_profile, qi_all, qi_cold_start);

  return qiOk(qi_res, {
    cold_start: qi_cold_start,
    radar: qi_radar,
    summary: {
      favorite_count: qi_favs.length,
      comment_count: qi_comments.length,
      top_category: qi_profile.topCats[0] || '暂无',
      top_tags: qi_profile.topTags.length ? qi_profile.topTags.slice(0, 6) : ['暂无行为数据'],
      avg_cost: qi_profile.avgCost,
      price_band: qiPriceBand(qi_profile.avgCost || 80)
    },
    category_rank: qi_profile.topCats.map(function (qi_name) {
      return { name: qi_name, weight: qi_profile.catWeight[qi_name] };
    })
  });
}

// GET /api/recommend/personal?size=8 —— 个性化推荐
async function qiPersonalRecommend(qi_req, qi_res) {
  const qi_user_id = qi_req.qi_user.id;
  const qi_size = qiClamp(parseInt(qi_req.query.size, 10) || 8, 1, 20);

  const qi_favs = await qi_recommend_model.qiUserFavoriteShops(qi_user_id);
  const qi_comments = await qi_recommend_model.qiUserCommentShops(qi_user_id);
  const qi_all = await qi_recommend_model.qiAllActiveShops();

  const qi_cold_start = qi_favs.length === 0 && qi_comments.length === 0;
  const qi_profile = qiBuildProfile(qi_favs, qi_comments);

  const qi_fav_ids = {};
  qi_favs.forEach(function (qi_s) { qi_fav_ids[qi_s.id] = true; });

  const qi_list = qi_all
    .filter(function (qi_s) { return !qi_fav_ids[qi_s.id]; })
    .map(function (qi_s) { return qiScoreShop(qi_s, qi_profile); })
    .sort(function (qi_a, qi_b) { return qi_b.score - qi_a.score; })
    .slice(0, qi_size);

  return qiOk(qi_res, {
    cold_start: qi_cold_start,
    avg_cost: qi_profile.avgCost,
    total: qi_list.length,
    list: qi_list
  });
}

module.exports = { qiTasteProfile, qiPersonalRecommend };
