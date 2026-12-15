/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 * 说明：前台接口路由，前缀 /api —— 2026-12-07 新增首页 feed 与帖子详情接口
 */

const express = require('express');
const { qiAuth } = require('../middleware/qi_auth');
const qi_shop_controller = require('../controllers/qi_shop_controller');
const qi_comment_controller = require('../controllers/qi_comment_controller');
const qi_user_controller = require('../controllers/qi_user_controller');
const qi_favorite_controller = require('../controllers/qi_favorite_controller');
const qi_recommend_controller = require('../controllers/qi_recommend_controller');

const qi_router = express.Router();

// 首页 feed：热门帖子
qi_router.get('/feed', qi_comment_controller.qiGetFeed);
qi_router.get('/feed/:id', qi_comment_controller.qiGetFeedDetail);

// 分类
qi_router.get('/categories', qi_shop_controller.qiGetCategories);

// 店铺搜索必须注册在 /shops/:id 之前
qi_router.get('/shops/search', qi_shop_controller.qiSearchShops);
qi_router.get('/shops', qi_shop_controller.qiGetShops);
qi_router.get('/shops/:id', qi_shop_controller.qiGetShopDetail);

// 菜品详情
qi_router.get('/dishes/:id', qi_shop_controller.qiGetDishDetail);

// 店铺评论
qi_router.get('/shops/:id/comments', qi_comment_controller.qiGetShopComments);
qi_router.post('/shops/:id/comments', qiAuth, qi_comment_controller.qiCreateShopComment);
qi_router.delete('/comments/:id', qiAuth, qi_comment_controller.qiDeleteComment);

// 用户
qi_router.get('/user/captcha', qi_user_controller.qiCaptcha);
qi_router.post('/user/register', qi_user_controller.qiRegister);
qi_router.post('/user/login', qi_user_controller.qiLogin);
qi_router.get('/user/profile', qiAuth, qi_user_controller.qiProfile);
qi_router.get('/user/comments', qiAuth, qi_user_controller.qiMyComments);

// 收藏
qi_router.get('/favorites', qiAuth, qi_favorite_controller.qiFavoriteList);
qi_router.post('/favorites', qiAuth, qi_favorite_controller.qiFavoriteCreate);
qi_router.delete('/favorites/:shopId', qiAuth, qi_favorite_controller.qiFavoriteDelete);

// 口味画像与个性化推荐（扩展功能）
qi_router.get('/recommend/taste', qiAuth, qi_recommend_controller.qiTasteProfile);
qi_router.get('/recommend/personal', qiAuth, qi_recommend_controller.qiPersonalRecommend);

module.exports = qi_router;
