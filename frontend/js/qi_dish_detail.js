/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻菜品详情页脚本，负责菜品信息与所属店铺展示、面包屑构建及同店推荐加载
*/

(function () {
  'use strict';

  var QI_SAME_LIMIT = 4;

  var qiDishId = 0;
  var qiDish = null;
  var qiShop = null;
  var qiRootEl = null;
  var qiCrumbEl = null;

  /* ==================== 工具 ==================== */
  function qiTimeText(t) {
    return t ? String(t).slice(0, 5) : '--:--';
  }

  function qiTextToBr(str) {
    return qiEscapeHtml(str || '').replace(/\r\n|\r|\n/g, '<br />');
  }

  function qiEmptyHtml(title, tip) {
    return '<div class="qi_dish_error">' +
      '<div class="qi-empty">' +
      '<img class="qi_dish_empty_img" src="images/icon-search.svg" alt="" />' +
      '<p class="qi-empty-text">' + qiEscapeHtml(title) + '</p>' +
      '<p class="qi-empty-tip">' + qiEscapeHtml(tip || '') + '</p>' +
      '<a class="qi-btn qi-btn-ghost" href="shop-list.html">返回店铺列表</a>' +
      '</div>' +
      '</div>';
  }

  /* ==================== 骨架屏 ==================== */
  function qiRenderSkeleton() {
    var infoLines = '';
    var widths = ['qi_dish_w50', 'qi_dish_w30', 'qi_dish_w90', 'qi_dish_w70', 'qi_dish_w60', 'qi_dish_w40'];
    for (var i = 0; i < widths.length; i++) {
      infoLines += '<div class="qi-loading-line ' + widths[i] + '"></div>';
    }
    qiRootEl.innerHTML =
      '<div class="qi_dish_skeleton">' +
      '<div class="qi-loading qi_dish_skeleton_media"></div>' +
      '<div class="qi_dish_skeleton_info">' + infoLines + '</div>' +
      '</div>' +
      '<div class="qi_dish_skeleton_block">' +
      '<div class="qi-loading-line qi_dish_w30"></div>' +
      '<div class="qi-loading-line qi_dish_w90"></div>' +
      '<div class="qi-loading-line qi_dish_w70"></div>' +
      '</div>';
  }

  /* ==================== 面包屑 ==================== */
  function qiRenderCrumb() {
    if (!qiCrumbEl || !qiShop || !qiDish) return;
    qiCrumbEl.innerHTML =
      '<a href="index.html">首页</a>' +
      '<span class="qi-breadcrumb-sep">/</span>' +
      '<a href="shop-list.html">店铺列表</a>' +
      '<span class="qi-breadcrumb-sep">/</span>' +
      '<a href="shop-detail.html?id=' + encodeURIComponent(qiShop.id) + '">' + qiEscapeHtml(qiShop.name) + '</a>' +
      '<span class="qi-breadcrumb-sep">/</span>' +
      '<span class="qi-breadcrumb-current">' + qiEscapeHtml(qiDish.name) + '</span>';
  }

  /* ==================== 菜品主体 ==================== */
  function qiRenderDish() {
    var dish = qiDish;
    var shop = qiShop || {};
    var cover = dish.image || 'images/placeholder.jpg';
    var shopCover = shop.cover || 'images/placeholder.jpg';
    var isRecommend = Number(dish.is_recommend) === 1;

    qiRootEl.innerHTML =
      '<div class="qi_dish_detail">' +
      '<div class="qi_dish_media">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(dish.name) + '" onerror="qiImgFallback(this)" />' +
      (isRecommend ? '<span class="qi_dish_media_badge">招牌推荐</span>' : '') +
      '</div>' +
      '<div class="qi_dish_info">' +
      '<h1 class="qi_dish_title" title="' + qiEscapeHtml(dish.name) + '">' + qiEscapeHtml(dish.name) + '</h1>' +
      '<div class="qi_dish_price_row">' +
      '<span class="qi-price qi_dish_price"><small>¥</small>' + qiFormatMoney(dish.price) + '</span>' +
      (isRecommend ? '<span class="qi_dish_badge">招牌推荐</span>' : '') +
      '</div>' +
      '<p class="qi_dish_desc">' + qiTextToBr(dish.description || '这道菜还没有填写介绍') + '</p>' +

      '<a class="qi_dish_shop" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">' +
      '<span class="qi_dish_shop_cover">' +
      '<img src="' + qiEscapeHtml(shopCover) + '" alt="' + qiEscapeHtml(shop.name || '') +
      '" onerror="qiImgFallback(this)" />' +
      '</span>' +
      '<span class="qi_dish_shop_body">' +
      '<span class="qi_dish_shop_name">' + qiEscapeHtml(shop.name || '未知店铺') +
      '<span class="qi_dish_shop_more">查看店铺 ›</span></span>' +
      '<span class="qi_dish_shop_stars">' + qiRenderStars(shop.rating) + '</span>' +
      '<span class="qi_dish_shop_line">◎ ' + qiEscapeHtml(shop.address || '地址待补充') + '</span>' +
      '<span class="qi_dish_shop_line">◷ 营业 ' + qiTimeText(shop.open_time) + ' - ' +
      qiTimeText(shop.close_time) + '</span>' +
      '</span>' +
      '</a>' +

      '<div class="qi_dish_actions">' +
      '<a class="qi-btn qi-btn-primary" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">查看所属店铺</a>' +
      '<a class="qi-btn qi-btn-ghost" href="ai-route.html">加入 AI 路线</a>' +
      '</div>' +
      '</div>' +
      '</div>' +

      '<section class="qi_dish_section">' +
      '<h2 class="qi-section-title">同店推荐</h2>' +
      '<p class="qi-section-sub" id="qi-dish-same-sub">来自 ' + qiEscapeHtml(shop.name || '该店铺') + ' 的其他菜品</p>' +
      '<div class="qi_dish_grid" id="qi-dish-same-grid">' +
      '<div class="qi-loading qi_dish_w100"></div>' +
      '</div>' +
      '</section>';

    qiRenderCrumb();
    document.title = dish.name + ' | 食刻';
  }

  /* ==================== 同店推荐 ==================== */
  function qiDishCardHtml(item) {
    var cover = item.image || 'images/placeholder.jpg';
    return '<a class="qi-dish-card" href="dish-detail.html?id=' + encodeURIComponent(item.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(item.name) +
      '" onerror="qiImgFallback(this)" />' +
      (Number(item.is_recommend) === 1 ? '<span class="qi_dish_card_badge">招牌推荐</span>' : '') +
      '</div>' +
      '<div class="qi-dish-card-body">' +
      '<h3 class="qi-dish-card-name">' + qiEscapeHtml(item.name) + '</h3>' +
      '<p class="qi-dish-card-desc">' + qiEscapeHtml(item.description || '') + '</p>' +
      '<div class="qi-dish-card-foot">' +
      '<span class="qi-price"><small>¥</small>' + qiFormatMoney(item.price) + '</span>' +
      '<span class="qi_dish_card_more">查看详情</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  function qiLoadSameShop() {
    var grid = document.getElementById('qi-dish-same-grid');
    if (!grid || !qiShop || !qiShop.id) return;
    qiApi('/shops/' + qiShop.id).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[菜品详情] 同店菜品加载失败', res);
        grid.innerHTML = '<p class="qi_dish_empty">同店推荐加载失败</p>';
        qiToast((res && res.msg) || '同店推荐加载失败', 'error');
        return;
      }
      var dishes = res.data.dishes || [];
      var html = '';
      var count = 0;
      for (var i = 0; i < dishes.length && count < QI_SAME_LIMIT; i++) {
        if (String(dishes[i].id) === String(qiDishId)) continue;
        html += qiDishCardHtml(dishes[i]);
        count++;
      }
      grid.innerHTML = html || '<p class="qi_dish_empty">该店铺暂无其他菜品</p>';
      console.log('[菜品详情] 同店菜品', dishes);
    });
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiRootEl = document.getElementById('qi_dish_root');
    qiCrumbEl = document.getElementById('qi_dish_crumb');
    if (!qiRootEl) return;

    var raw = qiGetQuery('id');
    if (!/^\d+$/.test(raw) || parseInt(raw, 10) <= 0) {
      console.error('[菜品详情] 无效的菜品 ID', raw);
      qiToast('菜品 ID 不合法', 'error');
      qiRootEl.innerHTML = qiEmptyHtml('菜品不存在', '请检查链接是否正确，或返回店铺列表重新选择');
      return;
    }
    qiDishId = parseInt(raw, 10);
    qiRenderSkeleton();

    qiApi('/dishes/' + qiDishId).then(function (res) {
      if (!res || res.code !== 0 || !res.data || !res.data.dish) {
        console.error('[菜品详情] 菜品加载失败', res);
        qiRootEl.innerHTML = qiEmptyHtml('菜品不存在', (res && res.msg) || '该菜品可能已下架，去看看其他美食吧');
        qiToast((res && res.msg) || '菜品加载失败', 'error');
        return;
      }
      console.log('[菜品详情] 菜品数据', res.data);
      qiDish = res.data.dish;
      qiShop = res.data.shop || null;
      qiRenderDish();
      qiLoadSameShop();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
