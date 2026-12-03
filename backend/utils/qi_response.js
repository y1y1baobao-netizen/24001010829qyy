/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：统一 JSON 响应格式 { code, msg, data }
 */

// 成功响应：HTTP 200，code=0
function qiOk(qi_res, qi_data = null, qi_msg = 'ok') {
  return qi_res.status(200).json({ code: 0, msg: qi_msg, data: qi_data });
}

// 失败响应：HTTP 200，code 非 0（鉴权失败 401、无权限 403）
function qiFail(qi_res, qi_code = 1, qi_msg = '操作失败') {
  return qi_res.status(200).json({ code: qi_code, msg: qi_msg, data: null });
}

module.exports = { qiOk, qiFail };
