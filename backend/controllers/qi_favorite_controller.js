/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：收藏列表、新增收藏、取消收藏控制器
 */

const { qiOk, qiFail } = require('../utils/qi_response');
const qi_favorite_model = require('../models/qi_favorite_model');
const qi_shop_model = require('../models/qi_shop_model');

// 收藏行 -> { id, shop_id, created_at, shop }
function qiFormatFavorite(qi_row) {
  return {
    id: qi_row.id,
    shop_id: qi_row.shop_id,
    created_at: qi_row.created_at,
    shop: {
      id: qi_row.s_id,
      category_id: qi_row.category_id,
      category_name: qi_row.category_name,
      name: qi_row.name,
      summary: qi_row.summary,
      cover: qi_row.cover,
      address: qi_row.address,
      x: qi_row.x,
      y: qi_row.y,
      open_time: qi_row.open_time,
      close_time: qi_row.close_time,
      avg_cost: qi_row.avg_cost,
      rating: qi_row.rating,
      tags: qi_row.tags,
      stay_minutes: qi_row.stay_minutes,
      status: qi_row.status
    }
  };
}

// GET /api/favorites
async function qiFavoriteList(qi_req, qi_res) {
  const qi_rows = await qi_favorite_model.qiFavoriteList(qi_req.qi_user.id);
  return qiOk(qi_res, qi_rows.map(qiFormatFavorite));
}

// POST /api/favorites
async function qiFavoriteCreate(qi_req, qi_res) {
  const qi_shop_id = parseInt((qi_req.body || {}).shopId, 10);
  if (!qi_shop_id) return qiFail(qi_res, 1, '店铺 ID 不合法');

  const qi_shop = await qi_shop_model.qiShopById(qi_shop_id);
  if (!qi_shop) return qiFail(qi_res, 404, '店铺不存在');

  const qi_exists = await qi_favorite_model.qiFavoriteFind(qi_req.qi_user.id, qi_shop_id);
  if (qi_exists) return qiFail(qi_res, 1003, '已收藏该店铺');

  const qi_id = await qi_favorite_model.qiFavoriteCreate(qi_req.qi_user.id, qi_shop_id);
  const qi_row = await qi_favorite_model.qiFavoriteFind(qi_req.qi_user.id, qi_shop_id);

  return qiOk(qi_res, { id: qi_id, shop_id: qi_shop_id, created_at: qi_row && qi_row.created_at }, '收藏成功');
}

// DELETE /api/favorites/:shopId
async function qiFavoriteDelete(qi_req, qi_res) {
  const qi_shop_id = parseInt(qi_req.params.shopId, 10);
  if (!qi_shop_id) return qiFail(qi_res, 1, '店铺 ID 不合法');

  const qi_affected = await qi_favorite_model.qiFavoriteDelete(qi_req.qi_user.id, qi_shop_id);
  if (!qi_affected) return qiFail(qi_res, 404, '尚未收藏该店铺');

  return qiOk(qi_res, { shop_id: qi_shop_id }, '已取消收藏');
}

module.exports = { qiFavoriteList, qiFavoriteCreate, qiFavoriteDelete };
