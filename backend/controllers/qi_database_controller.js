/**
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 说明：数据库连接控制器（使用 mysql2 连接 MySQL）
 */

const mysql = require('mysql2/promise');

// POST /api/db/connect 连接数据库
async function qi_connect_database(qi_req, qi_res) {
  const qi_user = (qi_req.body && qi_req.body.user ? String(qi_req.body.user) : '').trim();
  const qi_password = qi_req.body && qi_req.body.password ? String(qi_req.body.password) : '';

  if (!qi_user || !qi_password) {
    return qi_res.status(400).json({ code: 1, msg: '用户名和密码不能为空', data: null });
  }

  const qi_host = process.env.DB_HOST || 'localhost';
  const qi_start = Date.now();
  let qi_conn = null;

  try {
    qi_conn = await mysql.createConnection({
      host: qi_host,
      port: 3306,
      user: qi_user,
      password: qi_password,
      connectTimeout: 5000,
      // 本地 MySQL 8 使用 caching_sha2_password，需要允许获取公钥
      allowPublicKeyRetrieval: true
    });

    const [qi_rows] = await qi_conn.query('SELECT VERSION() AS qi_version');
    const qi_version = qi_rows[0] ? qi_rows[0].qi_version : '未知';

    qi_res.json({
      code: 0,
      msg: '数据库连接成功',
      data: {
        host: qi_host,
        user: qi_user,
        version: qi_version,
        cost: Date.now() - qi_start
      }
    });
  } catch (qi_err) {
    let qi_msg = '数据库连接失败：' + qi_err.message;
    if (qi_err.code === 'ER_ACCESS_DENIED_ERROR') {
      qi_msg = '数据库连接失败：用户名或密码错误';
    } else if (qi_err.code === 'ECONNREFUSED') {
      qi_msg = '数据库连接失败：无法连接 MySQL 服务，请确认 MySQL 已启动';
    } else if (qi_err.code === 'ENOTFOUND') {
      qi_msg = '数据库连接失败：数据库主机地址无法解析';
    }
    console.error('[数据库连接失败]', qi_err.code, qi_err.message);
    qi_res.status(500).json({ code: 1, msg: qi_msg, data: null });
  } finally {
    if (qi_conn) {
      await qi_conn.end().catch(() => {});
    }
  }
}

module.exports = { qi_connect_database };
