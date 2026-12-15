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
- 代码仓库：https://github.com/y1y1baobao-netizen/24001010829qyy （Public，可 clone）
- 提交规范：Conventional Commits（`feat` / `fix` / `docs` / `chore` + scope）

## 项目简介

“食刻”是一个面向城市美食探索的 PC 端平台，提供店铺浏览、分类/口味筛选、关键词搜索、店铺与菜品详情、收藏、评论、个人中心与后台管理，并通过“AI 探店管家”结合多约束路线规划算法，为用户生成半日/一日美食探店路线与点餐建议。前端使用原生 HTML / CSS / JavaScript，后端使用 Node.js + Express 提供 RESTful 接口，数据存储于 MySQL，AI 能力通过阿里云百炼 OpenAI 兼容接口调用。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | 原生 HTML、CSS、JavaScript、Canvas 2D、本地 ECharts、Web Speech API、Service Worker（PWA）、IndexedDB |
| 后端 | Node.js + Express（RESTful + MVC，接口前缀 `/api/`，端口 9829） |
| 数据库 | MySQL（库名 `qi_shike_food`） |
| AI | DashScope OpenAI 兼容接口（qwen-turbo），密钥仅存后端 `.env` |
| 鉴权 | JWT（用户 / 管理员两级角色）+ bcrypt 密码哈希 + 服务端图形验证码 |

## 核心功能

- 前台 14 页：首页、店铺列表、**城市美食地图**、**口味画像**、店铺详情、菜品详情、帖子详情、搜索、AI 探店路线、登录、注册、个人中心、关于、数据库说明
- 扩展功能 9 项：Canvas 自绘美食地图、PWA 离线缓存、AI 路线语音播报、口味画像与个性化推荐、IndexedDB 离线收藏队列、全局命令面板（Ctrl / ⌘ + K）、搜索联想下拉、多店对比（最多 3 家）、列表页人均 × 评分 ECharts 散点图
- 后台 8 页：管理端首页、登录、仪表盘、店铺/菜品/分类/用户/评论管理
- 路线算法：时间窗 + 预算 + 口味偏好约束下的贪心最近邻 + 2-opt 局部优化
- 仪表盘：3 个 ECharts 图表，全部由 SQL 聚合接口驱动
- 个人中心提供“管理端入口”，进入管理端首页

## 目录结构

```
.
├── frontend/               # 前端（express.static 托管）
│   ├─ index.html          # 首页（大众点评风格：分类 + 帖子 feed）
│   ├── shop-list.html      # 店铺列表
│   ├── shop-detail.html    # 店铺详情
│   ├── dish-detail.html    # 菜品详情
│   ├── post-detail.html    # 帖子详情（feed 卡片落地页）
│   ├── search.html         # 搜索
│   ├── ai-route.html       # AI 探店路线
│   ├── database.html       # 数据统计说明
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

## 前台页面清单

| 序号 | 页面文件 | 页面名称 | 层级 | 主要功能 |
| --- | --- | --- | --- | --- |
| 1 | index.html | 首页 | 一级 | 分类入口、帖子 feed、城市切换、搜索 |
| 2 | shop-list.html | 店铺列表 | 二级 | 关键词搜索与高亮、搜索联想下拉、分类/口味/排序筛选、人均 × 评分散点图、多店对比（≤3 家）、网格/列表切换、快速预览弹层、分页、回到顶部 |
| 3 | shop-detail.html | 店铺详情 | 三级 | URL 传参 id、Tab 锚点导航、图片灯箱、店铺信息、菜品、评论、收藏动画 |
| 4 | dish-detail.html | 菜品详情 | 三级 | URL 传参 id、菜品详情与所属店铺 |
| 5 | post-detail.html | 帖子详情 | 三级 | URL 传参 id、帖子正文、作者、关联店铺 |
| 6 | login.html | 登录 | — | 表单校验、服务端图形验证码（一次性 token 校验）、token 保存 |
| 7 | register.html | 注册 | — | 表单校验、服务端图形验证码、用户名唯一性 |
| 8 | profile.html | 个人中心 | — | 用户信息、收藏、我的评论、退出登录 |
| 9 | search.html | 搜索结果 | — | 关键词搜索、结果过滤、热门搜索、搜索历史、关键词高亮 |
| 10 | ai-route.html | AI 探店路线 | — | 参数选择、路线生成、Canvas 地图 |
| 11 | about.html | 关于我们 | — | 静态内容、项目信息 |
| 12 | database.html | 数据说明 | — | 数据库表与统计信息 |
| 13 | map.html | 城市美食地图 | — | Canvas 自绘店铺分布、分类/价位/评分筛选联动、悬浮提示 |
| 14 | taste.html | 口味画像 | — | 五维口味雷达（Canvas 动画）、品类权重、个性化推荐与理由 |

## JavaScript 效果与动画一览

| 编号 | 类型 | 效果 | 用途 | 触发方式 |
| --- | --- | --- | --- | --- |
| 1 | JS | 城市下拉切换 | 首页城市选择，选中后写入 localStorage 记忆 | 点击城市按钮展开 / 选择 |
| 2 | JS | 本地存储 | 记住城市、搜索历史、收藏状态 | localStorage 读写 |
| 3 | JS | 搜索过滤 | 搜索页与列表页关键词筛选 | 输入框 input / 回车 |
| 4 | JS | 表单校验 | 登录、注册、后台表单 | submit 事件 + 正则 |
| 5 | JS | 列表分页 | 前台列表与后台列表 | 点击页码 |
| 6 | JS | 收藏切换 | 店铺详情与个人中心 | 点击爱心按钮 |
| 7 | 动画 | transition | 卡片 hover、筛选高亮、按钮反馈 | 0.25s ~ 0.45s ease |
| 8 | 动画 | animation | 骨架屏、卡片入场、语音按钮脉冲 | 1.6s ease-in-out infinite |
| 9 | 动画 | Canvas | AI 路线地图、登录图形验证码、城市美食地图散点与入场动画 | requestAnimationFrame / 绘制 |
| 10 | 扩展 | Canvas 2D 自绘地图 | 28 家店铺按 x/y 坐标映射成散点，分类着色、评分决定半径，支持悬浮高亮与点击跳转 | 自定义坐标系 + 命中检测 |
| 11 | 扩展 | Service Worker | 全站离线缓存（stale-while-revalidate），断网仍可打开已访问页面 | manifest.json + sw.js 注册 |
| 12 | 扩展 | Web Speech API | AI 路线页"语音朗读"，把站点顺序与 AI 建议合成为中文语音播报 | speechSynthesis + SpeechSynthesisUtterance |
| 13 | JS | 关键词高亮与视图切换 | 列表页命中词打高亮、网格/列表视图切换并记忆 | input 防抖 350ms / 点击切换 |
| 14 | JS | 弹层与灯箱 | 卡片快捷预览弹层、详情页图片放大灯箱 | 点击触发，ESC / 点遮罩关闭 |
| 15 | JS | 滚动监听 | 详情页 Tab 吸顶与滚动高亮、列表页回到顶部 | scroll + IntersectionObserver |
| 16 | 扩展 | 口味画像与推荐 | 读取收藏/评价构建五维雷达（麻辣/清淡/甜味/性价比/口碑），再按标签 40% + 品类 20% + 评分 25% + 价位 15% 加权打分并生成推荐理由 | /api/recommend/taste + /api/recommend/personal |
| 17 | 扩展 | 离线收藏队列 | 断网时收藏操作写入 IndexedDB，online 事件触发后逐条上报后端并提示同步结果 | IndexedDB + online/offline 事件 |
| 18 | 扩展 | 全局命令面板 | 任意页面 Ctrl / ⌘ + K 唤起，检索页面与全部店铺，↑↓ 选择、Enter 打开、Esc 关闭 | keydown + 本地索引 |
| 19 | 扩展 | 搜索联想下拉 | 列表页搜索框输入即请求 `/api/shops?kw=`，展示前 6 家匹配店铺（含评分与人均），支持 ↑↓ / Enter / Esc 键盘操作，220ms 防抖 | input 防抖 + keydown 组合键 |
| 20 | 扩展 | 多店对比 | 卡片“加入对比”最多勾选 3 家，底部浮出对比条（可删除已选），弹层内以 8 行对比表逐项比较人均、评分、口味、营业时间、建议停留与地址 | 点击勾选 + 弹层表格渲染 |
| 21 | 扩展 | 人均 × 评分散点图 | 列表页 ECharts 散点图，x 轴人均消费、y 轴评分（3.5~5），圆点大小映射评分，与当前筛选联动，点击圆点直接打开该店快捷预览，可一键收起 | 本地 echarts.min.js + 图表 click 事件 |

## 接口清单（摘要，详见 backend/qi_interface.md）

| 分类 | 接口 | 方法 |
| --- | --- | --- |
| 分类 | /api/categories | GET |
| 店铺 | /api/shops、/api/shops/search、/api/shops/:id | GET |
| 菜品 | /api/dishes/:id | GET |
| 帖子 | /api/feed、/api/feed/:id | GET |
| 评论 | /api/shops/:id/comments | GET / POST |
| 收藏 | /api/favorites、/api/favorites/:shopId | GET / POST / DELETE |
| 用户 | /api/user/captcha、/api/user/register、/api/user/login、/api/user/profile | GET / POST |
| AI | /api/ai/route、/api/routes、/api/routes/:id | POST / GET |
| 后台 | /api/admin/login、/api/admin/stat/overview | POST / GET |
| 后台实体 | /api/admin/shops、dishes、categories、users、comments | GET / POST / PUT / DELETE |

所有接口统一响应格式：`{ "code": 0, "msg": "ok", "data": {...} }`；后台接口需在请求头携带 `Authorization: Bearer <token>`，未登录返回 401。

## 页面相似度说明

首页（index.html）高精度还原大众点评 PC 端首页（参考站点 https://m.dianping.com/）：顶栏 logo 与"发现好去处"、城市选择、分类九宫格、帖子 feed 卡片结构均按参考截图还原；参考截图见 `docs/reference/`。其余页面按项目自有风格实现。

## 提交物与文档

| 提交物 | 文件位置 |
| --- | --- |
| 提示词记录 | `qiyingyi_prompt.md`（每轮含时间、模型、提示词全文与处理说明） |
| 接口文档 | `backend/qi_interface.md`（含请求参数与响应示例） |
| 数据库文档 | `backend/qi_database.md`（按执行顺序的建表 SQL + 每表测试数据） |
| 数据库导出 | `24001010829-齐英伊.sql`（含 7 张表结构与全部测试数据，可直接重建） |
| 项目报告 | `24001010829-齐英伊-三级项目报告.docx` / `.pdf`（本地生成，按报告模板） |
| 报告截图素材 | `docs/report/images/`（页面截图与佐证材料，图下附截图方法说明） |

