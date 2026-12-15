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
      '<button type="button" class="qi-card-compare" data-compare-id="' + qiEscapeHtml(shop.id) + '">加入对比</button>' +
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
        qiLoadScatter();
        return;
      }

      qiGridEl.style.display = '';
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += qiShopCardHtml(list[i]);
      }
      qiGridEl.innerHTML = html;
      qiApplyView();
      qiSyncCompareButtons();
      qiLoadScatter();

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

    /* 关键词搜索：输入防抖 350ms，回车立即查询；同时触发联想下拉 */
    if (qiSearchInputEl) {
      qiSearchInputEl.oninput = function () {
        var val = qiSearchInputEl.value.trim();
        if (qiSuggestTimer) clearTimeout(qiSuggestTimer);
        qiSuggestTimer = setTimeout(function () {
          qiSuggestTimer = null;
          qiFetchSuggest(val);
        }, QI_SUGGEST_DEBOUNCE);
        if (qiSearchTimer) clearTimeout(qiSearchTimer);
        qiSearchTimer = setTimeout(function () {
          qiSearchTimer = null;
          qiApplyKeyword(qiSearchInputEl.value, false);
        }, QI_KW_DEBOUNCE);
      };
      qiSearchInputEl.onkeydown = function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (qiSuggestList.length) {
            e.preventDefault();
            qiMoveSuggest(e.key === 'ArrowDown' ? 1 : -1);
            return;
          }
        }
        if (e.key === 'Escape') {
          qiCloseSuggest();
          return;
        }
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (qiSuggestTimer) {
          clearTimeout(qiSuggestTimer);
          qiSuggestTimer = null;
        }
        if (qiSuggestIndex > -1 && qiSuggestList[qiSuggestIndex]) {
          qiUseSuggest(qiSuggestList[qiSuggestIndex]);
          return;
        }
        qiCloseSuggest();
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

    /* 卡片快捷预览 + 多店对比 */
    if (qiGridEl) {
      qiGridEl.onclick = function (e) {
        var cmpBtn = e.target.closest('.qi-card-compare');
        if (cmpBtn) {
          e.preventDefault();
          e.stopPropagation();
          qiToggleCompare(cmpBtn.getAttribute('data-compare-id'));
          return;
        }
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
      qiCloseCompare();
      qiCloseSuggest();
    });

    qiBindSuggest();
    qiBindCompare();
    qiBindScatter();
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

  /* ==================== 搜索联想（扩展功能） ==================== */
  var QI_SUGGEST_DEBOUNCE = 220;
  var qiSuggestTimer = null;
  var qiSuggestEl = null;
  var qiSuggestList = [];
  var qiSuggestIndex = -1;

  function qiCloseSuggest() {
    if (!qiSuggestEl) return;
    qiSuggestEl.hidden = true;
    qiSuggestEl.innerHTML = '';
    qiSuggestList = [];
    qiSuggestIndex = -1;
  }

  function qiRenderSuggest(list, kw) {
    if (!qiSuggestEl) return;
    qiSuggestList = list || [];
    if (!qiSuggestList.length) {
      qiCloseSuggest();
      return;
    }
    var html = '';
    for (var i = 0; i < qiSuggestList.length; i++) {
      var s = qiSuggestList[i];
      html += '<button type="button" class="qi-suggest-item' + (i === qiSuggestIndex ? ' qi-suggest-item--on' : '') +
        '" data-suggest-id="' + qiEscapeHtml(s.id) + '">' +
        '<span class="qi-suggest-name">' + qiHighlight(s.name, kw) + '</span>' +
        '<span class="qi-suggest-meta">' + qiEscapeHtml(s.category_name || '美食') +
        ' · 人均¥' + qiFormatMoney(s.avg_cost) + ' · ' + (Number(s.rating) || 0).toFixed(1) + ' 分</span>' +
        '</button>';
    }
    qiSuggestEl.innerHTML = html;
    qiSuggestEl.hidden = false;
  }

  function qiFetchSuggest(kw) {
    if (!kw) {
      qiCloseSuggest();
      return;
    }
    qiApi('/shops?size=6&kw=' + encodeURIComponent(kw)).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[店铺列表] 联想查询失败', res);
        qiCloseSuggest();
        return;
      }
      qiRenderSuggest((res.data.list || []).slice(0, 6), kw);
    });
  }

  function qiMoveSuggest(step) {
    if (!qiSuggestList.length) return;
    qiSuggestIndex += step;
    if (qiSuggestIndex < 0) qiSuggestIndex = qiSuggestList.length - 1;
    if (qiSuggestIndex >= qiSuggestList.length) qiSuggestIndex = 0;
    qiRenderSuggest(qiSuggestList, qiSearchInputEl ? qiSearchInputEl.value.trim() : '');
  }

  function qiUseSuggest(shop) {
    if (!shop) return;
    if (qiSearchInputEl) qiSearchInputEl.value = shop.name;
    qiCloseSuggest();
    qiState.kw = shop.name;
    qiState.page = 1;
    qiUpdateUrl();
    qiLoadShops();
    console.log('[店铺列表] 使用联想结果', shop.name);
  }

  function qiBindSuggest() {
    qiSuggestEl = document.getElementById('qi-list-suggest');
    if (!qiSuggestEl || !qiSearchInputEl) return;

    qiSuggestEl.onclick = function (e) {
      var btn = e.target.closest('.qi-suggest-item');
      if (!btn) return;
      var id = btn.getAttribute('data-suggest-id');
      for (var i = 0; i < qiSuggestList.length; i++) {
        if (String(qiSuggestList[i].id) === String(id)) {
          qiUseSuggest(qiSuggestList[i]);
          return;
        }
      }
    };

    document.addEventListener('click', function (e) {
      if (!qiSuggestEl || qiSuggestEl.hidden) return;
      if (qiSuggestEl.contains(e.target) || e.target === qiSearchInputEl) return;
      qiCloseSuggest();
    });
  }

  /* ==================== 多店对比（扩展功能） ==================== */
  var QI_COMPARE_MAX = 3;
  var qiCompareList = [];

  function qiCompareHas(id) {
    for (var i = 0; i < qiCompareList.length; i++) {
      if (String(qiCompareList[i].id) === String(id)) return true;
    }
    return false;
  }

  function qiFindShop(id) {
    for (var i = 0; i < qiState.list.length; i++) {
      if (String(qiState.list[i].id) === String(id)) return qiState.list[i];
    }
    for (var j = 0; j < qiCompareList.length; j++) {
      if (String(qiCompareList[j].id) === String(id)) return qiCompareList[j];
    }
    return null;
  }

  function qiToggleCompare(id) {
    var shop = qiFindShop(id);
    if (!shop) return;
    var idx = -1;
    for (var i = 0; i < qiCompareList.length; i++) {
      if (String(qiCompareList[i].id) === String(id)) idx = i;
    }
    if (idx > -1) {
      qiCompareList.splice(idx, 1);
    } else {
      if (qiCompareList.length >= QI_COMPARE_MAX) {
        qiToast('最多同时对比 ' + QI_COMPARE_MAX + ' 家店铺', 'info');
        return;
      }
      qiCompareList.push(shop);
    }
    qiRenderCompareBar();
    qiSyncCompareButtons();
  }

  function qiSyncCompareButtons() {
    var btns = document.querySelectorAll('.qi-card-compare');
    for (var i = 0; i < btns.length; i++) {
      var on = qiCompareHas(btns[i].getAttribute('data-compare-id'));
      btns[i].classList.toggle('qi-card-compare--on', on);
      btns[i].textContent = on ? '已加入对比' : '加入对比';
    }
  }

  function qiRenderCompareBar() {
    var bar = document.getElementById('qi-compare-bar');
    var countEl = document.getElementById('qi-compare-count');
    var chipsEl = document.getElementById('qi-compare-chips');
    if (!bar) return;
    if (countEl) countEl.textContent = String(qiCompareList.length);
    if (chipsEl) {
      var html = '';
      for (var i = 0; i < qiCompareList.length; i++) {
        html += '<span class="qi-compare-chip">' + qiEscapeHtml(qiCompareList[i].name) +
          '<button type="button" class="qi-compare-chip-del" data-compare-del="' +
          qiEscapeHtml(qiCompareList[i].id) + '" title="移除">✕</button></span>';
      }
      chipsEl.innerHTML = html;
    }
    bar.hidden = qiCompareList.length === 0;
  }

  function qiCompareRow(label, fn) {
    var html = '<tr><th>' + label + '</th>';
    for (var i = 0; i < qiCompareList.length; i++) {
      html += '<td>' + fn(qiCompareList[i]) + '</td>';
    }
    return html + '</tr>';
  }

  function qiOpenCompare() {
    var mask = document.getElementById('qi-compare-mask');
    var body = document.getElementById('qi-compare-body');
    if (!mask || !body) return;
    if (qiCompareList.length < 2) {
      qiToast('至少选择 2 家店铺才能对比', 'info');
      return;
    }
    var head = '<tr><th>项目</th>';
    for (var i = 0; i < qiCompareList.length; i++) {
      head += '<td class="qi-compare-shop">' + qiEscapeHtml(qiCompareList[i].name) + '</td>';
    }
    head += '</tr>';

    var html = '<h3 class="qi-compare-title">店铺对比（' + qiCompareList.length + ' 家）</h3>' +
      '<table class="qi-compare-table">' + head +
      qiCompareRow('分类', function (s) { return qiEscapeHtml(s.category_name || '美食'); }) +
      qiCompareRow('评分', function (s) { return qiRenderStars(s.rating) + ' ' + (Number(s.rating) || 0).toFixed(1); }) +
      qiCompareRow('人均', function (s) { return '¥' + qiFormatMoney(s.avg_cost); }) +
      qiCompareRow('营业时间', function (s) { return qiTimeText(s.open_time) + ' - ' + qiTimeText(s.close_time); }) +
      qiCompareRow('建议停留', function (s) { return (Number(s.stay_minutes) || 60) + ' 分钟'; }) +
      qiCompareRow('地址', function (s) { return qiEscapeHtml(s.address || '待补充'); }) +
      qiCompareRow('标签', function (s) { return qiEscapeHtml(String(s.tags || '').split(',').slice(0, 3).join(' · ') || '—'); }) +
      qiCompareRow('详情', function (s) {
        return '<a class="qi-btn qi-btn-ghost qi-btn-sm" href="shop-detail.html?id=' +
          encodeURIComponent(s.id) + '">查看</a>';
      }) +
      '</table>';
    body.innerHTML = html;
    mask.classList.add('qi-compare-mask--open');
    document.body.classList.add('qi-no-scroll');
  }

  function qiCloseCompare() {
    var mask = document.getElementById('qi-compare-mask');
    if (!mask) return;
    mask.classList.remove('qi-compare-mask--open');
    document.body.classList.remove('qi-no-scroll');
  }

  function qiBindCompare() {
    var openBtn = document.getElementById('qi-compare-open');
    if (openBtn) openBtn.onclick = qiOpenCompare;
    var clearBtn = document.getElementById('qi-compare-clear');
    if (clearBtn) {
      clearBtn.onclick = function () {
        qiCompareList = [];
        qiRenderCompareBar();
        qiSyncCompareButtons();
        qiToast('已清空对比列表', 'info');
      };
    }
    var chips = document.getElementById('qi-compare-chips');
    if (chips) {
      chips.onclick = function (e) {
        var del = e.target.closest('.qi-compare-chip-del');
        if (!del) return;
        qiToggleCompare(del.getAttribute('data-compare-del'));
      };
    }
    var mask = document.getElementById('qi-compare-mask');
    if (mask) {
      mask.onclick = function (e) {
        if (e.target === mask) qiCloseCompare();
      };
    }
    var closeBtn = document.getElementById('qi-compare-close');
    if (closeBtn) closeBtn.onclick = qiCloseCompare;
  }

  /* ==================== 人均 × 评分散点图（扩展功能，ECharts 本地依赖） ==================== */
  var qiScatterChart = null;

  function qiScatterQuery() {
    var qs = '?page=1&size=100';
    if (qiState.categoryId) qs += '&categoryId=' + encodeURIComponent(qiState.categoryId);
    if (qiState.taste) qs += '&taste=' + encodeURIComponent(qiState.taste);
    if (qiState.kw) qs += '&kw=' + encodeURIComponent(qiState.kw);
    return qs;
  }

  function qiRenderScatter(list) {
    if (!qiScatterChart) return;
    var points = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      points.push([Number(s.avg_cost) || 0, Number(s.rating) || 0, s.name, s.id]);
    }
    qiScatterChart.setOption({
      grid: { left: 56, right: 24, top: 24, bottom: 44 },
      tooltip: {
        trigger: 'item',
        formatter: function (p) {
          return p.data[2] + '<br/>人均 ¥' + p.data[0] + ' · 评分 ' + p.data[1];
        }
      },
      xAxis: {
        name: '人均（元）',
        nameTextStyle: { color: '#8a8a8a' },
        axisLine: { lineStyle: { color: '#e2e2e2' } },
        axisLabel: { color: '#8a8a8a' },
        splitLine: { lineStyle: { color: '#f2f2f2' } }
      },
      yAxis: {
        name: '评分',
        min: 3.5,
        max: 5,
        nameTextStyle: { color: '#8a8a8a' },
        axisLine: { lineStyle: { color: '#e2e2e2' } },
        axisLabel: { color: '#8a8a8a' },
        splitLine: { lineStyle: { color: '#f2f2f2' } }
      },
      series: [{
        type: 'scatter',
        data: points,
        symbolSize: function (v) {
          return 10 + (v[1] - 3.5) * 16;
        },
        itemStyle: {
          color: 'rgba(255, 90, 31, 0.72)',
          borderColor: '#ff5a1f',
          borderWidth: 1
        },
        emphasis: { itemStyle: { color: '#ff5a1f' } }
      }]
    }, true);
  }

  function qiLoadScatter() {
    if (!qiScatterChart) return;
    qiApi('/shops' + qiScatterQuery()).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[店铺列表] 散点图数据加载失败', res);
        return;
      }
      var list = res.data.list || [];
      qiRenderScatter(list);
      var desc = document.getElementById('qi-scatter-desc');
      if (desc) desc.textContent = '共 ' + list.length + ' 家 · 圆点越大表示评分越高，点击圆点可快速查看';
    });
  }

  function qiBindScatter() {
    var host = document.getElementById('qi-scatter-chart');
    if (!host) return;
    if (typeof echarts === 'undefined') {
      console.error('[店铺列表] ECharts 未加载，散点图不可用');
      return;
    }
    qiScatterChart = echarts.init(host);
    qiScatterChart.on('click', function (p) {
      if (p && p.data && p.data[3] !== undefined) qiOpenPreview(p.data[3]);
    });
    window.addEventListener('resize', function () {
      if (qiScatterChart) qiScatterChart.resize();
    });
    var toggle = document.getElementById('qi-scatter-toggle');
    if (toggle) {
      toggle.onclick = function () {
        var body = document.getElementById('qi-scatter-body');
        if (!body) return;
        body.hidden = !body.hidden;
        toggle.textContent = body.hidden ? '展开' : '收起';
        if (!body.hidden) qiScatterChart.resize();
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
