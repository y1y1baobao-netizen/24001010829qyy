/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：评论相关数据访问
 */

const { qiQuery } = require('../db');

// 新增评论
async function qiCommentCreate({ qi_shop_id, qi_user_id, qi_content, qi_rating }) {
  const qi_rows = await qiQuery(
    'INSERT INTO qi_comment (shop_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, 1)',
    [qi_shop_id, qi_user_id, qi_content, qi_rating]
  );
  return qi_rows.insertId;
}

// 按 ID 查询评论
async function qiCommentById(qi_id) {
  const qi_rows = await qiQuery(
    'SELECT id, shop_id, user_id, content, rating, status, created_at FROM qi_comment WHERE id = ? LIMIT 1',
    [qi_id]
  );
  return qi_rows[0] || null;
}

// 单条评论详情（含用户名）
async function qiCommentDetail(qi_id) {
  const qi_rows = await qiQuery(
    `SELECT c.id, c.shop_id, c.user_id, c.content, c.rating, c.status, c.created_at,
            u.username, u.avatar
       FROM qi_comment c LEFT JOIN qi_user u ON u.id = c.user_id
       WHERE c.id = ? LIMIT 1`,
    [qi_id]
  );
  return qi_rows[0] || null;
}

// 删除评论
async function qiCommentDelete(qi_id) {
  const qi_rows = await qiQuery('DELETE FROM qi_comment WHERE id = ?', [qi_id]);
  return qi_rows.affectedRows;
}

// 我的评论列表（含店铺名称、封面）
async function qiCommentListByUser(qi_user_id, qi_limit, qi_offset) {
  return qiQuery(
    `SELECT c.id, c.shop_id, c.content, c.rating, c.status, c.created_at,
            s.name AS shop_name, s.cover AS shop_cover
       FROM qi_comment c LEFT JOIN qi_shop s ON s.id = c.shop_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT ? OFFSET ?`,
    [qi_user_id, qi_limit, qi_offset]
  );
}

// 我的评论总数
async function qiCommentCountByUser(qi_user_id) {
  const qi_rows = await qiQuery('SELECT COUNT(*) AS total FROM qi_comment WHERE user_id = ?', [qi_user_id]);
  return Number(qi_rows[0].total);
}

module.exports = {
  qiCommentCreate,
  qiCommentById,
  qiCommentDetail,
  qiCommentDelete,
  qiCommentListByUser,
  qiCommentCountByUser
};
