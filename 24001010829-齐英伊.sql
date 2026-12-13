-- 姓名：齐英伊 | 学号：24001010829
-- 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
-- 说明：食刻（shike-food）数据库导出文件，含全部建表语句与测试数据，可直接重建数据库
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `qi_shike_food` DEFAULT CHARACTER SET utf8mb4;
USE `qi_shike_food`;

-- ---------------------------- qi_category ----------------------------
DROP TABLE IF EXISTS `qi_category`;
CREATE TABLE `qi_category` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '品类ID',
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '品类名称',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序值，越小越靠前',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态：1显示 0隐藏',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_qi_category_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='美食品类表';

INSERT INTO `qi_category` (`id`, `name`, `sort`, `status`) VALUES
(1, '美食', 1, 1),
(2, '景点/周边游', 2, 1),
(3, '酒店/民宿', 3, 1),
(4, '休闲/玩乐', 4, 1),
(5, '猫眼电影', 5, 1),
(6, '丽人/美发', 6, 1),
(7, '美团外卖', 7, 1),
(8, 'KTV', 8, 1),
(9, '健身/运动', 9, 1),
(10, '按摩/足疗', 10, 1);

-- ---------------------------- qi_shop ----------------------------
DROP TABLE IF EXISTS `qi_shop`;
CREATE TABLE `qi_shop` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '店铺ID',
  `category_id` int unsigned NOT NULL COMMENT '所属品类ID',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '店铺名称',
  `summary` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '一句话简介',
  `cover` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '封面图路径',
  `content` text COLLATE utf8mb4_unicode_ci COMMENT '店铺详情',
  `address` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '门店地址',
  `x` decimal(6,2) NOT NULL DEFAULT '0.00' COMMENT '地图横坐标（10~90）',
  `y` decimal(6,2) NOT NULL DEFAULT '0.00' COMMENT '地图纵坐标（10~90）',
  `open_time` time DEFAULT NULL COMMENT '开始营业时间',
  `close_time` time DEFAULT NULL COMMENT '结束营业时间',
  `avg_cost` int NOT NULL DEFAULT '0' COMMENT '人均消费（元）',
  `rating` decimal(2,1) NOT NULL DEFAULT '5.0' COMMENT '综合评分',
  `tags` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '标签，英文逗号分隔',
  `stay_minutes` int NOT NULL DEFAULT '60' COMMENT '建议停留分钟数',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态：1上架 0下架',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_qi_shop_category` (`category_id`),
  KEY `idx_qi_shop_created_at` (`created_at`),
  KEY `idx_qi_shop_status` (`status`),
  CONSTRAINT `fk_qi_shop_category` FOREIGN KEY (`category_id`) REFERENCES `qi_category` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺表';

INSERT INTO `qi_shop` (`id`, `category_id`, `name`, `summary`, `cover`, `content`, `address`, `x`, `y`, `open_time`, `close_time`, `avg_cost`, `rating`, `tags`, `stay_minutes`, `status`, `created_at`) VALUES
(1, 1, '蜀九香老火锅', '手工牛油锅底，玉林路排队都要吃的成都老火锅', 'images/shop-1.jpg', '藏在玉林路小巷里的老牌火锅店，锅底用纯牛油加二十余种香料手工炒制，麻辣厚重却不燥。鲜切黄牛肉每日清晨到店，涮八秒即可入口。晚上七点后常常要等位，建议提前取号。', '成都市武侯区玉林西路 36 号', '32.50', '46.80', '10:00:00', '23:00:00', 128, '4.8', '火锅,川菜,麻辣', 90, 1, '2026-11-05 08:38:18'),
(2, 1, '陈麻婆川菜馆', '百年川菜名店，麻婆豆腐一勺下饭', 'images/shop-2.jpg', '沿袭传统做法的川菜馆，麻婆豆腐麻辣鲜香、豆腐嫩而不散，水煮牛肉红亮诱人。店面是上世纪的老砖房改造，木桌木凳很有年代感，适合带外地朋友来体验地道川味。', '成都市青羊区西玉龙街 197 号', '41.20', '58.30', '11:00:00', '21:30:00', 88, '4.6', '川菜,家常,下饭', 75, 1, '2026-11-06 08:38:18'),
(3, 1, '玉林小院咖啡', '开在玉林老院子里的手冲咖啡馆', 'images/shop-3.jpg', '咖啡师是返乡创业的年轻人，豆子每周新鲜烘焙。院子里种着三角梅，午后阳光透过藤架洒在木桌上，适合一个人带本书坐一下午。桂花拿铁是季节限定，甜度可以调整。', '成都市武侯区玉林东路 12 号附 3 号', '35.60', '44.20', '08:00:00', '22:00:00', 45, '4.7', '咖啡,甜品,拍照', 60, 1, '2026-11-08 08:38:18'),
(4, 1, '甜心坊冰粉铺', '解放碑人气冰粉，手搓气泡看得见', 'images/shop-4.jpg', '冰粉每日现搓，气泡细密，红糖水用云南老红糖慢熬三小时。配料给得很足，山楂碎、葡萄干、花生碎一层层铺满。夏天傍晚门口会排起长队，冬天还有热糍粑供应。', '重庆市渝中区解放碑民权路 22 号', '68.40', '31.50', '10:30:00', '22:30:00', 32, '4.5', '甜品,冰粉,小吃', 45, 1, '2026-11-09 08:38:18'),
(5, 1, '樱寿司居酒屋', '现握寿司配清酒，加班后的深夜食堂', 'images/shop-5.jpg', '店主曾在东京学艺八年，鱼生每日空运。吧台只有十二个座位，可以看到师傅握寿司的全过程。晚上九点后清酒第二壶半价，是附近上班族下班后的小据点。', '重庆市江北区观音桥北城天街 8 号', '62.10', '45.70', '11:30:00', '22:00:00', 158, '4.6', '日料,寿司,清酒', 80, 1, '2026-11-11 08:38:18'),
(6, 1, '炭火江湖烧烤', '九眼桥边的炭火夜宵，啤酒配烤五花', 'images/shop-6.jpg', '坚持用果木炭现烤，五花肉烤到边缘微焦、油脂迸香。烤茄子铺满蒜蓉，上桌还在冒泡。凌晨两点仍有人声，是九眼桥一带码农和乐手的固定宵夜摊。', '成都市锦江区九眼桥宏济新路 5 号', '48.30', '52.60', '17:00:00', '02:00:00', 95, '4.4', '烧烤,夜宵,啤酒', 85, 1, '2026-11-13 08:38:18'),
(7, 1, '老街豌杂面', '十八梯石阶下的豌豆杂酱面', 'images/shop-7.jpg', '面条是当天手工擀制，豌豆煮到起沙，杂酱用前夹肉炒足四十分钟。二两小面配一碗免费的面汤，是重庆人清晨最踏实的开始。店内只有六张桌子，早餐高峰需拼桌。', '重庆市渝中区十八梯老街 3 号', '70.20', '28.90', '07:30:00', '20:00:00', 30, '4.6', '面食,小面,早餐', 45, 1, '2026-11-15 08:38:18'),
(8, 1, '粤香阁茶餐厅', '天府三街的早茶与干炒牛河', 'images/shop-8.jpg', '厨房由广东师傅掌勺，虾饺现包现蒸，皮薄得能看见里面的虾仁。周末上午十点前来喝早茶的人最多，一盅两件可以坐到中午。干炒牛河锅气十足，是老广同事的心头好。', '成都市高新区天府三街 88 号', '55.80', '71.40', '09:00:00', '21:00:00', 105, '4.5', '粤菜,早茶,点心', 70, 1, '2026-11-17 08:38:18'),
(9, 1, '山城老灶火锅', '南滨路江景位，九宫格牛油老火锅', 'images/shop-9.jpg', '坐在南滨路靠窗的位置可以直接看到江对岸的灯火。九宫格锅底分区涮煮，脆毛肚七上八下十五秒最脆。老板是重庆本地人，坚持不用老油，锅底当天现炒。', '重庆市南岸区南滨路东原 1891 号', '74.60', '25.30', '11:00:00', '23:30:00', 118, '4.7', '火锅,重庆,牛油', 90, 1, '2026-11-19 08:38:18'),
(10, 1, '巷子口冒菜川菜', '抚琴老巷的平价冒菜，附近居民的食堂', 'images/shop-10.jpg', '一份冒菜可以自选十几种配菜，红油汤底麻辣适中。藤椒鸡用青花椒现拌，麻味清冽。店面不大，但翻台快、分量足，是抚琴片区居民下班后最常光顾的小馆子。', '成都市金牛区抚琴西路 15 号', '28.90', '61.20', '10:00:00', '21:00:00', 48, '4.3', '川菜,冒菜,平价', 60, 1, '2026-11-21 08:38:18'),
(13, 2, '锦里古街民俗游', '川西民居老街，红灯笼与三国文化', 'images/cat-jinli.jpg', '锦里是成都知名的步行商业街，青砖灰瓦的川西民居沿水渠排开。夜里红灯笼亮起，捏糖人、三大炮、皮影戏轮番上演，适合傍晚慢慢逛。', '成都市武侯区锦里古街', '34.00', '52.00', '09:00:00', '22:00:00', 0, '4.6', '景点,古街,免费', 90, 1, '2026-12-04 11:38:48'),
(14, 2, '宽窄巷子慢游', '老成都的市井烟火与茶馆', 'images/cat-kuanzhai.jpg', '宽巷子、窄巷子、井巷子三条平行小巷组成，老院墙、灰瓦顶保留着清末民初的风貌。找一家茶馆掏耳朵、喝碗盖碗茶，就是地道的成都下午。', '成都市青羊区宽窄巷子', '30.00', '55.00', '08:00:00', '23:00:00', 0, '4.5', '景点,茶馆,文艺', 90, 1, '2026-12-04 11:38:48'),
(15, 3, '云端江景酒店', '解放碑高层落地窗夜景房', 'images/cat-hotel-river.jpg', '位于解放碑核心地段的高层酒店，落地窗正对江景与城市天际线。房间隔音好、床品舒服，前台可代订两江游船票，适合商务与情侣出行。', '重庆市渝中区解放碑五一路 1 号', '66.00', '30.00', '00:00:00', '23:59:00', 488, '4.7', '酒店,江景,商务', 60, 1, '2026-12-04 11:38:48'),
(16, 3, '古镇院落民宿', '磁器口青石板巷里的小院', 'images/cat-homestay.jpg', '藏在磁器口后街的独立院落民宿，保留了穿斗式木结构。院子里种着黄桷兰，老板会做手冲咖啡，清晨安静得能听见嘉陵江的船鸣。', '重庆市沙坪坝区磁器口正街 28 号', '60.00', '36.00', '00:00:00', '23:59:00', 328, '4.6', '民宿,古镇,文艺', 60, 1, '2026-12-04 11:38:48'),
(17, 4, '迷雾剧本杀推理馆', '沉浸式实景剧本，周末组队首选', 'images/cat-script.jpg', '三十多个原创剧本，情感、硬核、欢乐本齐全，DM 带本专业。实景房布景细致，搜证环节代入感强，是朋友聚会和团建的热门选择。', '成都市锦江区春熙路第一城 B 座 18 楼', '40.00', '48.00', '13:00:00', '24:00:00', 128, '4.5', '休闲,剧本杀,聚会', 120, 1, '2026-12-04 11:38:48'),
(18, 4, '老友记桌游吧', '百款桌游任选，饮料畅饮', 'images/cat-boardgame.jpg', '超过一百款正版桌游，从入门到重度策略都有，店员会耐心讲解规则。大厅适合 6-8 人开黑，也有独立包间，饮料和小食自助。', '成都市成华区建设路万科钻石广场 3 楼', '44.00', '42.00', '11:00:00', '23:30:00', 58, '4.3', '休闲,桌游,聚会', 90, 1, '2026-12-04 11:38:48'),
(19, 5, '万达影城（金牛店）', 'IMAX 激光厅，新片同步上映', 'images/cat-cinema1.jpg', '拥有 IMAX 激光厅和杜比全景声厅，银幕亮度高、声场定位准。座椅宽敞，爆米花是现做的焦糖口味，是看大片的首选影院。', '成都市金牛区一环路北三段万达广场 4 楼', '36.00', '58.00', '09:00:00', '24:00:00', 45, '4.4', '电影,IMAX,约会', 120, 1, '2026-12-04 11:38:48'),
(20, 5, '百丽宫影城（太古里店）', '市中心轻奢影院，真皮座椅', 'images/cat-cinema2.jpg', '位于太古里的轻奢影院，全部采用真皮电动座椅，可调节角度。候影区有精品咖啡吧，适合约会，散场后还能在太古里逛逛。', '成都市锦江区中纱帽街 8 号太古里 M 层', '39.00', '47.00', '09:30:00', '24:00:00', 68, '4.6', '电影,轻奢,约会', 120, 1, '2026-12-04 11:38:48'),
(21, 6, '丝域造型（银泰店）', '烫染剪护，总监亲自主理', 'images/cat-hair.jpg', '总监团队平均从业十年以上，擅长根据脸型和气质设计发型。使用一线品牌染膏，染后发质不干涩，还提供头皮护理和肩颈放松。', '成都市高新区天府大道银泰中心 in99 3 楼', '52.00', '65.00', '10:00:00', '22:00:00', 168, '4.5', '丽人,美发,造型', 60, 1, '2026-12-04 11:38:48'),
(22, 6, '花漾美甲美睫', 'ins 风美甲，款式任选', 'images/cat-nail.jpg', '上千款美甲款式可选，猫眼、碎钻、法式、手绘都能做。美甲师细心，修手干净，美睫用的是貂毛，根根分明不扎眼，保持度可达一个月。', '重庆市江北区观音桥大融城 2 楼', '61.00', '44.00', '10:30:00', '21:30:00', 98, '4.4', '丽人,美甲,美睫', 60, 1, '2026-12-04 11:38:48'),
(23, 7, '美团外卖·品质工作餐', '30 分钟送达，热乎到手', 'images/cat-takeout1.jpg', '精选品质商家工作餐，荤素搭配、米饭管够。下单后平均 30 分钟送达，餐盒密封好不撒漏，是工作日午餐的省心之选。', '外卖专送（全城配送）', '50.00', '50.00', '07:00:00', '23:00:00', 28, '4.2', '外卖,快餐,便当', 30, 1, '2026-12-04 11:38:48'),
(24, 7, '美团外卖·下午茶合集', '咖啡甜品一站送到工位', 'images/cat-takeout2.jpg', '集合了全城热门咖啡与甜品店，拿铁、千层、巴斯克都能点。下午茶时段满减优惠多，适合办公室凑单分享，下午三点准时回血。', '外卖专送（全城配送）', '51.00', '51.00', '08:00:00', '22:00:00', 38, '4.3', '外卖,咖啡,甜品', 30, 1, '2026-12-04 11:38:48'),
(25, 8, '好乐迪量贩 KTV', '海量曲库，包厢干净隔音好', 'images/cat-ktv1.jpg', '包厢从迷你到 Party 房齐全，曲库更新快，新歌上线同步。音响经过定期调试，麦克风无杂音，工作日下午场性价比很高，适合学生聚会。', '成都市锦江区红星路三段银石广场 7 楼', '41.00', '46.00', '11:00:00', '02:00:00', 88, '4.4', 'KTV,唱歌,聚会', 180, 1, '2026-12-04 11:38:48'),
(26, 8, '欢乐迪氧吧 KTV', '平价欢唱，学生党聚集地', 'images/cat-ktv2.jpg', '主打平价氧吧 KTV，包厢带新风系统，唱歌不闷。酒水可以自带一部分，前台有自助零食柜，是大学城一带学生周末固定据点。', '重庆市沙坪坝区三峡广场步行街 6 楼', '58.00', '38.00', '10:00:00', '01:00:00', 58, '4.2', 'KTV,唱歌,平价', 180, 1, '2026-12-04 11:38:48'),
(27, 9, '超级猩猩健身舱', '按次付费，团课燃脂', 'images/cat-gym1.jpg', '按次付费的团课健身舱，无需办年卡。课程涵盖搏击、瑜伽、单车、力量塑形，教练带动气氛好，一节 45 分钟高效燃脂，适合上班族碎片时间锻炼。', '成都市高新区天府软件园 E 区 1 楼', '54.00', '68.00', '07:00:00', '22:00:00', 79, '4.6', '健身,团课,燃脂', 60, 1, '2026-12-04 11:38:48'),
(28, 9, '乐刻 24h 健身房', '全天开放，月卡无推销', 'images/cat-gym2.jpg', '24 小时自助健身房，扫码入场，月卡平价且无推销。器械区覆盖有氧到力量，还有独立团操房，深夜加班后也能来撸铁，是自律党的福音。', '重庆市渝中区大坪龙湖时代天街 A 馆 5 楼', '64.00', '33.00', '00:00:00', '23:59:00', 129, '4.5', '健身,24h,月卡', 90, 1, '2026-12-04 11:38:48'),
(29, 10, '华夏良子足道', '中医推拿，缓解久坐疲劳', 'images/cat-massage1.jpg', '主打中医经络推拿与足道，技师持证上岗，手法沉稳。包房干净整洁，提供茶水和简餐，久坐族做完全身舒展，是下班后放松的好去处。', '成都市武侯区人民南路四段 22 号', '33.00', '50.00', '11:00:00', '24:00:00', 168, '4.5', '按摩,足道,推拿', 90, 1, '2026-12-04 11:38:48'),
(30, 10, '泰合玺泰式按摩', '正宗泰式 SPA，柠檬草香薰', 'images/cat-massage2.jpg', '纯正泰式按摩 SPA，技师来自泰国，从足浴到拉背手法地道。房间弥漫柠檬草香薰，配有独立淋浴，做完还有芒果糯米饭，一秒穿越清迈。', '重庆市渝北区新光天地 B 区 6 楼', '67.00', '40.00', '11:00:00', '23:00:00', 238, '4.6', '按摩,泰式,SPA', 90, 1, '2026-12-04 11:38:48');

-- ---------------------------- qi_dish ----------------------------
DROP TABLE IF EXISTS `qi_dish`;
CREATE TABLE `qi_dish` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '菜品ID',
  `shop_id` int unsigned NOT NULL COMMENT '所属店铺ID',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '菜品名称',
  `price` decimal(8,2) NOT NULL DEFAULT '0.00' COMMENT '价格（元）',
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '菜品图路径',
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '菜品描述',
  `is_recommend` tinyint NOT NULL DEFAULT '0' COMMENT '是否招牌推荐：1是 0否',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态：1在售 0下架',
  PRIMARY KEY (`id`),
  KEY `idx_qi_dish_shop` (`shop_id`),
  KEY `idx_qi_dish_recommend` (`is_recommend`),
  CONSTRAINT `fk_qi_dish_shop` FOREIGN KEY (`shop_id`) REFERENCES `qi_shop` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='菜品表';

INSERT INTO `qi_dish` (`id`, `shop_id`, `name`, `price`, `image`, `description`, `is_recommend`, `status`) VALUES
(1, 1, '牛油麻辣锅底', '58.00', 'images/dish-1.jpg', '纯牛油加二十余种香料手工炒制，麻辣厚重、久煮不苦。', 1, 1),
(2, 1, '鲜切黄牛肉', '68.00', 'images/dish-2.jpg', '每日清晨到店的黄牛后腿肉，纹理清晰，涮八秒即可入口。', 1, 1),
(3, 1, '手打虾滑', '42.00', 'images/dish-3.jpg', '青虾仁手工捶打成泥，口感弹牙，带一丝回甜。', 0, 1),
(4, 2, '麻婆豆腐', '38.00', 'images/dish-4.jpg', '豆腐嫩而不散，麻辣鲜香烫，一勺就能下一碗米饭。', 1, 1),
(5, 2, '水煮牛肉', '68.00', 'images/dish-5.jpg', '牛肉片薄而嫩，红油滚烫，表面铺满蒜末与干辣椒。', 1, 1),
(6, 2, '鱼香肉丝', '36.00', 'images/dish-6.jpg', '酸甜咸辣平衡，木耳与笋丝爽脆，经典家常川味。', 0, 1),
(7, 3, '手冲耶加雪菲', '42.00', 'images/dish-7.jpg', '浅中烘焙，柑橘与茉莉花香明显，尾段回甘干净。', 1, 1),
(8, 3, '桂花拿铁', '32.00', 'images/dish-8.jpg', '秋季限定，桂花蜜与浓缩咖啡交融，甜度可调。', 0, 1),
(9, 4, '红糖冰粉', '12.00', 'images/dish-9.jpg', '手搓冰粉气泡细密，云南老红糖慢熬三小时，配料铺满。', 1, 1),
(10, 4, '芒果双皮奶', '22.00', 'images/dish-10.jpg', '奶皮厚实，芒果果肉现切，冰凉绵密不腻。', 1, 1),
(11, 5, '三文鱼刺身', '88.00', 'images/dish-11.jpg', '空运三文鱼厚切，油脂分布均匀，入口即化。', 1, 1),
(12, 5, '火炙鳗鱼寿司', '46.00', 'images/dish-12.jpg', '鳗鱼刷上自调蒲烧汁火炙，焦糖香与米香交织。', 1, 1),
(13, 5, '味噌汤', '15.00', 'images/dish-13.jpg', '白味噌加海带高汤，配豆腐与裙带菜，温润解腻。', 0, 1),
(14, 6, '烤五花肉', '26.00', 'images/dish-14.jpg', '果木炭现烤，边缘微焦，油脂迸香，配干辣椒面最佳。', 1, 1),
(15, 6, '蒜香烤茄子', '18.00', 'images/dish-15.jpg', '整只茄子剖开铺满蒜蓉，上桌时还在滋滋冒泡。', 1, 1),
(16, 7, '招牌豌杂面', '18.00', 'images/dish-16.jpg', '豌豆煮到起沙，杂酱用前夹肉炒足四十分钟，二两刚好。', 1, 1),
(17, 7, '红油抄手', '16.00', 'images/dish-17.jpg', '皮薄馅足，红油香而不燥，撒上葱花与芝麻。', 1, 1),
(18, 8, '虾饺皇', '28.00', 'images/dish-18.jpg', '现包现蒸，水晶皮薄透，内馅是整只鲜虾。', 1, 1),
(19, 8, '干炒牛河', '32.00', 'images/dish-19.jpg', '猛火快炒，河粉根根分明，锅气十足不油腻。', 1, 1),
(20, 8, '杨枝甘露', '24.00', 'images/dish-20.jpg', '芒果、西柚粒与椰浆层次分明，冰凉顺滑。', 0, 1),
(21, 9, '九宫格锅底', '52.00', 'images/dish-21.jpg', '牛油老火锅分九格，不同格子火候不同，涮煮更有讲究。', 1, 1),
(22, 9, '脆毛肚', '58.00', 'images/dish-22.jpg', '七上八下十五秒，脆嫩爽口，配蒜泥香油碟。', 1, 1),
(23, 10, '招牌冒菜', '32.00', 'images/dish-23.jpg', '十几种配菜自选，红油汤底麻辣适中，一人食刚好。', 1, 1),
(24, 10, '藤椒鸡', '38.00', 'images/dish-24.jpg', '青花椒现拌，麻味清冽，鸡肉紧实带汁。', 0, 1);

-- ---------------------------- qi_user ----------------------------
DROP TABLE IF EXISTS `qi_user`;
CREATE TABLE `qi_user` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '登录用户名',
  `password_hash` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'bcrypt 密码哈希',
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '邮箱',
  `role` enum('user','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user' COMMENT '角色',
  `avatar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '头像路径',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态：1正常 0禁用',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_qi_user_username` (`username`),
  KEY `idx_qi_user_created_at` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

INSERT INTO `qi_user` (`id`, `username`, `password_hash`, `email`, `role`, `avatar`, `status`, `created_at`) VALUES
(1, 'admin', '$2b$10$wQ9Bz.GtcXIxmvsW8kUrC.GyJq3/UOWr7zAPiHnHvOEY.Ynelul86', 'admin@shike.com', 'admin', 'images/avatar-1.jpg', 1, '2026-11-03 08:38:18'),
(2, 'foodie_lin', '$2b$10$9UypEyHZIZB6rrIGzr6y6egeQtD30qXitQjeEtkLq8gb6aYEOSr36', 'foodie_lin@shike.com', 'user', 'images/avatar-2.jpg', 1, '2026-11-07 08:38:18'),
(3, 'xiaochi_wang', '$2b$10$1FCjj5qyq/HgaDDtnRd3cu4XpiUpHxU6jcNiYr/gk3Jrzdz9SdTLG', 'xiaochi_wang@shike.com', 'user', 'images/avatar-3.jpg', 1, '2026-11-10 08:38:18'),
(4, 'tangtang', '$2b$10$ifjAzyQGFDKdocyVTbq.ser88CzF51BKLoI944k11v8IFFkipJeza', 'tangtang@shike.com', 'user', 'images/avatar-4.jpg', 1, '2026-11-14 08:38:18'),
(5, 'mao_duoduo', '$2b$10$WChjVEnJAnVaiflbeeM0ZOGaiOvOHjm15UnRpClrQVrtojVwT1lpi', 'mao_duoduo@shike.com', 'user', 'images/avatar-5.jpg', 1, '2026-11-18 08:38:18'),
(6, 'chuanwei_zhang', '$2b$10$8Ow/D8erlKfWX67EAxIM.e.f9UUxlG3sPR3sTxWdiVHblErNJ9FRG', 'chuanwei_zhang@shike.com', 'user', 'images/avatar-6.jpg', 1, '2026-11-21 08:38:18'),
(7, 'bbq_chen', '$2b$10$oEuHDCnsj7YOMj8uA5NsLOp2MlnJaOGjiTz0JAeLkWShiD0qzfk8.', 'bbq_chen@shike.com', 'user', 'images/avatar-7.jpg', 1, '2026-11-24 08:38:18'),
(8, 'sweet_liu', '$2b$10$KyROc1H7oDMzvlqcZCOK8u6uzC3pR2fwWKyIy1Vtn1qQ190ZBx5S6', 'sweet_liu@shike.com', 'user', 'images/avatar-8.jpg', 1, '2026-11-27 08:38:18'),
(9, 'noodle_zhao', '$2b$10$cLH5r4Z8AbUFF/9u0wGTEufvsk2dWSMoxmqUiBWfnO2s9Be9XyC1G', 'noodle_zhao@shike.com', 'user', 'images/avatar-9.jpg', 1, '2026-11-29 08:38:18'),
(10, 'canton_wu', '$2b$10$kPXsGuAd0WFqHddvTh5VceKKgpbljfG2xQetlcdn185eKz12w7GkW', 'canton_wu@shike.com', 'user', 'images/avatar-10.jpg', 1, '2026-12-01 08:38:18');

-- ---------------------------- qi_comment ----------------------------
DROP TABLE IF EXISTS `qi_comment`;
CREATE TABLE `qi_comment` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `shop_id` int unsigned NOT NULL COMMENT '店铺ID',
  `user_id` int unsigned NOT NULL COMMENT '用户ID',
  `content` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '评论内容',
  `rating` decimal(2,1) NOT NULL DEFAULT '5.0' COMMENT '打分',
  `like_count` int NOT NULL DEFAULT '0',
  `status` tinyint NOT NULL DEFAULT '1' COMMENT '状态：1正常 0隐藏',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (`id`),
  KEY `idx_qi_comment_shop` (`shop_id`),
  KEY `idx_qi_comment_user` (`user_id`),
  KEY `idx_qi_comment_created_at` (`created_at`),
  CONSTRAINT `fk_qi_comment_shop` FOREIGN KEY (`shop_id`) REFERENCES `qi_shop` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_qi_comment_user` FOREIGN KEY (`user_id`) REFERENCES `qi_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺评论表';

INSERT INTO `qi_comment` (`id`, `shop_id`, `user_id`, `content`, `rating`, `like_count`, `status`, `created_at`) VALUES
(1, 1, 1, '大连仙品！！！！（新出的好好吃啊啊啊！！！！虾滑Q弹，毛肚脆得发亮，辣油香气直接扑脸，排队两小时也值了！）', '5.0', 102, 1, '2026-12-07 06:03:29'),
(2, 2, 2, '大连终于也有啦！就在南山街这家店，夫妻店开了快十年，锅包肉外酥里嫩，酸菜白肉汤鲜到能喝三碗，老板热情得像邻居。', '4.5', 5, 1, '2026-12-07 04:26:29'),
(3, 4, 3, '南关岭万盛超市开业了，冰粉摊就搭在入口右手边，红糖是老板自己熬的，放了整整半小时才出摊，手工搓的冰粉特别嫩。', '4.7', 7, 1, '2026-12-07 04:28:29'),
(4, 1, 4, '大连！新开的！好软好逛！这家火锅的鸭血是亮点，现点现杀的鸭子，血豆腐嫩到夹起来会抖，强烈推荐毛肚、鹅肠和鸭血三件套。', '4.8', 3, 1, '2026-12-07 04:24:29'),
(5, 23, 5, '寿星看这里 大连5家自助免单汇总！！！生日当天凭身份证全单免掉，有旋转火锅、日式烤肉、海鲜自助，整理了一晚上，赶紧收藏！', '4.2', 215, 1, '2026-12-07 07:56:29'),
(6, 3, 2, '玉林小院的拿铁是真的好喝！奶泡打得像云朵，配一份巴斯克蛋糕坐在窗边看老巷树影，傍晚的光特别适合拍照，已经成了我每周的固定据点。', '4.8', 88, 1, '2026-12-07 05:49:29'),
(7, 15, 1, '云端江景酒店的落地窗真的绝了！解放碑高层，晚上开灯的江景像一幅画，房间隔音很好，床品亲肤，前台小姐姐还帮我们免费升级了房型。', '4.9', 56, 1, '2026-12-07 05:17:29'),
(8, 17, 3, '迷雾剧本杀的《雾港谜案》真的带感！三十多页的道具加实景搜证，最后那个反转全场都起鸡皮，DM控场到位，建议熟人组队更入戏。', '4.6', 32, 1, '2026-12-07 04:53:29'),
(9, 19, 5, '万达影城的 IMAX 激光厅看《沙丘》，银幕亮度真的不一样！沙尘暴那段画面细节完全没丢，立体声定位准得能听到主角呼吸在哪个角落。', '4.7', 18, 1, '2026-12-07 04:39:29'),
(10, 29, 4, '华夏良子的技师手法稳得一批！做的是中式推拿，肩颈那一下差点叫出声，2小时下来整个人都轻了，久坐上班族强烈推荐。', '4.5', 44, 1, '2026-12-07 05:05:29'),
(11, 20, 3, '百丽宫的真皮座椅真的太舒服了！太古里那家，电动调节到半躺着看片，爆米花是焦糖味现做的，约会选这家不会错。', '4.8', 27, 1, '2026-12-07 04:48:29'),
(12, 21, 1, '丝域造型总监剪的发型真的比之前洋气！本来只是想剪短，结果给我重新设计了分缝，烫完发质一点不干，还送了头皮护理。', '4.4', 14, 1, '2026-12-07 04:35:29'),
(13, 13, 2, '锦里古街的夜景，红灯笼一挂就变了个地方！捏糖人的老爷爷手特别稳，三大炮的音效现场比视频爽，适合傍晚慢慢逛。', '4.6', 63, 1, '2026-12-07 05:24:29'),
(14, 25, 4, '好乐迪下午场太值了！小包厢48块钱一下午，新歌更新快，麦克风没杂音，朋友聚会首选，就是周末得提前电话订。', '4.3', 9, 1, '2026-12-07 04:30:29'),
(15, 16, 5, '古镇院落民宿的院子真的好安静！黄桷兰开花的时候特别香，老板早上会泡茶，磁器口后街绕两步就能到主街，晚上回来又很清静。', '4.8', 51, 1, '2026-12-07 05:12:29'),
(16, 9, 1, '山城老灶火锅在鹅岭二厂旁边，石板墙配老式铜锅，毛肚脆，鸭肠嫩，最绝的是那个贡菜，烫10秒就起，嚼起来咔嚓响。', '4.7', 72, 1, '2026-12-07 05:33:29'),
(17, 27, 3, '超级猩猩的搏击操真的燃！教练带气氛绝了，全程45分钟没停下来，一个月瘦了6斤，但是得穿好护腕不然会酸。', '4.6', 41, 1, '2026-12-07 05:02:29'),
(18, 22, 5, '花漾美甲的猫眼款式很多，选了个雾霾蓝+碎钻，保持了一个月才掉，美睫用的貂毛不扎眼，小姐姐修得特别整齐。', '4.4', 12, 1, '2026-12-07 04:33:29'),
(19, 30, 2, '泰合玺的柠檬草香薰真的一秒穿越清迈！从足浴到背后的拉背手法都地道，结束还有芒果糯米饭送，已经约好下周再来。', '4.9', 87, 1, '2026-12-07 05:48:29'),
(20, 8, 4, '粤香阁的虾饺皇皮薄馅足，凤爪蒸得软烂，早茶排队40分钟但出品真的在线，推荐点一笼虾饺+一碗艇仔粥，够两个人吃。', '4.5', 23, 1, '2026-12-07 04:44:29');

-- ---------------------------- qi_favorite ----------------------------
DROP TABLE IF EXISTS `qi_favorite`;
CREATE TABLE `qi_favorite` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '收藏ID',
  `user_id` int unsigned NOT NULL COMMENT '用户ID',
  `shop_id` int unsigned NOT NULL COMMENT '店铺ID',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_qi_favorite_user_shop` (`user_id`,`shop_id`),
  KEY `idx_qi_favorite_shop` (`shop_id`),
  CONSTRAINT `fk_qi_favorite_shop` FOREIGN KEY (`shop_id`) REFERENCES `qi_shop` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_qi_favorite_user` FOREIGN KEY (`user_id`) REFERENCES `qi_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='店铺收藏表';

INSERT INTO `qi_favorite` (`id`, `user_id`, `shop_id`, `created_at`) VALUES
(1, 2, 1, '2026-11-13 08:38:18'),
(2, 2, 3, '2026-11-15 08:38:18'),
(3, 2, 8, '2026-11-22 08:38:18'),
(4, 3, 2, '2026-11-16 08:38:18'),
(5, 3, 10, '2026-11-20 08:38:18'),
(6, 4, 4, '2026-11-17 08:38:18'),
(7, 4, 3, '2026-11-24 08:38:18'),
(8, 5, 5, '2026-11-18 08:38:18'),
(9, 6, 1, '2026-11-19 08:38:18'),
(10, 6, 9, '2026-11-25 08:38:18'),
(11, 7, 6, '2026-11-21 08:38:18'),
(12, 8, 4, '2026-11-26 08:38:18'),
(13, 8, 8, '2026-11-28 08:38:18'),
(14, 9, 7, '2026-11-30 08:38:18'),
(15, 10, 8, '2026-12-02 08:38:18');

-- ---------------------------- qi_route_plan ----------------------------
DROP TABLE IF EXISTS `qi_route_plan`;
CREATE TABLE `qi_route_plan` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT '规划ID',
  `user_id` int unsigned NOT NULL COMMENT '用户ID',
  `start_x` decimal(6,2) NOT NULL DEFAULT '0.00' COMMENT '起点横坐标',
  `start_y` decimal(6,2) NOT NULL DEFAULT '0.00' COMMENT '起点纵坐标',
  `total_minutes` int NOT NULL DEFAULT '0' COMMENT '总耗时（分钟）',
  `budget` int NOT NULL DEFAULT '0' COMMENT '预算（元）',
  `taste_tags` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT '' COMMENT '口味偏好标签',
  `plan_json` longtext COLLATE utf8mb4_unicode_ci COMMENT '路线结构化数据（JSON）',
  `ai_advice` text COLLATE utf8mb4_unicode_ci COMMENT 'AI 探店建议',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_qi_route_user` (`user_id`),
  KEY `idx_qi_route_created_at` (`created_at`),
  CONSTRAINT `fk_qi_route_user` FOREIGN KEY (`user_id`) REFERENCES `qi_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI探店路线规划表';

INSERT INTO `qi_route_plan` (`id`, `user_id`, `start_x`, `start_y`, `total_minutes`, `budget`, `taste_tags`, `plan_json`, `ai_advice`, `created_at`) VALUES
(1, 1, '30.00', '35.00', 480, 800, '', '{"totalDistance":3.2,"totalCost":241,"totalMinutesUsed":464,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","address":"成都市武侯区玉林东路 12 号附 3 号","x":35.6,"y":44.2,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":45,"rating":4.7,"reason":"距起点 1.1 公里，评分 4.7，人均 45 元，营业至 22:00"},{"order":2,"shopId":20,"shopName":"百丽宫影城（太古里店）","address":"成都市锦江区中纱帽街 8 号太古里 M 层","x":39,"y":47,"arriveTime":"11:07","leaveTime":"13:07","stayMinutes":120,"cost":68,"rating":4.6,"reason":"距离上一站 0.4 公里，评分 4.6，人均 68 元，营业至 24:00"},{"order":3,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"13:10","leaveTime":"14:40","stayMinutes":90,"cost":128,"rating":4.8,"reason":"距离上一站 0.7 公里，评分 4.8，人均 128 元，营业至 23:00"},{"order":4,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"14:42","leaveTime":"16:12","stayMinutes":90,"cost":0,"rating":4.6,"reason":"距离上一站 0.5 公里，评分 4.6，人均 0 元，营业至 22:00"},{"order":5,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"16:14","leaveTime":"17:44","stayMinutes":90,"cost":0,"rating":4.5,"reason":"距离上一站 0.5 公里，评分 4.5，人均 0 元，营业至 23:00"}]}', '为你规划了 5 站路线：玉林小院咖啡 → 百丽宫影城（太古里店） → 蜀九香老火锅 → 锦里古街民俗游 → 宽窄巷子慢游。全程约 3.2 公里，预计消费 241 元，用时约 464 分钟。第 1 站 玉林小院咖啡，距起点 1.1 公里，评分 4.7，人均 45 元，营业至 22:00。第 2 站 百丽宫影城（太古里店），距离上一站 0.4 公里，评分 4.6，人均 68 元，营业至 24:00。第 3 站 蜀九香老火锅，距离上一站 0.7 公里，评分 4.8，人均 128 元，营业至 23:00。第 4 站 锦里古街民俗游，距离上一站 0.5 公里，评分 4.6，人均 0 元，营业至 22:00。第 5 站 宽窄巷子慢游，距离上一站 0.5 公里，评分 4.5，人均 0 元，营业至 23:00。预算还剩约 559 元，可留作加菜或饮品。', '2026-12-07 08:50:56'),
(2, 2, '80.00', '40.00', 240, 300, '景点,川菜', '{"totalDistance":5.3,"totalCost":0,"totalMinutesUsed":202,"stops":[{"order":1,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"16:20","leaveTime":"17:50","stayMinutes":90,"cost":0,"rating":4.6,"reason":"距起点 4.8 公里，评分 4.6，符合景点偏好，人均 0 元，营业至 22:00"},{"order":2,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"17:52","leaveTime":"19:22","stayMinutes":90,"cost":0,"rating":4.5,"reason":"距离上一站 0.5 公里，评分 4.5，符合景点偏好，人均 0 元，营业至 23:00"}]}', '为你规划了 2 站路线：锦里古街民俗游 → 宽窄巷子慢游。全程约 5.3 公里，预计消费 0 元，用时约 202 分钟。第 1 站 锦里古街民俗游，距起点 4.8 公里，评分 4.6，符合景点偏好，人均 0 元，营业至 22:00。第 2 站 宽窄巷子慢游，距离上一站 0.5 公里，评分 4.5，符合景点偏好，人均 0 元，营业至 23:00。预算还剩约 300 元，可留作加菜或饮品。', '2026-12-10 07:37:12'),
(3, 3, '32.50', '46.80', 480, 600, '火锅,川菜', '{"totalDistance":2.8,"totalCost":128,"totalMinutesUsed":420,"stops":[{"order":1,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":128,"rating":4.8,"reason":"距离上一站 0.4 公里，评分 4.8，人均 128 元，营业至 23:00"},{"order":2,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":0,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 0 元，营业至 22:00"},{"order":3,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":0,"rating":4.5,"reason":"距离上一站 1.0 公里，评分 4.5，人均 0 元，营业至 23:00"}]}', '为你规划了 3 站路线：蜀九香老火锅 → 锦里古街民俗游 → 宽窄巷子慢游。全程约 2.8 公里，预计消费 128 元，用时约 420 分钟。预算还剩约 472 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(4, 4, '35.60', '44.20', 240, 260, '咖啡,甜品', '{"totalDistance":1.6,"totalCost":96,"totalMinutesUsed":210,"stops":[{"order":1,"shopId":3,"shopName":"玉林小院咖啡","address":"成都市武侯区玉林东路 12 号附 3 号","x":35.6,"y":44.2,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":45,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 45 元，营业至 22:00"},{"order":2,"shopId":5,"shopName":"樱寿司居酒屋","address":"重庆市江北区观音桥北城天街 8 号","x":62.1,"y":45.7,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":158,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 158 元，营业至 22:00"},{"order":3,"shopId":6,"shopName":"炭火江湖烧烤","address":"成都市锦江区九眼桥宏济新路 5 号","x":48.3,"y":52.6,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":95,"rating":4.4,"reason":"距离上一站 1.0 公里，评分 4.4，人均 95 元，营业至 02:00"}]}', '为你规划了 3 站路线：玉林小院咖啡 → 樱寿司居酒屋 → 炭火江湖烧烤。全程约 1.6 公里，预计消费 96 元，用时约 210 分钟。预算还剩约 164 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(5, 5, '74.60', '25.30', 480, 900, '火锅,日料', '{"totalDistance":4.1,"totalCost":316,"totalMinutesUsed":455,"stops":[{"order":1,"shopId":9,"shopName":"山城老灶火锅","address":"重庆市南岸区南滨路东原 1891 号","x":74.6,"y":25.3,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":118,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 118 元，营业至 23:30"},{"order":2,"shopId":10,"shopName":"巷子口冒菜川菜","address":"成都市金牛区抚琴西路 15 号","x":28.9,"y":61.2,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":48,"rating":4.3,"reason":"距离上一站 0.7 公里，评分 4.3，人均 48 元，营业至 21:00"}]}', '为你规划了 2 站路线：山城老灶火锅 → 巷子口冒菜川菜。全程约 4.1 公里，预计消费 316 元，用时约 455 分钟。预算还剩约 584 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(6, 6, '30.00', '55.00', 240, 180, '面食,小吃', '{"totalDistance":1.2,"totalCost":62,"totalMinutesUsed":180,"stops":[{"order":1,"shopId":7,"shopName":"老街豌杂面","address":"重庆市渝中区十八梯老街 3 号","x":70.2,"y":28.9,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":30,"rating":4.6,"reason":"距离上一站 0.4 公里，评分 4.6，人均 30 元，营业至 20:00"},{"order":2,"shopId":8,"shopName":"粤香阁茶餐厅","address":"成都市高新区天府三街 88 号","x":55.8,"y":71.4,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":105,"rating":4.5,"reason":"距离上一站 0.7 公里，评分 4.5，人均 105 元，营业至 21:00"}]}', '为你规划了 2 站路线：老街豌杂面 → 粤香阁茶餐厅。全程约 1.2 公里，预计消费 62 元，用时约 180 分钟。预算还剩约 118 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(7, 7, '39.00', '47.00', 480, 500, '烧烤,粤菜', '{"totalDistance":3.5,"totalCost":205,"totalMinutesUsed":430,"stops":[{"order":1,"shopId":15,"shopName":"云端江景酒店","address":"重庆市渝中区解放碑五一路 1 号","x":66,"y":30,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":488,"rating":4.7,"reason":"距离上一站 0.4 公里，评分 4.7，人均 488 元，营业至 23:59"},{"order":2,"shopId":16,"shopName":"古镇院落民宿","address":"重庆市沙坪坝区磁器口正街 28 号","x":60,"y":36,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":328,"rating":4.6,"reason":"距离上一站 0.7 公里，评分 4.6，人均 328 元，营业至 23:59"},{"order":3,"shopId":17,"shopName":"迷雾剧本杀推理馆","address":"成都市锦江区春熙路第一城 B 座 18 楼","x":40,"y":48,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":128,"rating":4.5,"reason":"距离上一站 1.0 公里，评分 4.5，人均 128 元，营业至 24:00"}]}', '为你规划了 3 站路线：云端江景酒店 → 古镇院落民宿 → 迷雾剧本杀推理馆。全程约 3.5 公里，预计消费 205 元，用时约 430 分钟。预算还剩约 295 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(8, 8, '33.00', '50.00', 240, 320, '甜品,咖啡', '{"totalDistance":1.9,"totalCost":88,"totalMinutesUsed":200,"stops":[{"order":1,"shopId":4,"shopName":"甜心坊冰粉铺","address":"重庆市渝中区解放碑民权路 22 号","x":68.4,"y":31.5,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":32,"rating":4.5,"reason":"距离上一站 0.4 公里，评分 4.5，人均 32 元，营业至 22:30"},{"order":2,"shopId":6,"shopName":"炭火江湖烧烤","address":"成都市锦江区九眼桥宏济新路 5 号","x":48.3,"y":52.6,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":95,"rating":4.4,"reason":"距离上一站 0.7 公里，评分 4.4，人均 95 元，营业至 02:00"}]}', '为你规划了 2 站路线：甜心坊冰粉铺 → 炭火江湖烧烤。全程约 1.9 公里，预计消费 88 元，用时约 200 分钟。预算还剩约 232 元，可留作加菜或饮品。', '2026-12-13 09:00:05'),
(9, 9, '80.00', '40.00', 480, 700, '景点,火锅', '{"totalDistance":5,"totalCost":168,"totalMinutesUsed":470,"stops":[{"order":1,"shopId":13,"shopName":"锦里古街民俗游","address":"成都市武侯区锦里古街","x":34,"y":52,"arriveTime":"10:05","leaveTime":"11:05","stayMinutes":60,"cost":0,"rating":4.6,"reason":"距离上一站 0.4 公里，评分 4.6，人均 0 元，营业至 22:00"},{"order":2,"shopId":14,"shopName":"宽窄巷子慢游","address":"成都市青羊区宽窄巷子","x":30,"y":55,"arriveTime":"11:10","leaveTime":"12:40","stayMinutes":90,"cost":0,"rating":4.5,"reason":"距离上一站 0.7 公里，评分 4.5，人均 0 元，营业至 23:00"},{"order":3,"shopId":1,"shopName":"蜀九香老火锅","address":"成都市武侯区玉林西路 36 号","x":32.5,"y":46.8,"arriveTime":"12:45","leaveTime":"13:45","stayMinutes":60,"cost":128,"rating":4.8,"reason":"距离上一站 1.0 公里，评分 4.8，人均 128 元，营业至 23:00"}]}', '为你规划了 3 站路线：锦里古街民俗游 → 宽窄巷子慢游 → 蜀九香老火锅。全程约 5 公里，预计消费 168 元，用时约 470 分钟。预算还剩约 532 元，可留作加菜或饮品。', '2026-12-13 09:00:05');

SET FOREIGN_KEY_CHECKS = 1;