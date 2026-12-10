/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：帖子详情页脚本——从 /api/feed/:id 拉单帖渲染正文、作者、配图与关联店铺
*/

(function () {
  'use strict';

  var QI_SHELL_BASE_WIDTH = 1100;

  // ---------- 等比缩放（与首页一致） ----------
  function qiApplyZoom() {
    var qiShell = document.getElementById('qi-dp-shell');
    if (!qiShell) return;
    var qiVw = window.innerWidth || document.documentElement.clientWidth || QI_SHELL_BASE_WIDTH;
    var qiZoom = (qiVw - 40) / QI_SHELL_BASE_WIDTH;
    if (qiZoom < 1) qiZoom = 1;
    if (qiZoom > 2.2) qiZoom = 2.2;
    qiShell.style.zoom = String(qiZoom);
  }

  // ---------- 相对时间 ----------
  function qiFormatTime(qiStr) {
    if (!qiStr) return '';
    var qiD = new Date(qiStr);
    if (isNaN(qiD.getTime())) return qiStr.slice(0, 16);
    var qiNow = Date.now();
    var qiSec = Math.floor((qiNow - qiD.getTime()) / 1000);
    if (qiSec < 60) return qiSec + ' 秒前';
    var qiMin = Math.floor(qiSec / 60);
    if (qiMin < 60) return qiMin + ' 分钟前';
    var qiH = Math.floor(qiMin / 60);
    if (qiH < 24) return qiH + ' 小时前';
    var qiDay = Math.floor(qiH / 24);
    if (qiDay < 30) return qiDay + ' 天前';
    var qiM = Math.floor(qiDay / 30);
    if (qiM < 12) return qiM + ' 个月前';
    return qiD.getFullYear() + '-' + (qiD.getMonth() + 1) + '-' + qiD.getDate();
  }

  // ---------- 渲染 ----------
  function qiRender(qiPost) {
    var qiMain = document.getElementById('qi-pd-main');
    if (!qiMain) return;

    var qiTitle = (qiPost.content || '').trim().slice(0, 30);
    var qiContent = (qiPost.content || '').trim();
    var qiImg = qiPost.shop_cover || 'images/placeholder.jpg';
    var qiAvatar = qiPost.avatar || 'images/avatar-1.jpg';
    var qiUser = qiPost.username || '匿名用户';
    var qiShop = qiPost.shop_name || '';
    var qiShopId = qiPost.shop_id;
    var qiCat = qiPost.category_name || '';
    var qiCost = qiPost.avg_cost;
    var qiCostText = (qiCost && Number(qiCost) > 0) ? ('人均 ¥' + qiCost) : '免费 / 到店咨询';
    var qiShopLink = qiShopId ? ('shop-detail.html?id=' + qiShopId) : 'javascript:;';

    var qiHtml = '';
    qiHtml += '<section class="qi-pd-post-head">';
    qiHtml += '  <img class="qi-pd-avatar" src="' + qiAvatar + '" alt="" onerror="this.onerror=null;this.src=\'images/avatar-1.jpg\'" />';
    qiHtml += '  <div class="qi-pd-user-meta">';
    qiHtml += '    <span class="qi-pd-username">' + qiUser + '</span>';
    qiHtml += '    <span class="qi-pd-post-time">' + qiFormatTime(qiPost.created_at) + '</span>';
    qiHtml += '  </div>';
    qiHtml += '  <button type="button" class="qi-pd-like-pill" id="qi-pd-like-btn">' + (Number(qiPost.like_count) || 0) + '</button>';
    qiHtml += '</section>';

    qiHtml += '<section class="qi-pd-post-body">';
    qiHtml += '  <h1 class="qi-pd-post-title">' + qiTitle + '</h1>';
    qiHtml += '  <img class="qi-pd-post-img" src="' + qiImg + '" alt="" onerror="this.onerror=null;this.src=\'images/placeholder.jpg\'" />';
    qiHtml += '  <div class="qi-pd-post-content">' + qiContent + '</div>';
    if (qiPost.rating && Number(qiPost.rating) > 0) {
      qiHtml += '  <div class="qi-pd-rating">' + Number(qiPost.rating).toFixed(1) + '</div>';
    }
    qiHtml += '</section>';

    if (qiShopId) {
      qiHtml += '<section class="qi-pd-related">';
      qiHtml += '  <h2 class="qi-pd-related-title">这条笔记里提到的店铺</h2>';
      qiHtml += '  <div class="qi-pd-shop-card">';
      qiHtml += '    <img src="' + qiImg + '" alt="" onerror="this.onerror=null;this.src=\'images/placeholder.jpg\'" />';
      qiHtml += '    <div class="qi-pd-shop-info">';
      qiHtml += '      <a class="qi-pd-shop-name" href="' + qiShopLink + '">' + qiShop + '</a>';
      qiHtml += '      <div class="qi-pd-shop-sub">' + qiCat + ' · ' + qiCostText + ' · 评分 ★ ' + Number(qiPost.shop_rating || 0).toFixed(1) + '</div>';
      qiHtml += '    </div>';
      qiHtml += '    <a class="qi-pd-shop-link" href="' + qiShopLink + '">查看店铺</a>';
      qiHtml += '  </div>';
      qiHtml += '</section>';
    }

    qiMain.innerHTML = qiHtml;

    // 点赞按钮交互（仅本地切换态，不改后端数据）
    var qiBtn = document.getElementById('qi-pd-like-btn');
    if (qiBtn) {
      qiBtn.addEventListener('click', function () {
        var qiNum = Number(qiBtn.textContent.replace(/[^\d]/g, '')) || 0;
        if (qiBtn.classList.contains('is-liked')) {
          qiBtn.classList.remove('is-liked');
          qiBtn.textContent = (qiNum - 1) + '';
        } else {
          qiBtn.classList.add('is-liked');
          qiBtn.textContent = (qiNum + 1) + '';
        }
      });
    }
  }

  function qiRenderError(qiMsg) {
    var qiMain = document.getElementById('qi-pd-main');
    if (!qiMain) return;
    qiMain.innerHTML = '<div class="qi-pd-error">' + (qiMsg || '帖子不存在或已删除') + '</div>';
  }

  // ---------- 拉取 ----------
  function qiGetQuery(name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  }

  function qiLoad() {
    var qiId = qiGetQuery('id');
    if (!/^\d+$/.test(qiId)) { qiRenderError('帖子 ID 无效'); return; }

    fetch('/api/feed/' + qiId)
      .then(function (qiRes) { return qiRes.json(); })
      .then(function (qiJson) {
        console.log('[帖子详情]', qiJson);
        if (qiJson && qiJson.code === 0 && qiJson.data) {
          document.title = (qiJson.data.username || '帖子') + ' · 食刻';
          qiRender(qiJson.data);
        } else {
          qiRenderError((qiJson && qiJson.msg) || '帖子不存在');
        }
      })
      .catch(function (qiErr) {
        console.error('[帖子详情] 加载失败', qiErr);
        qiRenderError('网络异常，加载失败');
      });
  }

  function qiInit() { qiApplyZoom(); qiLoad(); }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
  window.addEventListener('resize', qiApplyZoom);
})();
