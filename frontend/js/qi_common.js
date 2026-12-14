/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻（shike-food）前端公共脚本层，提供登录态管理、接口请求、公共组件渲染与工具函数（原生 JS，无第三方依赖）
*/

(function () {
  'use strict';

  var QI_TOKEN_KEY = 'qi_token';
  var QI_USER_KEY = 'qi_user';
  var QI_LOGIN_PAGES = ['login.html', 'register.html'];

  var QI_NAV_LIST = [
    { key: 'index', name: '首页', href: 'index.html' },
    { key: 'shop-list', name: '店铺列表', href: 'shop-list.html' },
    { key: 'map', name: '美食地图', href: 'map.html' },
    { key: 'search', name: '搜索', href: 'search.html' },
    { key: 'ai-route', name: 'AI探店', href: 'ai-route.html' },
    { key: 'taste', name: '口味画像', href: 'taste.html' },
    { key: 'about', name: '关于', href: 'about.html' },
    { key: 'profile', name: '我的', href: 'profile.html' },
    { key: 'database', name: '数据库调试', href: 'database.html' }
  ];

  /* ==================== 登录态 ==================== */
  function qiGetToken() {
    try {
      return localStorage.getItem(QI_TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function qiSetToken(t) {
    try {
      localStorage.setItem(QI_TOKEN_KEY, t || '');
    } catch (e) {
      console.error('[登录态] 写入 token 失败', e);
    }
  }

  function qiRemoveToken() {
    try {
      localStorage.removeItem(QI_TOKEN_KEY);
    } catch (e) {
      console.error('[登录态] 删除 token 失败', e);
    }
  }

  function qiGetUser() {
    try {
      var str = localStorage.getItem(QI_USER_KEY);
      return str ? JSON.parse(str) : null;
    } catch (e) {
      return null;
    }
  }

  function qiSetUser(u) {
    try {
      if (u) {
        localStorage.setItem(QI_USER_KEY, JSON.stringify(u));
      } else {
        localStorage.removeItem(QI_USER_KEY);
      }
    } catch (e) {
      console.error('[登录态] 写入用户信息失败', e);
    }
  }

  function qiClearAuth() {
    qiRemoveToken();
    try {
      localStorage.removeItem(QI_USER_KEY);
    } catch (e) {
      console.error('[登录态] 清除用户信息失败', e);
    }
  }

  function qiLogout() {
    qiClearAuth();
    location.href = 'index.html';
  }

  function qiCurrentPage() {
    var arr = location.pathname.split('/');
    return arr[arr.length - 1] || 'index.html';
  }

  function qiRedirectLogin() {
    var page = qiCurrentPage();
    if (QI_LOGIN_PAGES.indexOf(page) > -1) return;
    location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname + location.search);
  }

  function qiRequireLogin() {
    if (qiGetToken()) return true;
    qiRedirectLogin();
    return false;
  }

  /* ==================== 接口请求 ==================== */
  function qiApi(path, options) {
    var opts = options || {};
    var headers = opts.headers || {};
    var isFormData = (typeof FormData !== 'undefined') && (opts.body instanceof FormData);
    if (!isFormData && !headers['Content-Type'] && !headers['content-type']) {
      headers['Content-Type'] = 'application/json';
    }
    var token = qiGetToken();
    if (token && !headers['Authorization'] && !headers['authorization']) {
      headers['Authorization'] = 'Bearer ' + token;
    }
    opts.headers = headers;

    return fetch('/api' + path, opts)
      .then(function (response) {
        return response.json()
          .then(function (body) {
            return { status: response.status, body: body };
          })
          .catch(function () {
            return { status: response.status, body: null };
          });
      })
      .then(function (wrap) {
        var res = wrap.body;
        if (!res || typeof res !== 'object') {
          res = { code: -1, msg: '服务器响应异常', data: null };
        }
        var is401 = res.code === 401 || wrap.status === 401;
        if (is401) {
          console.error('[接口]', path, res);
          qiClearAuth();
          qiRedirectLogin();
          return { code: 401, msg: res.msg || '登录已失效，请重新登录', data: null };
        }
        if (res.code === 0) {
          console.log('[接口]', path, res);
        } else {
          console.error('[接口]', path, res);
        }
        return res;
      })
      .catch(function (err) {
        console.error('[接口]', path, err);
        return { code: -1, msg: '网络异常', data: null };
      });
  }

  /* ==================== 轻提示 ==================== */
  function qiToast(msg, type) {
    type = type || 'info';
    if (!document.body) return;
    var wrap = document.querySelector('.qi-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'qi-toast-wrap';
      document.body.appendChild(wrap);
    }
    var icons = { success: '✓', error: '✕', info: 'i' };
    var el = document.createElement('div');
    el.className = 'qi-toast qi-toast-' + type;
    el.innerHTML = '<span class="qi-toast-icon">' + (icons[type] || '') + '</span>' +
      '<span class="qi-toast-text">' + qiEscapeHtml(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  /* ==================== 工具函数 ==================== */
  function qiGetQuery(name) {
    try {
      return new URLSearchParams(location.search).get(name) || '';
    } catch (e) {
      return '';
    }
  }

  function qiEscapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function qiPad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function qiFormatDate(str, withTime) {
    if (!str) return '';
    var s = String(str).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      return withTime ? s + ' 00:00' : s;
    }
    var d = new Date(s);
    if (isNaN(d.getTime())) {
      d = new Date(s.replace(/-/g, '/'));
    }
    if (isNaN(d.getTime())) {
      var m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
      if (m) return withTime ? m[1] + ' ' + m[2] : m[1];
      return s.slice(0, withTime ? 16 : 10);
    }
    var date = d.getFullYear() + '-' + qiPad(d.getMonth() + 1) + '-' + qiPad(d.getDate());
    if (!withTime) return date;
    return date + ' ' + qiPad(d.getHours()) + ':' + qiPad(d.getMinutes());
  }

  function qiRenderStars(rating) {
    var score = Number(rating);
    if (isNaN(score)) score = 0;
    if (score < 0) score = 0;
    if (score > 5) score = 5;
    var full = Math.round(score);
    var html = '<span class="qi-stars" title="' + score.toFixed(1) + ' 分">';
    for (var i = 0; i < 5; i++) {
      var isFull = i < full;
      html += '<span class="' + (isFull ? 'qi-star-full' : 'qi-star-empty') + '">' +
        (isFull ? '★' : '☆') + '</span>';
    }
    html += '</span><span class="qi-stars-score">' + score.toFixed(1) + '</span>';
    return html;
  }

  function qiFormatMoney(n) {
    var num = Number(n);
    if (isNaN(num)) return '0';
    if (Math.floor(num) === num) return String(num);
    return num.toFixed(2);
  }

  function qiDebounce(fn, delay) {
    var timer = null;
    delay = delay || 300;
    return function () {
      var args = arguments;
      var ctx = this;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        fn.apply(ctx, args);
      }, delay);
    };
  }

  function qiImgFallback(img) {
    if (!img) return;
    img.onerror = null;
    var parentClass = img.parentNode && img.parentNode.className ? String(img.parentNode.className) : '';
    if (parentClass.indexOf('qi-avatar') > -1) {
      img.src = 'images/icon-user.svg';
      img.style.opacity = '0.6';
      img.style.padding = '6px';
    } else {
      img.src = 'images/placeholder.jpg';
    }
  }

  /* ==================== 公共组件渲染 ==================== */
  function qiRenderHeader(active) {
    var host = document.getElementById('qi-header');
    if (!host) return;
    if (!active) active = document.body ? (document.body.getAttribute('data-nav') || '') : '';
    var navHtml = '';
    for (var i = 0; i < QI_NAV_LIST.length; i++) {
      var item = QI_NAV_LIST[i];
      navHtml += '<a class="qi-nav-link' + (item.key === active ? ' qi-active' : '') +
        '" href="' + item.href + '">' + item.name + '</a>';
    }
    host.innerHTML = '<header class="qi-header">' +
      '<div class="qi-header-inner">' +
      '<a class="qi-logo" href="index.html">' +
      '<img class="qi-logo-svg" src="images/logo.svg" alt="食刻" />食刻<small>城市美食探索</small>' +
      '</a>' +
      '<nav class="qi-nav">' + navHtml + '</nav>' +
      '<div class="qi-nav-auth" id="qi-nav-auth"></div>' +
      '</div>' +
      '</header>';
    qiRenderAuthArea();
  }

  function qiRenderAuthArea() {
    var host = document.getElementById('qi-nav-auth');
    if (!host) return;
    var token = qiGetToken();
    var user = qiGetUser();
    if (!token || !user) {
      host.innerHTML = '<a class="qi-auth-link" href="login.html">登录</a>' +
        '<a class="qi-btn qi-btn-primary qi-btn-sm qi-auth-btn" href="register.html">注册</a>';
      return;
    }
    var name = qiEscapeHtml(user.nickname || user.username || '用户');
    var avatar = user.avatar
      ? '<span class="qi-avatar qi-avatar-sm"><img src="' + qiEscapeHtml(user.avatar) + '" alt="" onerror="qiImgFallback(this)" /></span>'
      : '<span class="qi-avatar qi-avatar-sm"></span>';
    host.innerHTML = '<a class="qi-auth-user" href="profile.html">' + avatar + name + '</a>' +
      '<a class="qi-auth-link" href="profile.html">个人中心</a>' +
      '<a class="qi-auth-link" href="javascript:;" id="qi-logout-btn">退出</a>';
    var logoutBtn = document.getElementById('qi-logout-btn');
    if (logoutBtn) {
      logoutBtn.onclick = function () {
        qiLogout();
        return false;
      };
    }
  }

  function qiRenderFooter() {
    var host = document.getElementById('qi-footer');
    if (!host) return;
    host.innerHTML = '<footer class="qi-footer">' +
      '<div class="qi-footer-inner">' +
      '<div class="qi-footer-col">' +
      '<h3 class="qi-footer-title">食刻 shike-food</h3>' +
      '<p class="qi-footer-text">城市美食探索与 AI 探店路线规划平台，收录成都、重庆两地的火锅、川菜、咖啡、甜品、日料、烧烤、面食与粤菜，帮你把每一次探店安排得刚刚好。</p>' +
      '</div>' +
      '<div class="qi-footer-col">' +
      '<h3 class="qi-footer-title">快捷入口</h3>' +
      '<ul class="qi-footer-links">' +
      '<li><a href="index.html">首页</a></li>' +
      '<li><a href="shop-list.html">店铺列表</a></li>' +
      '<li><a href="map.html">美食地图</a></li>' +
      '<li><a href="search.html">美食搜索</a></li>' +
      '<li><a href="ai-route.html">AI 探店</a></li>' +
      '<li><a href="about.html">关于我们</a></li>' +
      '<li><a href="profile.html">个人中心</a></li>' +
      '</ul>' +
      '</div>' +
      '<div class="qi-footer-col">' +
      '<h3 class="qi-footer-title">联系我们</h3>' +
      '<p class="qi-footer-text">邮箱：hello@shike-food.com<br />电话：028-8888 6666<br />地址：成都市武侯区玉林西路 36 号<br />服务时间：09:00 - 22:00</p>' +
      '</div>' +
      '</div>' +
      '<div class="qi-footer-bottom">© 2026 食刻 · 齐英伊 24001010829 · Node.js + Express + MySQL</div>' +
      '</footer>';
  }

  function qiPageNumbers(page, pages) {
    var arr = [];
    var i;
    if (pages <= 7) {
      for (i = 1; i <= pages; i++) arr.push(i);
      return arr;
    }
    if (page <= 4) return [1, 2, 3, 4, 5, '...', pages];
    if (page >= pages - 3) return [1, '...', pages - 4, pages - 3, pages - 2, pages - 1, pages];
    return [1, '...', page - 1, page, page + 1, '...', pages];
  }

  function qiRenderPagination(containerEl, total, page, size, onChange) {
    var host = typeof containerEl === 'string' ? document.querySelector(containerEl) : containerEl;
    if (!host) return;
    total = Number(total) || 0;
    size = Number(size) || 10;
    page = Number(page) || 1;
    var pages = Math.max(1, Math.ceil(total / size));
    if (page > pages) page = pages;
    if (page < 1) page = 1;

    var html = '';
    html += '<button type="button" class="qi-page-btn" data-page="' + (page - 1) + '"' +
      (page <= 1 ? ' disabled' : '') + '>上一页</button>';
    var nums = qiPageNumbers(page, pages);
    for (var i = 0; i < nums.length; i++) {
      if (nums[i] === '...') {
        html += '<span class="qi-page-ellipsis">…</span>';
      } else {
        html += '<button type="button" class="qi-page-num' + (nums[i] === page ? ' qi-active' : '') +
          '" data-page="' + nums[i] + '">' + nums[i] + '</button>';
      }
    }
    html += '<button type="button" class="qi-page-btn" data-page="' + (page + 1) + '"' +
      (page >= pages ? ' disabled' : '') + '>下一页</button>';
    html += '<span class="qi-page-total">共 ' + total + ' 条 / ' + pages + ' 页</span>';

    host.classList.add('qi-pagination');
    host.innerHTML = html;

    var btns = host.querySelectorAll('[data-page]');
    for (var k = 0; k < btns.length; k++) {
      btns[k].onclick = function () {
        if (this.disabled) return;
        var newPage = Number(this.getAttribute('data-page'));
        if (!newPage || newPage === page) return;
        if (typeof onChange === 'function') onChange(newPage);
      };
    }
  }

  /* ==================== 返回顶部 ==================== */
  var qiBackTopEl = null;

  function qiEnsureBackTop() {
    if (qiBackTopEl && qiBackTopEl.parentNode) return qiBackTopEl;
    qiBackTopEl = document.createElement('div');
    qiBackTopEl.className = 'qi-back-top';
    qiBackTopEl.title = '返回顶部';
    qiBackTopEl.innerHTML = '↑';
    qiBackTopEl.onclick = function () {
      if ('scrollBehavior' in document.documentElement.style) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollTo(0, 0);
      }
    };
    document.body.appendChild(qiBackTopEl);
    return qiBackTopEl;
  }

  function qiBindScroll() {
    var el = qiEnsureBackTop();
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
      raf(function () {
        var top = window.pageYOffset || document.documentElement.scrollTop || 0;
        if (top > 300) {
          el.classList.add('qi-back-top-show');
        } else {
          el.classList.remove('qi-back-top-show');
        }
        ticking = false;
      });
    }, false);
  }

  /* ==================== PWA 离线缓存 ==================== */
  function qiRegisterSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    navigator.serviceWorker.register('/sw.js').then(function (reg) {
      console.log('[PWA] Service Worker 注册成功，作用域：' + reg.scope);
    }).catch(function (err) {
      console.error('[PWA] Service Worker 注册失败', err);
    });
  }

  // 各页面统一注入 PWA 清单，避免逐个页面手写 link 标签
  function qiInjectManifest() {
    if (document.querySelector('link[rel="manifest"]')) return;
    var link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest.json';
    document.head.appendChild(link);
  }

  /* ==================== 离线收藏队列（IndexedDB + 联网自动同步） ==================== */
  var QI_OFFLINE_DB = 'qi_shike_offline';
  var QI_OFFLINE_STORE = 'favorites';
  var qiOfflineTipEl = null;

  function qiOfflineOpen() {
    return new Promise(function (qiResolve, qiReject) {
      if (!window.indexedDB) {
        qiReject(new Error('浏览器不支持 IndexedDB'));
        return;
      }
      var qiReq = window.indexedDB.open(QI_OFFLINE_DB, 1);
      qiReq.onupgradeneeded = function () {
        var qiDb = qiReq.result;
        if (!qiDb.objectStoreNames.contains(QI_OFFLINE_STORE)) {
          qiDb.createObjectStore(QI_OFFLINE_STORE, { keyPath: 'id', autoIncrement: true });
        }
      };
      qiReq.onsuccess = function () { qiResolve(qiReq.result); };
      qiReq.onerror = function () { qiReject(qiReq.error); };
    });
  }

  // 读取全部待同步操作
  function qiOfflineAll() {
    return qiOfflineOpen().then(function (qiDb) {
      return new Promise(function (qiResolve, qiReject) {
        var qiTx = qiDb.transaction(QI_OFFLINE_STORE, 'readonly');
        var qiReq = qiTx.objectStore(QI_OFFLINE_STORE).getAll();
        qiReq.onsuccess = function () { qiResolve(qiReq.result || []); };
        qiReq.onerror = function () { qiReject(qiReq.error); };
      });
    });
  }

  // 删除已同步的记录
  function qiOfflineRemove(qiIds) {
    return qiOfflineOpen().then(function (qiDb) {
      return new Promise(function (qiResolve, qiReject) {
        var qiTx = qiDb.transaction(QI_OFFLINE_STORE, 'readwrite');
        var qiStore = qiTx.objectStore(QI_OFFLINE_STORE);
        qiIds.forEach(function (qiId) { qiStore.delete(qiId); });
        qiTx.oncomplete = function () { qiResolve(); };
        qiTx.onerror = function () { qiReject(qiTx.error); };
      });
    });
  }

  // 离线时写入队列：qiOfflineEnqueue(shopId, 'add' | 'remove')
  function qiOfflineEnqueue(qiShopId, qiAction) {
    return qiOfflineOpen().then(function (qiDb) {
      return new Promise(function (qiResolve, qiReject) {
        var qiTx = qiDb.transaction(QI_OFFLINE_STORE, 'readwrite');
        qiTx.objectStore(QI_OFFLINE_STORE).add({
          shopId: Number(qiShopId),
          action: qiAction === 'remove' ? 'remove' : 'add',
          createdAt: Date.now()
        });
        qiTx.oncomplete = function () {
          console.log('[离线队列] 已缓存操作', qiShopId, qiAction);
          qiResolve();
        };
        qiTx.onerror = function () { qiReject(qiTx.error); };
      });
    }).then(function () {
      return qiOfflineRefreshBadge();
    });
  }

  // 左下角待同步提示条
  function qiOfflineBadge(qiCount) {
    if (!document.body) return;
    if (!qiOfflineTipEl) {
      qiOfflineTipEl = document.createElement('div');
      qiOfflineTipEl.className = 'qi-offline-tip';
      document.body.appendChild(qiOfflineTipEl);
    }
    if (qiCount > 0) {
      qiOfflineTipEl.textContent = (navigator.onLine ? '正在同步离线收藏…' : '当前离线') +
        ' · 待同步 ' + qiCount + ' 条';
      qiOfflineTipEl.classList.add('qi-offline-tip-show');
    } else {
      qiOfflineTipEl.classList.remove('qi-offline-tip-show');
    }
  }

  function qiOfflineRefreshBadge() {
    return qiOfflineAll().then(function (qiItems) {
      qiOfflineBadge(qiItems.length);
      return qiItems.length;
    }).catch(function (qiErr) {
      console.error('[离线队列] 读取失败', qiErr);
      return 0;
    });
  }

  // 逐条同步到后端
  function qiOfflineSyncOne(qiItem) {
    var qiToken = qiGetToken();
    var qiUrl = qiItem.action === 'remove'
      ? '/api/favorites/' + qiItem.shopId
      : '/api/favorites';
    var qiOptions = {
      method: qiItem.action === 'remove' ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + qiToken }
    };
    if (qiItem.action !== 'remove') qiOptions.body = JSON.stringify({ shopId: qiItem.shopId });

    return fetch(qiUrl, qiOptions)
      .then(function (qiRes) { return qiRes.json(); })
      .then(function (qiBody) {
        // 成功、已收藏（1003）、未收藏（404）都视为该操作已完成
        var qiDone = qiBody && (qiBody.code === 0 || qiBody.code === 1003 || qiBody.code === 404);
        console.log('[离线队列] 同步结果', qiItem, qiBody);
        return qiDone ? qiItem.id : null;
      })
      .catch(function (qiErr) {
        console.error('[离线队列] 同步失败', qiItem, qiErr);
        return null;
      });
  }

  // 联网后自动同步队列
  function qiOfflineFlush() {
    if (!navigator.onLine || !qiGetToken()) return Promise.resolve(0);
    return qiOfflineAll().then(function (qiItems) {
      if (!qiItems.length) {
        qiOfflineBadge(0);
        return 0;
      }
      console.log('[离线队列] 开始同步 ' + qiItems.length + ' 条');
      return qiItems.reduce(function (qiPrev, qiItem) {
        return qiPrev.then(function (qiDoneIds) {
          return qiOfflineSyncOne(qiItem).then(function (qiDoneId) {
            if (qiDoneId) qiDoneIds.push(qiDoneId);
            return qiDoneIds;
          });
        });
      }, Promise.resolve([])).then(function (qiDoneIds) {
        return qiOfflineRemove(qiDoneIds).then(function () {
          qiOfflineBadge(0);
          if (qiDoneIds.length) qiToast('已同步 ' + qiDoneIds.length + ' 条离线收藏', 'success');
          return qiDoneIds.length;
        });
      });
    }).catch(function (qiErr) {
      console.error('[离线队列] 同步异常', qiErr);
      return 0;
    });
  }

  function qiOfflineInit() {
    if (!window.indexedDB) return;
    qiOfflineRefreshBadge();
    window.addEventListener('online', function () {
      qiToast('网络已恢复，开始同步离线收藏', 'info');
      qiOfflineFlush();
    });
    window.addEventListener('offline', function () {
      qiToast('已进入离线模式，收藏会先存到本地', 'info');
      qiOfflineRefreshBadge();
    });
  }

  /* ==================== 全局命令面板（Ctrl / ⌘ + K） ==================== */
  var qiPaletteEl = null;
  var qiPaletteItems = [];
  var qiPaletteIndex = 0;
  var qiPaletteShops = null;

  function qiPaletteBuildItems(qiKeyword) {
    var qiKw = (qiKeyword || '').trim().toLowerCase();
    var qiItems = [];
    QI_NAV_LIST.forEach(function (qiItem) {
      qiItems.push({ type: '页面', title: qiItem.name, desc: qiItem.href, href: qiItem.href });
    });
    [
      { title: '个人中心', href: 'profile.html' },
      { title: '登录', href: 'login.html' },
      { title: '注册', href: 'register.html' },
      { title: '管理后台', href: 'admin/login.html' }
    ].forEach(function (qiItem) {
      qiItems.push({ type: '页面', title: qiItem.title, desc: qiItem.href, href: qiItem.href });
    });
    (qiPaletteShops || []).forEach(function (qiShop) {
      qiItems.push({
        type: '店铺',
        title: qiShop.name,
        desc: (qiShop.category_name || '') + ' · 人均 ' + (qiShop.avg_cost || 0) + ' 元',
        href: 'shop-detail.html?id=' + qiShop.id
      });
    });
    if (!qiKw) return qiItems.slice(0, 12);
    return qiItems.filter(function (qiItem) {
      return (qiItem.title + ' ' + (qiItem.desc || '')).toLowerCase().indexOf(qiKw) > -1;
    }).slice(0, 12);
  }

  function qiPaletteRender(qiKeyword) {
    qiPaletteItems = qiPaletteBuildItems(qiKeyword);
    if (qiPaletteIndex >= qiPaletteItems.length) qiPaletteIndex = 0;
    var qiList = qiPaletteEl.querySelector('.qi-palette-list');
    if (!qiPaletteItems.length) {
      qiList.innerHTML = '<li class="qi-palette-empty">没有匹配的页面或店铺</li>';
      return;
    }
    qiList.innerHTML = qiPaletteItems.map(function (qiItem, qiIdx) {
      return '<li class="qi-palette-item' + (qiIdx === qiPaletteIndex ? ' qi-palette-on' : '') +
        '" data-idx="' + qiIdx + '">' +
        '<span class="qi-palette-type qi-palette-type-' + (qiItem.type === '店铺' ? 'shop' : 'page') + '">' + qiItem.type + '</span>' +
        '<span class="qi-palette-title">' + qiEscapeHtml(qiItem.title) + '</span>' +
        '<span class="qi-palette-desc">' + qiEscapeHtml(qiItem.desc || '') + '</span>' +
        '</li>';
    }).join('');
  }

  function qiPaletteGo() {
    var qiItem = qiPaletteItems[qiPaletteIndex];
    if (!qiItem) return;
    qiPaletteClose();
    location.href = qiItem.href;
  }

  function qiPaletteOpen() {
    if (!qiPaletteEl) return;
    qiPaletteEl.hidden = false;
    qiPaletteIndex = 0;
    var qiInput = qiPaletteEl.querySelector('.qi-palette-input');
    qiInput.value = '';
    qiPaletteRender('');
    setTimeout(function () { qiInput.focus(); }, 30);
    if (qiPaletteShops === null) {
      fetch('/api/shops?size=100')
        .then(function (qiRes) { return qiRes.json(); })
        .then(function (qiBody) {
          qiPaletteShops = (qiBody && qiBody.code === 0 && qiBody.data && qiBody.data.list) ? qiBody.data.list : [];
          console.log('[命令面板] 店铺索引就绪，共 ' + qiPaletteShops.length + ' 家');
          if (!qiPaletteEl.hidden) qiPaletteRender(qiPaletteEl.querySelector('.qi-palette-input').value);
        })
        .catch(function (qiErr) {
          qiPaletteShops = [];
          console.error('[命令面板] 店铺索引加载失败', qiErr);
        });
    }
  }

  function qiPaletteClose() {
    if (qiPaletteEl) qiPaletteEl.hidden = true;
  }

  function qiPaletteInit() {
    if (!document.body || document.getElementById('qi-palette')) return;
    qiPaletteEl = document.createElement('div');
    qiPaletteEl.className = 'qi-palette';
    qiPaletteEl.id = 'qi-palette';
    qiPaletteEl.hidden = true;
    qiPaletteEl.innerHTML = '<div class="qi-palette-mask"></div>' +
      '<div class="qi-palette-box" role="dialog" aria-label="命令面板">' +
      '<input class="qi-palette-input" type="text" placeholder="搜索页面或店铺…" autocomplete="off" />' +
      '<ul class="qi-palette-list"></ul>' +
      '<p class="qi-palette-foot"><span>↑ ↓ 选择</span><span>Enter 打开</span><span>Esc 关闭</span><span>Ctrl / ⌘ + K 唤起</span></p>' +
      '</div>';
    document.body.appendChild(qiPaletteEl);

    qiPaletteEl.querySelector('.qi-palette-mask').addEventListener('click', qiPaletteClose);
    var qiInput = qiPaletteEl.querySelector('.qi-palette-input');
    qiInput.addEventListener('input', function () {
      qiPaletteIndex = 0;
      qiPaletteRender(qiInput.value);
    });
    qiPaletteEl.querySelector('.qi-palette-list').addEventListener('click', function (qiEvent) {
      var qiRow = qiEvent.target.closest('.qi-palette-item');
      if (!qiRow) return;
      qiPaletteIndex = Number(qiRow.getAttribute('data-idx')) || 0;
      qiPaletteGo();
    });

    document.addEventListener('keydown', function (qiEvent) {
      var qiIsCmdK = (qiEvent.ctrlKey || qiEvent.metaKey) && (qiEvent.key === 'k' || qiEvent.key === 'K');
      if (qiIsCmdK) {
        qiEvent.preventDefault();
        if (qiPaletteEl.hidden) qiPaletteOpen(); else qiPaletteClose();
        return;
      }
      if (qiPaletteEl.hidden) return;
      if (qiEvent.key === 'Escape') {
        qiEvent.preventDefault();
        qiPaletteClose();
      } else if (qiEvent.key === 'ArrowDown') {
        qiEvent.preventDefault();
        if (qiPaletteItems.length) {
          qiPaletteIndex = (qiPaletteIndex + 1) % qiPaletteItems.length;
          qiPaletteRender(qiPaletteEl.querySelector('.qi-palette-input').value);
        }
      } else if (qiEvent.key === 'ArrowUp') {
        qiEvent.preventDefault();
        if (qiPaletteItems.length) {
          qiPaletteIndex = (qiPaletteIndex - 1 + qiPaletteItems.length) % qiPaletteItems.length;
          qiPaletteRender(qiPaletteEl.querySelector('.qi-palette-input').value);
        }
      } else if (qiEvent.key === 'Enter') {
        qiEvent.preventDefault();
        qiPaletteGo();
      }
    });
    console.log('[命令面板] 已就绪：Ctrl / ⌘ + K 可随时唤起');
  }

  /* ==================== 自动初始化 ==================== */
  function qiAutoInit() {
    if (document.getElementById('qi-header')) {
      qiRenderHeader(document.body ? (document.body.getAttribute('data-nav') || '') : '');
    }
    if (document.getElementById('qi-footer')) {
      qiRenderFooter();
    }
    qiBindScroll();
    qiInjectManifest();
    qiRegisterSW();
    qiOfflineInit();
    qiPaletteInit();
  }

  /* ==================== 导出到 window ==================== */
  window.qiGetToken = qiGetToken;
  window.qiSetToken = qiSetToken;
  window.qiRemoveToken = qiRemoveToken;
  window.qiGetUser = qiGetUser;
  window.qiSetUser = qiSetUser;
  window.qiLogout = qiLogout;
  window.qiApi = qiApi;
  window.qiToast = qiToast;
  window.qiGetQuery = qiGetQuery;
  window.qiEscapeHtml = qiEscapeHtml;
  window.qiFormatDate = qiFormatDate;
  window.qiRenderStars = qiRenderStars;
  window.qiRenderHeader = qiRenderHeader;
  window.qiRenderFooter = qiRenderFooter;
  window.qiRenderAuthArea = qiRenderAuthArea;
  window.qiRenderPagination = qiRenderPagination;
  window.qiDebounce = qiDebounce;
  window.qiRequireLogin = qiRequireLogin;
  window.qiFormatMoney = qiFormatMoney;
  window.qiImgFallback = qiImgFallback;
  window.qiOfflineEnqueue = qiOfflineEnqueue;
  window.qiOfflineFlush = qiOfflineFlush;
  window.qiOfflineRefreshBadge = qiOfflineRefreshBadge;
  window.qiPaletteOpen = qiPaletteOpen;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiAutoInit);
  } else {
    qiAutoInit();
  }
})();
