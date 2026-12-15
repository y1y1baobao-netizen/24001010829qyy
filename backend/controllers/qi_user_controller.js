/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：用户注册、登录、个人中心控制器
 */

const bcrypt = require('bcryptjs');
const { qiOk, qiFail } = require('../utils/qi_response');
const { qiSignToken } = require('../utils/qi_jwt');
const qi_user_model = require('../models/qi_user_model');
const qi_comment_model = require('../models/qi_comment_model');
const { qiPageParams } = require('../utils/qi_paging');
const { qiCreateCaptcha, qiVerifyCaptcha } = require('../utils/qi_captcha');

const QI_USERNAME_RE = /^[A-Za-z0-9_]{4,20}$/;
const QI_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET /api/user/captcha —— 生成图形验证码（token + 用于绘制的明文）
async function qiCaptcha(qi_req, qi_res) {
  return qiOk(qi_res, qiCreateCaptcha(), '验证码已生成');
}

// POST /api/user/register
async function qiRegister(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_username = String(qi_body.username || '').trim();
  const qi_email = String(qi_body.email || '').trim();
  const qi_password = String(qi_body.password || '');

  if (!qiVerifyCaptcha(qi_body.captchaToken, qi_body.captchaCode)) {
    return qiFail(qi_res, 1003, '验证码错误或已过期，请重新获取');
  }
  if (!QI_USERNAME_RE.test(qi_username)) {
    return qiFail(qi_res, 1, '用户名需为 4~20 位字母、数字或下划线');
  }
  if (qi_password.length < 6) {
    return qiFail(qi_res, 1, '密码长度不能少于 6 位');
  }
  if (qi_email && !QI_EMAIL_RE.test(qi_email)) {
    return qiFail(qi_res, 1, '邮箱格式不正确');
  }

  const qi_exists = await qi_user_model.qiUserByUsername(qi_username);
  if (qi_exists) return qiFail(qi_res, 1001, '用户名已存在');

  try {
    const qi_password_hash = await bcrypt.hash(qi_password, 10);
    const qi_user_id = await qi_user_model.qiUserCreate({
      qi_username,
      qi_password_hash,
      qi_email
    });
    const qi_user = await qi_user_model.qiUserById(qi_user_id);
    const qi_safe_user = qi_user_model.qiUserSafe(qi_user);

    return qiOk(
      qi_res,
      { token: qiSignToken(qi_user), user: qi_safe_user },
      '注册成功'
    );
  } catch (qi_err) {
    if (qi_err && qi_err.code === 'ER_DUP_ENTRY') {
      return qiFail(qi_res, 1001, '用户名已存在');
    }
    throw qi_err;
  }
}

// POST /api/user/login
async function qiLogin(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_username = String(qi_body.username || '').trim();
  const qi_password = String(qi_body.password || '');

  if (!qiVerifyCaptcha(qi_body.captchaToken, qi_body.captchaCode)) {
    return qiFail(qi_res, 1003, '验证码错误或已过期，请重新获取');
  }
  if (!qi_username || !qi_password) return qiFail(qi_res, 1002, '用户名或密码错误');

  const qi_user = await qi_user_model.qiUserByUsername(qi_username);
  if (!qi_user) return qiFail(qi_res, 1002, '用户名或密码错误');
  if (Number(qi_user.status) !== 1) return qiFail(qi_res, 1002, '账号已被禁用');

  const qi_matched = await bcrypt.compare(qi_password, qi_user.password_hash);
  if (!qi_matched) return qiFail(qi_res, 1002, '用户名或密码错误');

  return qiOk(
    qi_res,
    { token: qiSignToken(qi_user), user: qi_user_model.qiUserSafe(qi_user) },
    '登录成功'
  );
}

// GET /api/user/profile
async function qiProfile(qi_req, qi_res) {
  const qi_user = await qi_user_model.qiUserById(qi_req.qi_user.id);
  if (!qi_user) return qiFail(qi_res, 401, '未登录');

  const qi_stats = await qi_user_model.qiUserStats(qi_user.id);

  return qiOk(qi_res, {
    user: { ...qi_user_model.qiUserSafe(qi_user), created_at: qi_user.created_at },
    stats: qi_stats
  });
}

// GET /api/user/comments?page=1&size=10
async function qiMyComments(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_user_id = qi_req.qi_user.id;

  const [qi_total, qi_list] = await Promise.all([
    qi_comment_model.qiCommentCountByUser(qi_user_id),
    qi_comment_model.qiCommentListByUser(qi_user_id, qi_size, qi_offset)
  ]);

  return qiOk(qi_res, { total: qi_total, page: qi_page, size: qi_size, list: qi_list });
}

module.exports = { qiCaptcha, qiRegister, qiLogin, qiProfile, qiMyComments };
