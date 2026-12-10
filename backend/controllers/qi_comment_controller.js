/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
说明：评论列表、发表评论、删除评论控制器——2026-12-07 新增首页 feed 与单帖详情接口
*/

const { qiOk, qiFail } = require('../utils/qi_response');
const { qiPageParams } = require('../utils/qi_paging');
const qi_shop_model = require('../models/qi_shop_model');
const qi_comment_model = require('../models/qi_comment_model');

function qiParseId(qi_value) {
  if (!/^\d+$/.test(String(qi_value))) return null;
  const qi_id = parseInt(qi_value, 10);
  return qi_id > 0 ? qi_id : null;
}

// GET /api/feed?size=10  首页热门帖子（按 like_count DESC）
async function qiGetFeed(qi_req, qi_res) {
  const qi_size = Number(qi_req.query.size) || 10;
  const qi_list = await qi_comment_model.qiFeedList(qi_size);
  return qiOk(qi_res, { total: qi_list.length, list: qi_list });
}

// GET /api/feed/:id  单帖详情
async function qiGetFeedDetail(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '帖子不存在');
  const qi_post = await qi_comment_model.qiFeedDetail(qi_id);
  if (!qi_post) return qiFail(qi_res, 404, '帖子不存在');
  return qiOk(qi_res, qi_post);
}

// GET /api/shops/:id/comments?page=1&size=10
async function qiGetShopComments(qi_req, qi_res) {
  const qi_shop_id = qiParseId(qi_req.params.id);
  if (!qi_shop_id) return qiFail(qi_res, 404, '店铺不存在');

  const qi_shop = await qi_shop_model.qiShopById(qi_shop_id);
  if (!qi_shop) return qiFail(qi_res, 404, '店铺不存在');

  const { qi_page, qi_size, qi_offset } = qiPageParams(qi_req.query, 10);

  const [qi_total, qi_list] = await Promise.all([
    qi_shop_model.qiShopCommentCount(qi_shop_id),
    qi_shop_model.qiShopComments(qi_shop_id, qi_size, qi_offset)
  ]);

  return qiOk(qi_res, { total: qi_total, list: qi_list });
}

// POST /api/shops/:id/comments
async function qiCreateShopComment(qi_req, qi_res) {
  const qi_shop_id = qiParseId(qi_req.params.id);
  if (!qi_shop_id) return qiFail(qi_res, 404, '店铺不存在');

  const qi_shop = await qi_shop_model.qiShopById(qi_shop_id);
  if (!qi_shop || Number(qi_shop.status) !== 1) return qiFail(qi_res, 404, '店铺不存在');

  const qi_body = qi_req.body || {};
  const qi_content = String(qi_body.content || '').trim();
  const qi_rating = Number(qi_body.rating);

  if (Array.from(qi_content).length < 2 || Array.from(qi_content).length > 200) {
    return qiFail(qi_res, 1, '评论内容需为 2~200 字');
  }
  if (!Number.isFinite(qi_rating) || qi_rating < 1 || qi_rating > 5) {
    return qiFail(qi_res, 1, '评分需在 1~5 之间');
  }

  const qi_comment_id = await qi_comment_model.qiCommentCreate({
    qi_shop_id,
    qi_user_id: qi_req.qi_user.id,
    qi_content,
    qi_rating: Math.round(qi_rating * 10) / 10
  });
  const qi_comment = await qi_comment_model.qiCommentDetail(qi_comment_id);

  return qiOk(qi_res, qi_comment, '评论成功');
}

// DELETE /api/comments/:id
async function qiDeleteComment(qi_req, qi_res) {
  const qi_id = qiParseId(qi_req.params.id);
  if (!qi_id) return qiFail(qi_res, 404, '评论不存在');

  const qi_comment = await qi_comment_model.qiCommentById(qi_id);
  if (!qi_comment) return qiFail(qi_res, 404, '评论不存在');

  const qi_is_owner = Number(qi_comment.user_id) === Number(qi_req.qi_user.id);
  const qi_is_admin = qi_req.qi_user.role === 'admin';
  if (!qi_is_owner && !qi_is_admin) return qiFail(qi_res, 403, '只能删除自己的评论');

  await qi_comment_model.qiCommentDelete(qi_id);
  return qiOk(qi_res, { id: qi_id }, '删除成功');
}

module.exports = { qiGetFeed, qiGetFeedDetail, qiGetShopComments, qiCreateShopComment, qiDeleteComment };
