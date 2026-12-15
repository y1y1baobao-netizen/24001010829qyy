<!--
姓名：齐英伊 | 学号：24001010829
时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 接口记录（qi_interface.md）

## POST /api/db/connect

- 接口路径：`/api/db/connect`
- HTTP 方法：POST
- 请求参数（JSON Body）：

```json
{
  "user": "root",
  "password": "root"
}
```

- 响应格式（成功）：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": {
    "host": "localhost",
    "user": "root",
    "version": "8.0.36",
    "cost": 12
  }
}
```

- 响应格式（失败：用户名或密码错误、MySQL 未启动、主机无法解析等）：

```json
{
  "code": 1,
  "msg": "数据库连接失败：用户名或密码错误",
  "data": null
}
```

- 修改时间：2026-11-30 16:19:00

## 2026-12-03 新增前台、后台与 AI 接口

统一响应：`{ "code": 0, "msg": "ok", "data": {...} }`，code=0 成功，非 0 失败；鉴权接口需请求头 `Authorization: Bearer <token>`。

## GET /api/categories

- 接口路径：`/api/categories`
- HTTP 方法：GET
- 请求参数：无
- 响应格式：

```json
{"code":0,"msg":"ok","data":[{"id":1,"name":"火锅","sort":1,"status":1}]}
```

- 修改时间：2026-12-03 17:00:00

## GET /api/shops

- 接口路径：`/api/shops`
- HTTP 方法：GET
- 请求参数（Query）：

```text
page=1&size=8&categoryId=1&taste=火锅&sort=rating
```

- 响应格式：

```json
{"code":0,"msg":"ok","data":{"total":10,"page":1,"size":8,"list":[{"id":1,"category_id":1,"category_name":"火锅","name":"蜀九香老火锅","summary":"手工牛油锅底","cover":"images/shop-1.jpg","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"open_time":"10:00:00","close_time":"23:00:00","avg_cost":128,"rating":4.8,"tags":"火锅,川菜,麻辣","stay_minutes":90,"status":1}]}}
```

- 修改时间：2026-12-03 17:00:00

## GET /api/shops/search

- 接口路径：`/api/shops/search`
- HTTP 方法：GET
- 请求参数（Query）：

```text
kw=火锅&page=1&size=8
```

- 响应格式：同 GET /api/shops（data:{total,page,size,list}）
- 修改时间：2026-12-03 17:00:00

## GET /api/shops/:id

- 接口路径：`/api/shops/1`
- HTTP 方法：GET
- 请求参数：无
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"shop":{"id":1,"name":"蜀九香老火锅","category_name":"火锅","rating":4.8},"dishes":[{"id":1,"shop_id":1,"name":"牛油麻辣锅底","price":58.00,"is_recommend":1,"status":1}],"comments":[{"id":21,"shop_id":1,"user_id":8,"content":"第二次来了，锅底依然稳定，虾滑必点。","rating":4.8,"username":"sweet_liu","avatar":"images/avatar-8.jpg","created_at":"2026-12-03 10:00:00"}],"related":[{"id":9,"name":"山城老灶火锅"}]}}
```

- 失败：id 非法或不存在返回 `{"code":404,"msg":"店铺不存在","data":null}`
- 修改时间：2026-12-03 17:00:00

## GET /api/dishes/:id

- 接口路径：`/api/dishes/1`
- HTTP 方法：GET
- 请求参数：无
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"dish":{"id":1,"shop_id":1,"name":"牛油麻辣锅底","price":58.00,"description":"纯牛油手工炒制","is_recommend":1,"status":1},"shop":{"id":1,"name":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","rating":4.8}}}
```

- 修改时间：2026-12-03 17:00:00

## GET /api/shops/:id/comments

- 接口路径：`/api/shops/1/comments`
- HTTP 方法：GET
- 请求参数（Query）：`page=1&size=10`
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"total":3,"list":[{"id":21,"shop_id":1,"user_id":8,"content":"第二次来了，锅底依然稳定，虾滑必点。","rating":4.8,"status":1,"created_at":"2026-12-03 10:00:00","username":"sweet_liu","avatar":"images/avatar-8.jpg"}]}}
```

- 修改时间：2026-12-03 17:00:00

## POST /api/user/register

- 接口路径：`/api/user/register`
- HTTP 方法：POST
- 请求参数（JSON Body）：

```json
{"username":"test_user01","email":"test01@shike.com","password":"123456"}
```

- 响应格式：

```json
{"code":0,"msg":"注册成功","data":{"token":"eyJhbGciOiJIUzI1NiIs...","user":{"id":11,"username":"test_user01","email":"test01@shike.com","role":"user","avatar":""}}}
```

- 失败：用户名重复 `code:1001`；用户名需 4~20 位字母数字下划线，密码不少于 6 位
- 修改时间：2026-12-03 17:00:00

## POST /api/user/login

- 接口路径：`/api/user/login`
- HTTP 方法：POST
- 请求参数（JSON Body）：

```json
{"username":"foodie_lin","password":"123456"}
```

- 响应格式：

```json
{"code":0,"msg":"登录成功","data":{"token":"eyJhbGciOiJIUzI1NiIs...","user":{"id":2,"username":"foodie_lin","email":"foodie_lin@shike.com","role":"user","avatar":"images/avatar-2.jpg"}}}
```

- 失败：`{"code":1002,"msg":"用户名或密码错误","data":null}`
- 修改时间：2026-12-03 17:00:00

## GET /api/user/profile

- 接口路径：`/api/user/profile`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"user":{"id":2,"username":"foodie_lin","email":"foodie_lin@shike.com","role":"user","avatar":"images/avatar-2.jpg","created_at":"2026-11-07 10:00:00"},"stats":{"favorites":3,"comments":3,"routes":2}}}
```

- 失败：未登录 `{"code":401,"msg":"未登录","data":null}`
- 修改时间：2026-12-03 17:00:00

## GET /api/favorites

- 接口路径：`/api/favorites`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"ok","data":[{"id":1,"shop_id":1,"created_at":"2026-11-13 10:00:00","shop":{"id":1,"category_id":1,"category_name":"火锅","name":"蜀九香老火锅","summary":"手工牛油锅底","cover":"images/shop-1.jpg","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"open_time":"10:00:00","close_time":"23:00:00","avg_cost":128,"rating":4.8,"tags":"火锅,川菜,麻辣","stay_minutes":90,"status":1}}]}
```

- 修改时间：2026-12-03 17:00:00

## POST /api/favorites

- 接口路径：`/api/favorites`
- HTTP 方法：POST
- 请求参数（JSON Body）：`{"shopId":2}`
- 响应格式：

```json
{"code":0,"msg":"收藏成功","data":{"id":16,"shop_id":2,"created_at":"2026-12-03 17:00:00"}}
```

- 失败：已收藏 `{"code":1003,"msg":"已收藏该店铺","data":null}`
- 修改时间：2026-12-03 17:00:00

## DELETE /api/favorites/:shopId

- 接口路径：`/api/favorites/2`
- HTTP 方法：DELETE
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"已取消收藏","data":{"shop_id":2}}
```

- 失败：未收藏 `{"code":404,"msg":"尚未收藏该店铺","data":null}`
- 修改时间：2026-12-03 17:00:00

## POST /api/shops/:id/comments

- 接口路径：`/api/shops/2/comments`
- HTTP 方法：POST
- 请求参数（JSON Body）：

```json
{"content":"这家店的味道很不错，值得再来。","rating":5}
```

- 响应格式：

```json
{"code":0,"msg":"评论成功","data":{"id":25,"shop_id":2,"user_id":11,"content":"这家店的味道很不错，值得再来。","rating":5.0,"status":1,"created_at":"2026-12-03 17:00:00","username":"test_user01","avatar":""}}
```

- 失败：内容需 2~200 字、评分需 1~5
- 修改时间：2026-12-03 17:00:00

## DELETE /api/comments/:id

- 接口路径：`/api/comments/25`
- HTTP 方法：DELETE
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"删除成功","data":{"id":25}}
```

- 失败：非本人且非管理员 `{"code":403,"msg":"只能删除自己的评论","data":null}`
- 修改时间：2026-12-03 17:00:00

## POST /api/admin/login

- 接口路径：`/api/admin/login`
- HTTP 方法：POST
- 请求参数（JSON Body）：

```json
{"username":"admin","password":"admin123"}
```

- 响应格式：

```json
{"code":0,"msg":"登录成功","data":{"token":"eyJhbGciOiJIUzI1NiIs...","user":{"id":1,"username":"admin","email":"admin@shike.com","role":"admin","avatar":"images/avatar-1.jpg"}}}
```

- 失败：非管理员 `code:403`；密码错误 `code:1002`
- 修改时间：2026-12-03 17:00:00

## GET /api/admin/stat/overview

- 接口路径：`/api/admin/stat/overview`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <admin token>`
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"totals":{"shops":10,"dishes":24,"users":10,"comments":24},"categoryDistribution":[{"name":"火锅","value":2},{"name":"川菜","value":2}],"last7DaysComments":[{"date":"11-27","count":0},{"date":"11-28","count":3},{"date":"11-29","count":3},{"date":"11-30","count":3},{"date":"12-01","count":4},{"date":"12-02","count":4},{"date":"12-03","count":7}],"topShops":[{"name":"蜀九香老火锅","rating":4.8,"commentCount":3}]}}
```

- 失败：未登录 `code:401`；非管理员 `code:403`
- 修改时间：2026-12-03 17:00:00

## /api/admin/shops（后台店铺管理）

- GET `/api/admin/shops?page=1&size=10&kw=火锅&categoryId=1`：返回 `{"code":0,"msg":"ok","data":{"total":2,"page":1,"size":10,"list":[{"id":1,"name":"蜀九香老火锅","category_name":"火锅","avg_cost":128,"rating":4.8,"status":1}]}}`
- POST `/api/admin/shops`，请求：

```json
{"category_id":3,"name":"测试咖啡小店","summary":"临时测试店铺","cover":"images/shop-11.jpg","content":"详情","address":"测试路 1 号","x":50,"y":50,"open_time":"10:00","close_time":"21:00","avg_cost":50,"rating":4.5,"tags":"咖啡,测试","stay_minutes":60,"status":1}
```

  响应：`{"code":0,"msg":"新增成功","data":{"id":11,"name":"测试咖啡小店","category_id":3,"rating":4.5}}`
- PUT `/api/admin/shops/:id`：请求示例 `{"name":"测试咖啡小店改","avg_cost":55}`，响应 `{"code":0,"msg":"修改成功","data":{"id":11,"name":"测试咖啡小店改","avg_cost":55}}`
- DELETE `/api/admin/shops/:id`：响应 `{"code":0,"msg":"删除成功","data":{"id":11}}`
- 失败：未登录 `code:401`；非管理员 `code:403`；必填校验失败 `code:1`
- 修改时间：2026-12-03 17:00:00

## /api/admin/dishes（后台菜品管理）

- GET `/api/admin/dishes?page=1&size=10&kw=锅底`：返回 `{"code":0,"msg":"ok","data":{"total":2,"page":1,"size":10,"list":[{"id":1,"shop_id":1,"shop_name":"蜀九香老火锅","name":"牛油麻辣锅底","price":58.00,"is_recommend":1,"status":1}]}}`
- POST `/api/admin/dishes`，请求：

```json
{"shop_id":1,"name":"测试菜品","price":19.9,"image":"images/dish-25.jpg","description":"临时测试","is_recommend":0,"status":1}
```

  响应：`{"code":0,"msg":"新增成功","data":{"id":25,"shop_id":1,"name":"测试菜品","price":19.9}}`
- PUT `/api/admin/dishes/:id`：请求示例 `{"price":21.5,"is_recommend":1}`，响应 `{"code":0,"msg":"修改成功","data":{"id":25,"price":21.5,"is_recommend":1}}`
- DELETE `/api/admin/dishes/:id`：响应 `{"code":0,"msg":"删除成功","data":{"id":25}}`
- 修改时间：2026-12-03 17:00:00

## /api/admin/categories（后台分类管理）

- GET `/api/admin/categories?page=1&size=10&kw=火锅`：返回 `{"code":0,"msg":"ok","data":{"total":1,"page":1,"size":10,"list":[{"id":1,"name":"火锅","sort":1,"status":1,"shopCount":2}]}}`
- POST `/api/admin/categories`，请求 `{"name":"测试品类","sort":99,"status":1}`，响应 `{"code":0,"msg":"新增成功","data":{"id":9,"name":"测试品类","sort":99,"status":1}}`
- PUT `/api/admin/categories/:id`：请求 `{"name":"测试品类改","sort":98}`，响应 `{"code":0,"msg":"修改成功","data":{"id":9,"name":"测试品类改","sort":98}}`
- DELETE `/api/admin/categories/:id`：响应 `{"code":0,"msg":"删除成功","data":{"id":9}}`；有店铺时 `{"code":2001,"msg":"该品类下仍有店铺，禁止删除","data":null}`
- 修改时间：2026-12-03 17:00:00

## /api/admin/users（后台用户管理）

- GET `/api/admin/users?page=1&size=10&kw=foodie`：返回 `{"code":0,"msg":"ok","data":{"total":1,"page":1,"size":10,"list":[{"id":2,"username":"foodie_lin","email":"foodie_lin@shike.com","role":"user","avatar":"images/avatar-2.jpg","status":1,"created_at":"2026-11-07 10:00:00"}]}}`（不返回 password_hash）
- PUT `/api/admin/users/:id`：仅允许 role/status/email，请求示例 `{"email":"new@shike.com","status":1}`，响应 `{"code":0,"msg":"修改成功","data":{"id":11,"username":"test_user01","email":"new@shike.com","role":"user","status":1}}`
- DELETE `/api/admin/users/:id`：响应 `{"code":0,"msg":"删除成功","data":{"id":11}}`；删除管理员 `{"code":2002,"msg":"不能删除管理员账号","data":null}`
- 修改时间：2026-12-03 17:00:00

## /api/admin/comments（后台评论管理）

- GET `/api/admin/comments?page=1&size=10&kw=火锅`：返回 `{"code":0,"msg":"ok","data":{"total":5,"page":1,"size":10,"list":[{"id":2,"shop_id":1,"user_id":6,"content":"成都人认证的麻辣锅底","rating":4.7,"status":1,"created_at":"2026-11-28 10:00:00","username":"chuanwei_zhang","avatar":"images/avatar-6.jpg","shop_name":"蜀九香老火锅"}]}}`
- PUT `/api/admin/comments/:id`：请求 `{"status":0}`（1 正常 0 隐藏），响应 `{"code":0,"msg":"修改成功","data":{"id":24,"status":0}}`
- DELETE `/api/admin/comments/:id`：响应 `{"code":0,"msg":"删除成功","data":{"id":24}}`
- 修改时间：2026-12-03 17:00:00

## POST /api/ai/route

- 接口路径：`/api/ai/route`
- HTTP 方法：POST
- 请求参数（JSON Body，需登录）：

```json
{"startX":50,"startY":50,"totalMinutes":300,"budget":300,"tasteTags":["火锅"],"startTime":"11:00"}
```

- 响应格式：

```json
{"code":0,"msg":"ok","data":{"route":{"totalDistance":6.5,"totalCost":246,"totalMinutesUsed":207,"stops":[{"order":1,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"11:08","leaveTime":"12:38","stayMinutes":90,"cost":128,"rating":4.8,"reason":"距起点 1.8 公里，评分 4.8，符合火锅偏好，人均 128 元，营业至 23:00"}]},"aiAdvice":"为你规划了 2 站路线：蜀九香老火锅 → 山城老灶火锅……","cached":false,"fallback":true,"planId":12}}
```

- 说明：24 小时内同用户同参数命中缓存返回 cached:true；大模型失败时 fallback:true 并使用模板建议；totalMinutes 需 60~720，budget 需 20~2000；同一用户每分钟最多 6 次，超限 `{"code":429,"msg":"操作过于频繁，请稍后再试","data":null}`
- 修改时间：2026-12-03 17:00:00

## GET /api/routes

- 接口路径：`/api/routes`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"ok","data":[{"id":12,"total_minutes":300,"budget":300,"taste_tags":"火锅","route":{"totalDistance":6.5,"totalCost":246,"totalMinutesUsed":207,"stops":[{"order":1,"shopId":1,"shopName":"蜀九香老火锅","arriveTime":"11:08","leaveTime":"12:38"}]},"ai_advice":"为你规划了 2 站路线……","created_at":"2026-12-03 17:00:00"}]}
```

- 修改时间：2026-12-03 17:00:00

## GET /api/routes/:id

- 接口路径：`/api/routes/12`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <token>`
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"id":12,"start_x":50,"start_y":50,"total_minutes":300,"budget":300,"taste_tags":"火锅","route":{"totalDistance":6.5,"totalCost":246,"totalMinutesUsed":207,"stops":[]},"ai_advice":"为你规划了 2 站路线……","created_at":"2026-12-03 17:00:00"}}
```

- 失败：非本人或不存在 `{"code":404,"msg":"路线不存在","data":null}`
- 修改时间：2026-12-03 17:00:00

## GET /api/user/comments

- 接口路径：`/api/user/comments?page=1&size=10`
- HTTP 方法：GET
- 请求参数：Header `Authorization: Bearer <token>`；query：page（默认 1）、size（默认 10）
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"total":12,"page":1,"size":10,"list":[{"id":18,"shop_id":3,"content":"环境很舒服，咖啡香浓","rating":4.8,"status":1,"created_at":"2026-12-02 15:20:00","shop_name":"老街咖啡馆","shop_cover":"images/shop-3.jpg"}]}}
```

- 说明：个人中心“我的评论”分页列表，需登录
- 修改时间：2026-12-03 18:00:00

## GET /api/feed

- 接口路径：`/api/feed`
- HTTP 方法：GET
- 请求参数（query）：`size`（可选，默认 10，返回帖子条数）
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"total":20,"list":[{"id":5,"content":"寿星看这里 大连5家自助免单汇总...","rating":4.2,"like_count":215,"created_at":"2026-12-07T07:56:29.000Z","user_id":5,"username":"mao_duoduo","avatar":"images/avatar-5.jpg","shop_id":23,"shop_name":"美团外卖·品质工作餐","shop_cover":"images/cat-takeout1.jpg","category_id":7,"category_name":"美团外卖","avg_cost":28,"shop_rating":4.2}]}}
```

## GET /api/feed/:id

- 接口路径：`/api/feed/:id`
- HTTP 方法：GET
- 请求参数（path）：`id` 帖子 ID（整型）
- 响应格式：

```json
{"code":0,"msg":"ok","data":{"id":1,"content":"大连仙品！！！！...","rating":5,"like_count":102,"created_at":"2026-12-07T06:03:29.000Z","shop_id":1,"user_id":1,"username":"admin","avatar":"images/avatar-1.jpg","shop_name":"蜀九香老火锅","shop_cover":"images/shop-1.jpg","address":"成都市武侯区玉林西路 36 号","avg_cost":128,"shop_rating":4.8,"category_name":"美食"}}
```


## POST /api/ai/route（改造：支持 10 大分类混合规划）

- 接口路径：`/api/ai/route`
- HTTP 方法：POST
- 请求体：`{ startX, startY, totalMinutes, budget, startTime, tasteTags: string[] }`
- tasteTags 支持十一大类（美食/景点/酒店/休闲/电影/丽人/外卖/KTV/健身/足疗）+ 美食细项（火锅/川菜/咖啡/甜品/日料/烧烤/面食/粤菜等）
- tasteTags 匹配逻辑：先按 shop.tags 精确匹配，再按 category_name 包含兜底（如 "电影" 匹配 "猫眼电影"）
- 不选 tasteTags 时全部店铺（30 家）进入候选池，可跨类型混合规划
- 店铺数据 LEFT JOIN qi_category 获取 category_name（原 qiRouteActiveShops 仅查 qi_shop）

## 影响文件清单（2026-12-07 改造）

| 文件 | 改动 |
|------|------|
| backend/models/qi_route_model.js | qiRouteActiveShops 加 LEFT JOIN 返回 category_name |
| backend/services/qi_route_service.js | qiTasteMatch 加 category_name 兜底；主函数 fallback 查询也 LEFT JOIN |
| backend/services/qi_llm_service.js | system prompt 从"美食探店路线讲解助手"改为通用"城市探店行程讲解助手" |
| frontend/ai-route.html | 口味 chip 从 8 个美食扩为"十一大类 + 美食细项"共 ~22 个 |
| frontend/js/qi_ai_route.js | qiBindTastes 从单 host 改为批量绑定所有 .qi-ai-chips |
| frontend/css/qi_ai_route.css | 新增 .qi-ai-chip-group-title 样式 |

---

### 修改：GET /api/shops（新增 kw 关键词参数）

- 接口路径：`/api/shops`
- HTTP 方法：GET
- 修改时间：2026-12-13
- 请求参数（新增 `kw`，可与分类/口味/排序叠加）：

```text
GET /api/shops?page=1&size=8&categoryId=1&taste=火锅&sort=rating&kw=火锅
```

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| kw | 否 | 关键词，匹配店铺名称 / 简介 / 标签（LIKE 模糊匹配） |

- 响应格式（示例，节选）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 2,
    "page": 1,
    "size": 3,
    "list": [
      { "id": 9, "name": "山城老灶火锅", "rating": 4.7, "avg_cost": 118, "tags": "火锅,重庆,牛油" }
    ]
  }
}
```
---

## GET /api/recommend/taste

口味画像：依据当前登录用户的收藏与评价行为，生成五维口味雷达、品类偏好权重与价位习惯。

- 接口路径：`/api/recommend/taste`
- HTTP 方法：`GET`
- 请求头：`Authorization: Bearer <token>`
- 请求参数：无
- 响应格式（示例）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "cold_start": false,
    "radar": [
      { "name": "麻辣重口", "value": 56 },
      { "name": "清淡养生", "value": 46 },
      { "name": "甜品咖啡", "value": 58 },
      { "name": "性价比", "value": 70 },
      { "name": "口碑热度", "value": 94 }
    ],
    "summary": {
      "favorite_count": 3,
      "comment_count": 4,
      "top_category": "美食",
      "top_tags": ["火锅", "川菜", "甜品"],
      "avg_cost": 118,
      "price_band": "100 - 200 元"
    },
    "category_rank": [{ "name": "美食", "weight": 7 }, { "name": "甜品", "weight": 3 }]
  }
}
```

- 修改时间：2026-12-14

## GET /api/recommend/personal

个性化推荐：对全部在架店铺按「标签相似度 40% + 品类偏好 20% + 评分 25% + 价位匹配 15%」加权打分，排除已收藏店铺，返回带理由的推荐列表。

- 接口路径：`/api/recommend/personal`
- HTTP 方法：`GET`
- 请求头：`Authorization: Bearer <token>`
- 请求参数：

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| size | 否 | 返回条数，默认 8，范围 1 - 20 |

- 响应格式（示例，节选）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "cold_start": false,
    "avg_cost": 118,
    "total": 8,
    "list": [
      {
        "id": 3,
        "name": "陈麻婆川菜馆",
        "category_name": "美食",
        "avg_cost": 96,
        "rating": 4.8,
        "score": 95.6,
        "matched_tags": ["川菜", "家常"],
        "reasons": ["口味标签「川菜、家常」与你常吃的一致", "人均 96 元贴近你的 118 元习惯"]
      }
    ]
  }
}
```

- 修改时间：2026-12-14
---

## 接口：GET /api/user/captcha

- 接口路径：/api/user/captcha
- HTTP 方法：GET
- 请求参数：无
- 响应格式（示例）：

```json
{
  "code": 0,
  "msg": "验证码已生成",
  "data": {
    "token": "7859f3938f034c6477f431f00e0b41df",
    "code": "1773"
  }
}
```

- 说明：服务端生成 4 位数字验证码并保存在内存中，token 与明文一并返回（明文仅供前端 Canvas 绘制）；有效期 5 分钟、一次性使用。
- 修改时间：2026-12-15

## 接口：POST /api/user/login（新增验证码校验参数）

- 接口路径：/api/user/login
- HTTP 方法：POST
- 请求参数（示例）：

```json
{
  "username": "foodie_lin",
  "password": "123456",
  "captchaToken": "7859f3938f034c6477f431f00e0b41df",
  "captchaCode": "1773"
}
```

- 响应格式（示例）：

```json
{ "code": 0, "msg": "登录成功", "data": { "token": "eyJhbGciOi...", "user": { "id": 2, "username": "foodie_lin" } } }
```

- 失败响应（验证码错误或重复使用）：

```json
{ "code": 1003, "msg": "验证码错误或已过期，请重新获取", "data": null }
```

- 修改时间：2026-12-15

## 接口：POST /api/user/register（新增验证码校验参数）

- 接口路径：/api/user/register
- HTTP 方法：POST
- 请求参数（示例）：

```json
{
  "username": "qi_test_user",
  "email": "qi_test@example.com",
  "password": "123456",
  "captchaToken": "7859f3938f034c6477f431f00e0b41df",
  "captchaCode": "1773"
}
```

- 响应格式（示例）：

```json
{ "code": 0, "msg": "注册成功", "data": { "id": 12, "username": "qi_test_user" } }
```

- 修改时间：2026-12-15
