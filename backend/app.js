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
