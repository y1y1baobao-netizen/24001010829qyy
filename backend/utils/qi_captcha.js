/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-15 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图形验证码生成与校验（服务端内存存储，5 分钟过期，一次性使用）
 */

// token -> { code, expireAt }
const qi_captcha_store = new Map();
const QI_CAPTCHA_TTL = 5 * 60 * 1000;

function qiCleanExpired() {
  const qi_now = Date.now();
  qi_captcha_store.forEach((qi_item, qi_token) => {
    if (qi_item.expireAt <= qi_now) qi_captcha_store.delete(qi_token);
  });
}

// 生成 4 位数字验证码，返回 token 与明文（明文只用于前端 Canvas 绘制）
function qiCreateCaptcha() {
  qiCleanExpired();
  let qi_code = '';
  for (let i = 0; i < 4; i += 1) {
    qi_code += String(Math.floor(Math.random() * 10));
  }
  const qi_token = require('crypto').randomBytes(16).toString('hex');
  qi_captcha_store.set(qi_token, { code: qi_code, expireAt: Date.now() + QI_CAPTCHA_TTL });
  return { token: qi_token, code: qi_code };
}

// 校验验证码：token 必须存在、未过期且输入一致；校验后立即失效
function qiVerifyCaptcha(qi_token, qi_input) {
  const qi_key = String(qi_token || '');
  const qi_item = qi_captcha_store.get(qi_key);
  if (!qi_item) return false;
  qi_captcha_store.delete(qi_key);
  if (qi_item.expireAt <= Date.now()) return false;
  return String(qi_input || '').trim() === qi_item.code;
}

module.exports = { qiCreateCaptcha, qiVerifyCaptcha };
