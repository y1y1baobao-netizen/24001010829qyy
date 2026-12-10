/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 探店路线规划相关数据访问
 */

const { qiQuery } = require('../db');

// 查询 24 小时内同用户同参数的规划（缓存命中）
async function qiRouteFindCached(qi_user_id, { qi_start_x, qi_start_y, qi_total_minutes, qi_budget, qi_taste_tags }) {
  const qi_rows = await qiQuery(
    `SELECT id, user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice, created_at
       FROM qi_route_plan
       WHERE user_id = ? AND start_x = ? AND start_y = ? AND total_minutes = ? AND budget = ?
         AND taste_tags = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
       ORDER BY id DESC LIMIT 1`,
    [qi_user_id, qi_start_x, qi_start_y, qi_total_minutes, qi_budget, qi_taste_tags]
  );
  return qi_rows[0] || null;
}

// 保存规划结果
async function qiRouteCreate({
  qi_user_id,
  qi_start_x,
  qi_start_y,
  qi_total_minutes,
  qi_budget,
  qi_taste_tags,
  qi_plan_json,
  qi_ai_advice
}) {
  const qi_rows = await qiQuery(
    `INSERT INTO qi_route_plan
       (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [qi_user_id, qi_start_x, qi_start_y, qi_total_minutes, qi_budget, qi_taste_tags, qi_plan_json, qi_ai_advice]
  );
  return qi_rows.insertId;
}

// 我的路线列表（倒序）
async function qiRouteList(qi_user_id) {
  return qiQuery(
    `SELECT id, user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice, created_at
       FROM qi_route_plan
       WHERE user_id = ?
       ORDER BY id DESC`,
    [qi_user_id]
  );
}

// 本人路线详情
async function qiRouteDetail(qi_user_id, qi_id) {
  const qi_rows = await qiQuery(
    `SELECT id, user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice, created_at
       FROM qi_route_plan
       WHERE id = ? AND user_id = ? LIMIT 1`,
    [qi_id, qi_user_id]
  );
  return qi_rows[0] || null;
}

// 参与规划的上架店铺（带 category_name，用于口味/类型兜底匹配）
async function qiRouteActiveShops() {
  return qiQuery(
    `SELECT s.*, c.name AS category_name
       FROM qi_shop s
       LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE s.status = 1
       ORDER BY s.id ASC`
  );
}

// 路线各站可推荐菜品（招牌菜）
async function qiRouteRecommendedDishes(qi_shop_ids) {
  if (!qi_shop_ids.length) return [];
  return qiQuery(
    `SELECT id, shop_id, name, price
       FROM qi_dish
       WHERE shop_id IN (?) AND status = 1 AND is_recommend = 1
       ORDER BY shop_id ASC, id ASC`,
    [qi_shop_ids]
  );
}

module.exports = {
  qiRouteFindCached,
  qiRouteCreate,
  qiRouteList,
  qiRouteDetail,
  qiRouteActiveShops,
  qiRouteRecommendedDishes
};
