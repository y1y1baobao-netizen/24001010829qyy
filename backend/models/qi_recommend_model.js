/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 * 说明：口味画像与个性化推荐的数据访问——读取用户收藏、评论与全部在架店铺
 */

const { qiQuery } = require('../db');

// 用户收藏的店铺（含分类名、标签、人均）
async function qiUserFavoriteShops(qi_user_id) {
  return qiQuery(
    `SELECT s.id, s.name, s.category_id, c.name AS category_name, s.tags, s.avg_cost, s.rating
       FROM qi_favorite f
       JOIN qi_shop s ON s.id = f.shop_id
       LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE f.user_id = ? AND s.status = 1`,
    [qi_user_id]
  );
}

// 用户发表过的评价（含评分、所属店铺标签与分类）
async function qiUserCommentShops(qi_user_id) {
  return qiQuery(
    `SELECT cm.id, cm.rating, s.id AS shop_id, s.category_id, c.name AS category_name,
            s.tags, s.avg_cost, s.rating AS shop_rating
       FROM qi_comment cm
       JOIN qi_shop s ON s.id = cm.shop_id
       LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE cm.user_id = ? AND cm.status = 1`,
    [qi_user_id]
  );
}

// 全部在架店铺（推荐候选集）
async function qiAllActiveShops() {
  return qiQuery(
    `SELECT s.id, s.category_id, c.name AS category_name, s.name, s.summary, s.cover,
            s.avg_cost, s.rating, s.tags, s.address
       FROM qi_shop s LEFT JOIN qi_category c ON c.id = s.category_id
       WHERE s.status = 1
       ORDER BY s.rating DESC, s.id ASC`
  );
}

module.exports = { qiUserFavoriteShops, qiUserCommentShops, qiAllActiveShops };
