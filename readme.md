<!--
姓名：齐英伊 | 学号：24001010829
时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 校园二手交易平台

- 学号：24001010829
- 姓名：齐英伊
- 项目类别：自选
- 访问地址：http://localhost:9829

## 项目简介

面向校内师生的二手物品交易平台，支持闲置物品发布、浏览、搜索与收藏，前端使用原生 HTML / CSS / JavaScript 实现，后端使用 Node.js + Express 提供 RESTful 接口，数据存储于 MySQL。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | 原生 HTML、CSS、JavaScript（Canvas 动画） |
| 后端 | Node.js + Express（RESTful + MVC，接口前缀 `/api/`，端口 9829） |
| 数据库 | MySQL |

## 目录结构

```
.
├── frontend/               # 前端
│   ├── index.html          # 首页（页面导航）
│   ├── css/                # 样式
│   ├── js/                 # 脚本
│   ├── fonts/              # iconfont 图标
│   └── images/             # 图片资源
├── backend/                # 后端
│   ├── app.js              # 服务入口（端口 9829，托管 frontend）
│   ├── routes/             # 路由
│   ├── controllers/        # 控制器
│   ├── models/             # 数据模型
│   └── .env                # 数据库凭据（不入库）
├── AGENTS.md               # 项目开发规则
├── qiyingyi_prompt.md      # 提示词记录
└── readme.md               # 项目说明
```

## 本地运行

1. 安装后端依赖

```bash
cd backend
cnpm i
```

2. 配置数据库（`backend/.env`，无需提交到仓库）

```
DB_USER=root
DB_PASSWORD=root
DB_HOST=localhost
DB_NAME=qi_campus_trade
```

3. 启动服务

```bash
npm start
```

4. 浏览器访问 http://localhost:9829
