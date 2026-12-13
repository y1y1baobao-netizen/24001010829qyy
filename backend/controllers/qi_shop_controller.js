/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：前台分类、店铺列表/搜索/详情、菜品详情控制器
 */

const { qiOk, qiFail } = require('../utils/qi_response');
const { qiPageParams } = require('../utils/qi_paging');
const qi_shop_model = require('../models/qi_shop_model');

// 正整数 ID 解析
function qiParseId(qi_value) {
  if (!/^\d+$/.test(String(qi_value))) return null;
  const qi_id = parseInt(qi_value, 10);
  return qi_id > 0 ? qi_id : null;
}

// GET /api/categories
async function qiGetCategories(qi_req, qi_res) {
  const qi_list = await qi_shop_model.qiCategoryList();
  return qiOk(qi_res, qi_list);
}

// GET /api/shops?page=1&size=8&categoryId=&taste=&sort=default&kw=
async function qiGetShops(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 8);
  const qi_category_id = parseInt(qi_req.query.categoryId, 10) || null;
  const qi_taste = qi_req.query.taste ? String(qi_req.query.taste).trim() : '';
  const qi_sort = qi_req.query.sort === 'rating' ? 'rating' : 'default';
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_shop_model.qiShopList({
    qi_offset,
    qi_size,
    qi_category_id,
    qi_taste,
    qi_sort,
    qi_kw
  });

  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

// GET /api/shops/search?kw=&page=1&size=8
async function qiSearchShops(qi_req, qi_res) {
  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 8);
  const qi_kw = qi_req.query.kw ? String(qi_req.query.kw).trim() : '';

  const qi_result = await qi_shop_model.qiShopSearch({ qi_kw, qi_offset, qi_size });

  return qiOk(qi_res, {
    total: qi_result.total,
    page: qi_page,
    size: qi_size,
    list: qi_result.list
  });
}

// GET /api/shops/:id
async function qiGetShopDetail(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '店铺不存在');

  const qi_shop = await qi_shop_model.qiShopById(qi_id);
  if (!qi_shop || Number(qi_shop.status) !== 1) return qiFail(qi_res, 404, '店铺不存在');

  const [qi_dishes, qi_comments, qi_related] = await Promise.all([
    qi_shop_model.qiShopDishes(qi_id),
    qi_shop_model.qiShopComments(qi_id, 5, 0),
    qi_shop_model.qiShopRelated(qi_shop)
  ]);

  return qiOk(qi_res, {
    shop: qi_shop,
    dishes: qi_dishes,
    comments: qi_comments,
    related: qi_related
  });
}

// GET /api/dishes/:id
async function qiGetDishDetail(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '菜品不存在');

  const qi_dish = await qi_shop_model.qiDishById(qi_id);
  if (!qi_dish) return qiFail(qi_res, 404, '菜品不存在');

  const qi_shop = await qi_shop_model.qiShopById(qi_dish.shop_id);

  return qiOk(qi_res, { dish: qi_dish, shop: qi_shop });
}

module.exports = {
  qiGetCategories,
  qiGetShops,
  qiSearchShops,
  qiGetShopDetail,
  qiGetDishDetail
};
