<!--
姓名：齐英伊 | 学号：24001010829
时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
-->

# 数据库记录（qi_database.md）

## 2026-11-30 16:45:00 创建数据库

```sql
CREATE DATABASE IF NOT EXISTS qi_campus_trade
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

## 2026-12-03 食刻数据库建表与测试数据

执行顺序：先执行 schema.sql 建表，再执行 seed.sql 插入测试数据。数据库 qi_shike_food，字符集 utf8mb4，引擎 InnoDB。测试账号：admin / admin123（管理员）、foodie_lin 等 9 个普通用户 / 123456（密码均以 bcrypt 10 轮哈希存储）。

### 1. backend/sql/schema.sql

```sql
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
```

### 2. backend/sql/seed.sql

```sql
-- 姓名：齐英伊 | 学号：24001010829
-- 时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
--
-- 食刻（shike-food）测试数据脚本
-- 前置：先执行 schema.sql
-- 密码说明：管理员 admin 明文 admin123；普通用户明文 123456，均以 bcrypt（10 轮）哈希存储

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE qi_route_plan;
TRUNCATE TABLE qi_comment;
TRUNCATE TABLE qi_favorite;
TRUNCATE TABLE qi_dish;
TRUNCATE TABLE qi_shop;
TRUNCATE TABLE qi_category;
TRUNCATE TABLE qi_user;

SET FOREIGN_KEY_CHECKS = 1;

-- ========== 1. 用户（1 管理员 + 9 普通用户） ==========
INSERT INTO qi_user (id, username, password_hash, email, role, avatar, status, created_at) VALUES
(1, 'admin', '$2b$10$wQ9Bz.GtcXIxmvsW8kUrC.GyJq3/UOWr7zAPiHnHvOEY.Ynelul86', 'admin@shike.com', 'admin', 'images/avatar-1.jpg', 1, NOW() - INTERVAL 30 DAY),
(2, 'foodie_lin', '$2b$10$9UypEyHZIZB6rrIGzr6y6egeQtD30qXitQjeEtkLq8gb6aYEOSr36', 'foodie_lin@shike.com', 'user', 'images/avatar-2.jpg', 1, NOW() - INTERVAL 26 DAY),
(3, 'xiaochi_wang', '$2b$10$1FCjj5qyq/HgaDDtnRd3cu4XpiUpHxU6jcNiYr/gk3Jrzdz9SdTLG', 'xiaochi_wang@shike.com', 'user', 'images/avatar-3.jpg', 1, NOW() - INTERVAL 23 DAY),
(4, 'tangtang', '$2b$10$ifjAzyQGFDKdocyVTbq.ser88CzF51BKLoI944k11v8IFFkipJeza', 'tangtang@shike.com', 'user', 'images/avatar-4.jpg', 1, NOW() - INTERVAL 19 DAY),
(5, 'mao_duoduo', '$2b$10$WChjVEnJAnVaiflbeeM0ZOGaiOvOHjm15UnRpClrQVrtojVwT1lpi', 'mao_duoduo@shike.com', 'user', 'images/avatar-5.jpg', 1, NOW() - INTERVAL 15 DAY),
(6, 'chuanwei_zhang', '$2b$10$8Ow/D8erlKfWX67EAxIM.e.f9UUxlG3sPR3sTxWdiVHblErNJ9FRG', 'chuanwei_zhang@shike.com', 'user', 'images/avatar-6.jpg', 1, NOW() - INTERVAL 12 DAY),
(7, 'bbq_chen', '$2b$10$oEuHDCnsj7YOMj8uA5NsLOp2MlnJaOGjiTz0JAeLkWShiD0qzfk8.', 'bbq_chen@shike.com', 'user', 'images/avatar-7.jpg', 1, NOW() - INTERVAL 9 DAY),
(8, 'sweet_liu', '$2b$10$KyROc1H7oDMzvlqcZCOK8u6uzC3pR2fwWKyIy1Vtn1qQ190ZBx5S6', 'sweet_liu@shike.com', 'user', 'images/avatar-8.jpg', 1, NOW() - INTERVAL 6 DAY),
(9, 'noodle_zhao', '$2b$10$cLH5r4Z8AbUFF/9u0wGTEufvsk2dWSMoxmqUiBWfnO2s9Be9XyC1G', 'noodle_zhao@shike.com', 'user', 'images/avatar-9.jpg', 1, NOW() - INTERVAL 4 DAY),
(10, 'canton_wu', '$2b$10$kPXsGuAd0WFqHddvTh5VceKKgpbljfG2xQetlcdn185eKz12w7GkW', 'canton_wu@shike.com', 'user', 'images/avatar-10.jpg', 1, NOW() - INTERVAL 2 DAY);

-- ========== 2. 品类 ==========
INSERT INTO qi_category (id, name, sort, status) VALUES
(1, '火锅', 1, 1),
(2, '川菜', 2, 1),
(3, '咖啡', 3, 1),
(4, '甜品', 4, 1),
(5, '日料', 5, 1),
(6, '烧烤', 6, 1),
(7, '面食', 7, 1),
(8, '粤菜', 8, 1);

-- ========== 3. 店铺 ==========
INSERT INTO qi_shop (id, category_id, name, summary, cover, content, address, x, y, open_time, close_time, avg_cost, rating, tags, stay_minutes, status, created_at) VALUES
(1, 1, '蜀九香老火锅', '手工牛油锅底，玉林路排队都要吃的成都老火锅', 'images/shop-1.jpg', '藏在玉林路小巷里的老牌火锅店，锅底用纯牛油加二十余种香料手工炒制，麻辣厚重却不燥。鲜切黄牛肉每日清晨到店，涮八秒即可入口。晚上七点后常常要等位，建议提前取号。', '成都市武侯区玉林西路 36 号', 32.50, 46.80, '10:00:00', '23:00:00', 128, 4.8, '火锅,川菜,麻辣', 90, 1, NOW() - INTERVAL 28 DAY),
(2, 2, '陈麻婆川菜馆', '百年川菜名店，麻婆豆腐一勺下饭', 'images/shop-2.jpg', '沿袭传统做法的川菜馆，麻婆豆腐麻辣鲜香、豆腐嫩而不散，水煮牛肉红亮诱人。店面是上世纪的老砖房改造，木桌木凳很有年代感，适合带外地朋友来体验地道川味。', '成都市青羊区西玉龙街 197 号', 41.20, 58.30, '11:00:00', '21:30:00', 88, 4.6, '川菜,家常,下饭', 75, 1, NOW() - INTERVAL 27 DAY),
(3, 3, '玉林小院咖啡', '开在玉林老院子里的手冲咖啡馆', 'images/shop-3.jpg', '咖啡师是返乡创业的年轻人，豆子每周新鲜烘焙。院子里种着三角梅，午后阳光透过藤架洒在木桌上，适合一个人带本书坐一下午。桂花拿铁是季节限定，甜度可以调整。', '成都市武侯区玉林东路 12 号附 3 号', 35.60, 44.20, '08:00:00', '22:00:00', 45, 4.7, '咖啡,甜品,拍照', 60, 1, NOW() - INTERVAL 25 DAY),
(4, 4, '甜心坊冰粉铺', '解放碑人气冰粉，手搓气泡看得见', 'images/shop-4.jpg', '冰粉每日现搓，气泡细密，红糖水用云南老红糖慢熬三小时。配料给得很足，山楂碎、葡萄干、花生碎一层层铺满。夏天傍晚门口会排起长队，冬天还有热糍粑供应。', '重庆市渝中区解放碑民权路 22 号', 68.40, 31.50, '10:30:00', '22:30:00', 32, 4.5, '甜品,冰粉,小吃', 45, 1, NOW() - INTERVAL 24 DAY),
(5, 5, '樱寿司居酒屋', '现握寿司配清酒，加班后的深夜食堂', 'images/shop-5.jpg', '店主曾在东京学艺八年，鱼生每日空运。吧台只有十二个座位，可以看到师傅握寿司的全过程。晚上九点后清酒第二壶半价，是附近上班族下班后的小据点。', '重庆市江北区观音桥北城天街 8 号', 62.10, 45.70, '11:30:00', '22:00:00', 158, 4.6, '日料,寿司,清酒', 80, 1, NOW() - INTERVAL 22 DAY),
(6, 6, '炭火江湖烧烤', '九眼桥边的炭火夜宵，啤酒配烤五花', 'images/shop-6.jpg', '坚持用果木炭现烤，五花肉烤到边缘微焦、油脂迸香。烤茄子铺满蒜蓉，上桌还在冒泡。凌晨两点仍有人声，是九眼桥一带码农和乐手的固定宵夜摊。', '成都市锦江区九眼桥宏济新路 5 号', 48.30, 52.60, '17:00:00', '02:00:00', 95, 4.4, '烧烤,夜宵,啤酒', 85, 1, NOW() - INTERVAL 20 DAY),
(7, 7, '老街豌杂面', '十八梯石阶下的豌豆杂酱面', 'images/shop-7.jpg', '面条是当天手工擀制，豌豆煮到起沙，杂酱用前夹肉炒足四十分钟。二两小面配一碗免费的面汤，是重庆人清晨最踏实的开始。店内只有六张桌子，早餐高峰需拼桌。', '重庆市渝中区十八梯老街 3 号', 70.20, 28.90, '07:30:00', '20:00:00', 30, 4.6, '面食,小面,早餐', 45, 1, NOW() - INTERVAL 18 DAY),
(8, 8, '粤香阁茶餐厅', '天府三街的早茶与干炒牛河', 'images/shop-8.jpg', '厨房由广东师傅掌勺，虾饺现包现蒸，皮薄得能看见里面的虾仁。周末上午十点前来喝早茶的人最多，一盅两件可以坐到中午。干炒牛河锅气十足，是老广同事的心头好。', '成都市高新区天府三街 88 号', 55.80, 71.40, '09:00:00', '21:00:00', 105, 4.5, '粤菜,早茶,点心', 70, 1, NOW() - INTERVAL 16 DAY),
(9, 1, '山城老灶火锅', '南滨路江景位，九宫格牛油老火锅', 'images/shop-9.jpg', '坐在南滨路靠窗的位置可以直接看到江对岸的灯火。九宫格锅底分区涮煮，脆毛肚七上八下十五秒最脆。老板是重庆本地人，坚持不用老油，锅底当天现炒。', '重庆市南岸区南滨路东原 1891 号', 74.60, 25.30, '11:00:00', '23:30:00', 118, 4.7, '火锅,重庆,牛油', 90, 1, NOW() - INTERVAL 14 DAY),
(10, 2, '巷子口冒菜川菜', '抚琴老巷的平价冒菜，附近居民的食堂', 'images/shop-10.jpg', '一份冒菜可以自选十几种配菜，红油汤底麻辣适中。藤椒鸡用青花椒现拌，麻味清冽。店面不大，但翻台快、分量足，是抚琴片区居民下班后最常光顾的小馆子。', '成都市金牛区抚琴西路 15 号', 28.90, 61.20, '10:00:00', '21:00:00', 48, 4.3, '川菜,冒菜,平价', 60, 1, NOW() - INTERVAL 12 DAY);

-- ========== 4. 菜品（每店至少 2 个，共 24 个） ==========
INSERT INTO qi_dish (id, shop_id, name, price, image, description, is_recommend, status) VALUES
(1, 1, '牛油麻辣锅底', 58.00, 'images/dish-1.jpg', '纯牛油加二十余种香料手工炒制，麻辣厚重、久煮不苦。', 1, 1),
(2, 1, '鲜切黄牛肉', 68.00, 'images/dish-2.jpg', '每日清晨到店的黄牛后腿肉，纹理清晰，涮八秒即可入口。', 1, 1),
(3, 1, '手打虾滑', 42.00, 'images/dish-3.jpg', '青虾仁手工捶打成泥，口感弹牙，带一丝回甜。', 0, 1),
(4, 2, '麻婆豆腐', 38.00, 'images/dish-4.jpg', '豆腐嫩而不散，麻辣鲜香烫，一勺就能下一碗米饭。', 1, 1),
(5, 2, '水煮牛肉', 68.00, 'images/dish-5.jpg', '牛肉片薄而嫩，红油滚烫，表面铺满蒜末与干辣椒。', 1, 1),
(6, 2, '鱼香肉丝', 36.00, 'images/dish-6.jpg', '酸甜咸辣平衡，木耳与笋丝爽脆，经典家常川味。', 0, 1),
(7, 3, '手冲耶加雪菲', 42.00, 'images/dish-7.jpg', '浅中烘焙，柑橘与茉莉花香明显，尾段回甘干净。', 1, 1),
(8, 3, '桂花拿铁', 32.00, 'images/dish-8.jpg', '秋季限定，桂花蜜与浓缩咖啡交融，甜度可调。', 0, 1),
(9, 4, '红糖冰粉', 12.00, 'images/dish-9.jpg', '手搓冰粉气泡细密，云南老红糖慢熬三小时，配料铺满。', 1, 1),
(10, 4, '芒果双皮奶', 22.00, 'images/dish-10.jpg', '奶皮厚实，芒果果肉现切，冰凉绵密不腻。', 1, 1),
(11, 5, '三文鱼刺身', 88.00, 'images/dish-11.jpg', '空运三文鱼厚切，油脂分布均匀，入口即化。', 1, 1),
(12, 5, '火炙鳗鱼寿司', 46.00, 'images/dish-12.jpg', '鳗鱼刷上自调蒲烧汁火炙，焦糖香与米香交织。', 1, 1),
(13, 5, '味噌汤', 15.00, 'images/dish-13.jpg', '白味噌加海带高汤，配豆腐与裙带菜，温润解腻。', 0, 1),
(14, 6, '烤五花肉', 26.00, 'images/dish-14.jpg', '果木炭现烤，边缘微焦，油脂迸香，配干辣椒面最佳。', 1, 1),
(15, 6, '蒜香烤茄子', 18.00, 'images/dish-15.jpg', '整只茄子剖开铺满蒜蓉，上桌时还在滋滋冒泡。', 1, 1),
(16, 7, '招牌豌杂面', 18.00, 'images/dish-16.jpg', '豌豆煮到起沙，杂酱用前夹肉炒足四十分钟，二两刚好。', 1, 1),
(17, 7, '红油抄手', 16.00, 'images/dish-17.jpg', '皮薄馅足，红油香而不燥，撒上葱花与芝麻。', 1, 1),
(18, 8, '虾饺皇', 28.00, 'images/dish-18.jpg', '现包现蒸，水晶皮薄透，内馅是整只鲜虾。', 1, 1),
(19, 8, '干炒牛河', 32.00, 'images/dish-19.jpg', '猛火快炒，河粉根根分明，锅气十足不油腻。', 1, 1),
(20, 8, '杨枝甘露', 24.00, 'images/dish-20.jpg', '芒果、西柚粒与椰浆层次分明，冰凉顺滑。', 0, 1),
(21, 9, '九宫格锅底', 52.00, 'images/dish-21.jpg', '牛油老火锅分九格，不同格子火候不同，涮煮更有讲究。', 1, 1),
(22, 9, '脆毛肚', 58.00, 'images/dish-22.jpg', '七上八下十五秒，脆嫩爽口，配蒜泥香油碟。', 1, 1),
(23, 10, '招牌冒菜', 32.00, 'images/dish-23.jpg', '十几种配菜自选，红油汤底麻辣适中，一人食刚好。', 1, 1),
(24, 10, '藤椒鸡', 38.00, 'images/dish-24.jpg', '青花椒现拌，麻味清冽，鸡肉紧实带汁。', 0, 1);

-- ========== 5. 收藏（不同用户收藏不同店铺） ==========
INSERT INTO qi_favorite (id, user_id, shop_id, created_at) VALUES
(1, 2, 1, NOW() - INTERVAL 20 DAY),
(2, 2, 3, NOW() - INTERVAL 18 DAY),
(3, 2, 8, NOW() - INTERVAL 11 DAY),
(4, 3, 2, NOW() - INTERVAL 17 DAY),
(5, 3, 10, NOW() - INTERVAL 13 DAY),
(6, 4, 4, NOW() - INTERVAL 16 DAY),
(7, 4, 3, NOW() - INTERVAL 9 DAY),
(8, 5, 5, NOW() - INTERVAL 15 DAY),
(9, 6, 1, NOW() - INTERVAL 14 DAY),
(10, 6, 9, NOW() - INTERVAL 8 DAY),
(11, 7, 6, NOW() - INTERVAL 12 DAY),
(12, 8, 4, NOW() - INTERVAL 7 DAY),
(13, 8, 8, NOW() - INTERVAL 5 DAY),
(14, 9, 7, NOW() - INTERVAL 3 DAY),
(15, 10, 8, NOW() - INTERVAL 1 DAY);

-- ========== 6. 评论（近 7 天，保证仪表盘折线有数据） ==========
INSERT INTO qi_comment (id, shop_id, user_id, content, rating, status, created_at) VALUES
(1, 1, 2, '锅底是真的香，牛油味很足，黄牛肉涮八秒嫩得不行，就是等位有点久。', 4.8, 1, NOW() - INTERVAL 6 DAY),
(2, 1, 6, '成都人认证的麻辣锅底，虾滑手打的能吃到虾肉颗粒，下次还来。', 4.7, 1, NOW() - INTERVAL 5 DAY),
(3, 2, 3, '麻婆豆腐太下饭了，一个人干了两碗米饭，水煮牛肉分量也足。', 4.6, 1, NOW() - INTERVAL 6 DAY),
(4, 2, 10, '老店的味道没变，就是饭点人多，建议错峰来吃。', 4.4, 1, NOW() - INTERVAL 4 DAY),
(5, 3, 4, '院子里的三角梅开了，手冲耶加很干净，坐一下午完全不觉得吵。', 4.9, 1, NOW() - INTERVAL 5 DAY),
(6, 3, 2, '桂花拿铁甜度刚好，店员会问口味偏好，细节很加分。', 4.7, 1, NOW() - INTERVAL 3 DAY),
(7, 4, 8, '冰粉气泡真的很多，红糖水浓稠不齁，夏天来一碗太舒服了。', 4.6, 1, NOW() - INTERVAL 4 DAY),
(8, 4, 4, '双皮奶的奶皮很厚，芒果也新鲜，就是店里座位少。', 4.3, 1, NOW() - INTERVAL 2 DAY),
(9, 5, 5, '三文鱼厚切很惊艳，吧台看师傅握寿司挺有意思，清酒选得也不错。', 4.8, 1, NOW() - INTERVAL 5 DAY),
(10, 5, 7, '加班到九点过来，人不多，鳗鱼寿司火炙的焦香很到位。', 4.5, 1, NOW() - INTERVAL 2 DAY),
(11, 6, 7, '烤五花肉边缘焦脆，配冰啤酒绝了，就是烟有点大。', 4.2, 1, NOW() - INTERVAL 3 DAY),
(12, 6, 3, '烤茄子蒜蓉给得实在，凌晨一点还有位子，夜宵首选。', 4.4, 1, NOW() - INTERVAL 1 DAY),
(13, 7, 9, '豌杂面豌豆起沙，杂酱香，二两配面汤是重庆早晨的正确打开方式。', 4.7, 1, NOW() - INTERVAL 6 DAY),
(14, 7, 10, '红油抄手香而不燥，价格也实在，就是桌子少要拼桌。', 4.5, 1, NOW() - INTERVAL 4 DAY),
(15, 8, 10, '虾饺皮薄馅足，干炒牛河锅气很足，广式早茶的味道对上了。', 4.6, 1, NOW() - INTERVAL 5 DAY),
(16, 8, 2, '周末十点来喝早茶，杨枝甘露冰凉解腻，适合慢慢吃。', 4.5, 1, NOW() - INTERVAL 2 DAY),
(17, 9, 6, '靠窗能看江景，九宫格涮毛肚十五秒真的一绝。', 4.9, 1, NOW() - INTERVAL 3 DAY),
(18, 9, 4, '锅底现炒的香味很正，没吃出老油味，放心。', 4.7, 1, NOW() - INTERVAL 1 DAY),
(19, 10, 3, '冒菜自选十几种配菜，二十多块吃得饱，附近打工人的食堂。', 4.3, 1, NOW() - INTERVAL 2 DAY),
(20, 10, 9, '藤椒鸡麻味很清冽，鸡肉紧实，下饭一流。', 4.4, 1, NOW() - INTERVAL 0 DAY),
(21, 1, 8, '第二次来了，锅底依然稳定，虾滑必点。', 4.8, 1, NOW() - INTERVAL 0 DAY),
(22, 4, 5, '红糖冰粉配料给得足，山楂碎酸酸的解腻，推荐。', 4.6, 1, NOW() - INTERVAL 0 DAY),
(23, 3, 9, '早上八点就开门，来一杯手冲再去上班，一天状态都好。', 4.7, 1, NOW() - INTERVAL 1 DAY),
(24, 5, 10, '味噌汤温润，寿司米温控得不错，深夜食堂的氛围很足。', 4.4, 1, NOW() - INTERVAL 0 DAY);

-- ========== 7. AI 探店路线规划 ==========
INSERT INTO qi_route_plan (id, user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice, created_at) VALUES
(1, 2, 30.00, 45.00, 300, 260, '火锅,川菜', '{"totalDistance":3.6,"totalCost":254,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","arriveTime":"09:30","leaveTime":"10:30","cost":45},{"order":2,"shopId":1,"shopName":"蜀九香老火锅","arriveTime":"11:20","leaveTime":"13:00","cost":128},{"order":3,"shopId":2,"shopName":"陈麻婆川菜馆","arriveTime":"17:30","leaveTime":"19:00","cost":81}]}', '上午先在玉林小院咖啡馆醒神，随后步行十分钟可达蜀九香，避开十二点后的排队高峰；下午安排陈麻婆川菜馆，注意两家川味较重，建议中间留出散步消食时间。', NOW() - INTERVAL 6 DAY),
(2, 3, 40.00, 58.00, 240, 180, '川菜,面食', '{"totalDistance":2.8,"totalCost":172,"stops":[{"order":1,"shopId":10,"shopName":"巷子口冒菜川菜","arriveTime":"11:00","leaveTime":"12:10","cost":48},{"order":2,"shopId":2,"shopName":"陈麻婆川菜馆","arriveTime":"13:00","leaveTime":"14:20","cost":88},{"order":3,"shopId":8,"shopName":"粤香阁茶餐厅","arriveTime":"15:30","leaveTime":"16:40","cost":36}]}', '以平价冒菜开场，再尝陈麻婆的经典川菜，最后用粤香阁的甜品收尾平衡口味；总步行距离约 2.8 公里，建议穿舒适鞋。', NOW() - INTERVAL 5 DAY),
(3, 4, 35.00, 44.00, 210, 120, '咖啡,甜品', '{"totalDistance":1.9,"totalCost":111,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","arriveTime":"14:00","leaveTime":"15:10","cost":42},{"order":2,"shopId":4,"shopName":"甜心坊冰粉铺","arriveTime":"16:00","leaveTime":"16:45","cost":32},{"order":3,"shopId":8,"shopName":"粤香阁茶餐厅","arriveTime":"17:30","leaveTime":"18:30","cost":37}]}', '下午茶路线，三个点位相距都在一公里内；冰粉铺傍晚会排队，建议提前半小时到，最后以杨枝甘露结束甜味之旅。', NOW() - INTERVAL 4 DAY),
(4, 5, 62.00, 46.00, 330, 300, '日料,咖啡', '{"totalDistance":4.2,"totalCost":235,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","arriveTime":"10:00","leaveTime":"11:00","cost":45},{"order":2,"shopId":5,"shopName":"樱寿司居酒屋","arriveTime":"12:00","leaveTime":"13:40","cost":158},{"order":3,"shopId":4,"shopName":"甜心坊冰粉铺","arriveTime":"15:20","leaveTime":"16:00","cost":32}]}', '咖啡开场后直奔樱寿司，吧台座位建议提前电话预留；三文鱼刺身适合中午吃，晚市价格更高。下午用一份冰粉降温。', NOW() - INTERVAL 4 DAY),
(5, 6, 48.00, 53.00, 270, 220, '烧烤,火锅', '{"totalDistance":3.1,"totalCost":205,"stops":[{"order":1,"shopId":9,"shopName":"山城老灶火锅","arriveTime":"17:30","leaveTime":"19:00","cost":118},{"order":2,"shopId":6,"shopName":"炭火江湖烧烤","arriveTime":"20:00","leaveTime":"21:30","cost":87}]}', '傍晚先吃九宫格火锅，再转场到九眼桥的炭火烧烤，两地步行约二十分钟；烧烤凌晨两点收摊，不用赶时间。', NOW() - INTERVAL 3 DAY),
(6, 7, 70.00, 29.00, 180, 130, '面食,甜品', '{"totalDistance":1.5,"totalCost":120,"stops":[{"order":1,"shopId":7,"shopName":"老街豌杂面","arriveTime":"08:00","leaveTime":"08:45","cost":30},{"order":2,"shopId":4,"shopName":"甜心坊冰粉铺","arriveTime":"10:30","leaveTime":"11:15","cost":32},{"order":3,"shopId":9,"shopName":"山城老灶火锅","arriveTime":"12:00","leaveTime":"13:30","cost":58}]}', '早餐吃十八梯的豌杂面最地道，随后沿石阶下行到解放碑吃冰粉；中午若还有胃口，南滨路的火锅店景观位值得一试。', NOW() - INTERVAL 3 DAY),
(7, 8, 55.00, 71.00, 240, 200, '粤菜,甜品', '{"totalDistance":2.4,"totalCost":188,"stops":[{"order":1,"shopId":8,"shopName":"粤香阁茶餐厅","arriveTime":"10:00","leaveTime":"11:40","cost":105},{"order":2,"shopId":3,"shopName":"玉林小院咖啡","arriveTime":"13:00","leaveTime":"14:00","cost":42},{"order":3,"shopId":4,"shopName":"甜心坊冰粉铺","arriveTime":"15:00","leaveTime":"15:45","cost":41}]}', '周末早茶建议十点前到粤香阁占位，一盅两件后去玉林小院喝手冲，最后以冰粉收尾；全程可地铁加步行组合。', NOW() - INTERVAL 2 DAY),
(8, 9, 28.00, 61.00, 300, 250, '川菜,面食,烧烤', '{"totalDistance":4.8,"totalCost":236,"stops":[{"order":1,"shopId":10,"shopName":"巷子口冒菜川菜","arriveTime":"11:30","leaveTime":"12:30","cost":48},{"order":2,"shopId":2,"shopName":"陈麻婆川菜馆","arriveTime":"13:10","leaveTime":"14:30","cost":88},{"order":3,"shopId":6,"shopName":"炭火江湖烧烤","arriveTime":"18:30","leaveTime":"20:00","cost":100}]}', '川菜一日游路线，中午两家川菜馆口味接近，建议第一家少点一份；晚上到九眼桥吃烧烤，附近打车方便。', NOW() - INTERVAL 2 DAY),
(9, 10, 68.00, 32.00, 210, 190, '日料,粤菜', '{"totalDistance":2.2,"totalCost":176,"stops":[{"order":1,"shopId":5,"shopName":"樱寿司居酒屋","arriveTime":"11:30","leaveTime":"13:00","cost":112},{"order":2,"shopId":8,"shopName":"粤香阁茶餐厅","arriveTime":"14:30","leaveTime":"15:40","cost":64}]}', '日料与粤菜的组合相对清淡，适合不想吃辣的一天；樱寿司午市性价比更高，粤香阁的虾饺值得单点一份。', NOW() - INTERVAL 1 DAY),
(10, 2, 33.00, 47.00, 260, 210, '咖啡,甜品,火锅', '{"totalDistance":3.4,"totalCost":203,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","arriveTime":"09:00","leaveTime":"10:00","cost":42},{"order":2,"shopId":4,"shopName":"甜心坊冰粉铺","arriveTime":"11:00","leaveTime":"11:45","cost":31},{"order":3,"shopId":1,"shopName":"蜀九香老火锅","arriveTime":"17:30","leaveTime":"19:10","cost":130}]}', '早上避开人流的咖啡路线，午后甜品过渡，晚上再战火锅；蜀九香建议下午五点前取号，能少等四十分钟。', NOW() - INTERVAL 0 DAY);
```

-- ========== 2026-12-04 首页大众点评化改造：扩展为 10 大分类并补充对应店铺 ==========
-- 1. 原有 8 个美食子类重命名为大众点评 10 大分类中的前 8 个（保留 id，不破坏店铺外键）
UPDATE qi_category SET name = CASE id WHEN 1 THEN '美食' WHEN 2 THEN '景点/周边游' WHEN 3 THEN '酒店/民宿' WHEN 4 THEN '休闲/玩乐' WHEN 5 THEN '猫眼电影' WHEN 6 THEN '丽人/美发' WHEN 7 THEN '美团外卖' WHEN 8 THEN 'KTV' ELSE name END, sort = CASE id WHEN 1 THEN 1 WHEN 2 THEN 2 WHEN 3 THEN 3 WHEN 4 THEN 4 WHEN 5 THEN 5 WHEN 6 THEN 6 WHEN 7 THEN 7 WHEN 8 THEN 8 ELSE sort END WHERE id BETWEEN 1 AND 8;

-- 2. 新增“健身/运动”“按摩/足疗”两个分类
INSERT INTO qi_category (id, name, sort, status) VALUES (9,'健身/运动',9,1),(10,'按摩/足疗',10,1);

-- 3. 原有 10 家美食店铺统一归入“美食”分类（店铺 ID 不变，收藏/评论/路线数据不受影响）
UPDATE qi_shop SET category_id=1 WHERE id BETWEEN 1 AND 10;

-- 4. 为其余 9 个分类各补充 2 家真实店铺（cover 复用已有本地图片，避免 404）
INSERT INTO qi_shop (category_id, name, summary, cover, content, address, x, y, open_time, close_time, avg_cost, rating, tags, stay_minutes, status) VALUES
(2,'锦里古街民俗游','川西民居老街，红灯笼与三国文化','images/dish-1.jpg','锦里是成都知名的步行商业街，青砖灰瓦的川西民居沿水渠排开。夜里红灯笼亮起，捏糖人、三大炮、皮影戏轮番上演，适合傍晚慢慢逛。','成都市武侯区锦里古街',34.00,52.00,'09:00:00','22:00:00',0,4.6,'景点,古街,免费',90,1),
(2,'宽窄巷子慢游','老成都的市井烟火与茶馆','images/dish-2.jpg','宽巷子、窄巷子、井巷子三条平行小巷组成，老院墙、灰瓦顶保留着清末民初的风貌。找一家茶馆掏耳朵、喝碗盖碗茶，就是地道的成都下午。','成都市青羊区宽窄巷子',30.00,55.00,'08:00:00','23:00:00',0,4.5,'景点,茶馆,文艺',90,1),
(3,'云端江景酒店','解放碑高层落地窗夜景房','images/dish-3.jpg','位于解放碑核心地段的高层酒店，落地窗正对江景与城市天际线。房间隔音好、床品舒服，前台可代订两江游船票，适合商务与情侣出行。','重庆市渝中区解放碑五一路 1 号',66.00,30.00,'00:00:00','23:59:00',488,4.7,'酒店,江景,商务',60,1),
(3,'古镇院落民宿','磁器口青石板巷里的小院','images/dish-4.jpg','藏在磁器口后街的独立院落民宿，保留了穿斗式木结构。院子里种着黄桷兰，老板会做手冲咖啡，清晨安静得能听见嘉陵江的船鸣。','重庆市沙坪坝区磁器口正街 28 号',60.00,36.00,'00:00:00','23:59:00',328,4.6,'民宿,古镇,文艺',60,1),
(4,'迷雾剧本杀推理馆','沉浸式实景剧本，周末组队首选','images/dish-5.jpg','三十多个原创剧本，情感、硬核、欢乐本齐全，DM 带本专业。实景房布景细致，搜证环节代入感强，是朋友聚会和团建的热门选择。','成都市锦江区春熙路第一城 B 座 18 楼',40.00,48.00,'13:00:00','24:00:00',128,4.5,'休闲,剧本杀,聚会',120,1),
(4,'老友记桌游吧','百款桌游任选，饮料畅饮','images/dish-6.jpg','超过一百款正版桌游，从入门到重度策略都有，店员会耐心讲解规则。大厅适合 6-8 人开黑，也有独立包间，饮料和小食自助。','成都市成华区建设路万科钻石广场 3 楼',44.00,42.00,'11:00:00','23:30:00',58,4.3,'休闲,桌游,聚会',90,1),
(5,'万达影城（金牛店）','IMAX 激光厅，新片同步上映','images/dish-7.jpg','拥有 IMAX 激光厅和杜比全景声厅，银幕亮度高、声场定位准。座椅宽敞，爆米花是现做的焦糖口味，是看大片的首选影院。','成都市金牛区一环路北三段万达广场 4 楼',36.00,58.00,'09:00:00','24:00:00',45,4.4,'电影,IMAX,约会',120,1),
(5,'百丽宫影城（太古里店）','市中心轻奢影院，真皮座椅','images/dish-8.jpg','位于太古里的轻奢影院，全部采用真皮电动座椅，可调节角度。候影区有精品咖啡吧，适合约会，散场后还能在太古里逛逛。','成都市锦江区中纱帽街 8 号太古里 M 层',39.00,47.00,'09:30:00','24:00:00',68,4.6,'电影,轻奢,约会',120,1),
(6,'丝域造型（银泰店）','烫染剪护，总监亲自主理','images/dish-9.jpg','总监团队平均从业十年以上，擅长根据脸型和气质设计发型。使用一线品牌染膏，染后发质不干涩，还提供头皮护理和肩颈放松。','成都市高新区天府大道银泰中心 in99 3 楼',52.00,65.00,'10:00:00','22:00:00',168,4.5,'丽人,美发,造型',60,1),
(6,'花漾美甲美睫','ins 风美甲，款式任选','images/dish-10.jpg','上千款美甲款式可选，猫眼、碎钻、法式、手绘都能做。美甲师细心，修手干净，美睫用的是貂毛，根根分明不扎眼，保持度可达一个月。','重庆市江北区观音桥大融城 2 楼',61.00,44.00,'10:30:00','21:30:00',98,4.4,'丽人,美甲,美睫',60,1),
(7,'美团外卖·品质工作餐','30 分钟送达，热乎到手','images/shop-1.jpg','精选品质商家工作餐，荤素搭配、米饭管够。下单后平均 30 分钟送达，餐盒密封好不撒漏，是工作日午餐的省心之选。','外卖专送（全城配送）',50.00,50.00,'07:00:00','23:00:00',28,4.2,'外卖,快餐,便当',30,1),
(7,'美团外卖·下午茶合集','咖啡甜品一站送到工位','images/shop-2.jpg','集合了全城热门咖啡与甜品店，拿铁、千层、巴斯克都能点。下午茶时段满减优惠多，适合办公室凑单分享，下午三点准时回血。','外卖专送（全城配送）',51.00,51.00,'08:00:00','22:00:00',38,4.3,'外卖,咖啡,甜品',30,1),
(8,'好乐迪量贩 KTV','海量曲库，包厢干净隔音好','images/shop-3.jpg','包厢从迷你到 Party 房齐全，曲库更新快，新歌上线同步。音响经过定期调试，麦克风无杂音，工作日下午场性价比很高，适合学生聚会。','成都市锦江区红星路三段银石广场 7 楼',41.00,46.00,'11:00:00','02:00:00',88,4.4,'KTV,唱歌,聚会',180,1),
(8,'欢乐迪氧吧 KTV','平价欢唱，学生党聚集地','images/shop-4.jpg','主打平价氧吧 KTV，包厢带新风系统，唱歌不闷。酒水可以自带一部分，前台有自助零食柜，是大学城一带学生周末固定据点。','重庆市沙坪坝区三峡广场步行街 6 楼',58.00,38.00,'10:00:00','01:00:00',58,4.2,'KTV,唱歌,平价',180,1),
(9,'超级猩猩健身舱','按次付费，团课燃脂','images/shop-5.jpg','按次付费的团课健身舱，无需办年卡。课程涵盖搏击、瑜伽、单车、力量塑形，教练带动气氛好，一节 45 分钟高效燃脂，适合上班族碎片时间锻炼。','成都市高新区天府软件园 E 区 1 楼',54.00,68.00,'07:00:00','22:00:00',79,4.6,'健身,团课,燃脂',60,1),
(9,'乐刻 24h 健身房','全天开放，月卡无推销','images/shop-6.jpg','24 小时自助健身房，扫码入场，月卡平价且无推销。器械区覆盖有氧到力量，还有独立团操房，深夜加班后也能来撸铁，是自律党的福音。','重庆市渝中区大坪龙湖时代天街 A 馆 5 楼',64.00,33.00,'00:00:00','23:59:00',129,4.5,'健身,24h,月卡',90,1),
(10,'华夏良子足道','中医推拿，缓解久坐疲劳','images/shop-7.jpg','主打中医经络推拿与足道，技师持证上岗，手法沉稳。包房干净整洁，提供茶水和简餐，久坐族做完全身舒展，是下班后放松的好去处。','成都市武侯区人民南路四段 22 号',33.00,50.00,'11:00:00','24:00:00',168,4.5,'按摩,足道,推拿',90,1),
(10,'泰合玺泰式按摩','正宗泰式 SPA，柠檬草香薰','images/shop-8.jpg','纯正泰式按摩 SPA，技师来自泰国，从足浴到拉背手法地道。房间弥漫柠檬草香薰，配有独立淋浴，做完还有芒果糯米饭，一秒穿越清迈。','重庆市渝北区新光天地 B 区 6 楼',67.00,40.00,'11:00:00','23:00:00',238,4.6,'按摩,泰式,SPA',90,1);

-- ========== 2026-12-04 非美食店铺封面图替换：让图片与店铺文字内容一一对应 ==========
-- 新增 18 张 AI 生成图片（frontend/images/cat-*.jpg），分别匹配景点/酒店/休闲/电影/丽人/外卖/KTV/健身/按摩 9 个分类
-- 将 id 13~30 的非美食店铺 cover 从食物图替换为对应场景图
UPDATE qi_shop SET cover = CASE id
  WHEN 13 THEN 'images/cat-jinli.jpg'
  WHEN 14 THEN 'images/cat-kuanzhai.jpg'
  WHEN 15 THEN 'images/cat-hotel-river.jpg'
  WHEN 16 THEN 'images/cat-homestay.jpg'
  WHEN 17 THEN 'images/cat-script.jpg'
  WHEN 18 THEN 'images/cat-boardgame.jpg'
  WHEN 19 THEN 'images/cat-cinema1.jpg'
  WHEN 20 THEN 'images/cat-cinema2.jpg'
  WHEN 21 THEN 'images/cat-hair.jpg'
  WHEN 22 THEN 'images/cat-nail.jpg'
  WHEN 23 THEN 'images/cat-takeout1.jpg'
  WHEN 24 THEN 'images/cat-takeout2.jpg'
  WHEN 25 THEN 'images/cat-ktv1.jpg'
  WHEN 26 THEN 'images/cat-ktv2.jpg'
  WHEN 27 THEN 'images/cat-gym1.jpg'
  WHEN 28 THEN 'images/cat-gym2.jpg'
  WHEN 29 THEN 'images/cat-massage1.jpg'
  WHEN 30 THEN 'images/cat-massage2.jpg'
  ELSE cover
END WHERE id BETWEEN 13 AND 30;


## 2026-12-07 feed 帖子接口：qi_comment 加 like_count 并灌入种子帖子

```sql
ALTER TABLE `qi_comment` ADD COLUMN `like_count` INT NOT NULL DEFAULT 0 COMMENT '点赞数' AFTER `rating`;
TRUNCATE TABLE `qi_comment`;
INSERT INTO `qi_comment` (`id`,`content`,`rating`,`shop_id`,`user_id`,`like_count`,`created_at`) VALUES
(1,'大连仙品！！！！新出的好好吃啊啊啊！！！！虾滑Q弹，毛肚脆得发亮，辣油香气直接扑脸，排队两小时也值了！',5,1,1,102,'2026-12-07 14:00:00'),
(2,'寿星看这里 大连5家自助免单汇总！生日当天凭身份证全单免掉，有旋转火锅、日式烤肉、海鲜自助，整理了一晚上，赶紧收藏！',4,23,5,215,'2026-12-07 16:00:00'),
(3,'上海首店！！！日料天花板终于来了 人均400+，老板从东京吉兆派过来的主厨，手杀蓝鳍金枪鱼大腹 入口即化 推荐！',4,3,2,88,'2026-12-07 11:20:00'),
(4,'周末溜娃好去处！新开的动物园比野生动物园还大 门票才35 里面有小熊猫 梅花鹿 考拉 孩子们玩到不肯走',5,6,3,156,'2026-12-07 15:30:00'),
(5,'挖到一家宝藏咖啡店！手冲埃塞俄比亚耶加雪菲 花香爆炸 老板自己烘豆 冰拿铁是夏天的本命',4,4,4,74,'2026-12-07 10:45:00'),
(6,'救命！这张双人床照谁顶得住 新开的民宿在半山腰 推窗见云海 晚上还能看银河 300一晚值炸了',4,11,5,199,'2026-12-07 16:30:00'),
(7,'避雷！！！网红奶茶店排队3小时 就是普通奶茶加珍珠 性价比巨低 不推荐 浪费时间浪费钱',2,5,1,67,'2026-12-07 09:10:00'),
(8,'成都苍蝇馆子打卡 开了20年只卖兔头 7块一个 麻辣鲜香 排队40分钟 值！',5,1,2,134,'2026-12-07 13:00:00'),
(9,'去三亚必吃这家海鲜加工店 老板是四川人 做的辣炒螃蟹绝了 皮皮虾也新鲜 人均200管饱',4,7,3,95,'2026-12-07 12:30:00'),
(10,'广州早茶天花板！虾饺皮薄馅大 凤爪入口即化 流沙包真的会流心 排队1小时',5,8,4,178,'2026-12-07 15:00:00'),
(11,'重庆小面哪家强？这家藏在巷子里的开了30年 麻辣鲜香 5元一碗 早上来吃全是本地人',5,2,5,145,'2026-12-07 10:00:00'),
(12,'杭州西湖边这家素食店 装修禅意十足 28元一位自助 菜品丰富 吃素的朋友别错过',4,9,1,55,'2026-12-07 14:20:00'),
(13,'南京盐水鸭哪家正宗？这家开了40年的老店 每天现卤现切 肥而不腻 带回去给家人必买',4,10,2,89,'2026-12-07 11:00:00'),
(14,'西安肉夹馍测评 这次我们吃了10家 最正宗的是这家腊汁肉夹馍 12块 肉多到爆汁',4,12,3,167,'2026-12-07 16:10:00'),
(15,'武汉热干面哪家好吃？这家老字号开了25年 面条筋道 芝麻酱香浓 6块钱一碗',4,13,4,112,'2026-12-07 13:30:00'),
(16,'深圳椰子鸡测评 我们吃了8家 这一家椰汁最纯 鸡肉最嫩 汤底清甜 人均150',4,14,5,128,'2026-12-07 15:40:00'),
(17,'北京烤鸭探店 果木炭火挂炉烤鸭 皮脆肉嫩 配薄饼黄瓜丝甜面酱 人均280',5,15,1,201,'2026-12-07 16:20:00'),
(18,'苏州松鼠桂鱼 这道菜做得绝了 酸甜可口 鱼肉外酥里嫩 摆盘精致 人均200',4,16,2,78,'2026-12-07 12:00:00'),
(19,'厦门沙茶面测评 5家网红店对比 这家最正宗 汤底浓郁 料足 20块一碗管饱',4,17,3,142,'2026-12-07 14:50:00'),
(20,'青岛啤酒屋探店 原浆啤酒现打 泡沫细密 配蛤蜊 烤鱿鱼 人均100 爽翻',5,18,4,188,'2026-12-07 16:45:00');
```


-- 2026-12-13 补充：qi_route_plan 测试数据补足到 9 条（评分项 15 要求每表不少于 8 条）
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (3, 32.5, 46.8, 480, 600, '火锅,川菜', '{"totalDistance":2.8,"totalCost":128,"totalMinutesUsed":420,"stops":[{"order":1,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":128,"rating":4.8,"reason":"距离上一站 0.4 公里，评分 4.8，人均 128 元，营业至 23:00"},{"order":2,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":0,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 0 元，营业至 22:00"},{"order":3,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":0,"rating":4.5,"reason":"距离上一站 1.0 公里，评分 4.5，人均 0 元，营业至 23:00"}]}', '为你规划了 3 站路线：蜀九香老火锅 → 锦里古街民俗游 → 宽窄巷子慢游。全程约 2.8 公里，预计消费 128 元，用时约 420 分钟。预算还剩约 472 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (4, 35.6, 44.2, 240, 260, '咖啡,甜品', '{"totalDistance":1.6,"totalCost":96,"totalMinutesUsed":210,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","address":"成都市武侯区玉林东路 12 号附 3 号","x":35.6,"y":44.2,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":45,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 45 元，营业至 22:00"},{"order":2,"shopId":5,"shopName":"樱寿司居酒屋","address":"重庆市江北区观音桥北城天街 8 号","x":62.1,"y":45.7,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":158,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 158 元，营业至 22:00"},{"order":3,"shopId":6,"shopName":"炭火江湖烧烤","address":"成都市锦江区九眼桥宏济新路 5 号","x":48.3,"y":52.6,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":95,"rating":4.4,"reason":"距离上一站 1.0 公里，评分 4.4，人均 95 元，营业至 02:00"}]}', '为你规划了 3 站路线：玉林小院咖啡 → 樱寿司居酒屋 → 炭火江湖烧烤。全程约 1.6 公里，预计消费 96 元，用时约 210 分钟。预算还剩约 164 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (5, 74.6, 25.3, 480, 900, '火锅,日料', '{"totalDistance":4.1,"totalCost":316,"totalMinutesUsed":455,"stops":[{"order":1,"shopId":9,"shopName":"山城老灶火锅","address":"重庆市南岸区南滨路东原 1891 号","x":74.6,"y":25.3,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":118,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 118 元，营业至 23:30"},{"order":2,"shopId":10,"shopName":"巷子口冒菜川菜","address":"成都市金牛区抚琴西路 15 号","x":28.9,"y":61.2,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":48,"rating":4.3,"reason":"距离上一站 0.7 公里，评分 4.3，人均 48 元，营业至 21:00"}]}', '为你规划了 2 站路线：山城老灶火锅 → 巷子口冒菜川菜。全程约 4.1 公里，预计消费 316 元，用时约 455 分钟。预算还剩约 584 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (6, 30, 55, 240, 180, '面食,小吃', '{"totalDistance":1.2,"totalCost":62,"totalMinutesUsed":180,"stops":[{"order":1,"shopId":7,"shopName":"老街豌杂面","address":"重庆市渝中区十八梯老街 3 号","x":70.2,"y":28.9,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":30,"rating":4.6,"reason":"距离上一站 0.4 公里，评分 4.6，人均 30 元，营业至 20:00"},{"order":2,"shopId":8,"shopName":"粤香阁茶餐厅","address":"成都市高新区天府三街 88 号","x":55.8,"y":71.4,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":105,"rating":4.5,"reason":"距离上一站 0.7 公里，评分 4.5，人均 105 元，营业至 21:00"}]}', '为你规划了 2 站路线：老街豌杂面 → 粤香阁茶餐厅。全程约 1.2 公里，预计消费 62 元，用时约 180 分钟。预算还剩约 118 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (7, 39, 47, 480, 500, '烧烤,粤菜', '{"totalDistance":3.5,"totalCost":205,"totalMinutesUsed":430,"stops":[{"order":1,"shopId":15,"shopName":"云端江景酒店","address":"重庆市渝中区解放碑五一路 1 号","x":66,"y":30,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":488,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 488 元，营业至 23:59"},{"order":2,"shopId":16,"shopName":"古镇院落民宿","address":"重庆市沙坪坝区磁器口正街 28 号","x":60,"y":36,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":328,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 328 元，营业至 23:59"},{"order":3,"shopId":17,"shopName":"迷雾剧本杀推理馆","address":"成都市锦江区春熙路第一城 B 座 18 楼","x":40,"y":48,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":128,"rating":4.5,"reason":"距离上一站 1.0 公里，评分 4.5，人均 128 元，营业至 24:00"}]}', '为你规划了 3 站路线：云端江景酒店 → 古镇院落民宿 → 迷雾剧本杀推理馆。全程约 3.5 公里，预计消费 205 元，用时约 430 分钟。预算还剩约 295 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (8, 33, 50, 240, 320, '甜品,咖啡', '{"totalDistance":1.9,"totalCost":88,"totalMinutesUsed":200,"stops":[{"order":1,"shopId":4,"shopName":"甜心坊冰粉铺","address":"重庆市渝中区解放碑民权路 22 号","x":68.4,"y":31.5,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":32,"rating":4.5,"reason":"距离上一站 0.4 公里，评分 4.5，人均 32 元，营业至 22:30"},{"order":2,"shopId":6,"shopName":"炭火江湖烧烤","address":"成都市锦江区九眼桥宏济新路 5 号","x":48.3,"y":52.6,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":95,"rating":4.4,"reason":"距离上一站 0.7 公里，评分 4.4，人均 95 元，营业至 02:00"}]}', '为你规划了 2 站路线：甜心坊冰粉铺 → 炭火江湖烧烤。全程约 1.9 公里，预计消费 88 元，用时约 200 分钟。预算还剩约 232 元，可留作加菜或饮品。');
INSERT INTO qi_route_plan (user_id, start_x, start_y, total_minutes, budget, taste_tags, plan_json, ai_advice) VALUES (9, 80, 40, 480, 700, '景点,火锅', '{"totalDistance":5,"totalCost":168,"totalMinutesUsed":470,"stops":[{"order":1,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":0,"rating":4.6,"reason":"距离上一站 0.4 公里，评分 4.6，人均 0 元，营业至 22:00"},{"order":2,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":0,"rating":4.5,"reason":"距离上一站 0.7 公里，评分 4.5，人均 0 元，营业至 23:00"},{"order":3,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":128,"rating":4.8,"reason":"距离上一站 1.0 公里，评分 4.8，人均 128 元，营业至 23:00"}]}', '为你规划了 3 站路线：锦里古街民俗游 → 宽窄巷子慢游 → 蜀九香老火锅。全程约 5 公里，预计消费 168 元，用时约 470 分钟。预算还剩约 532 元，可留作加菜或饮品。');
