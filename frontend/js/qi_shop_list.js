/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻店铺列表页脚本，负责分类/口味/排序/关键词筛选、列表渲染、分页与 URL 同步；
          新增关键词高亮、网格/列表视图切换（localStorage 记忆）、卡片快捷预览弹层与回到顶部
*/

(function () {
  'use strict';

  var QI_TASTE_LIST = ['火锅', '川菜', '咖啡', '甜品', '日料', '烧烤', '面食', '粤菜'];
  var QI_PAGE_SIZE = 8;
  var QI_VIEW_KEY = 'qi_shop_view';
  var QI_KW_DEBOUNCE = 350;
  var QI_BACKTOP_OFFSET = 400;

  var qiState = { categoryId: '', taste: '', sort: '', kw: '', page: 1, total: 0, view: 'grid', list: [] };
  var qiCategoryList = [];
  var qiGridEl = null;
  var qiPageEl = null;
  var qiTotalEl = null;
  var qiSummaryEl = null;
  var qiSubEl = null;
  var qiFilterCardEl = null;
  var qiSearchInputEl = null;
  var qiSearchTimer = null;

  /* ==================== 工具 ==================== */
  function qiTimeText(t) {
    return t ? String(t).slice(0, 5) : '--:--';
  }

  /* 先转义再高亮，避免关键词夹带 HTML 造成 XSS */
  function qiHighlight(text, kw) {
    var safe = qiEscapeHtml(text === null || text === undefined ? '' : text);
    var key = String(kw || '').trim();
    if (!key) return safe;
    var escKey = qiEscapeHtml(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var reg = new RegExp(escKey, 'gi');
    return safe.replace(reg, function (hit) {
      return '<mark class="qi-kw-mark">' + hit + '</mark>';
    });
  }

  function qiViewLabel() {
    return qiState.view === 'list' ? '列表' : '网格';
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
      '<h3 class="qi-shop-card-name">' + qiHighlight(shop.name, qiState.kw) + '</h3>' +
      '<p class="qi-shop-card-summary">' + qiHighlight(shop.summary || '', qiState.kw) + '</p>' +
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
      '<div class="qi-shop-card-foot">' +
      '<button type="button" class="qi-card-preview" data-preview-id="' + qiEscapeHtml(shop.id) + '">快速查看</button>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  /* ==================== 快捷预览 ==================== */
  function qiPreviewHtml(shop) {
    var tags = String(shop.tags || '').split(',').filter(function (t) {
      return t !== '';
    }).slice(0, 4);
    var tagHtml = '';
    for (var i = 0; i < tags.length; i++) {
      tagHtml += '<span class="qi-tag">' + qiEscapeHtml(tags[i]) + '</span>';
    }
    var cover = shop.cover || 'images/placeholder.jpg';
    return '<div class="qi-preview-cover">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '</div>' +
      '<div class="qi-preview-info">' +
      '<span class="qi-preview-cat">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      '<h3 class="qi-preview-name">' + qiHighlight(shop.name, qiState.kw) + '</h3>' +
      '<div class="qi-preview-stars">' + qiRenderStars(shop.rating) + '</div>' +
      '<ul class="qi-preview-meta">' +
      '<li><span class="qi-preview-meta-label">人均</span>¥' + qiFormatMoney(shop.avg_cost) + '</li>' +
      '<li><span class="qi-preview-meta-label">营业</span>' + qiTimeText(shop.open_time) + ' - ' +
      qiTimeText(shop.close_time) + '</li>' +
      '<li><span class="qi-preview-meta-label">地址</span>' + qiEscapeHtml(shop.address || '地址待补充') + '</li>' +
      '</ul>' +
      '<div class="qi-preview-tags">' + tagHtml + '</div>' +
      '<p class="qi-preview-summary">' + qiHighlight(shop.summary || '这家店还没有填写简介', qiState.kw) + '</p>' +
      '<a class="qi-btn qi-btn-primary qi-btn-sm" href="shop-detail.html?id=' +
      encodeURIComponent(shop.id) + '">查看完整详情</a>' +
      '</div>';
  }

  function qiClosePreview() {
    var mask = document.getElementById('qi-preview-mask');
    if (!mask) return;
    mask.classList.remove('qi-preview-mask--open');
    document.body.classList.remove('qi-no-scroll');
  }

  function qiOpenPreview(shopId) {
    var mask = document.getElementById('qi-preview-mask');
    var body = document.getElementById('qi-preview-body');
    if (!mask || !body) return;
    var shop = null;
    for (var i = 0; i < qiState.list.length; i++) {
      if (String(qiState.list[i].id) === String(shopId)) {
        shop = qiState.list[i];
        break;
      }
    }
    if (!shop) {
      console.error('[店铺列表] 快捷预览未找到对应店铺', shopId);
      return;
    }
    body.innerHTML = qiPreviewHtml(shop);
    mask.classList.add('qi-preview-mask--open');
    document.body.classList.add('qi-no-scroll');
  }

  /* ==================== 视图切换 ==================== */
  function qiApplyView() {
    if (qiGridEl) {
      if (qiState.view === 'list') {
        qiGridEl.classList.add('qi-shop-grid--list');
      } else {
        qiGridEl.classList.remove('qi-shop-grid--list');
      }
    }
    var btns = document.querySelectorAll('#qi-view-switch .qi-view-btn');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-view') === qiState.view) {
        btns[i].classList.add('qi-active');
      } else {
        btns[i].classList.remove('qi-active');
      }
    }
  }

  function qiSaveView(view) {
    qiState.view = view === 'list' ? 'list' : 'grid';
    try {
      localStorage.setItem(QI_VIEW_KEY, qiState.view);
    } catch (e) {
      console.error('[店铺列表] 视图偏好保存失败', e);
    }
    qiApplyView();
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
    if (qiState.kw) qs += '&kw=' + encodeURIComponent(qiState.kw);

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
      qiState.list = list;

      if (qiTotalEl) qiTotalEl.textContent = String(qiState.total);
      if (qiSubEl) {
        if (qiState.kw) {
          qiSubEl.innerHTML = '关键词「<strong class="qi-list-sub-kw">' + qiEscapeHtml(qiState.kw) + '</strong>」共匹配 ' +
            qiState.total + ' 家店铺，查看模式：' + qiViewLabel();
        } else {
          qiSubEl.textContent = qiState.total > 0
            ? '已为你筛选出 ' + qiState.total + ' 家店铺，查看模式：' + qiViewLabel()
            : '暂时没有符合条件的店铺，换个筛选条件试试';
        }
      }

      if (!list.length) {
        qiGridEl.style.display = 'block';
        qiGridEl.innerHTML = qiEmptyHtml(
          qiState.kw ? '没有找到与「' + qiState.kw + '」相关的店铺' : '暂无符合条件的店铺',
          qiState.kw ? '试试更短的关键词，或点击清除后重新筛选' : '试试取消口味标签或切换分类');
        if (qiPageEl) qiPageEl.innerHTML = '';
        return;
      }

      qiGridEl.style.display = '';
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += qiShopCardHtml(list[i]);
      }
      qiGridEl.innerHTML = html;
      qiApplyView();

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
    if (qiState.kw) arr.push('kw=' + encodeURIComponent(qiState.kw));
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
        qiState.kw = '';
        if (qiSearchInputEl) qiSearchInputEl.value = '';
        qiRenderFilters();
        qiApplyFilter();
        qiToast('已重置全部筛选条件', 'info');
      };
    }

    /* 关键词搜索：输入防抖 350ms，回车立即查询 */
    if (qiSearchInputEl) {
      qiSearchInputEl.oninput = function () {
        if (qiSearchTimer) clearTimeout(qiSearchTimer);
        qiSearchTimer = setTimeout(function () {
          qiSearchTimer = null;
          qiApplyKeyword(qiSearchInputEl.value, false);
        }, QI_KW_DEBOUNCE);
      };
      qiSearchInputEl.onkeydown = function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (qiSearchTimer) {
          clearTimeout(qiSearchTimer);
          qiSearchTimer = null;
        }
        qiApplyKeyword(qiSearchInputEl.value, true);
      };
    }

    var searchBtn = document.getElementById('qi-list-search-btn');
    if (searchBtn) {
      searchBtn.onclick = function () {
        qiApplyKeyword(qiSearchInputEl ? qiSearchInputEl.value : '', true);
      };
    }

    var clearBtn = document.getElementById('qi-list-search-clear');
    if (clearBtn) {
      clearBtn.onclick = function () {
        if (qiSearchTimer) {
          clearTimeout(qiSearchTimer);
          qiSearchTimer = null;
        }
        if (qiSearchInputEl) {
          qiSearchInputEl.value = '';
          qiSearchInputEl.focus();
        }
        if (!qiState.kw) {
          qiToast('当前没有搜索关键词', 'info');
          return;
        }
        qiApplyKeyword('', true);
        qiToast('已清除搜索关键词', 'info');
      };
    }

    /* 网格 / 列表视图切换 */
    var viewHost = document.getElementById('qi-view-switch');
    if (viewHost) {
      viewHost.onclick = function (e) {
        var btn = e.target.closest('.qi-view-btn');
        if (!btn) return;
        var view = btn.getAttribute('data-view') || 'grid';
        if (view === qiState.view) return;
        qiSaveView(view);
        if (qiSubEl && qiState.kw) {
          qiSubEl.innerHTML = '关键词「<strong class="qi-list-sub-kw">' + qiEscapeHtml(qiState.kw) +
            '</strong>」共匹配 ' + qiState.total + ' 家店铺，查看模式：' + qiViewLabel();
        }
        console.log('[店铺列表] 视图切换为', qiState.view);
      };
    }

    /* 卡片快捷预览 */
    if (qiGridEl) {
      qiGridEl.onclick = function (e) {
        var previewBtn = e.target.closest('.qi-card-preview');
        if (!previewBtn) return;
        e.preventDefault();
        e.stopPropagation();
        qiOpenPreview(previewBtn.getAttribute('data-preview-id'));
      };
    }

    var mask = document.getElementById('qi-preview-mask');
    if (mask) {
      mask.onclick = function (e) {
        if (e.target === mask) qiClosePreview();
      };
    }
    var previewClose = document.getElementById('qi-preview-close');
    if (previewClose) {
      previewClose.onclick = function () {
        qiClosePreview();
      };
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (mask && mask.classList.contains('qi-preview-mask--open')) qiClosePreview();
    });

    qiBindBackTop();
  }

  /* 关键词变更后重新查询 */
  function qiApplyKeyword(rawValue, immediate) {
    var kw = String(rawValue || '').trim();
    if (kw === qiState.kw) {
      if (immediate && kw) qiToast('当前已是「' + kw + '」的搜索结果', 'info');
      return;
    }
    qiState.kw = kw;
    qiState.page = 1;
    qiUpdateUrl();
    console.log('[店铺列表] 关键词搜索', kw || '（空）');
    qiLoadShops();
  }

  /* 回到顶部（滚动超过 400px 出现） */
  function qiBindBackTop() {
    var btn = document.getElementById('qi-list-backtop');
    if (!btn) return;
    var ticking = false;
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      raf(function () {
        var top = window.pageYOffset || document.documentElement.scrollTop || 0;
        if (top > QI_BACKTOP_OFFSET) {
          btn.classList.add('qi-list-backtop--show');
        } else {
          btn.classList.remove('qi-list-backtop--show');
        }
        ticking = false;
      });
    }, false);

    btn.onclick = function () {
      if ('scrollBehavior' in document.documentElement.style) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollTo(0, 0);
      }
    };
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiGridEl = document.getElementById('qi-shop-grid');
    qiPageEl = document.getElementById('qi-list-page');
    qiTotalEl = document.getElementById('qi-list-total');
    qiSummaryEl = document.getElementById('qi-filter-summary');
    qiSubEl = document.getElementById('qi-list-sub');
    qiFilterCardEl = document.querySelector('.qi-filter-card');
    qiSearchInputEl = document.getElementById('qi-list-search-input');

    qiState.categoryId = qiGetQuery('categoryId');
    qiState.taste = qiGetQuery('taste');
    qiState.sort = qiGetQuery('sort') === 'rating' ? 'rating' : '';
    qiState.kw = qiGetQuery('kw');
    qiState.page = 1;

    try {
      qiState.view = localStorage.getItem(QI_VIEW_KEY) === 'list' ? 'list' : 'grid';
    } catch (e) {
      qiState.view = 'grid';
      console.error('[店铺列表] 读取视图偏好失败', e);
    }

    if (qiSearchInputEl && qiState.kw) qiSearchInputEl.value = qiState.kw;

    qiBindEvents();
    qiRenderFilters();
    qiApplyView();
    qiLoadCategories();
    qiLoadShops();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
