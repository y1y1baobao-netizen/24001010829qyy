/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台公共脚本，独立封装后台接口请求、登录态、后台布局、轻提示、分页、弹窗与工具函数（原生 JS，无第三方依赖）
*/

(function () {
  'use strict';

  var QI_ADMIN_TOKEN_KEY = 'qi_admin_token';
  var QI_ADMIN_USER_KEY = 'qi_admin_user';

  var QI_ADMIN_NAV_LIST = [
    { key: 'dashboard', name: '仪表盘', href: 'dashboard.html', icon: '▦' },
    { key: 'shop', name: '店铺管理', href: 'shop-list.html', icon: '⌂' },
    { key: 'dish', name: '菜品管理', href: 'dish-list.html', icon: '◍' },
    { key: 'category', name: '分类管理', href: 'category-list.html', icon: '▤' },
    { key: 'user', name: '用户管理', href: 'user-list.html', icon: '☺' },
    { key: 'comment', name: '评论管理', href: 'comment-list.html', icon: '✎' }
  ];

  /* ==================== 登录态 ==================== */
  function qiAdminGetToken() {
    try {
      return localStorage.getItem(QI_ADMIN_TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function qiAdminUser() {
    try {
      var qi_str = localStorage.getItem(QI_ADMIN_USER_KEY);
      return qi_str ? JSON.parse(qi_str) : null;
    } catch (e) {
      return null;
    }
  }

  function qiAdminSetAuth(qi_token, qi_user) {
    try {
      localStorage.setItem(QI_ADMIN_TOKEN_KEY, qi_token || '');
      if (qi_user) {
        localStorage.setItem(QI_ADMIN_USER_KEY, JSON.stringify(qi_user));
      }
    } catch (e) {
      console.error('[后台登录态] 写入失败', e);
    }
  }

  function qiAdminClearAuth() {
    try {
      localStorage.removeItem(QI_ADMIN_TOKEN_KEY);
      localStorage.removeItem(QI_ADMIN_USER_KEY);
    } catch (e) {
      console.error('[后台登录态] 清除失败', e);
    }
  }

  function qiAdminLogout() {
    qiAdminClearAuth();
    location.href = 'login.html';
  }

  function qiAdminCurrentPage() {
    var qi_arr = location.pathname.split('/');
    return qi_arr[qi_arr.length - 1] || 'index.html';
  }

  function qiAdminRequire() {
    if (qiAdminGetToken()) return true;
    location.href = 'login.html';
    return false;
  }

  /* ==================== 后台接口请求 ==================== */
  function qiAdminApi(qi_path, qi_options) {
    var qi_opts = qi_options || {};
    var qi_headers = qi_opts.headers || {};
    var qi_isForm = (typeof FormData !== 'undefined') && (qi_opts.body instanceof FormData);

    if (!qi_isForm && !qi_headers['Content-Type'] && !qi_headers['content-type']) {
      qi_headers['Content-Type'] = 'application/json';
    }
    var qi_token = qiAdminGetToken();
    if (qi_token && !qi_headers['Authorization'] && !qi_headers['authorization']) {
      qi_headers['Authorization'] = 'Bearer ' + qi_token;
    }
    qi_opts.headers = qi_headers;

    return fetch('/api/admin' + qi_path, qi_opts)
      .then(function (qi_response) {
        return qi_response.json()
          .then(function (qi_body) {
            return { status: qi_response.status, body: qi_body };
          })
          .catch(function () {
            return { status: qi_response.status, body: null };
          });
      })
      .then(function (qi_wrap) {
        var qi_body = qi_wrap.body;
        if (!qi_body || typeof qi_body !== 'object') {
          qi_body = { code: -1, msg: '服务器响应异常', data: null };
          qi_wrap.body = qi_body;
        }

        if (qi_wrap.status === 401 || qi_body.code === 401) {
          console.error('[后台接口]', qi_path, qi_wrap);
          qiAdminClearAuth();
          if (qiAdminCurrentPage() !== 'login.html') location.href = 'login.html';
        } else if (qi_body.code === 0) {
          console.log('[后台接口]', qi_path, qi_wrap);
        } else {
          console.error('[后台接口]', qi_path, qi_wrap);
        }
        return qi_wrap;
      })
      .catch(function (qi_err) {
        console.error('[后台接口]', qi_path, qi_err);
        return { status: 0, body: { code: -1, msg: '网络异常，请稍后重试', data: null } };
      });
  }

  /* ==================== 轻提示 ==================== */
  function qiAdminToast(qi_msg, qi_type) {
    qi_type = qi_type || 'info';
    if (!document.body) return;

    var qi_wrap = document.querySelector('.qi-toast-wrap');
    if (!qi_wrap) {
      qi_wrap = document.createElement('div');
      qi_wrap.className = 'qi-toast-wrap';
      document.body.appendChild(qi_wrap);
    }
    var qi_icons = { success: '✓', error: '✕', info: 'i' };
    var qi_el = document.createElement('div');
    qi_el.className = 'qi-toast qi-toast-' + qi_type;
    qi_el.innerHTML = '<span class="qi-toast-icon">' + (qi_icons[qi_type] || '') + '</span>' +
      '<span class="qi-toast-text">' + qiAdminEsc(qi_msg) + '</span>';
    qi_wrap.appendChild(qi_el);
    setTimeout(function () {
      if (qi_el.parentNode) qi_el.parentNode.removeChild(qi_el);
    }, 3000);
  }

  /* ==================== 工具函数 ==================== */
  function qiAdminEsc(qi_str) {
    if (qi_str === null || qi_str === undefined) return '';
    return String(qi_str).replace(/[&<>"']/g, function (qi_m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[qi_m];
    });
  }

  function qiAdminImg(qi_url) {
    var qi_src = String(qi_url || '').trim();
    if (!qi_src) return '../images/placeholder.jpg';
    if (/^(https?:)?\/\//i.test(qi_src) || qi_src.charAt(0) === '/') return qi_src;
    if (qi_src.indexOf('../') === 0) return qi_src;
    return '../' + qi_src.replace(/^\.\//, '');
  }

  function qiAdminDate(qi_str) {
    if (!qi_str) return '-';
    var qi_s = String(qi_str).replace('T', ' ');
    var qi_match = qi_s.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?/);
    if (!qi_match) return qi_s.slice(0, 16);
    return qi_match[1] + (qi_match[2] ? ' ' + qi_match[2] : '');
  }

  function qiAdminStatusBadge(qi_status, qi_on_text, qi_off_text) {
    var qi_on = Number(qi_status) === 1;
    return '<span class="qi-admin-badge' + (qi_on ? '' : ' qi-admin-badge-off') + '">' +
      qiAdminEsc(qi_on ? (qi_on_text || '启用') : (qi_off_text || '停用')) + '</span>';
  }

  function qiAdminRoleBadge(qi_role) {
    var qi_is_admin = qi_role === 'admin';
    return '<span class="qi-admin-badge' + (qi_is_admin ? ' qi-admin-badge-primary' : '') + '">' +
      (qi_is_admin ? '管理员' : '普通用户') + '</span>';
  }

  /* ==================== 后台布局 ==================== */
  function qiAdminRenderLayout(qi_active, qi_title) {
    if (!qiAdminRequire()) return false;

    var qi_app = document.getElementById('qi-admin-app');
    if (!qi_app) return false;

    var qi_content = qi_app.innerHTML;
    var qi_user = qiAdminUser() || {};
    var qi_user_name = qiAdminEsc(qi_user.username || '管理员');
    var qi_first = (qi_user.username || 'A').charAt(0).toUpperCase();

    var qi_nav_html = '';
    for (var qi_i = 0; qi_i < QI_ADMIN_NAV_LIST.length; qi_i++) {
      var qi_item = QI_ADMIN_NAV_LIST[qi_i];
      qi_nav_html += '<a class="qi-admin-nav-link' + (qi_item.key === qi_active ? ' qi-active' : '') +
        '" href="' + qi_item.href + '">' +
        '<span class="qi-admin-nav-icon">' + qi_item.icon + '</span>' + qi_item.name +
        '</a>';
    }

    qi_app.innerHTML = '<div class="qi-admin-layout">' +
      '<aside class="qi-admin-sidebar">' +
      '<a class="qi-admin-brand" href="dashboard.html">' +
      '<span class="qi-admin-brand-logo">食刻</span><span class="qi-admin-brand-sub">管理后台</span>' +
      '</a>' +
      '<nav class="qi-admin-nav">' + qi_nav_html + '</nav>' +
      '<div class="qi-admin-sidebar-foot">© 2026 食刻 shike-food<br />管理员工作台</div>' +
      '</aside>' +
      '<div class="qi-admin-main">' +
      '<header class="qi-admin-topbar">' +
      '<h1 class="qi-admin-topbar-title">' + qiAdminEsc(qi_title || '管理后台') + '</h1>' +
      '<div class="qi-admin-topbar-right">' +
      '<span class="qi-admin-topbar-user"><span class="qi-admin-avatar">' + qiAdminEsc(qi_first) +
      '</span>管理员 <b>' + qi_user_name + '</b></span>' +
      '<button type="button" class="qi-admin-logout" id="qi-admin-logout">退出登录</button>' +
      '</div>' +
      '</header>' +
      '<main class="qi-admin-content">' + qi_content + '</main>' +
      '</div>' +
      '</div>';

    var qi_logout_btn = document.getElementById('qi-admin-logout');
    if (qi_logout_btn) {
      qi_logout_btn.onclick = function () {
        if (window.confirm('确定要退出登录吗？')) qiAdminLogout();
      };
    }
    return true;
  }

  /* ==================== 分页 ==================== */
  function qiAdminPageNumbers(qi_page, qi_pages) {
    var qi_arr = [];
    var qi_i;
    if (qi_pages <= 7) {
      for (qi_i = 1; qi_i <= qi_pages; qi_i++) qi_arr.push(qi_i);
      return qi_arr;
    }
    if (qi_page <= 4) return [1, 2, 3, 4, 5, '...', qi_pages];
    if (qi_page >= qi_pages - 3) {
      return [1, '...', qi_pages - 4, qi_pages - 3, qi_pages - 2, qi_pages - 1, qi_pages];
    }
    return [1, '...', qi_page - 1, qi_page, qi_page + 1, '...', qi_pages];
  }

  function qiAdminRenderPaging(qi_host, qi_total, qi_page, qi_size, qi_on_change) {
    var qi_el = typeof qi_host === 'string' ? document.querySelector(qi_host) : qi_host;
    if (!qi_el) return;

    qi_total = Number(qi_total) || 0;
    qi_size = Number(qi_size) || 10;
    qi_page = Number(qi_page) || 1;
    var qi_pages = Math.max(1, Math.ceil(qi_total / qi_size));
    if (qi_page > qi_pages) qi_page = qi_pages;
    if (qi_page < 1) qi_page = 1;

    var qi_html = '';
    qi_html += '<button type="button" data-page="' + (qi_page - 1) + '"' +
      (qi_page <= 1 ? ' disabled' : '') + '>上一页</button>';
    var qi_nums = qiAdminPageNumbers(qi_page, qi_pages);
    for (var qi_i = 0; qi_i < qi_nums.length; qi_i++) {
      if (qi_nums[qi_i] === '...') {
        qi_html += '<span class="qi-admin-paging-ellipsis">…</span>';
      } else {
        qi_html += '<button type="button" class="' + (qi_nums[qi_i] === qi_page ? 'qi-active' : '') +
          '" data-page="' + qi_nums[qi_i] + '">' + qi_nums[qi_i] + '</button>';
      }
    }
    qi_html += '<button type="button" data-page="' + (qi_page + 1) + '"' +
      (qi_page >= qi_pages ? ' disabled' : '') + '>下一页</button>';
    qi_html += '<span class="qi-admin-paging-total">共 ' + qi_total + ' 条 / ' + qi_pages + ' 页</span>';

    qi_el.className = 'qi-admin-paging';
    qi_el.innerHTML = qi_html;

    var qi_btns = qi_el.querySelectorAll('[data-page]');
    for (var qi_k = 0; qi_k < qi_btns.length; qi_k++) {
      qi_btns[qi_k].onclick = function () {
        if (this.disabled) return;
        var qi_new_page = Number(this.getAttribute('data-page'));
        if (!qi_new_page || qi_new_page === qi_page) return;
        if (typeof qi_on_change === 'function') qi_on_change(qi_new_page);
      };
    }
  }

  /* ==================== 弹窗 ==================== */
  function qiAdminModalOpen(qi_id) {
    var qi_el = document.getElementById(qi_id);
    if (!qi_el) return;
    qi_el.classList.add('qi-modal-open');
    document.body.style.overflow = 'hidden';
  }

  function qiAdminModalClose(qi_id) {
    var qi_el = document.getElementById(qi_id);
    if (!qi_el) return;
    qi_el.classList.remove('qi-modal-open');
    if (!document.querySelector('.qi-modal.qi-modal-open')) {
      document.body.style.overflow = '';
    }
  }

  document.addEventListener('click', function (qi_event) {
    var qi_target = qi_event.target;
    if (!qi_target || !qi_target.closest) return;
    var qi_close = qi_target.closest('[data-qi-modal-close]');
    if (qi_close) {
      var qi_modal = qi_close.closest('.qi-modal');
      if (qi_modal) qiAdminModalClose(qi_modal.id);
      return;
    }
    if (qi_target.classList && qi_target.classList.contains('qi-modal')) {
      qiAdminModalClose(qi_target.id);
    }
  });

  /* ==================== 导出到 window ==================== */
  window.qiAdminGetToken = qiAdminGetToken;
  window.qiAdminUser = qiAdminUser;
  window.qiAdminSetAuth = qiAdminSetAuth;
  window.qiAdminClearAuth = qiAdminClearAuth;
  window.qiAdminLogout = qiAdminLogout;
  window.qiAdminRequire = qiAdminRequire;
  window.qiAdminApi = qiAdminApi;
  window.qiAdminToast = qiAdminToast;
  window.qiAdminEsc = qiAdminEsc;
  window.qiAdminImg = qiAdminImg;
  window.qiAdminDate = qiAdminDate;
  window.qiAdminStatusBadge = qiAdminStatusBadge;
  window.qiAdminRoleBadge = qiAdminRoleBadge;
  window.qiAdminRenderLayout = qiAdminRenderLayout;
  window.qiAdminRenderPaging = qiAdminRenderPaging;
  window.qiAdminModalOpen = qiAdminModalOpen;
  window.qiAdminModalClose = qiAdminModalClose;
  window.qiAdminModal = { open: qiAdminModalOpen, close: qiAdminModalClose };
})();
