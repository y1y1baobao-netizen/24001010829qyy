/**
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 * 说明：数据库相关路由，接口前缀 /api/db
 */

const express = require('express');
const qi_db_controller = require('../controllers/qi_database_controller');

const qi_router = express.Router();

// 连接数据库
qi_router.post('/connect', qi_db_controller.qi_connect_database);

module.exports = qi_router;
