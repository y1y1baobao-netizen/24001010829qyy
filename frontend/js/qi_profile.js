/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻个人中心脚本，负责用户资料、我的收藏、我的评论、我的路线与账号设置
*/

(function () {
  'use strict';

  var QI_COMMENT_SIZE = 10;
  var qiState = {
    user: null,
    stats: { favorites: 0, comments: 0, routes: 0 },
    commentPage: 1,
    commentTotal: 0
  };

  /* ==================== 工具 ==================== */
  function qiEmptyHtml(img, text, linkHref, linkText) {
    return '<div class="qi-profile-empty">' +
      '<img src="' + img + '" alt="" />' +
      '<p>' + qiEscapeHtml(text) + '</p>' +
      '<a href="' + linkHref + '">' + qiEscapeHtml(linkText) + ' →</a>' +
      '</div>';
  }

  function qiSetStat(name, value) {
    var el = document.getElementById('qi-stat-' + name);
    if (el) el.textContent = String(value);
  }

  /* ==================== 个人资料 ==================== */
  function qiLoadProfile() {
    qiApi('/user/profile').then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[个人中心] 资料加载失败', res);
        qiToast((res && res.msg) || '资料加载失败', 'error');
        return;
      }
      var user = res.data.user || {};
      var stats = res.data.stats || {};
      qiState.user = user;
      qiState.stats = {
        favorites: Number(stats.favorites) || 0,
        comments: Number(stats.comments) || 0,
        routes: Number(stats.routes) || 0
      };

      var nameEl = document.getElementById('qi-profile-name');
      var emailEl = document.getElementById('qi-profile-email');
      var joinedEl = document.getElementById('qi-profile-joined');
      if (nameEl) nameEl.textContent = user.username || '食刻用户';
      if (emailEl) emailEl.textContent = user.email || '未填写邮箱';
      if (joinedEl) joinedEl.textContent = user.created_at ? '加入于 ' + qiFormatDate(user.created_at) : '';

      var avatarEl = document.getElementById('qi-profile-avatar');
      if (avatarEl && user.avatar) {
        avatarEl.classList.add('has-img');
        avatarEl.innerHTML = '<img src="' + qiEscapeHtml(user.avatar) + '" alt="" />';
        var avatarImg = avatarEl.querySelector('img');
        if (avatarImg) {
          avatarImg.onerror = function () {
            avatarEl.classList.remove('has-img');
            avatarEl.innerHTML = '<img src="images/icon-user.svg" alt="" />';
          };
        }
      }

      qiSetStat('favorites', qiState.stats.favorites);
      qiSetStat('comments', qiState.stats.comments);
      qiSetStat('routes', qiState.stats.routes);

      var sName = document.getElementById('qi-settings-username');
      var sEmail = document.getElementById('qi-settings-email');
      var sRole = document.getElementById('qi-settings-role');
      var sJoined = document.getElementById('qi-settings-joined');
      if (sName) sName.textContent = user.username || '--';
      if (sEmail) sEmail.textContent = user.email || '未填写';
      if (sRole) sRole.textContent = user.role === 'admin' ? '管理员' : '普通用户';
      if (sJoined) sJoined.textContent = qiFormatDate(user.created_at, true) || '--';

      // 同步导航栏登录态
      qiSetUser(user);
      qiRenderAuthArea();
    });
  }

  /* ==================== 我的收藏 ==================== */
  function qiLoadFavorites() {
    var host = document.getElementById('qi-fav-list');
    if (!host) return;
    host.innerHTML = '<div class="qi-loading"></div><div class="qi-loading"></div>';

    qiApi('/favorites').then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[个人中心] 收藏加载失败', res);
        host.innerHTML = qiEmptyHtml('images/icon-heart.svg', (res && res.msg) || '收藏加载失败', 'shop-list.html', '去逛逛店铺');
        return;
      }
      var list = res.data || [];
      var countEl = document.getElementById('qi-fav-count');
      if (countEl) countEl.textContent = '共 ' + list.length + ' 家店铺';

      if (!list.length) {
        host.innerHTML = qiEmptyHtml('images/icon-heart.svg', '还没有收藏的店铺', 'shop-list.html', '去逛逛店铺');
        return;
      }

      var html = '';
      for (var i = 0; i < list.length; i++) {
        var f = list[i];
        var shop = f.shop || {};
        var shopId = f.shop_id || shop.id;
        html += '<article class="qi-fav-card">' +
          '<a class="qi-fav-cover" href="shop-detail.html?id=' + encodeURIComponent(shopId) + '">' +
          '<img src="' + qiEscapeHtml(shop.cover || 'images/placeholder.jpg') + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
          '</a>' +
          '<div class="qi-fav-body">' +
          '<a class="qi-fav-name" href="shop-detail.html?id=' + encodeURIComponent(shopId) + '">' + qiEscapeHtml(shop.name) + '</a>' +
          '<div class="qi-fav-meta">' +
          '<span>' + qiRenderStars(shop.rating) + '</span>' +
          '<span>人均 ¥' + qiFormatMoney(shop.avg_cost) + '</span>' +
          '</div>' +
          '<p class="qi-fav-addr">' + qiEscapeHtml(shop.category_name || '美食') + ' · ' + qiEscapeHtml(shop.address || '') + '</p>' +
          '<div class="qi-fav-foot">' +
          '<span class="qi-fav-time">收藏于 ' + qiFormatDate(f.created_at) + '</span>' +
          '<button type="button" class="qi-fav-remove" data-shop-id="' + shopId + '">取消收藏</button>' +
          '</div>' +
          '</div>' +
          '</article>';
      }
      host.innerHTML = html;
    });
  }

  function qiBindFavoriteEvents() {
    var host = document.getElementById('qi-fav-list');
    if (!host) return;
    host.onclick = function (e) {
      var btn = e.target.closest('.qi-fav-remove');
      if (!btn) return;
      var shopId = btn.getAttribute('data-shop-id');
      if (!shopId) return;
      if (!window.confirm('确定要取消收藏这家店铺吗？')) return;

      btn.disabled = true;
      qiApi('/favorites/' + encodeURIComponent(shopId), { method: 'DELETE' }).then(function (res) {
        btn.disabled = false;
        if (!res || res.code !== 0) {
          qiToast((res && res.msg) || '取消收藏失败', 'error');
          return;
        }
        qiToast('已取消收藏', 'success');
        qiState.stats.favorites = Math.max(0, qiState.stats.favorites - 1);
        qiSetStat('favorites', qiState.stats.favorites);
        qiLoadFavorites();
      });
    };
  }

  /* ==================== 我的评论 ==================== */
  function qiLoadComments() {
    var host = document.getElementById('qi-comment-list');
    if (!host) return;

    qiApi('/user/comments?page=' + qiState.commentPage + '&size=' + QI_COMMENT_SIZE).then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[个人中心] 评论加载失败', res);
        host.innerHTML = qiEmptyHtml('images/icon-star.svg', '评论加载失败', 'shop-list.html', '去逛逛店铺');
        return;
      }
      var data = res.data;
      var list = data.list || [];
      qiState.commentTotal = Number(data.total) || 0;
      var countEl = document.getElementById('qi-comment-count');
      if (countEl) countEl.textContent = '共 ' + qiState.commentTotal + ' 条评论';

      if (!list.length) {
        host.innerHTML = qiEmptyHtml('images/icon-star.svg', '还没有发表过评论', 'shop-list.html', '去写第一条评论');
        var pageHost = document.getElementById('qi-comment-page');
        if (pageHost) pageHost.innerHTML = '';
        return;
      }

      var html = '';
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        html += '<article class="qi-my-comment">' +
          '<a class="qi-my-comment-cover" href="shop-detail.html?id=' + encodeURIComponent(c.shop_id) + '">' +
          '<img src="' + qiEscapeHtml(c.shop_cover || 'images/placeholder.jpg') + '" alt="" onerror="qiImgFallback(this)" />' +
          '</a>' +
          '<div class="qi-my-comment-body">' +
          '<div class="qi-my-comment-head">' +
          '<a class="qi-my-comment-shop" href="shop-detail.html?id=' + encodeURIComponent(c.shop_id) + '">' +
          qiEscapeHtml(c.shop_name || '店铺') + '</a>' +
          '<span class="qi-my-comment-time">' + qiFormatDate(c.created_at, true) + '</span>' +
          '</div>' +
          '<div class="qi-my-comment-rating">' + qiRenderStars(c.rating) + '</div>' +
          '<p class="qi-my-comment-content">' + qiEscapeHtml(c.content) + '</p>' +
          '<button type="button" class="qi-my-comment-del" data-id="' + c.id + '">删除这条评论</button>' +
          '</div>' +
          '</article>';
      }
      host.innerHTML = html;

      qiRenderPagination(document.getElementById('qi-comment-page'), qiState.commentTotal,
        qiState.commentPage, QI_COMMENT_SIZE, function (p) {
          qiState.commentPage = p;
          qiLoadComments();
        });
    });
  }

  function qiBindCommentEvents() {
    var host = document.getElementById('qi-comment-list');
    if (!host) return;
    host.onclick = function (e) {
      var btn = e.target.closest('.qi-my-comment-del');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      if (!id) return;
      if (!window.confirm('确定要删除这条评论吗？')) return;

      btn.disabled = true;
      qiApi('/comments/' + encodeURIComponent(id), { method: 'DELETE' }).then(function (res) {
        btn.disabled = false;
        if (!res || res.code !== 0) {
          qiToast((res && res.msg) || '删除评论失败', 'error');
          return;
        }
        qiToast('评论已删除', 'success');
        qiState.stats.comments = Math.max(0, qiState.stats.comments - 1);
        qiSetStat('comments', qiState.stats.comments);
        qiLoadComments();
      });
    };
  }

  /* ==================== 我的路线 ==================== */
  function qiRouteCardHtml(item) {
    var route = item.route || {};
    var stops = Array.isArray(route.stops) ? route.stops : [];
    var time = qiFormatDate(item.created_at, true);

    var stopHtml = '';
    for (var i = 0; i < stops.length; i++) {
      if (i > 0) stopHtml += '<span class="qi-route-stop-arrow">→</span>';
      stopHtml += '<span class="qi-route-stop"><i>' + stops[i].order + '</i>' + qiEscapeHtml(stops[i].shopName) + '</span>';
    }
    if (!stops.length) {
      stopHtml = '<span class="qi-route-stop">暂无站点</span>';
    }

    return '<article class="qi-route-card">' +
      '<div class="qi-route-head">' +
      '<div class="qi-route-title">' + qiEscapeHtml(item.taste_tags || '不限口味') +
      '<span>' + time + '</span></div>' +
      '<a class="qi-btn qi-btn-ghost qi-btn-sm" href="ai-route.html">再规划一条</a>' +
      '</div>' +
      '<div class="qi-route-meta">' +
      '<span>预算 ' + item.budget + ' 元</span>' +
      '<span>可用 ' + item.total_minutes + ' 分钟</span>' +
      '<span>全程约 ' + (route.totalDistance || 0) + ' 公里</span>' +
      '<span>预计消费 ' + (route.totalCost || 0) + ' 元</span>' +
      '</div>' +
      '<div class="qi-route-stops">' + stopHtml + '</div>' +
      (item.ai_advice ? '<div class="qi-route-advice">' + qiEscapeHtml(item.ai_advice) + '</div>' : '') +
      '</article>';
  }

  function qiLoadRoutes() {
    var host = document.getElementById('qi-route-list');
    if (!host) return;
    host.innerHTML = '<div class="qi-loading"></div>';

    qiApi('/routes').then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[个人中心] 路线加载失败', res);
        host.innerHTML = qiEmptyHtml('images/icon-location.svg', '路线加载失败', 'ai-route.html', '去规划一条路线');
        return;
      }
      var list = res.data || [];
      if (!list.length) {
        host.innerHTML = qiEmptyHtml('images/icon-location.svg', '还没有生成过探店路线', 'ai-route.html', '去规划一条路线');
        return;
      }
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += qiRouteCardHtml(list[i]);
      }
      host.innerHTML = html;
    });
  }

  /* ==================== Tab 切换 ==================== */
  function qiSwitchTab(tab) {
    var panels = ['favorites', 'comments', 'routes', 'settings'];
    for (var i = 0; i < panels.length; i++) {
      var panel = document.getElementById('qi-panel-' + panels[i]);
      if (panel) panel.classList.toggle('qi-hidden', panels[i] !== tab);
    }
    var menuItems = document.querySelectorAll('#qi-profile-menu .qi-profile-menu-item');
    for (var k = 0; k < menuItems.length; k++) {
      menuItems[k].classList.toggle('qi-active', menuItems[k].getAttribute('data-tab') === tab);
    }
    try {
      history.replaceState(null, '', 'profile.html' + (tab === 'favorites' ? '' : '#' + tab));
    } catch (e) {
      console.error('[个人中心] 切换 Tab 失败', e);
    }
  }

  function qiBindTabs() {
    var menu = document.getElementById('qi-profile-menu');
    if (menu) {
      menu.onclick = function (e) {
        var btn = e.target.closest('.qi-profile-menu-item');
        if (!btn) return;
        qiSwitchTab(btn.getAttribute('data-tab'));
      };
    }
    var stats = document.querySelector('.qi-profile-stats');
    if (stats) {
      stats.onclick = function (e) {
        var btn = e.target.closest('.qi-profile-stat');
        if (!btn) return;
        qiSwitchTab(btn.getAttribute('data-tab'));
      };
    }
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    if (!qiRequireLogin()) return;

    qiBindTabs();
    qiBindFavoriteEvents();
    qiBindCommentEvents();

    var logoutBtn = document.getElementById('qi-settings-logout');
    if (logoutBtn) {
      logoutBtn.onclick = function () {
        if (!window.confirm('确定要退出登录吗？')) return;
        qiLogout();
      };
    }

    qiLoadProfile();
    qiLoadFavorites();
    qiLoadComments();
    qiLoadRoutes();

    var hash = (location.hash || '').replace('#', '');
    if (hash && ['comments', 'routes', 'settings'].indexOf(hash) > -1) {
      qiSwitchTab(hash);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
