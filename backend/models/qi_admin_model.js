/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：后台管理数据访问（统计聚合与五类实体 CRUD）
 */

const { qiQuery } = require('../db');
const { qiLike } = require('../utils/qi_paging');

// ---------- 统计聚合 ----------

async function qiAdminTotals() {
  const qi_rows = await qiQuery(
    `SELECT
       (SELECT COUNT(*) FROM qi_shop) AS shops,
       (SELECT COUNT(*) FROM qi_dish) AS dishes,
       (SELECT COUNT(*) FROM qi_user) AS users,
       (SELECT COUNT(*) FROM qi_comment) AS comments`
  );
  const qi_row = qi_rows[0] || {};
  return {
    shops: Number(qi_row.shops || 0),
    dishes: Number(qi_row.dishes || 0),
    users: Number(qi_row.users || 0),
    comments: Number(qi_row.comments || 0)
  };
}

async function qiAdminCategoryDistribution() {
  const qi_rows = await qiQuery(
    `SELECT c.name, COUNT(s.id) AS value
       FROM qi_category c LEFT JOIN qi_shop s ON s.category_id = c.id
       GROUP BY c.id, c.name, c.sort
       ORDER BY c.sort ASC, c.id ASC`
  );
  return qi_rows.map((qi_row) => ({ name: qi_row.name, value: Number(qi_row.value) }));
}

// 近 7 天评论数（按日聚合）
async function qiAdminRecentComments() {
  const qi_rows = await qiQuery(
    `SELECT DATE_FORMAT(created_at, '%m-%d') AS date, COUNT(*) AS count
       FROM qi_comment
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE_FORMAT(created_at, '%m-%d')
       ORDER BY MIN(created_at) ASC`
  );
  return qi_rows.map((qi_row) => ({ date: qi_row.date, count: Number(qi_row.count) }));
}

// 评论数最多的店铺 TOP5
async function qiAdminTopShops() {
  const qi_rows = await qiQuery(
    `SELECT s.name, s.rating, COUNT(c.id) AS commentCount
       FROM qi_shop s LEFT JOIN qi_comment c ON c.shop_id = s.id
       GROUP BY s.id, s.name, s.rating
       ORDER BY commentCount DESC, s.rating DESC
       LIMIT 5`
  );
  return qi_rows.map((qi_row) => ({
    name: qi_row.name,
    rating: Number(qi_row.rating),
    commentCount: Number(qi_row.commentCount)
  }));
}

// ---------- 通用小工具 ----------

async function qiAdminGetOne(qi_table, qi_id) {
  const qi_rows = await qiQuery(`SELECT * FROM ${qi_table} WHERE id = ? LIMIT 1`, [qi_id]);
  return qi_rows[0] || null;
}

async function qiAdminInsert(qi_table, qi_fields, qi_values) {
  const qi_marks = qi_fields.map(() => '?').join(', ');
  const qi_rows = await qiQuery(
    `INSERT INTO ${qi_table} (${qi_fields.join(', ')}) VALUES (${qi_marks})`,
    qi_values
  );
  return qi_rows.insertId;
}

async function qiAdminUpdate(qi_table, qi_changes, qi_id) {
  if (!qi_changes.length) return 0;
  const qi_sets = qi_changes.map((qi_item) => `${qi_item.field} = ?`).join(', ');
  const qi_rows = await qiQuery(
    `UPDATE ${qi_table} SET ${qi_sets} WHERE id = ?`,
    [...qi_changes.map((qi_item) => qi_item.value), qi_id]
  );
  return qi_rows.affectedRows;
}

async function qiAdminDelete(qi_table, qi_id) {
  const qi_rows = await qiQuery(`DELETE FROM ${qi_table} WHERE id = ?`, [qi_id]);
  return qi_rows.affectedRows;
}

// ---------- 店铺 ----------

async function qiAdminShopList({ qi_offset, qi_size, qi_kw, qi_category_id }) {
  const qi_where = ['1 = 1'];
  const qi_params = [];

  if (qi_kw) {
    const qi_like = qiLike(qi_kw);
    qi_where.push('(s.name LIKE ? OR s.address LIKE ? OR s.tags LIKE ?)');
    qi_params.push(qi_like, qi_like, qi_like);
  }
  if (qi_category_id) {
    qi_where.push('s.category_id = ?');
    qi_params.push(qi_category_id);
  }

  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');
  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_shop s ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT s.*, c.name AS category_name
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       ${qi_where_sql}
       ORDER BY s.id DESC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );
  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

async function qiAdminShopCreate(qi_fields, qi_values) {
  return qiAdminInsert('qi_shop', qi_fields, qi_values);
}

async function qiAdminShopUpdate(qi_changes, qi_id) {
  return qiAdminUpdate('qi_shop', qi_changes, qi_id);
}

// ---------- 菜品 ----------

async function qiAdminDishList({ qi_offset, qi_size, qi_kw }) {
  const qi_where = ['1 = 1'];
  const qi_params = [];
  if (qi_kw) {
    qi_where.push('d.name LIKE ?');
    qi_params.push(qiLike(qi_kw));
  }
  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_dish d ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT d.*, s.name AS shop_name
       FROM qi_dish d LEFT JOIN qi_shop s ON s.id = d.shop_id
       ${qi_where_sql}
       ORDER BY d.id DESC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );
  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

async function qiAdminDishCreate(qi_fields, qi_values) {
  return qiAdminInsert('qi_dish', qi_fields, qi_values);
}

async function qiAdminDishUpdate(qi_changes, qi_id) {
  return qiAdminUpdate('qi_dish', qi_changes, qi_id);
}

// ---------- 分类 ----------

async function qiAdminCategoryList({ qi_offset, qi_size, qi_kw }) {
  const qi_where = ['1 = 1'];
  const qi_params = [];
  if (qi_kw) {
    qi_where.push('c.name LIKE ?');
    qi_params.push(qiLike(qi_kw));
  }
  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_category c ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT c.id, c.name, c.sort, c.status, COUNT(s.id) AS shopCount
       FROM qi_category c LEFT JOIN qi_shop s ON s.category_id = c.id
       ${qi_where_sql}
       GROUP BY c.id, c.name, c.sort, c.status
       ORDER BY c.sort ASC, c.id ASC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );
  return {
    total: Number(qi_total_rows[0].total),
    list: qi_list.map((qi_row) => ({ ...qi_row, shopCount: Number(qi_row.shopCount) }))
  };
}

async function qiAdminCategoryShopCount(qi_category_id) {
  const qi_rows = await qiQuery(
    'SELECT COUNT(*) AS total FROM qi_shop WHERE category_id = ?',
    [qi_category_id]
  );
  return Number(qi_rows[0].total);
}

async function qiAdminCategoryCreate(qi_fields, qi_values) {
  return qiAdminInsert('qi_category', qi_fields, qi_values);
}

async function qiAdminCategoryUpdate(qi_changes, qi_id) {
  return qiAdminUpdate('qi_category', qi_changes, qi_id);
}

// ---------- 用户 ----------

async function qiAdminUserList({ qi_offset, qi_size, qi_kw }) {
  const qi_where = ['1 = 1'];
  const qi_params = [];
  if (qi_kw) {
    const qi_like = qiLike(qi_kw);
    qi_where.push('(u.username LIKE ? OR u.email LIKE ?)');
    qi_params.push(qi_like, qi_like);
  }
  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total FROM qi_user u ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT u.id, u.username, u.email, u.role, u.avatar, u.status, u.created_at
       FROM qi_user u
       ${qi_where_sql}
       ORDER BY u.id DESC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );
  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

async function qiAdminUserUpdate(qi_changes, qi_id) {
  return qiAdminUpdate('qi_user', qi_changes, qi_id);
}

// ---------- 评论 ----------

async function qiAdminCommentList({ qi_offset, qi_size, qi_kw }) {
  const qi_where = ['1 = 1'];
  const qi_params = [];
  if (qi_kw) {
    const qi_like = qiLike(qi_kw);
    qi_where.push('(c.content LIKE ? OR u.username LIKE ? OR s.name LIKE ?)');
    qi_params.push(qi_like, qi_like, qi_like);
  }
  const qi_where_sql = 'WHERE ' + qi_where.join(' AND ');

  const qi_total_rows = await qiQuery(
    `SELECT COUNT(*) AS total
       FROM qi_comment c
       LEFT JOIN qi_user u ON u.id = c.user_id
       LEFT JOIN qi_shop s ON s.id = c.shop_id
       ${qi_where_sql}`,
    qi_params
  );
  const qi_list = await qiQuery(
    `SELECT c.*, u.username, u.avatar, s.name AS shop_name
       FROM qi_comment c
       LEFT JOIN qi_user u ON u.id = c.user_id
       LEFT JOIN qi_shop s ON s.id = c.shop_id
       ${qi_where_sql}
       ORDER BY c.id DESC
       LIMIT ? OFFSET ?`,
    [...qi_params, qi_size, qi_offset]
  );
  return { total: Number(qi_total_rows[0].total), list: qi_list };
}

async function qiAdminCommentUpdate(qi_changes, qi_id) {
  return qiAdminUpdate('qi_comment', qi_changes, qi_id);
}

module.exports = {
  qiAdminTotals,
  qiAdminCategoryDistribution,
  qiAdminRecentComments,
  qiAdminTopShops,
  qiAdminGetOne,
  qiAdminDelete,
  qiAdminShopList,
  qiAdminShopCreate,
  qiAdminShopUpdate,
  qiAdminDishList,
  qiAdminDishCreate,
  qiAdminDishUpdate,
  qiAdminCategoryList,
  qiAdminCategoryShopCount,
  qiAdminCategoryCreate,
  qiAdminCategoryUpdate,
  qiAdminUserList,
  qiAdminUserUpdate,
  qiAdminCommentList,
  qiAdminCommentUpdate
};
