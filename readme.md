<!--
姓名：齐英伊 | 学号：24001010829
时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 食刻——PC 端城市美食探索与 AI 探店路线规划平台

- 学号：24001010829
- 姓名：齐英伊
- 项目类别：自选（三级项目）
- 项目英文名：shike-food
- 访问地址：http://localhost:9829

## 项目简介

“食刻”是一个面向城市美食探索的 PC 端平台，提供店铺浏览、分类/口味筛选、关键词搜索、店铺与菜品详情、收藏、评论、个人中心与后台管理，并通过“AI 探店管家”结合多约束路线规划算法，为用户生成半日/一日美食探店路线与点餐建议。前端使用原生 HTML / CSS / JavaScript，后端使用 Node.js + Express 提供 RESTful 接口，数据存储于 MySQL，AI 能力通过阿里云百炼 OpenAI 兼容接口调用。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | 原生 HTML、CSS、JavaScript、Canvas 动画、本地 ECharts |
| 后端 | Node.js + Express（RESTful + MVC，接口前缀 `/api/`，端口 9829） |
| 数据库 | MySQL（库名 `qi_shike_food`） |
| AI | DashScope OpenAI 兼容接口（qwen-turbo），密钥仅存后端 `.env` |
| 鉴权 | JWT（用户 / 管理员两级角色）+ bcrypt 密码哈希 |

## 核心功能

- 前台 10 页：首页、店铺列表、店铺详情、菜品详情、搜索、AI 探店路线、登录、注册、个人中心、关于
- 后台 9 页：管理端首页、登录、仪表盘、店铺/菜品/分类/用户/评论管理
- 路线算法：时间窗 + 预算 + 口味偏好约束下的贪心最近邻 + 2-opt 局部优化
- 仪表盘：3 个 ECharts 图表，全部由 SQL 聚合接口驱动
- 个人中心提供“管理端入口”，进入管理端首页

## 目录结构

```
.
├── frontend/               # 前端（express.static 托管）
│   ├── index.html          # 首页
│   ├── shop-list.html      # 店铺列表
│   ├── shop-detail.html    # 店铺详情
│   ├── dish-detail.html    # 菜品详情
│   ├── search.html         # 搜索
│   ├── ai-route.html       # AI 探店路线
│   ├── login.html / register.html / profile.html / about.html
│   ├── admin/              # 后台管理页面
│   ├── css/  js/  fonts/  images/  libs/
├── backend/                # 后端
│   ├── app.js              # 服务入口（端口 9829）
│   ├── db.js               # 连接池
│   ├── routes/ controllers/ models/ middleware/ services/
│   ├── sql/                # schema.sql、seed.sql
│   └── .env                # 数据库与密钥（不入库）
├── AGENTS.md               # 项目开发规则
├── qiyingyi_prompt.md      # 提示词记录
├── start.bat               # 一键启动脚本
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
DB_NAME=qi_shike_food
DASHSCOPE_API_KEY=你的阿里云百炼密钥
JWT_SECRET=你的JWT密钥
```

3. 初始化数据库（按 `backend/qi_database.md` 顺序执行，或执行 `backend/sql/schema.sql` 与 `backend/sql/seed.sql`）

4. 启动服务

```bash
npm start
```

5. 浏览器访问 http://localhost:9829
