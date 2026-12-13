/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻搜索页脚本，负责关键词搜索、搜索历史 localStorage 管理与结果分页渲染；
          新增热门搜索词条、历史记录标签化展示与结果标题/卡片关键词高亮
*/

(function () {
  'use strict';

  var QI_HISTORY_KEY = 'qi_search_history';
  var QI_HOT_WORDS = ['火锅', '川菜', '咖啡', '甜品', '日料', '烧烤'];
  var QI_PAGE_SIZE = 8;

  var qiState = { kw: '', page: 1, total: 0 };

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

  /* ==================== 搜索历史 ==================== */
  function qiGetHistory() {
    try {
      var arr = JSON.parse(localStorage.getItem(QI_HISTORY_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      console.error('[搜索] 读取搜索历史失败', e);
      return [];
    }
  }

  function qiSaveHistory(kw) {
    var list = qiGetHistory().filter(function (item) {
      return item !== kw;
    });
    list.unshift(kw);
    list = list.slice(0, 8);
    try {
      localStorage.setItem(QI_HISTORY_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('[搜索] 保存搜索历史失败', e);
    }
    qiRenderHistory();
  }

  function qiRenderHistory() {
    var host = document.getElementById('qi-history-list');
    var card = document.getElementById('qi-history-card');
    if (!host || !card) return;
    var list = qiGetHistory();
    if (!list.length) {
      host.innerHTML = '<span class="qi-history-empty">还没有搜索记录，试试上面的热门搜索</span>';
      return;
    }
    var html = '';
    for (var i = 0; i < list.length; i++) {
      html += '<span class="qi-history-item" data-kw="' + qiEscapeHtml(list[i]) + '">' + qiEscapeHtml(list[i]) + '</span>';
    }
    host.innerHTML = html;
  }

  /* ==================== 热门搜索 ==================== */
  function qiRenderHot() {
    var host = document.getElementById('qi-hot-list');
    if (!host) return;
    var html = '';
    for (var i = 0; i < QI_HOT_WORDS.length; i++) {
      html += '<a class="qi-hot-item" href="javascript:;" data-kw="' + qiEscapeHtml(QI_HOT_WORDS[i]) + '">' +
        qiEscapeHtml(QI_HOT_WORDS[i]) + '</a>';
    }
    host.innerHTML = html;
  }

  /* ==================== 结果渲染 ==================== */
  function qiShopCardHtml(shop) {
    var tags = String(shop.tags || '').split(',').filter(function (t) {
      return t !== '';
    }).slice(0, 2);
    var tagHtml = '';
    for (var i = 0; i < tags.length; i++) {
      tagHtml += '<span class="qi-tag qi-tag-plain">' + qiEscapeHtml(tags[i]) + '</span>';
    }
    return '<a class="qi-shop-card" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(shop.cover || 'images/placeholder.jpg') + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '<span class="qi-search-badge">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      '</div>' +
      '<div class="qi-shop-card-body">' +
      '<h3 class="qi-shop-card-name">' + qiHighlight(shop.name, qiState.kw) + '</h3>' +
      '<p class="qi-shop-card-summary">' + qiHighlight(shop.summary || '', qiState.kw) + '</p>' +
      '<div class="qi-shop-card-meta">' +
      '<span>' + qiRenderStars(shop.rating) + '</span>' +
      '<span class="qi-search-cost">人均<strong>¥' + qiFormatMoney(shop.avg_cost) + '</strong></span>' +
      '</div>' +
      '<div class="qi-shop-card-tags">' + tagHtml + '</div>' +
      '<div class="qi-search-info">' +
      '<span>◎</span><span>' + qiEscapeHtml(shop.address || '') + '</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  function qiRenderEmpty() {
    var grid = document.getElementById('qi-search-grid');
    var pageHost = document.getElementById('qi-search-page');
    if (pageHost) pageHost.innerHTML = '';
    if (!grid) return;
    grid.className = '';
    grid.innerHTML = '<div class="qi-search-empty">' +
      '<img class="qi-search-empty-img" src="images/icon-search.svg" alt="" />' +
      '<p class="qi-search-empty-text">没有找到与「' + qiEscapeHtml(qiState.kw) + '」相关的店铺</p>' +
      '<p class="qi-search-empty-tip">试试更换关键词，或从热门搜索里挑一个</p>' +
      '<div class="qi-search-empty-actions"><a class="qi-btn qi-btn-ghost qi-btn-sm" href="shop-list.html">浏览全部店铺</a></div>' +
      '</div>';
  }

  function qiRenderResultHead() {
    var host = document.getElementById('qi-result-head');
    if (!host) return;
    if (!qiState.kw) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = '<h2 class="qi-result-title">搜索「' + qiHighlight(qiState.kw, qiState.kw) + '」</h2>' +
      '<span class="qi-result-count">找到 <strong>' + qiState.total + '</strong> 家与“' +
      qiEscapeHtml(qiState.kw) + '”相关的店铺</span>';
  }

  function qiShowSkeleton() {
    var grid = document.getElementById('qi-search-grid');
    if (!grid) return;
    grid.className = 'qi-search-grid';
    var html = '';
    for (var i = 0; i < 8; i++) html += '<div class="qi-loading"></div>';
    grid.innerHTML = html;
  }

  function qiSearch(resetPage) {
    if (resetPage) qiState.page = 1;
    if (!qiState.kw) {
      var grid = document.getElementById('qi-search-grid');
      if (grid) {
        grid.className = '';
        grid.innerHTML = '';
      }
      qiRenderResultHead();
      return;
    }

    qiShowSkeleton();
    var qs = '/shops/search?kw=' + encodeURIComponent(qiState.kw) +
      '&page=' + qiState.page + '&size=' + QI_PAGE_SIZE;

    qiApi(qs).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[搜索] 搜索失败', res);
        qiToast((res && res.msg) || '搜索失败，请稍后重试', 'error');
        qiRenderEmpty();
        return;
      }
      var data = res.data;
      qiState.total = Number(data.total) || 0;
      qiState.page = Number(data.page) || qiState.page;
      qiRenderResultHead();

      var list = data.list || [];
      var grid = document.getElementById('qi-search-grid');
      if (!list.length) {
        qiRenderEmpty();
        return;
      }

      grid.className = 'qi-search-grid';
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += qiShopCardHtml(list[i]);
      }
      grid.innerHTML = html;

      qiRenderPagination(document.getElementById('qi-search-page'), qiState.total, qiState.page,
        QI_PAGE_SIZE, function (p) {
          qiState.page = p;
          qiSearch(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });
  }

  function qiUpdateUrl() {
    var url = 'search.html' + (qiState.kw ? '?kw=' + encodeURIComponent(qiState.kw) : '');
    try {
      history.replaceState(null, '', url);
    } catch (e) {
      console.error('[搜索] URL 同步失败', e);
    }
  }

  function qiDoSearch(kw) {
    kw = String(kw || '').trim();
    if (!kw) {
      qiToast('请输入搜索关键词', 'info');
      return;
    }
    qiState.kw = kw;
    qiState.page = 1;
    var input = document.getElementById('qi-search-kw');
    if (input) input.value = kw;
    qiSaveHistory(kw);
    qiUpdateUrl();
    qiSearch(true);
  }

  /* ==================== 事件 ==================== */
  function qiBindEvents() {
    var form = document.getElementById('qi-search-form');
    if (form) {
      form.onsubmit = function (e) {
        e.preventDefault();
        var input = document.getElementById('qi-search-kw');
        qiDoSearch(input ? input.value : '');
      };
    }

    var hotHost = document.getElementById('qi-hot-list');
    if (hotHost) {
      hotHost.onclick = function (e) {
        var item = e.target.closest('[data-kw]');
        if (!item) return;
        e.preventDefault();
        qiDoSearch(item.getAttribute('data-kw'));
      };
    }

    var historyHost = document.getElementById('qi-history-list');
    if (historyHost) {
      historyHost.onclick = function (e) {
        var item = e.target.closest('.qi-history-item');
        if (!item) return;
        qiDoSearch(item.getAttribute('data-kw'));
      };
    }

    var clearBtn = document.getElementById('qi-clear-history');
    if (clearBtn) {
      clearBtn.onclick = function () {
        try {
          localStorage.removeItem(QI_HISTORY_KEY);
        } catch (err) {
          console.error('[搜索] 清空搜索历史失败', err);
        }
        qiRenderHistory();
        qiToast('已清空搜索历史', 'info');
      };
    }
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiRenderHot();
    qiRenderHistory();
    qiBindEvents();

    qiState.kw = qiGetQuery('kw');
    if (qiState.kw) {
      var input = document.getElementById('qi-search-kw');
      if (input) input.value = qiState.kw;
      qiSaveHistory(qiState.kw);
      qiSearch(true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
