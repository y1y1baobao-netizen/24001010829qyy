/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：前台店铺、分类、菜品相关数据访问
 */

const { qiQuery } = require('../db');
const { qiLike } = require('../utils/qi_paging');

// 店铺基础字段（含品类名）
const QI_SHOP_SELECT = `
  s.id, s.category_id, c.name AS category_name, s.name, s.summary, s.cover, s.content,
  s.address, s.x, s.y, s.open_time, s.close_time, s.avg_cost, s.rating, s.tags,
  s.stay_minutes, s.status, s.created_at
`;

// 前台分类列表：仅显示中，按 sort 升序
async function qiCategoryList() {
  return qiQuery(
    'SELECT id, name, sort, status FROM qi_category WHERE status = 1 ORDER BY sort ASC, id ASC'
  );
}

// 店铺分页列表
async function qiShopList({ qi_offset, qi_size, qi_category_id, qi_taste, qi_sort, qi_kw }) {
  const qi_where = ['s.status = 1'];
  const qi_params = [];

  if (qi_category_id) {
    qi_where.push('s.category_id = ?');
    qi_params.push(qi_category_id);
  }
  if (qi_taste) {
    qi_where.push('s.tags LIKE ?');
    qi_params.push(qiLike(qi_taste));
  }
  // 关键词：名称 / 简介 / 标签 任一匹配
  if (qi_kw) {
    qi_where.push('(s.name LIKE ? OR s.summary LIKE ? OR s.tags LIKE ?)');
    qi_params.push(qiLike(qi_kw), qiLike(qi_kw), qiLike(qi_kw));
  }

  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');
  const qi_order = qi_sort === 'rating' ? 's.rating DESC, s.id DESC' : 's.id DESC';

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_shop s ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT ${QI_SHOP_SELECT}
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       ${qi_where_sql}
       ORDER BY ${qi_order}
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );

  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

// 店铺搜索：name / summary / tags / address 模糊匹配
async function qiShopSearch({ qi_kw, qi_offset, qi_size }) {
  const qi_like = qiLike(qi_kw);
  const qi_where_sql = `WHERE s.status = 1 AND (s.name LIKE ? OR s.summary LIKE ? OR s.tags LIKE ? OR s.address LIKE ?)`;
  const qi_params = [qi_like, qi_like, qi_like, qi_like];

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_shop s ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT ${QI_SHOP_SELECT}
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       ${qi_where_sql}
       ORDER BY s.rating DESC, s.id DESC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );

  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

// 店铺详情
async function qiShopById(qi_id) {
  const qi_rows = await qiQuery(
    `SELECT ${QI_SHOP_SELECT}
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE s.id = ? LIMIT 1`,
    [qi_id]
  );
  return qi_rows[0] || null;
}

// 店铺菜品：按价格升序
async function qiShopDishes(qi_shop_id) {
  return qiQuery(
    'SELECT id, shop_id, name, price, image, description, is_recommend, status FROM qi_dish WHERE shop_id = ? AND status = 1 ORDER BY price ASC, id ASC',
    [qi_shop_id]
  );
}

// 店铺评论（含用户名、头像）
async function qiShopComments(qi_shop_id, qi_limit, qi_offset) {
  return qiQuery(
    `SELECT c.id, c.shop_id, c.user_id, c.content, c.rating, c.status, c.created_at,
            u.username, u.avatar
       FROM qi_comment c LEFT JOIN qi_user u ON u.id = c.user_id
       WHERE c.shop_id = ? AND c.status = 1
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT ? OFFSET ?`,
    [qi_shop_id, qi_limit, qi_offset]
  );
}

// 店铺评论总数
async function qiShopCommentCount(qi_shop_id) {
  const qi_rows = await qiQuery(
    'SELECT COUNT(*) AS total FROM qi_comment WHERE shop_id = ? AND status = 1',
    [qi_shop_id]
  );
  return Number(qi_rows[0].total);
}

// 同品类相关店铺（排除自身，评分优先）
async function qiShopRelated(qi_shop) {
  return qiQuery(
    `SELECT ${QI_SHOP_SELECT}
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE s.category_id = ? AND s.id <> ? AND s.status = 1
       ORDER BY s.rating DESC, s.id DESC
       LIMIT 4`,
    [qi_shop.category_id, qi_shop.id]
  );
}

// 菜品详情
async function qiDishById(qi_id) {
  const qi_rows = await qiQuery(
    'SELECT id, shop_id, name, price, image, description, is_recommend, status FROM qi_dish WHERE id = ? LIMIT 1',
    [qi_id]
  );
  return qi_rows[0] || null;
}

module.exports = {
  qiCategoryList,
  qiShopList,
  qiShopSearch,
  qiShopById,
  qiShopDishes,
  qiShopComments,
  qiShopCommentCount,
  qiShopRelated,
  qiDishById
};
