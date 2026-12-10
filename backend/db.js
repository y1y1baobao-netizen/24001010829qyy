/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：MySQL 连接池与查询封装，凭据统一从 backend/.env 读取
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mysql = require('mysql2/promise');

// 连接池：utf8mb4 保证中文正常存取
const qi_pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'qi_shike_food',
  charset: 'utf8mb4',
  // MySQL 8 默认使用 caching_sha2_password 认证，需允许获取服务端公钥才能连接
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
});

// 便捷查询：返回结果行数组
async function qiQuery(qi_sql, qi_params = []) {
  const [qi_rows] = await qi_pool.query(qi_sql, qi_params);
  return qi_rows;
}

module.exports = { qi_pool, qiQuery };
