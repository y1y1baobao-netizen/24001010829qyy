/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 路线规划接口路由，前缀 /api
 */

const express = require('express');
const { qiAuth } = require('../middleware/qi_auth');
const qi_ai_controller = require('../controllers/qi_ai_controller');

const qi_router = express.Router();

// AI 路线规划
qi_router.post('/ai/route', qiAuth, qi_ai_controller.qiAiRoute);

// 我的路线
qi_router.get('/routes', qiAuth, qi_ai_controller.qiRouteList);
qi_router.get('/routes/:id', qiAuth, qi_ai_controller.qiRouteDetail);

module.exports = qi_router;
