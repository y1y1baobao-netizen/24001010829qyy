/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻店铺列表页脚本，负责分类/口味/排序筛选、列表渲染、分页与 URL 同步
*/

(function () {
  'use strict';

  var QI_TASTE_LIST = ['火锅', '川菜', '咖啡', '甜品', '日料', '烧烤', '面食', '粤菜'];
  var QI_PAGE_SIZE = 8;

  var qiState = { categoryId: '', taste: '', sort: '', page: 1, total: 0 };
  var qiCategoryList = [];
  var qiGridEl = null;
  var qiPageEl = null;
  var qiTotalEl = null;
  var qiSummaryEl = null;
  var qiSubEl = null;
  var qiFilterCardEl = null;

  /* ==================== 工具 ==================== */
  function qiTimeText(t) {
    return t ? String(t).slice(0, 5) : '--:--';
  }

  function qiEmptyHtml(title, tip) {
    return '<div class="qi-list-empty">' +
      '<div class="qi-empty">' +
      '<img class="qi-empty-img" src="images/icon-search.svg" alt="" />' +
      '<p class="qi-empty-text">' + qiEscapeHtml(title) + '</p>' +
      '<p class="qi-empty-tip">' + qiEscapeHtml(tip || '') + '</p>' +
      '<a class="qi-btn qi-btn-ghost qi-btn-sm" href="shop-list.html">查看全部店铺</a>' +
      '</div>' +
      '</div>';
  }

  function qiShopCardHtml(shop) {
    var tags = String(shop.tags || '').split(',').filter(function (t) {
      return t !== '';
    }).slice(0, 3);
    var tagHtml = '';
    for (var i = 0; i < tags.length; i++) {
      tagHtml += '<span class="qi-tag">' + qiEscapeHtml(tags[i]) + '</span>';
    }
    var rating = Number(shop.rating) || 0;
    var rankHtml = rating >= 4.6
      ? '<span class="qi-shop-card-rank">人气推荐</span>'
      : '';
    var cover = shop.cover || 'images/placeholder.jpg';
    return '<a class="qi-shop-card" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '<span class="qi-shop-card-badge">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      rankHtml +
      '</div>' +
      '<div class="qi-shop-card-body">' +
      '<h3 class="qi-shop-card-name">' + qiEscapeHtml(shop.name) + '</h3>' +
      '<p class="qi-shop-card-summary">' + qiEscapeHtml(shop.summary || '') + '</p>' +
      '<div class="qi-shop-card-meta">' +
      '<span class="qi-shop-card-stars">' + qiRenderStars(shop.rating) + '</span>' +
      '<span class="qi-shop-card-cost">人均<strong>¥' + qiFormatMoney(shop.avg_cost) + '</strong></span>' +
      '</div>' +
      '<div class="qi-shop-card-tags">' + tagHtml + '</div>' +
      '<div class="qi-shop-info">' +
      '<span class="qi-shop-info-icon">◎</span>' +
      '<span class="qi-shop-info-text">' + qiEscapeHtml(shop.address || '地址待补充') + '</span>' +
      '</div>' +
      '<div class="qi-shop-info">' +
      '<span class="qi-shop-info-icon">◷</span>' +
      '<span class="qi-shop-info-text">营业 ' + qiTimeText(shop.open_time) + ' - ' + qiTimeText(shop.close_time) +
      ' · 建议停留 ' + (Number(shop.stay_minutes) || 60) + ' 分钟</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  /* ==================== 筛选区渲染 ==================== */
  function qiRenderCategoryTabs() {
    var host = document.getElementById('qi-cat-tabs');
    if (!host) return;
    var html = '<button type="button" class="qi-filter-tab' + (!qiState.categoryId ? ' qi-active' : '') +
      '" data-id="">全部</button>';
    for (var i = 0; i < qiCategoryList.length; i++) {
      var c = qiCategoryList[i];
      html += '<button type="button" class="qi-filter-tab' +
        (String(c.id) === String(qiState.categoryId) ? ' qi-active' : '') +
        '" data-id="' + c.id + '">' + qiEscapeHtml(c.name) + '</button>';
    }
    host.innerHTML = html;
  }

  function qiRenderTasteChips() {
    var host = document.getElementById('qi-taste-chips');
    if (!host) return;
    var html = '';
    for (var i = 0; i < QI_TASTE_LIST.length; i++) {
      var t = QI_TASTE_LIST[i];
      html += '<button type="button" class="qi-filter-chip' + (qiState.taste === t ? ' qi-active' : '') +
        '" data-taste="' + qiEscapeHtml(t) + '">' + qiEscapeHtml(t) + '</button>';
    }
    host.innerHTML = html;
  }

  function qiRenderSortBtns() {
    var host = document.getElementById('qi-sort-btns');
    if (!host) return;
    host.innerHTML =
      '<button type="button" class="qi-filter-sort' + (!qiState.sort ? ' qi-active' : '') +
      '" data-sort="">默认排序</button>' +
      '<button type="button" class="qi-filter-sort' + (qiState.sort === 'rating' ? ' qi-active' : '') +
      '" data-sort="rating">评分优先</button>';
  }

  function qiRenderSummary() {
    if (!qiSummaryEl) return;
    var catName = '全部分类';
    for (var i = 0; i < qiCategoryList.length; i++) {
      if (String(qiCategoryList[i].id) === String(qiState.categoryId)) {
        catName = qiCategoryList[i].name;
      }
    }
    qiSummaryEl.innerHTML = '当前：<strong>' + qiEscapeHtml(catName) + '</strong>' +
      ' · <strong>' + qiEscapeHtml(qiState.taste || '全部口味') + '</strong>' +
      ' · <strong>' + (qiState.sort === 'rating' ? '评分优先' : '默认排序') + '</strong>';
  }

  function qiRenderFilters() {
    qiRenderCategoryTabs();
    qiRenderTasteChips();
    qiRenderSortBtns();
    qiRenderSummary();
  }

  /* ==================== 列表渲染 ==================== */
  function qiShowSkeleton() {
    if (!qiGridEl) return;
    var html = '';
    for (var i = 0; i < QI_PAGE_SIZE; i++) {
      html += '<div class="qi-shop-skeleton qi-loading"></div>';
    }
    qiGridEl.innerHTML = html;
  }

  function qiLoadCategories() {
    qiApi('/categories').then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[店铺列表] 分类加载失败', res);
        qiCategoryList = [];
        qiRenderFilters();
        return;
      }
      qiCategoryList = res.data || [];
      qiRenderFilters();
    });
  }

  function qiLoadShops() {
    qiShowSkeleton();
    if (qiPageEl) qiPageEl.innerHTML = '';
    var qs = '?page=' + qiState.page + '&size=' + QI_PAGE_SIZE;
    if (qiState.categoryId) qs += '&categoryId=' + encodeURIComponent(qiState.categoryId);
    if (qiState.taste) qs += '&taste=' + encodeURIComponent(qiState.taste);
    if (qiState.sort) qs += '&sort=' + encodeURIComponent(qiState.sort);

    qiApi('/shops' + qs).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[店铺列表] 店铺加载失败', res);
        qiGridEl.innerHTML = qiEmptyHtml('店铺加载失败', (res && res.msg) || '请稍后重试');
        if (qiTotalEl) qiTotalEl.textContent = '0';
        qiToast((res && res.msg) || '店铺加载失败', 'error');
        return;
      }

      var data = res.data;
      var list = data.list || [];
      qiState.total = Number(data.total) || 0;
      qiState.page = Number(data.page) || qiState.page;

      if (qiTotalEl) qiTotalEl.textContent = String(qiState.total);
      if (qiSubEl) {
        qiSubEl.textContent = qiState.total > 0
          ? '已为你筛选出 ' + qiState.total + ' 家店铺，点击卡片查看详情'
          : '暂时没有符合条件的店铺，换个筛选条件试试';
      }

      if (!list.length) {
        qiGridEl.style.display = 'block';
        qiGridEl.innerHTML = qiEmptyHtml('暂无符合条件的店铺', '试试取消口味标签或切换分类');
        if (qiPageEl) qiPageEl.innerHTML = '';
        return;
      }

      qiGridEl.style.display = '';
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += qiShopCardHtml(list[i]);
      }
      qiGridEl.innerHTML = html;

      qiRenderPagination(document.querySelector('#qi-list-page'), qiState.total, qiState.page,
        QI_PAGE_SIZE, function (p) {
          qiState.page = p;
          qiLoadShops();
          if (qiFilterCardEl) {
            var top = qiFilterCardEl.getBoundingClientRect().top + window.pageYOffset - 80;
            window.scrollTo({ top: top, behavior: 'smooth' });
          }
        });
    });
  }

  /* ==================== URL 同步 ==================== */
  function qiUpdateUrl() {
    var arr = [];
    if (qiState.categoryId) arr.push('categoryId=' + encodeURIComponent(qiState.categoryId));
    if (qiState.taste) arr.push('taste=' + encodeURIComponent(qiState.taste));
    if (qiState.sort) arr.push('sort=' + encodeURIComponent(qiState.sort));
    var url = 'shop-list.html' + (arr.length ? '?' + arr.join('&') : '');
    try {
      history.replaceState(null, '', url);
    } catch (e) {
      console.error('[店铺列表] URL 同步失败', e);
    }
  }

  function qiApplyFilter() {
    qiState.page = 1;
    qiUpdateUrl();
    qiLoadShops();
  }

  /* ==================== 事件绑定 ==================== */
  function qiBindEvents() {
    var catHost = document.getElementById('qi-cat-tabs');
    if (catHost) {
      catHost.onclick = function (e) {
        var btn = e.target.closest('.qi-filter-tab');
        if (!btn) return;
        qiState.categoryId = btn.getAttribute('data-id') || '';
        qiRenderFilters();
        qiApplyFilter();
      };
    }

    var tasteHost = document.getElementById('qi-taste-chips');
    if (tasteHost) {
      tasteHost.onclick = function (e) {
        var btn = e.target.closest('.qi-filter-chip');
        if (!btn) return;
        var t = btn.getAttribute('data-taste') || '';
        qiState.taste = qiState.taste === t ? '' : t;
        qiRenderFilters();
        qiApplyFilter();
      };
    }

    var sortHost = document.getElementById('qi-sort-btns');
    if (sortHost) {
      sortHost.onclick = function (e) {
        var btn = e.target.closest('.qi-filter-sort');
        if (!btn) return;
        qiState.sort = btn.getAttribute('data-sort') || '';
        qiRenderFilters();
        qiApplyFilter();
      };
    }

    var resetBtn = document.getElementById('qi-filter-reset');
    if (resetBtn) {
      resetBtn.onclick = function () {
        qiState.categoryId = '';
        qiState.taste = '';
        qiState.sort = '';
        qiRenderFilters();
        qiApplyFilter();
        qiToast('已重置全部筛选条件', 'info');
      };
    }
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiGridEl = document.getElementById('qi-shop-grid');
    qiPageEl = document.getElementById('qi-list-page');
    qiTotalEl = document.getElementById('qi-list-total');
    qiSummaryEl = document.getElementById('qi-filter-summary');
    qiSubEl = document.getElementById('qi-list-sub');
    qiFilterCardEl = document.querySelector('.qi-filter-card');

    qiState.categoryId = qiGetQuery('categoryId');
    qiState.taste = qiGetQuery('taste');
    qiState.sort = qiGetQuery('sort') === 'rating' ? 'rating' : '';
    qiState.page = 1;

    qiBindEvents();
    qiRenderFilters();
    qiLoadCategories();
    qiLoadShops();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
