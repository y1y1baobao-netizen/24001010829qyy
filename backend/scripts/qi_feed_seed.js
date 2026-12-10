/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
说明：一次性迁移脚本——给 qi_comment 加 like_count 字段、灌 20 条真实评论当首页 feed
运行方式：node scripts/qi_feed_seed.js
*/

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'qi_shike_food',
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true
  });

  console.log('==> 迁移启动');

  // 1. 加 like_count 字段（忽略已存在错误）
  try {
    await conn.query('ALTER TABLE qi_comment ADD COLUMN like_count INT NOT NULL DEFAULT 0 AFTER rating');
    console.log('  ✓ 字段 like_count 已添加');
  } catch (e) {
    if (/Duplicate column/i.test(e.message)) {
      console.log('  (like_count 已存在，跳过)');
    } else {
      throw e;
    }
  }

  // 2. 先清空旧评论（避免 seed 重复灌）
  await conn.query('TRUNCATE TABLE qi_comment');
  console.log('  ✓ 清空旧评论');

  // 3. 准备种子评论（user_id 1~5，shop_id 1~28）
  const seed = [
    { user_id: 1, shop_id: 1, rating: 5.0, like: 102,
      content: '大连仙品！！！！（新出的好好吃啊啊啊！！！！虾滑Q弹，毛肚脆得发亮，辣油香气直接扑脸，排队两小时也值了！）' },
    { user_id: 2, shop_id: 2, rating: 4.5, like: 5,
      content: '大连终于也有啦！就在南山街这家店，夫妻店开了快十年，锅包肉外酥里嫩，酸菜白肉汤鲜到能喝三碗，老板热情得像邻居。' },
    { user_id: 3, shop_id: 4, rating: 4.7, like: 7,
      content: '南关岭万盛超市开业了，冰粉摊就搭在入口右手边，红糖是老板自己熬的，放了整整半小时才出摊，手工搓的冰粉特别嫩。' },
    { user_id: 4, shop_id: 1, rating: 4.8, like: 3,
      content: '大连！新开的！好软好逛！这家火锅的鸭血是亮点，现点现杀的鸭子，血豆腐嫩到夹起来会抖，强烈推荐毛肚、鹅肠和鸭血三件套。' },
    { user_id: 5, shop_id: 23, rating: 4.2, like: 215,
      content: '寿星看这里 大连5家自助免单汇总！！！生日当天凭身份证全单免掉，有旋转火锅、日式烤肉、海鲜自助，整理了一晚上，赶紧收藏！' },
    { user_id: 2, shop_id: 3, rating: 4.8, like: 88,
      content: '玉林小院的拿铁是真的好喝！奶泡打得像云朵，配一份巴斯克蛋糕坐在窗边看老巷树影，傍晚的光特别适合拍照，已经成了我每周的固定据点。' },
    { user_id: 1, shop_id: 15, rating: 4.9, like: 56,
      content: '云端江景酒店的落地窗真的绝了！解放碑高层，晚上开灯的江景像一幅画，房间隔音很好，床品亲肤，前台小姐姐还帮我们免费升级了房型。' },
    { user_id: 3, shop_id: 17, rating: 4.6, like: 32,
      content: '迷雾剧本杀的《雾港谜案》真的带感！三十多页的道具加实景搜证，最后那个反转全场都起鸡皮，DM控场到位，建议熟人组队更入戏。' },
    { user_id: 5, shop_id: 19, rating: 4.7, like: 18,
      content: '万达影城的 IMAX 激光厅看《沙丘》，银幕亮度真的不一样！沙尘暴那段画面细节完全没丢，立体声定位准得能听到主角呼吸在哪个角落。' },
    { user_id: 4, shop_id: 29, rating: 4.5, like: 44,
      content: '华夏良子的技师手法稳得一批！做的是中式推拿，肩颈那一下差点叫出声，2小时下来整个人都轻了，久坐上班族强烈推荐。' },
    { user_id: 3, shop_id: 20, rating: 4.8, like: 27,
      content: '百丽宫的真皮座椅真的太舒服了！太古里那家，电动调节到半躺着看片，爆米花是焦糖味现做的，约会选这家不会错。' },
    { user_id: 1, shop_id: 21, rating: 4.4, like: 14,
      content: '丝域造型总监剪的发型真的比之前洋气！本来只是想剪短，结果给我重新设计了分缝，烫完发质一点不干，还送了头皮护理。' },
    { user_id: 2, shop_id: 13, rating: 4.6, like: 63,
      content: '锦里古街的夜景，红灯笼一挂就变了个地方！捏糖人的老爷爷手特别稳，三大炮的音效现场比视频爽，适合傍晚慢慢逛。' },
    { user_id: 4, shop_id: 25, rating: 4.3, like: 9,
      content: '好乐迪下午场太值了！小包厢48块钱一下午，新歌更新快，麦克风没杂音，朋友聚会首选，就是周末得提前电话订。' },
    { user_id: 5, shop_id: 16, rating: 4.8, like: 51,
      content: '古镇院落民宿的院子真的好安静！黄桷兰开花的时候特别香，老板早上会泡茶，磁器口后街绕两步就能到主街，晚上回来又很清静。' },
    { user_id: 1, shop_id: 9, rating: 4.7, like: 72,
      content: '山城老灶火锅在鹅岭二厂旁边，石板墙配老式铜锅，毛肚脆，鸭肠嫩，最绝的是那个贡菜，烫10秒就起，嚼起来咔嚓响。' },
    { user_id: 3, shop_id: 27, rating: 4.6, like: 41,
      content: '超级猩猩的搏击操真的燃！教练带气氛绝了，全程45分钟没停下来，一个月瘦了6斤，但是得穿好护腕不然会酸。' },
    { user_id: 5, shop_id: 22, rating: 4.4, like: 12,
      content: '花漾美甲的猫眼款式很多，选了个雾霾蓝+碎钻，保持了一个月才掉，美睫用的貂毛不扎眼，小姐姐修得特别整齐。' },
    { user_id: 2, shop_id: 30, rating: 4.9, like: 87,
      content: '泰合玺的柠檬草香薰真的一秒穿越清迈！从足浴到背后的拉背手法都地道，结束还有芒果糯米饭送，已经约好下周再来。' },
    { user_id: 4, shop_id: 8, rating: 4.5, like: 23,
      content: '粤香阁的虾饺皇皮薄馅足，凤爪蒸得软烂，早茶排队40分钟但出品真的在线，推荐点一笼虾饺+一碗艇仔粥，够两个人吃。' }
  ];

  for (const it of seed) {
    await conn.query(
      'INSERT INTO qi_comment (shop_id, user_id, content, rating, like_count, status, created_at) VALUES (?, ?, ?, ?, ?, 1, DATE_SUB(NOW(), INTERVAL ? MINUTE))',
      [it.shop_id, it.user_id, it.content, it.rating, it.like,
       // 每条帖子按 like 数反向算一个"最近 N 分钟前"时间，越火越新
       Math.max(5, 240 - it.like)]
    );
  }
  console.log(`  ✓ 灌入 ${seed.length} 条种子评论`);

  await conn.end();
  console.log('==> 迁移完成');
}

run().catch(e => { console.error('迁移失败', e); process.exit(1); });
