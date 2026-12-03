<!--
姓名：齐英伊 | 学号：24001010829
时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 提示词记录

## 2026-11-30 15:54:33 | 大模型：DeepSeek-V4.1-Flash

```text
在当前项目根目录创建 AGENTS.md，写入以下规则。

## 项目结构与技术栈
- 前端：frontend/ 目录
  - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接（supabase和eecharts可以用）
  - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
    fonts/ 存放 iconfont 图标文件（如果有）
- 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，
  所有接口以 /api/ 为前缀，端口固定为 9829，
  并以 express.static 托管 frontend/ 目录
  后端支持所有跨域访问。
- 后端依赖安装：优先 cnpm i 包名；失败或超时则使用 npm i 包名
- 数据库： MySQL （用户名root、密码：你也给我设置成root）
- 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、
  DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；
  .env 同时加入 .gitignore
- 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据

## 命名与注释
- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）
  一律以 qi_ 开头
- 每个文件头部包含注释块：
  姓名：齐英伊 | 学号：24001010829|
  时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}

## 记录文件（一律追加写入，禁止覆盖已有内容）
- qiyingyi_prompt.md（项目根目录）：每次向 AI 发出开发指令后，
  追加记录：时间 | 提示词全文 | 大模型名称
- backend/qi_interface.md：每次创建或修改接口后，追加：
  接口路径 | HTTP 方法 | 请求参数（含示例）|
  响应格式（含 JSON 示例）| 修改时间
- backend/qi_database.md：每次建表、改表或插入数据后，
  按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），
  要求仅凭此文件即可在新机器上完整重建数据库
- 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，
  code=0 表示成功，非 0 表示失败
## 前端约定
- 服务器返回的数据和错误信息输出到浏览器控制台（console.log /
  console.error）；
- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；
  文件名包含 detail 的页面除外
```

---

## 2026-11-30 15:57:00 | 大模型：DeepSeek-V4.1-Flash

```text
请初始化本项目：
1、git init + .gitignore（排除 node_modules、.env）+ 首次提交
2、按 AGENTS.md 规则创建前后端目录骨架、安装依赖。
3、创建前端首页index.html，包括姓名齐英伊、学号24001010829、项目名称、项目类别（自选、模仿），所有完成的html页面的超链接。有canvas背景动画。主体是页面链接导航。页面美观。
4、创建readme.md，在根目录下，包括学号、姓名。
```

---

## 2026-11-30 16:15:23 | 大模型：DeepSeek-V4.1-Flash

```text
（用户上传截图：浏览器访问 http://localhost:9829/index.html 提示“无法访问此网站”，错误代码 ERR_CONNECTION_REFUSED，要求解决）
```

---

## 2026-11-30 16:18:25 | 大模型：DeepSeek-V4.1-Flash

```text
创建运行项目的 bat 文件，在根目录下，运行后跳转到前端首页，注意字符集。
```

---

## 2026-11-30 16:32:28 | 大模型：DeepSeek-V4.1-Flash

```text
创建 database.html 页面，输入用户名，密码，链接数据库，数据库使用 mysql，成功和错误都有提示，默认用户名 root，密码 root。
```

---

## 2026-11-30 16:46:11 | 大模型：DeepSeek-V4.1-Flash

```text
安装mcp和链接数据库
```

---

## 2026-12-03 18:35:12 | 大模型：DeepSeek-V4.1-Flash

```text
/spec 完成项目的规划，项目是pc端，项目名称 食刻——PC端城市美食探索与AI探店路线规划平台。管理端首页地址加在我的页面中。我模仿的网站是 https://www.dianping.com/
```

---

## 2026-12-03 18:35:12 | 大模型：DeepSeek-V4.1-Flash

```text
继续写
```

---
