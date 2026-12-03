/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：登录鉴权与管理员鉴权中间件
 */

const { qiVerifyToken } = require('../utils/qi_jwt');
const { qiFail } = require('../utils/qi_response');

// 解析 Authorization: Bearer <token>
function qiReadToken(qi_req) {
  const qi_header = qi_req.headers.authorization || '';
  if (!qi_header || !qi_header.startsWith('Bearer ')) return '';
  return qi_header.slice(7).trim();
}

// 登录校验：失败统一返回 { code: 401, msg: '未登录', data: null }
function qiAuth(qi_req, qi_res, qi_next) {
  const qi_token = qiReadToken(qi_req);
  if (!qi_token) return qiFail(qi_res, 401, '未登录');

  try {
    const qi_payload = qiVerifyToken(qi_token);
    qi_req.qi_user = {
      id: qi_payload.id,
      username: qi_payload.username,
      role: qi_payload.role
    };
    return qi_next();
  } catch (qi_err) {
    return qiFail(qi_res, 401, '未登录');
  }
}

// 管理员校验：在登录基础上要求 role === 'admin'，失败返回 code 403
function qiAdmin(qi_req, qi_res, qi_next) {
  return qiAuth(qi_req, qi_res, () => {
    if (!qi_req.qi_user || qi_req.qi_user.role !== 'admin') {
      return qiFail(qi_res, 403, '无管理员权限');
    }
    return qi_next();
  });
}

module.exports = { qiAuth, qiAdmin };
