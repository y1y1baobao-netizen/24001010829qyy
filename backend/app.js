/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 */

const path = require('path');
const express = require('express');
const cors = require('cors');

// 读取数据库等环境变量（凭据只保存在 backend/.env，不写入代码）
require('dotenv').config({ path: path.join(__dirname, '.env') });

const qi_app = express();
const QI_PORT = 9829;

// 允许所有跨域访问
qi_app.use(cors());
qi_app.use(express.json());
qi_app.use(express.urlencoded({ extended: true }));

// 托管前端静态资源
qi_app.use(express.static(path.join(__dirname, '..', 'frontend')));

// 数据库相关接口
qi_app.use('/api/db', require('./routes/qi_database_route'));

// 后台管理接口（/api/admin）
qi_app.use('/api/admin', require('./routes/qi_admin_route'));

// 前台业务接口（分类、店铺、菜品、评论、用户、收藏）
qi_app.use('/api', require('./routes/qi_front_route'));

// AI 路线规划与我的路线
qi_app.use('/api', require('./routes/qi_ai_route'));

// 统一 JSON 响应格式：{ code: 0, msg: '提示信息', data: {...} }，code=0 表示成功
qi_app.use('/api', (qi_req, qi_res, qi_next) => {
  qi_res.status(404).json({ code: 404, msg: '接口不存在', data: null });
});

// 统一错误处理
qi_app.use((qi_err, qi_req, qi_res, qi_next) => {
  console.error('[服务端错误]', qi_err);
  qi_res.status(500).json({ code: 500, msg: '服务器内部错误', data: null });
});

qi_app.listen(QI_PORT, () => {
  console.log(`服务已启动：http://localhost:${QI_PORT}`);
});

module.exports = qi_app;
