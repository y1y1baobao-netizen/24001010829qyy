/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
说明：评论相关数据访问——2026-12-07 新增 feed 列表、单帖详情，用于首页大众点评风格 feed 与帖子详情页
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

// 首页 feed：热门帖子（按 like_count DESC），联店铺/用户
async function qiFeedList(qi_limit) {
  qi_limit = Math.max(1, Math.min(Number(qi_limit) || 10, 20));
  return qiQuery(
    `SELECT c.id, c.content, c.rating, c.like_count, c.created_at,
            u.id AS user_id, u.username, u.avatar,
            s.id AS shop_id, s.name AS shop_name, s.cover AS shop_cover,
            s.category_id, s.avg_cost, s.rating AS shop_rating,
            cat.name AS category_name
       FROM qi_comment c
       LEFT JOIN qi_user u ON u.id = c.user_id
       LEFT JOIN qi_shop s ON s.id = c.shop_id
       LEFT JOIN qi_category cat ON cat.id = s.category_id
      WHERE c.status = 1 AND c.content IS NOT NULL AND CHAR_LENGTH(c.content) >= 4
      ORDER BY c.like_count DESC, c.created_at DESC
      LIMIT ?`,
    [qi_limit]
  );
}

// feed 单帖详情（与 qiCommentDetail 类似，多带店铺封面/名称方便详情页跳转）
async function qiFeedDetail(qi_id) {
  const qi_rows = await qiQuery(
    `SELECT c.id, c.content, c.rating, c.like_count, c.created_at, c.shop_id, c.user_id,
            u.username, u.avatar,
            s.name AS shop_name, s.cover AS shop_cover, s.address, s.avg_cost, s.rating AS shop_rating,
            cat.name AS category_name
       FROM qi_comment c
       LEFT JOIN qi_user u ON u.id = c.user_id
       LEFT JOIN qi_shop s ON s.id = c.shop_id
       LEFT JOIN qi_category cat ON cat.id = s.category_id
      WHERE c.id = ? AND c.status = 1
      LIMIT 1`,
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
  qiCommentCountByUser,
  qiFeedList,
  qiFeedDetail
};
