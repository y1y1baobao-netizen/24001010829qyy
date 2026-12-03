/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：收藏相关数据访问
 */

const { qiQuery } = require('../db');

// 我的收藏（含店铺信息）
async function qiFavoriteList(qi_user_id) {
  return qiQuery(
    `SELECT f.id, f.shop_id, f.created_at,
            s.id AS s_id, s.category_id, s.name, s.summary, s.cover, s.address,
            s.x, s.y, s.open_time, s.close_time, s.avg_cost, s.rating, s.tags,
            s.stay_minutes, s.status,
            c.name AS category_name
       FROM qi_favorite f
       JOIN qi_shop s ON s.id = f.shop_id
       LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE f.user_id = ?
       ORDER BY f.id DESC`,
    [qi_user_id]
  );
}

// 查询单条收藏
async function qiFavoriteFind(qi_user_id, qi_shop_id) {
  const qi_rows = await qiQuery(
    'SELECT id, user_id, shop_id, created_at FROM qi_favorite WHERE user_id = ? AND shop_id = ? LIMIT 1',
    [qi_user_id, qi_shop_id]
  );
  return qi_rows[0] || null;
}

// 新增收藏
async function qiFavoriteCreate(qi_user_id, qi_shop_id) {
  const qi_rows = await qiQuery(
    'INSERT INTO qi_favorite (user_id, shop_id) VALUES (?, ?)',
    [qi_user_id, qi_shop_id]
  );
  return qi_rows.insertId;
}

// 取消收藏
async function qiFavoriteDelete(qi_user_id, qi_shop_id) {
  const qi_rows = await qiQuery(
    'DELETE FROM qi_favorite WHERE user_id = ? AND shop_id = ?',
    [qi_user_id, qi_shop_id]
  );
  return qi_rows.affectedRows;
}

module.exports = { qiFavoriteList, qiFavoriteFind, qiFavoriteCreate, qiFavoriteDelete };
