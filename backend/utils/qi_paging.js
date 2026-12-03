/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：分页参数解析与 LIKE 关键字转义
 */

// 解析 page / size，size 限制在 1~100
function qiPageParams(qi_query, qi_default_size = 8) {
  const qi_page = Math.max(1, parseInt(qi_query && qi_query.page, 10) || 1);
  let qi_size = parseInt(qi_query && qi_query.size, 10) || qi_default_size;
  qi_size = Math.min(Math.max(qi_size, 1), 100);
  return { qi_page, qi_size, qi_offset: (qi_page - 1) * qi_size };
}

// 转义 LIKE 通配符，返回可直接用于 LIKE 的字符串
function qiLike(qi_kw) {
  return '%' + String(qi_kw || '').replace(/[\\%_]/g, '\\$&') + '%';
}

module.exports = { qiPageParams, qiLike };
