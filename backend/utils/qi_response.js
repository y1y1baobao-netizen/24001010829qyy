/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：统一 JSON 响应格式 { code, msg, data }
 */

// 成功响应：HTTP 200，code=0
function qiOk(qi_res, qi_data = null, qi_msg = 'ok') {
  return qi_res.status(200).json({ code: 0, msg: qi_msg, data: qi_data });
}

// 失败响应：鉴权类错误（401/403/404）同时设置对应 HTTP 状态码，其余返回 HTTP 200
function qiFail(qi_res, qi_code = 1, qi_msg = '操作失败') {
  const qi_http = (qi_code === 401 || qi_code === 403 || qi_code === 404) ? qi_code : 200;
  return qi_res.status(qi_http).json({ code: qi_code, msg: qi_msg, data: null });
}

module.exports = { qiOk, qiFail };
