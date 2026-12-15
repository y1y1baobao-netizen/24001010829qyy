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

## 2026-12-04 18:35:01 | 大模型：Kimi-K3.1-Pro

```text
`c:\Users\Lenovo\高级网页设计\24001010829-齐英伊/D:\Desktop\font_5258854_9kl5d15l1oa`用这些图标完全复制大众点评的首页，一点不一样的都不能有，必须和他完全一模一样
```

---

---
2026-12-04 | 大模型：Kimi-K3.1-Pro
提示词：根据这个内容做，相关跳转部分都改成对应的，不能只跳转到美食，笔记跳转的店铺也要是对应的，全部店铺也要更新一下。模仿大众点评的页面比例要适应屏幕，现在太小了

---
2026-12-04 | 大模型：Kimi-K3.1-Pro
提示词：把所有图片和文字内容都给我对应上，现在模仿大众点评的那个网页做的太大了，再稍微小一点

---
2026-12-07 | 大模型：DeepSeek-V4.1-Flash
提示词：导航栏一直在上面，大众点评页面上面也要有导航栏


## 2026-12-07 | 大模型：DeepSeek-V4.1-Flash

```text
图1地址改成可选的；图2下面的小字改成图3；图4点进去的店铺改成图5点进去是帖子，参考网站 https://m.dianping.com/

（三张截图说明：图1是顶栏"上海"链接 → 城市下拉；图2是 feed 卡底部"分类★评分人均" → 图3 作者头像·昵称·♥点赞；图4是店铺卡 → 图5 帖子详情页）
```


## 2026-12-07（二次） | 大模型：DeepSeek-V4.1-Flash

```text
其他页面除了美食也要有啊，比如AI探店不能只有美食，其他页面也同理
```

## 2026-12-10 | 大模型：DeepSeek-V4.1-Flash

```text
把图2改成图1，我已添加在iconfont图标。把图3改成图4，就是边界稍微明显一点
```
## 2026-12-10（二次） | 大模型：DeepSeek-V4.1-Flash

```text
那你把背景改成白色，现在还是不明显
```
## 2026-12-10（三次） | 大模型：DeepSeek-V4.1-Flash

```text
背景白色的，卡片是浅灰色的，按照这个样子改，别的不变
```
## 2026-12-10（四次） | 大模型：DeepSeek-V4.1-Flash

```text
不对，你按照图1的有样式改
```
## 2026-12-10（五次） | 大模型：DeepSeek-V4.1-Flash

```text
把图1发现好去处四个字改成图2的样式
```
## 2026-12-10（六次） | 大模型：DeepSeek-V4.1-Flash

```text
不对，字体颜色不用变，处和评对齐，发和大众点评图标左侧对齐，其他子均匀分布
```
## 2026-12-10（七次） | 大模型：DeepSeek-V4.1-Flash

```text
对照项目指导书看我还少什么内容，直接给我添加，特别是评分标准，做出来的东西严格按照评分标准对照，必须达到满分的效果，每一条评分标准都要满足
```
## 2026-12-10（八次） | 大模型：DeepSeek-V4.1-Flash

```text
告诉我17怎么做
```
## 2026-12-10（九次） | 大模型：DeepSeek-V4.1-Flash

```text
你确定现在17符合要求吗

（处理：按指导书"项目发布"评分项逐条核对；首条提交信息由"初始化项目：创建前后端骨架、首页导航与说明文档"改写为 "chore: 初始化项目骨架与说明文档"，使 12 条提交全部符合 Conventional Commits；README 补充公开仓库地址与提交规范说明）
```
## 2026-12-10（十次） | 大模型：DeepSeek-V4.1-Flash

```text
再给我添加点扩展功能吧

（处理：对应指导书"扩展技术与效果"评分项，新增三项扩展——
1. 城市美食地图 map.html：Canvas 2D 自绘 28 家店铺散点，按 x/y 坐标映射、分类着色、评分决定半径，含入场动画、悬浮提示、点击跳详情，左侧分类/价位/评分筛选与右侧卡片列表双向联动；
2. PWA 离线缓存：manifest.json + sw.js，静态资源采用 stale-while-revalidate 策略，断网可打开已访问页面；
3. AI 路线语音播报：ai-route.html 增加"语音朗读"按钮，用 Web Speech API 合成中文解说。）
```
## 2026-12-10（十一次） | 大模型：DeepSeek-V4.1-Flash

```text
把图1这部分删掉，图2这个不管怎么筛选都没有具体店铺啊，

（处理：
1. 首页 index.html 删除顶部轮播海报整块，qi_index.js 移除 QI_BANNER_LIST 与 qiInitBanner()，qi_index.css 清理已失效的 banner 样式与 qiBannerDotPulse 关键帧；
2. 修复 map.html 筛选后仍显示空态遮罩的问题：.qi-map-empty 的 display:flex 覆盖了 hidden 属性，补充 .qi-map-empty[hidden]{display:none}；同时放大散点圆点与光晕，提升可读性；
3. 用无头 Edge 与 CDP 实测：首页 banner 已消失、feed 10 条正常，地图选“丽人/美发”后统计“共 2 家”、列表 2 张卡片、遮罩隐藏；
4. 按报告模板生成《24001010829-齐英伊-三级项目报告.docx》：封面 + 一、项目需求和实现（信息表）+ 二、页面截图与说明（22 组截图，每图下附小字截图方法）+ 三、AI 使用说明与项目总结，共 26 页。）
```
## 2026-12-13（十二次） | 大模型：DeepSeek-V4.1-Flash

```text
网页再丰富移动，首页不要动
（澄清后确认：丰富列表/详情/搜索页的交互效果，首页 index.html 不修改）

（处理：
1. 后端 GET /api/shops 新增 kw 关键词参数（名称/简介/标签 LIKE 匹配，可与分类、口味、排序叠加），已同步 backend/qi_interface.md；
2. 店铺列表页：关键词搜索框（350ms 防抖 + 回车即搜 + 清除）、关键词高亮、URL 同步 kw、网格/列表视图切换（localStorage 记忆）、卡片“快速查看”预览弹层（ESC/点遮罩关闭、锁定滚动）、400px 后出现回到顶部；
3. 店铺详情页：吸顶 Tab（概览/菜品/评价，滚动同步高亮）、封面与菜品图灯箱放大（ESC/遮罩关闭）、收藏按钮心跳动画；
4. 搜索页：热门搜索标签、搜索历史（localStorage 去重最多 8 条 + 清空）、结果计数与标题关键词高亮；
5. 无头 Edge 截图 + CDP 实测三页交互正常，控制台无报错。）
```
## 2026-12-13（十三次） | 大模型：DeepSeek-V4.1-Flash

```text
现在完全符合评分标准满分的要求吗

（处理：对照《高级网页设计I 三级项目实验指导书》表 5 的 20 个评分项逐条自查，补齐缺口——
1. 评分项 15：qi_route_plan 原仅 2 条测试数据，补充到 9 条（基于真实店铺与路线结构），SQL 已追加到 qi_database.md；
2. 附录 B：新增数据库导出文件 24001010829-齐英伊.sql（7 张表建表语句 + 全部测试数据，可直接重建）；
3. 评分项 8 / 9：报告新增「2.3 交互效果与动画清单」表格（用途、触发方式、时长与缓动），共 8 个 JS 效果 + 4 处动画；
4. 评分项 14：报告新增「3.3 LLM 调用说明」（调用目的、实现方式、实现效果）；
5. 评分项 19：报告 3.2 补充「创新点与实用价值」段落；
6. 附录 B：导出报告 PDF 版本（24001010829-齐英伊-三级项目报告.pdf，28 页），.gitignore 排除 pdf 避免仓库臃肿；
7. 剩余未完成：演示视频 MP4 需本人出镜/语音录制，无法由 AI 代做。）
```
## 2026-12-13（十四次） | 大模型：DeepSeek-V4.1-Flash

```text
重写，报告模板不要变，字体也别瞎变，还是需要截图的地方你截好并告诉我怎么截

（处理：改为“在模板上原位填写”而非另生成新文档——
1. 把 高级网页设计I 三级项目报告2026.doc 转为 docx 作为母版，用 python-docx 只在原有段落/表格里填内容，标题、正文、字体、字号、页边距全部沿用模板（封面《高级网页设计I》华文楷体16pt、一级标题 Heading 1、正文宋体）；
2. 封面表填 学号 24001010829 / 姓名 齐英伊；一、项目需求和实现 的 14 行信息表逐行填写（JS 效果 8 个含用途与触发、动画 4 处含时长与缓动、接口 25 个、后台实体 5 个、扩展 3 项、起止时间）；
3. 2.1.1～2.1.6、2.2.1～2.2.7 的 15 个占位段落原位替换为截图（按版心宽度 5.75 英寸等比缩放，超页面高度自动收缩），每张图下新增小字说明“怎么截的图”（9pt 灰色斜体，不改变模板其它字体）；
4. 三、AI 使用说明与项目总结 补写 AI 使用说明 4 条、项目总结（完成情况/技术难点/LLM 调用/创新点与实用价值/不足与改进）；
5. 同步把 17 目录树、19 数据库（qi_route_plan 9 条）、20 接口测试（kw=火锅）、21 git 提交记录（25 条）、22 GitHub、23 AI 使用过程 等截图重新生成后再插入；导出 PDF 共 19 页。）
```
## 2026-12-13（十五次） | 大模型：DeepSeek-V4.1-Flash

```text
你确定内容/详情页是截这个吗

（处理：核实后确认 2.1.3 原先把店铺详情切成两段，第二段只剩“用户评价 + 页脚”的碎片，容易被误认为截错页。
1. 新增裁剪脚本，以深色页脚为锚点裁掉详情页截图下方多余空白，生成 03-shop-detail-full.png（1440x2155）、04-dish-detail-full.png（1440x1329）、10-post-detail-full.png（1440x1191）；
2. 2.1.3 改为「店铺详情 / 菜品详情 / 帖子详情」各一张完整整页截图，不再切段：店铺详情 5.6 英寸宽单独占一页，菜品详情与帖子详情 4.7 英寸宽同页排列；
3. 图下说明改为“每页一张完整截图（不切段）”，并重新导出 PDF（20 页）。）
```
## 2026-12-13（十六次） | 大模型：DeepSeek-V4.1-Flash

```text
项目目录结构截图在vscode里截，直接给我图片就行不用改报告

（处理：用 Windows API 把 VSCode 窗口置前并最大化，在资源管理器里展开 backend（controllers / middleware / models / node_modules / routes / scripts / services / sql / utils / .env / app.js / db.js / package.json / qi_database.md / qi_interface.md）、docs、frontend/admin 等层级后截屏，裁出侧栏区域并按 2.6 倍放大，输出 docs/report/images/17-project-tree-vscode.png（561×2022）；报告文件未做任何改动。）
```
## 2026-12-13（十七次） | 大模型：DeepSeek-V4.1-Flash

```text
你把有用的都展示出来

（处理：VSCode 资源管理器一屏放不下完整目录树，改为输出两张实拍图：
1. 17-project-tree-vscode.png——backend 展开（controllers、middleware、models、node_modules、routes、scripts、services、sql、utils、.env、app.js、db.js、package.json、qi_database.md、qi_interface.md）+ docs + frontend/admin 8 个页面 + css/fonts/images/js/libs；
2. 17-project-tree-vscode-2.png——.trae、docs、frontend 全部子目录与 admin 8 页、根目录 about.html～register.html 等页面文件。
两张均为 VSCode 窗口实拍后裁剪放大，报告文件未改动。
```
---

## 第十一次记录

- 时间：2026-12-14
- 大模型：DeepSeek-V4.1-Flash
- 提示词：
> 再给我添加拓展功能，评分标准里的都不算，现在拓展功能还是太少了
- 说明：新增三项扩展功能——① 口味画像与个性化推荐（后端 /api/recommend/taste 与 /api/recommend/personal，五维雷达 + 加权打分 + 推荐理由，Canvas 2D 自绘并带绘制动画）；② 离线收藏队列（IndexedDB 缓存断网收藏操作，online 事件自动逐条同步并提示）；③ 全局命令面板（Ctrl / ⌘ + K 唤起，检索页面与全部店铺，支持 ↑↓ 选择、Enter 打开、Esc 关闭）。
---

## 第十二次记录

- 时间：2026-12-15
- 大模型：DeepSeek-V4.1-Flash
- 提示词：
> 改了吧，但是不可以给我改首页，一点都不可以！！！这是我的模仿功能，拓展功能再加点吧，不要再给我新建页面了，报告里的截图或者其他部分也给我同步修改一下
- 说明：① 首页完全未改动；② 验证码改为服务端生成与校验（新增 GET /api/user/captcha，登录/注册携带 captchaToken + captchaCode，一次性、5 分钟过期）；③ 在店铺列表页新增三项扩展——搜索联想下拉（防抖查询 /shops?kw=，支持 ↑↓ 与 Esc）、多店对比（最多 3 家，底部对比条 + 对比表格弹层）、人均 × 评分 ECharts 散点图（点击圆点打开快捷预览）；④ Service Worker 升级 qi-shike-static-v3 并补齐 14 页与全部脚本样式预缓存；⑤ 修正 database.html 与 login/search/shop-list 的文件头注释位置。
