/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
 * 说明：后台管理接口路由，前缀 /api/admin（除登录外均需管理员权限）
 */

const express = require('express');
const { qiAdmin } = require('../middleware/qi_auth');
const qi_admin_controller = require('../controllers/qi_admin_controller');

const qi_router = express.Router();

// 登录（不需要鉴权）
qi_router.post('/login', qi_admin_controller.qiAdminLogin);

// 统计总览
qi_router.get('/stat/overview', qiAdmin, qi_admin_controller.qiAdminOverview);

// 店铺
qi_router.get('/shops', qiAdmin, qi_admin_controller.qiAdminShopList);
qi_router.post('/shops', qiAdmin, qi_admin_controller.qiAdminShopCreate);
qi_router.put('/shops/:id', qiAdmin, qi_admin_controller.qiAdminShopUpdate);
qi_router.delete('/shops/:id', qiAdmin, qi_admin_controller.qiAdminShopDelete);

// 菜品
qi_router.get('/dishes', qiAdmin, qi_admin_controller.qiAdminDishList);
qi_router.post('/dishes', qiAdmin, qi_admin_controller.qiAdminDishCreate);
qi_router.put('/dishes/:id', qiAdmin, qi_admin_controller.qiAdminDishUpdate);
qi_router.delete('/dishes/:id', qiAdmin, qi_admin_controller.qiAdminDishDelete);

// 分类
qi_router.get('/categories', qiAdmin, qi_admin_controller.qiAdminCategoryList);
qi_router.post('/categories', qiAdmin, qi_admin_controller.qiAdminCategoryCreate);
qi_router.put('/categories/:id', qiAdmin, qi_admin_controller.qiAdminCategoryUpdate);
qi_router.delete('/categories/:id', qiAdmin, qi_admin_controller.qiAdminCategoryDelete);

// 用户
qi_router.get('/users', qiAdmin, qi_admin_controller.qiAdminUserList);
qi_router.put('/users/:id', qiAdmin, qi_admin_controller.qiAdminUserUpdate);
qi_router.delete('/users/:id', qiAdmin, qi_admin_controller.qiAdminUserDelete);

// 评论
qi_router.get('/comments', qiAdmin, qi_admin_controller.qiAdminCommentList);
qi_router.put('/comments/:id', qiAdmin, qi_admin_controller.qiAdminCommentUpdate);
qi_router.delete('/comments/:id', qiAdmin, qi_admin_controller.qiAdminCommentDelete);

module.exports = qi_router;
