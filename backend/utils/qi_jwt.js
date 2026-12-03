/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：JWT 签发与校验，密钥读取 .env 的 JWT_SECRET
 */

const qi_jwt = require('jsonwebtoken');

function qiSecret() {
  return process.env.JWT_SECRET || '';
}

// payload: { id, username, role }，有效期 7 天
function qiSignToken(qi_user) {
  return qi_jwt.sign(
    { id: qi_user.id, username: qi_user.username, role: qi_user.role },
    qiSecret(),
    { expiresIn: '7d' }
  );
}

function qiVerifyToken(qi_token) {
  return qi_jwt.verify(qi_token, qiSecret());
}

module.exports = { qiSignToken, qiVerifyToken };
