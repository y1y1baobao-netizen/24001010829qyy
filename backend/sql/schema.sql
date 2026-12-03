-- 姓名：齐英伊 | 学号：24001010829
-- 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
--
-- 食刻（shike-food）数据库建表脚本
-- 库名：qi_shike_food  字符集：utf8mb4  引擎：InnoDB

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS qi_route_plan;
DROP TABLE IF EXISTS qi_comment;
DROP TABLE IF EXISTS qi_favorite;
DROP TABLE IF EXISTS qi_dish;
DROP TABLE IF EXISTS qi_shop;
DROP TABLE IF EXISTS qi_category;
DROP TABLE IF EXISTS qi_user;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. 用户表
CREATE TABLE qi_user (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  username VARCHAR(50) NOT NULL COMMENT '登录用户名',
  password_hash VARCHAR(100) NOT NULL COMMENT 'bcrypt 密码哈希',
  email VARCHAR(100) DEFAULT '' COMMENT '邮箱',
  role ENUM('user','admin') NOT NULL DEFAULT 'user' COMMENT '角色',
  avatar VARCHAR(255) DEFAULT '' COMMENT '头像路径',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1正常 0禁用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_qi_user_username (username),
  KEY idx_qi_user_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 2. 美食品类表
CREATE TABLE qi_category (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '品类ID',
  name VARCHAR(50) NOT NULL COMMENT '品类名称',
  sort INT NOT NULL DEFAULT 0 COMMENT '排序值，越小越靠前',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1显示 0隐藏',
  PRIMARY KEY (id),
  UNIQUE KEY uk_qi_category_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='美食品类表';

-- 3. 店铺表
CREATE TABLE qi_shop (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '店铺ID',
  category_id INT UNSIGNED NOT NULL COMMENT '所属品类ID',
  name VARCHAR(100) NOT NULL COMMENT '店铺名称',
  summary VARCHAR(255) DEFAULT '' COMMENT '一句话简介',
  cover VARCHAR(255) DEFAULT '' COMMENT '封面图路径',
  content TEXT COMMENT '店铺详情',
  address VARCHAR(200) DEFAULT '' COMMENT '门店地址',
  x DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '地图横坐标（10~90）',
  y DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '地图纵坐标（10~90）',
  open_time TIME DEFAULT NULL COMMENT '开始营业时间',
  close_time TIME DEFAULT NULL COMMENT '结束营业时间',
  avg_cost INT NOT NULL DEFAULT 0 COMMENT '人均消费（元）',
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0 COMMENT '综合评分',
  tags VARCHAR(100) DEFAULT '' COMMENT '标签，英文逗号分隔',
  stay_minutes INT NOT NULL DEFAULT 60 COMMENT '建议停留分钟数',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1上架 0下架',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_qi_shop_category (category_id),
  KEY idx_qi_shop_created_at (created_at),
  KEY idx_qi_shop_status (status),
  CONSTRAINT fk_qi_shop_category FOREIGN KEY (category_id) REFERENCES qi_category (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺表';

-- 4. 菜品表
CREATE TABLE qi_dish (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '菜品ID',
  shop_id INT UNSIGNED NOT NULL COMMENT '所属店铺ID',
  name VARCHAR(100) NOT NULL COMMENT '菜品名称',
  price DECIMAL(8,2) NOT NULL DEFAULT 0.00 COMMENT '价格（元）',
  image VARCHAR(255) DEFAULT '' COMMENT '菜品图路径',
  description VARCHAR(500) DEFAULT '' COMMENT '菜品描述',
  is_recommend TINYINT NOT NULL DEFAULT 0 COMMENT '是否招牌推荐：1是 0否',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1在售 0下架',
  PRIMARY KEY (id),
  KEY idx_qi_dish_shop (shop_id),
  KEY idx_qi_dish_recommend (is_recommend),
  CONSTRAINT fk_qi_dish_shop FOREIGN KEY (shop_id) REFERENCES qi_shop (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='菜品表';

-- 5. 收藏表
CREATE TABLE qi_favorite (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '收藏ID',
  user_id INT UNSIGNED NOT NULL COMMENT '用户ID',
  shop_id INT UNSIGNED NOT NULL COMMENT '店铺ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_qi_favorite_user_shop (user_id, shop_id),
  KEY idx_qi_favorite_shop (shop_id),
  CONSTRAINT fk_qi_favorite_user FOREIGN KEY (user_id) REFERENCES qi_user (id) ON DELETE CASCADE,
  CONSTRAINT fk_qi_favorite_shop FOREIGN KEY (shop_id) REFERENCES qi_shop (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺收藏表';

-- 6. 评论表
CREATE TABLE qi_comment (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  shop_id INT UNSIGNED NOT NULL COMMENT '店铺ID',
  user_id INT UNSIGNED NOT NULL COMMENT '用户ID',
  content VARCHAR(500) NOT NULL COMMENT '评论内容',
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0 COMMENT '打分',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：1正常 0隐藏',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (id),
  KEY idx_qi_comment_shop (shop_id),
  KEY idx_qi_comment_user (user_id),
  KEY idx_qi_comment_created_at (created_at),
  CONSTRAINT fk_qi_comment_shop FOREIGN KEY (shop_id) REFERENCES qi_shop (id) ON DELETE CASCADE,
  CONSTRAINT fk_qi_comment_user FOREIGN KEY (user_id) REFERENCES qi_user (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺评论表';

-- 7. AI 探店路线规划表
CREATE TABLE qi_route_plan (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '规划ID',
  user_id INT UNSIGNED NOT NULL COMMENT '用户ID',
  start_x DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '起点横坐标',
  start_y DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '起点纵坐标',
  total_minutes INT NOT NULL DEFAULT 0 COMMENT '总耗时（分钟）',
  budget INT NOT NULL DEFAULT 0 COMMENT '预算（元）',
  taste_tags VARCHAR(200) DEFAULT '' COMMENT '口味偏好标签',
  plan_json LONGTEXT COMMENT '路线结构化数据（JSON）',
  ai_advice TEXT COMMENT 'AI 探店建议',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_qi_route_user (user_id),
  KEY idx_qi_route_created_at (created_at),
  CONSTRAINT fk_qi_route_user FOREIGN KEY (user_id) REFERENCES qi_user (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI探店路线规划表';
