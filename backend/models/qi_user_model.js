/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：用户相关数据访问
 */

const { qiQuery } = require('../db');

// 按用户名查询（登录、注册查重）
async function qiUserByUsername(qi_username) {
  const qi_rows = await qiQuery('SELECT * FROM qi_user WHERE username = ? LIMIT 1', [qi_username]);
  return qi_rows[0] || null;
}

// 按 ID 查询
async function qiUserById(qi_id) {
  const qi_rows = await qiQuery('SELECT * FROM qi_user WHERE id = ? LIMIT 1', [qi_id]);
  return qi_rows[0] || null;
}

// 创建用户
async function qiUserCreate({ qi_username, qi_password_hash, qi_email }) {
  const qi_rows = await qiQuery(
    'INSERT INTO qi_user (username, password_hash, email, role, avatar, status) VALUES (?, ?, ?, ?, ?, 1)',
    [qi_username, qi_password_hash, qi_email || '', 'user', '']
  );
  return qi_rows.insertId;
}

// 个人中心统计：收藏数、评论数、路线数
async function qiUserStats(qi_user_id) {
  const qi_rows = await qiQuery(
    `SELECT
       (SELECT COUNT(*) FROM qi_favorite WHERE user_id = ?) AS favorites,
       (SELECT COUNT(*) FROM qi_comment WHERE user_id = ?) AS comments,
       (SELECT COUNT(*) FROM qi_route_plan WHERE user_id = ?) AS routes`,
    [qi_user_id, qi_user_id, qi_user_id]
  );
  const qi_row = qi_rows[0] || {};
  return {
    favorites: Number(qi_row.favorites || 0),
    comments: Number(qi_row.comments || 0),
    routes: Number(qi_row.routes || 0)
  };
}

// 仅输出安全字段
function qiUserSafe(qi_user) {
  if (!qi_user) return null;
  return {
    id: qi_user.id,
    username: qi_user.username,
    email: qi_user.email,
    role: qi_user.role,
    avatar: qi_user.avatar
  };
}

module.exports = { qiUserByUsername, qiUserById, qiUserCreate, qiUserStats, qiUserSafe };
