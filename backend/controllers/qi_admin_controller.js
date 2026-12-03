/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：后台登录、统计总览与五类实体 CRUD 控制器
 */

const bcrypt = require('bcryptjs');
const { qiOk, qiFail } = require('../utils/qi_response');
const { qiPageParams } = require('../utils/qi_paging');
const { qiSignToken } = require('../utils/qi_jwt');
const qi_admin_model = require('../models/qi_admin_model');
const qi_user_model = require('../models/qi_user_model');

const QI_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function qiParseId(qi_value) {
  if (!/^\d+$/.test(String(qi_value))) return null;
  const qi_id = parseInt(qi_value, 10);
  return qi_id > 0 ? qi_id : null;
}

// 时间字段：undefined=未提供，null=清空，false=格式错误，字符串=合法
function qiNormalizeTime(qi_value) {
  if (qi_value === undefined) return undefined;
  if (qi_value === null || String(qi_value).trim() === '') return null;
  const qi_text = String(qi_value).trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(qi_text)) return false;
  return qi_text.length === 5 ? qi_text + ':00' : qi_text;
}

function qiStatusValue(qi_value) {
  const qi_num = Number(qi_value);
  return qi_num === 0 || qi_num === 1 ? qi_num : null;
}

// POST /api/admin/login
async function qiAdminLogin(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_username = String(qi_body.username || '').trim();
  const qi_password = String(qi_body.password || '');
  if (!qi_username || !qi_password) return qiFail(qi_res, 1002, '用户名或密码错误');

  const qi_user = await qi_user_model.qiUserByUsername(qi_username);
  if (!qi_user) return qiFail(qi_res, 1002, '用户名或密码错误');
  if (qi_user.role !== 'admin') return qiFail(qi_res, 403, '非管理员账号');
  if (Number(qi_user.status) !== 1) return qiFail(qi_res, 1002, '账号已被禁用');

  const qi_matched = await bcrypt.compare(qi_password, qi_user.password_hash);
  if (!qi_matched) return qiFail(qi_res, 1002, '用户名或密码错误');

  return qiOk(
    qi_res,
    { token: qiSignToken(qi_user), user: qi_user_model.qiUserSafe(qi_user) },
    '登录成功'
  );
}

// GET /api/admin/stat/overview
async function qiAdminOverview(qi_req, qi_res) {
  const [qi_totals, qi_distribution, qi_recent, qi_top_shops] = await Promise.all([
    qi_admin_model.qiAdminTotals(),
    qi_admin_model.qiAdminCategoryDistribution(),
    qi_admin_model.qiAdminRecentComments(),
    qi_admin_model.qiAdminTopShops()
  ]);

  // 近 7 天缺失日期补 0
  const qi_count_map = new Map(qi_recent.map((qi_item) => [qi_item.date, qi_item.count]));
  const qi_days = [];
  const qi_now = new Date();
  for (let qi_i = 6; qi_i >= 0; qi_i--) {
    const qi_day = new Date(qi_now.getFullYear(), qi_now.getMonth(), qi_now.getDate() - qi_i);
    const qi_key =
      String(qi_day.getMonth() + 1).padStart(2, '0') + '-' + String(qi_day.getDate()).padStart(2, '0');
    qi_days.push({ date: qi_key, count: qi_count_map.get(qi_key) || 0 });
  }

  return qiOk(qi_res, {
    totals: qi_totals,
    categoryDistribution: qi_distribution,
    last7DaysComments: qi_days,
    topShops: qi_top_shops
  });
}

// ---------- 店铺 ----------

async function qiAdminShopList(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';
  const qi_category_id = parseInt(qi_req.query.categoryId, 10) || null;

  const qi_result = await qi_admin_model.qiAdminShopList({
    qi_offset,
    qi_size,
    qi_kw,
    qi_category_id
  });

  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

async function qiAdminShopCreate(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_category_id = parseInt(qi_body.category_id, 10);
  const qi_name = String(qi_body.name || '').trim();

  if (!qi_category_id) return qiFail(qi_res, 1, '请选择所属品类');
  if (!qi_name) return qiFail(qi_res, 1, '店铺名称不能为空');

  const qi_category = await qi_admin_model.qiAdminGetOne('qi_category', qi_category_id);
  if (!qi_category) return qiFail(qi_res, 1, '所属品类不存在');

  const qi_open_time = qiNormalizeTime(qi_body.open_time);
  const qi_close_time = qiNormalizeTime(qi_body.close_time);
  if (qi_open_time === false || qi_close_time === false) {
    return qiFail(qi_res, 1, '营业时间格式应为 HH:mm');
  }

  const qi_x = Number(qi_body.x === undefined ? 50 : qi_body.x);
  const qi_y = Number(qi_body.y === undefined ? 50 : qi_body.y);
  const qi_avg_cost = Number(qi_body.avg_cost === undefined ? 0 : qi_body.avg_cost);
  const qi_rating = Number(qi_body.rating === undefined ? 5 : qi_body.rating);
  const qi_stay = Number(qi_body.stay_minutes === undefined ? 60 : qi_body.stay_minutes);
  const qi_status = qiStatusValue(qi_body.status === undefined ? 1 : qi_body.status);

  if (!Number.isFinite(qi_x) || qi_x < 0 || qi_x > 1000) return qiFail(qi_res, 1, '横坐标不合法');
  if (!Number.isFinite(qi_y) || qi_y < 0 || qi_y > 1000) return qiFail(qi_res, 1, '纵坐标不合法');
  if (!Number.isFinite(qi_avg_cost) || qi_avg_cost < 0) return qiFail(qi_res, 1, '人均消费不合法');
  if (!Number.isFinite(qi_rating) || qi_rating < 0 || qi_rating > 5) return qiFail(qi_res, 1, '评分需在 0~5 之间');
  if (!Number.isFinite(qi_stay) || qi_stay < 1 || qi_stay > 600) return qiFail(qi_res, 1, '建议停留时间不合法');
  if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');

  const qi_fields = [
    'category_id', 'name', 'summary', 'cover', 'content', 'address', 'x', 'y',
    'open_time', 'close_time', 'avg_cost', 'rating', 'tags', 'stay_minutes', 'status'
  ];
  const qi_values = [
    qi_category_id,
    qi_name,
    String(qi_body.summary || ''),
    String(qi_body.cover || ''),
    String(qi_body.content || ''),
    String(qi_body.address || ''),
    qi_x,
    qi_y,
    qi_open_time === undefined ? null : qi_open_time,
    qi_close_time === undefined ? null : qi_close_time,
    Math.round(qi_avg_cost),
    Math.round(qi_rating * 10) / 10,
    String(qi_body.tags || ''),
    Math.round(qi_stay),
    qi_status
  ];

  const qi_id = await qi_admin_model.qiAdminShopCreate(qi_fields, qi_values);
  const qi_shop = await qi_admin_model.qiAdminGetOne('qi_shop', qi_id);
  return qiOk(qi_res, qi_shop, '新增成功');
}

async function qiAdminShopUpdate(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '店铺不存在');

  const qi_shop = await qi_admin_model.qiAdminGetOne('qi_shop', qi_id);
  if (!qi_shop) return qiFail(qi_res, 404, '店铺不存在');

  const qi_body = qi_req.body || {};
  const qi_changes = [];
  const qi_fields = [
    'category_id', 'name', 'summary', 'cover', 'content', 'address', 'x', 'y',
    'open_time', 'close_time', 'avg_cost', 'rating', 'tags', 'stay_minutes', 'status'
  ];

  for (const qi_field of qi_fields) {
    if (!(qi_field in qi_body)) continue;
    const qi_raw = qi_body[qi_field];

    if (qi_field === 'category_id') {
      const qi_category_id = parseInt(qi_raw, 10);
      if (!qi_category_id) return qiFail(qi_res, 1, '所属品类不合法');
      const qi_category = await qi_admin_model.qiAdminGetOne('qi_category', qi_category_id);
      if (!qi_category) return qiFail(qi_res, 1, '所属品类不存在');
      qi_changes.push({ field: qi_field, value: qi_category_id });
    } else if (qi_field === 'name') {
      const qi_name = String(qi_raw || '').trim();
      if (!qi_name) return qiFail(qi_res, 1, '店铺名称不能为空');
      qi_changes.push({ field: qi_field, value: qi_name });
    } else if (qi_field === 'x' || qi_field === 'y') {
      const qi_num = Number(qi_raw);
      if (!Number.isFinite(qi_num) || qi_num < 0 || qi_num > 1000) {
        return qiFail(qi_res, 1, '坐标不合法');
      }
      qi_changes.push({ field: qi_field, value: qi_num });
    } else if (qi_field === 'open_time' || qi_field === 'close_time') {
      const qi_time = qiNormalizeTime(qi_raw);
      if (qi_time === false) return qiFail(qi_res, 1, '营业时间格式应为 HH:mm');
      qi_changes.push({ field: qi_field, value: qi_time });
    } else if (qi_field === 'avg_cost') {
      const qi_num = Number(qi_raw);
      if (!Number.isFinite(qi_num) || qi_num < 0) return qiFail(qi_res, 1, '人均消费不合法');
      qi_changes.push({ field: qi_field, value: Math.round(qi_num) });
    } else if (qi_field === 'rating') {
      const qi_num = Number(qi_raw);
      if (!Number.isFinite(qi_num) || qi_num < 0 || qi_num > 5) return qiFail(qi_res, 1, '评分需在 0~5 之间');
      qi_changes.push({ field: qi_field, value: Math.round(qi_num * 10) / 10 });
    } else if (qi_field === 'stay_minutes') {
      const qi_num = Number(qi_raw);
      if (!Number.isFinite(qi_num) || qi_num < 1 || qi_num > 600) return qiFail(qi_res, 1, '建议停留时间不合法');
      qi_changes.push({ field: qi_field, value: Math.round(qi_num) });
    } else if (qi_field === 'status') {
      const qi_status = qiStatusValue(qi_raw);
      if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');
      qi_changes.push({ field: qi_field, value: qi_status });
    } else {
      qi_changes.push({ field: qi_field, value: String(qi_raw === null ? '' : qi_raw) });
    }
  }

  await qi_admin_model.qiAdminShopUpdate(qi_changes, qi_id);
  const qi_updated = await qi_admin_model.qiAdminGetOne('qi_shop', qi_id);
  return qiOk(qi_res, qi_updated, '修改成功');
}

async function qiAdminShopDelete(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '店铺不存在');

  const qi_shop = await qi_admin_model.qiAdminGetOne('qi_shop', qi_id);
  if (!qi_shop) return qiFail(qi_res, 404, '店铺不存在');

  await qi_admin_model.qiAdminDelete('qi_shop', qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

// ---------- 菜品 ----------

async function qiAdminDishList(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_admin_model.qiAdminDishList({ qi_offset, qi_size, qi_kw });
  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

async function qiAdminDishCreate(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_shop_id = parseInt(qi_body.shop_id, 10);
  const qi_name = String(qi_body.name || '').trim();
  const qi_price = Number(qi_body.price);
  const qi_is_recommend = qiStatusValue(qi_body.is_recommend === undefined ? 0 : qi_body.is_recommend);
  const qi_status = qiStatusValue(qi_body.status === undefined ? 1 : qi_body.status);

  if (!qi_shop_id) return qiFail(qi_res, 1, '请选择所属店铺');
  if (!qi_name) return qiFail(qi_res, 1, '菜品名称不能为空');
  if (!Number.isFinite(qi_price) || qi_price < 0) return qiFail(qi_res, 1, '价格不合法');
  if (qi_is_recommend === null || qi_status === null) return qiFail(qi_res, 1, '状态不合法');

  const qi_shop = await qi_admin_model.qiAdminGetOne('qi_shop', qi_shop_id);
  if (!qi_shop) return qiFail(qi_res, 1, '所属店铺不存在');

  const qi_fields = ['shop_id', 'name', 'price', 'image', 'description', 'is_recommend', 'status'];
  const qi_values = [
    qi_shop_id,
    qi_name,
    Math.round(qi_price * 100) / 100,
    String(qi_body.image || ''),
    String(qi_body.description || ''),
    qi_is_recommend,
    qi_status
  ];

  const qi_id = await qi_admin_model.qiAdminDishCreate(qi_fields, qi_values);
  const qi_dish = await qi_admin_model.qiAdminGetOne('qi_dish', qi_id);
  return qiOk(qi_res, qi_dish, '新增成功');
}

async function qiAdminDishUpdate(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '菜品不存在');

  const qi_dish = await qi_admin_model.qiAdminGetOne('qi_dish', qi_id);
  if (!qi_dish) return qiFail(qi_res, 404, '菜品不存在');

  const qi_body = qi_req.body || {};
  const qi_changes = [];

  if ('shop_id' in qi_body) {
    const qi_shop_id = parseInt(qi_body.shop_id, 10);
    if (!qi_shop_id) return qiFail(qi_res, 1, '所属店铺不合法');
    const qi_shop = await qi_admin_model.qiAdminGetOne('qi_shop', qi_shop_id);
    if (!qi_shop) return qiFail(qi_res, 1, '所属店铺不存在');
    qi_changes.push({ field: 'shop_id', value: qi_shop_id });
  }
  if ('name' in qi_body) {
    const qi_name = String(qi_body.name || '').trim();
    if (!qi_name) return qiFail(qi_res, 1, '菜品名称不能为空');
    qi_changes.push({ field: 'name', value: qi_name });
  }
  if ('price' in qi_body) {
    const qi_price = Number(qi_body.price);
    if (!Number.isFinite(qi_price) || qi_price < 0) return qiFail(qi_res, 1, '价格不合法');
    qi_changes.push({ field: 'price', value: Math.round(qi_price * 100) / 100 });
  }
  if ('is_recommend' in qi_body) {
    const qi_is_recommend = qiStatusValue(qi_body.is_recommend);
    if (qi_is_recommend === null) return qiFail(qi_res, 1, '推荐状态不合法');
    qi_changes.push({ field: 'is_recommend', value: qi_is_recommend });
  }
  if ('status' in qi_body) {
    const qi_status = qiStatusValue(qi_body.status);
    if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');
    qi_changes.push({ field: 'status', value: qi_status });
  }
  if ('image' in qi_body) qi_changes.push({ field: 'image', value: String(qi_body.image || '') });
  if ('description' in qi_body) qi_changes.push({ field: 'description', value: String(qi_body.description || '') });

  await qi_admin_model.qiAdminDishUpdate(qi_changes, qi_id);
  const qi_updated = await qi_admin_model.qiAdminGetOne('qi_dish', qi_id);
  return qiOk(qi_res, qi_updated, '修改成功');
}

async function qiAdminDishDelete(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '菜品不存在');

  const qi_dish = await qi_admin_model.qiAdminGetOne('qi_dish', qi_id);
  if (!qi_dish) return qiFail(qi_res, 404, '菜品不存在');

  await qi_admin_model.qiAdminDelete('qi_dish', qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

// ---------- 分类 ----------

async function qiAdminCategoryList(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_admin_model.qiAdminCategoryList({ qi_offset, qi_size, qi_kw });
  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

async function qiAdminCategoryCreate(qi_req, qi_res) {
  const qi_body = qi_req.body || {};
  const qi_name = String(qi_body.name || '').trim();
  const qi_sort = Number(qi_body.sort === undefined ? 0 : qi_body.sort);
  const qi_status = qiStatusValue(qi_body.status === undefined ? 1 : qi_body.status);

  if (!qi_name) return qiFail(qi_res, 1, '品类名称不能为空');
  if (qi_name.length > 50) return qiFail(qi_res, 1, '品类名称不能超过 50 个字符');
  if (!Number.isFinite(qi_sort)) return qiFail(qi_res, 1, '排序值不合法');
  if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');

  try {
    const qi_id = await qi_admin_model.qiAdminCategoryCreate(
      ['name', 'sort', 'status'],
      [qi_name, Math.round(qi_sort), qi_status]
    );
    const qi_category = await qi_admin_model.qiAdminGetOne('qi_category', qi_id);
    return qiOk(qi_res, qi_category, '新增成功');
  } catch (qi_err) {
    if (qi_err && qi_err.code === 'ER_DUP_ENTRY') return qiFail(qi_res, 2003, '品类名称已存在');
    throw qi_err;
  }
}

async function qiAdminCategoryUpdate(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '品类不存在');

  const qi_category = await qi_admin_model.qiAdminGetOne('qi_category', qi_id);
  if (!qi_category) return qiFail(qi_res, 404, '品类不存在');

  const qi_body = qi_req.body || {};
  const qi_changes = [];

  if ('name' in qi_body) {
    const qi_name = String(qi_body.name || '').trim();
    if (!qi_name) return qiFail(qi_res, 1, '品类名称不能为空');
    if (qi_name.length > 50) return qiFail(qi_res, 1, '品类名称不能超过 50 个字符');
    qi_changes.push({ field: 'name', value: qi_name });
  }
  if ('sort' in qi_body) {
    const qi_sort = Number(qi_body.sort);
    if (!Number.isFinite(qi_sort)) return qiFail(qi_res, 1, '排序值不合法');
    qi_changes.push({ field: 'sort', value: Math.round(qi_sort) });
  }
  if ('status' in qi_body) {
    const qi_status = qiStatusValue(qi_body.status);
    if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');
    qi_changes.push({ field: 'status', value: qi_status });
  }

  try {
    await qi_admin_model.qiAdminCategoryUpdate(qi_changes, qi_id);
    const qi_updated = await qi_admin_model.qiAdminGetOne('qi_category', qi_id);
    return qiOk(qi_res, qi_updated, '修改成功');
  } catch (qi_err) {
    if (qi_err && qi_err.code === 'ER_DUP_ENTRY') return qiFail(qi_res, 2003, '品类名称已存在');
    throw qi_err;
  }
}

async function qiAdminCategoryDelete(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '品类不存在');

  const qi_category = await qi_admin_model.qiAdminGetOne('qi_category', qi_id);
  if (!qi_category) return qiFail(qi_res, 404, '品类不存在');

  const qi_shop_count = await qi_admin_model.qiAdminCategoryShopCount(qi_id);
  if (qi_shop_count > 0) return qiFail(qi_res, 2001, '该品类下仍有店铺，禁止删除');

  await qi_admin_model.qiAdminDelete('qi_category', qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

// ---------- 用户 ----------

async function qiAdminUserList(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_admin_model.qiAdminUserList({ qi_offset, qi_size, qi_kw });
  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

async function qiAdminUserUpdate(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '用户不存在');

  const qi_user = await qi_admin_model.qiAdminGetOne('qi_user', qi_id);
  if (!qi_user) return qiFail(qi_res, 404, '用户不存在');

  const qi_body = qi_req.body || {};
  const qi_changes = [];

  if ('role' in qi_body) {
    const qi_role = String(qi_body.role || '');
    if (qi_role !== 'user' && qi_role !== 'admin') return qiFail(qi_res, 1, '角色不合法');
    qi_changes.push({ field: 'role', value: qi_role });
  }
  if ('status' in qi_body) {
    const qi_status = qiStatusValue(qi_body.status);
    if (qi_status === null) return qiFail(qi_res, 1, '状态不合法');
    qi_changes.push({ field: 'status', value: qi_status });
  }
  if ('email' in qi_body) {
    const qi_email = String(qi_body.email || '').trim();
    if (qi_email && !QI_EMAIL_RE.test(qi_email)) return qiFail(qi_res, 1, '邮箱格式不正确');
    qi_changes.push({ field: 'email', value: qi_email });
  }

  await qi_admin_model.qiAdminUserUpdate(qi_changes, qi_id);
  const qi_updated = await qi_admin_model.qiAdminGetOne('qi_user', qi_id);
  return qiOk(
    qi_res,
    {
      id: qi_updated.id,
      username: qi_updated.username,
      email: qi_updated.email,
      role: qi_updated.role,
      avatar: qi_updated.avatar,
      status: qi_updated.status,
      created_at: qi_updated.created_at
    },
    '修改成功'
  );
}

async function qiAdminUserDelete(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '用户不存在');

  const qi_user = await qi_admin_model.qiAdminGetOne('qi_user', qi_id);
  if (!qi_user) return qiFail(qi_res, 404, '用户不存在');
  if (qi_user.role === 'admin') return qiFail(qi_res, 2002, '不能删除管理员账号');

  await qi_admin_model.qiAdminDelete('qi_user', qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

// ---------- 评论 ----------

async function qiAdminCommentList(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_admin_model.qiAdminCommentList({ qi_offset, qi_size, qi_kw });
  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

async function qiAdminCommentUpdate(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '评论不存在');

  const qi_comment = await qi_admin_model.qiAdminGetOne('qi_comment', qi_id);
  if (!qi_comment) return qiFail(qi_res, 404, '评论不存在');

  const qi_status = qiStatusValue((qi_req.body || {}).status);
  if (qi_status === null) return qiFail(qi_res, 1, '审核状态不合法');

  await qi_admin_model.qiAdminCommentUpdate([{ field: 'status', value: qi_status }], qi_id);
  const qi_updated = await qi_admin_model.qiAdminGetOne('qi_comment', qi_id);
  return qiOk(qi_res, qi_updated, '修改成功');
}

async function qiAdminCommentDelete(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '评论不存在');

  const qi_comment = await qi_admin_model.qiAdminGetOne('qi_comment', qi_id);
  if (!qi_comment) return qiFail(qi_res, 404, '评论不存在');

  await qi_admin_model.qiAdminDelete('qi_comment', qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

module.exports = {
  qiAdminLogin,
  qiAdminOverview,
  qiAdminShopList,
  qiAdminShopCreate,
  qiAdminShopUpdate,
  qiAdminShopDelete,
  qiAdminDishList,
  qiAdminDishCreate,
  qiAdminDishUpdate,
  qiAdminDishDelete,
  qiAdminCategoryList,
  qiAdminCategoryCreate,
  qiAdminCategoryUpdate,
  qiAdminCategoryDelete,
  qiAdminUserList,
  qiAdminUserUpdate,
  qiAdminUserDelete,
  qiAdminCommentList,
  qiAdminCommentUpdate,
  qiAdminCommentDelete
};
