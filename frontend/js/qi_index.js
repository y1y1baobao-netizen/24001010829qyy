/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻首页脚本，负责轮播、分类入口、推荐店铺、热门榜单与首屏 canvas 粒子背景
*/

(function () {
  'use strict';

  var qiBannerIndex = 0;
  var qiBannerTimer = null;
  var qiBannerCount = 0;
  var qiSliderEl = null;
  var qiDotsEl = null;
  var qiAllShops = [];
  var qiCategories = [];

  /* ==================== 轮播 ==================== */
  function qiShowSlide(index) {
    if (!qiBannerCount) return;
    qiBannerIndex = (index + qiBannerCount) % qiBannerCount;
    var slides = document.querySelectorAll('#qi-banner-track .qi-banner-slide');
    var dots = document.querySelectorAll('#qi-banner-dots .qi-banner-dot');
    for (var i = 0; i < slides.length; i++) {
      slides[i].classList.toggle('qi-active', i === qiBannerIndex);
    }
    for (var k = 0; k < dots.length; k++) {
      dots[k].classList.toggle('qi-active', k === qiBannerIndex);
    }
  }

  function qiStartBannerTimer() {
    if (qiBannerTimer) clearInterval(qiBannerTimer);
    qiBannerTimer = setInterval(function () {
      qiShowSlide(qiBannerIndex + 1);
    }, 4500);
  }

  function qiInitBanner() {
    qiSliderEl = document.getElementById('qi-banner');
    qiDotsEl = document.getElementById('qi-banner-dots');
    if (!qiSliderEl) return;
    qiBannerCount = document.querySelectorAll('#qi-banner-track .qi-banner-slide').length;

    var prevBtn = document.getElementById('qi-banner-prev');
    var nextBtn = document.getElementById('qi-banner-next');
    if (prevBtn) {
      prevBtn.onclick = function () {
        qiShowSlide(qiBannerIndex - 1);
        qiStartBannerTimer();
      };
    }
    if (nextBtn) {
      nextBtn.onclick = function () {
        qiShowSlide(qiBannerIndex + 1);
        qiStartBannerTimer();
      };
    }
    if (qiDotsEl) {
      qiDotsEl.onclick = function (e) {
        var dot = e.target.closest('.qi-banner-dot');
        if (!dot) return;
        qiShowSlide(Number(dot.getAttribute('data-index')) || 0);
        qiStartBannerTimer();
      };
    }
    qiSliderEl.onmouseenter = function () {
      if (qiBannerTimer) clearInterval(qiBannerTimer);
    };
    qiSliderEl.onmouseleave = qiStartBannerTimer;

    qiShowSlide(0);
    qiStartBannerTimer();
  }

  /* ==================== 首屏搜索 ==================== */
  function qiInitSearch() {
    var form = document.getElementById('qi-hero-search');
    if (!form) return;
    form.onsubmit = function (e) {
      e.preventDefault();
      var input = document.getElementById('qi-hero-kw');
      var kw = input ? input.value.trim() : '';
      if (!kw) {
        qiToast('请输入要搜索的店铺或口味', 'info');
        if (input) input.focus();
        return;
      }
      location.href = 'search.html?kw=' + encodeURIComponent(kw);
    };
  }

  /* ==================== 数据渲染 ==================== */
  function qiCategoryCount(categoryId) {
    var count = 0;
    for (var i = 0; i < qiAllShops.length; i++) {
      if (String(qiAllShops[i].category_id) === String(categoryId)) count++;
    }
    return count;
  }

  function qiRenderCategories() {
    var host = document.getElementById('qi-cat-grid');
    if (!host) return;
    if (!qiCategories.length) {
      host.innerHTML = '<div class="qi-empty"><p class="qi-empty-text">分类加载失败</p></div>';
      return;
    }
    var html = '';
    for (var i = 0; i < qiCategories.length; i++) {
      var c = qiCategories[i];
      html += '<a class="qi-cat-card" href="shop-list.html?categoryId=' + encodeURIComponent(c.id) + '">' +
        '<span class="qi-cat-badge">' + qiEscapeHtml(String(c.name).slice(0, 1)) + '</span>' +
        '<span class="qi-cat-name">' + qiEscapeHtml(c.name) + '</span>' +
        '<span class="qi-cat-count">' + qiCategoryCount(c.id) + ' 家精选</span>' +
        '</a>';
    }
    host.innerHTML = html;
  }

  function qiShopCardHtml(shop) {
    var tags = String(shop.tags || '').split(',').filter(function (t) {
      return t !== '';
    }).slice(0, 2);
    var tagHtml = '';
    for (var i = 0; i < tags.length; i++) {
      tagHtml += '<span class="qi-tag">' + qiEscapeHtml(tags[i]) + '</span>';
    }
    return '<a class="qi-shop-card" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(shop.cover || 'images/placeholder.jpg') + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '<span class="qi-shop-card-badge">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      (Number(shop.rating) >= 4.5 ? '<span class="qi-shop-card-rank">高分推荐</span>' : '') +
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
      '<span class="qi-shop-info-text">' + qiEscapeHtml(shop.address || '') + '</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  function qiRenderRecommend() {
    var host = document.getElementById('qi-home-grid');
    if (!host) return;
    if (!qiAllShops.length) {
      host.innerHTML = '<div class="qi-empty"><p class="qi-empty-text">暂无推荐店铺</p></div>';
      return;
    }
    var html = '';
    for (var i = 0; i < Math.min(6, qiAllShops.length); i++) {
      html += qiShopCardHtml(qiAllShops[i]);
    }
    host.innerHTML = html;
  }

  function qiRenderRank() {
    var host = document.getElementById('qi-rank-list');
    if (!host) return;
    if (!qiAllShops.length) {
      host.innerHTML = '<li class="qi-empty"><p class="qi-empty-text">暂无榜单数据</p></li>';
      return;
    }
    var html = '';
    for (var i = 0; i < Math.min(5, qiAllShops.length); i++) {
      var s = qiAllShops[i];
      html += '<li class="qi-rank-item">' +
        '<span class="qi-rank-no">' + (i + 1) + '</span>' +
        '<a class="qi-rank-body" href="shop-detail.html?id=' + encodeURIComponent(s.id) + '">' +
        '<p class="qi-rank-name">' + qiEscapeHtml(s.name) + '</p>' +
        '<p class="qi-rank-meta">' + qiEscapeHtml(s.category_name || '美食') +
        ' · ' + Number(s.rating).toFixed(1) + ' 分 · 人均 ¥' + qiFormatMoney(s.avg_cost) + '</p>' +
        '</a>' +
        '</li>';
    }
    host.innerHTML = html;
  }

  function qiLoadData() {
    var grid = document.getElementById('qi-home-grid');
    if (grid) {
      var skeleton = '';
      for (var i = 0; i < 6; i++) skeleton += '<div class="qi-loading qi-home-skeleton"></div>';
      grid.innerHTML = skeleton;
    }

    Promise.all([
      qiApi('/categories'),
      qiApi('/shops?page=1&size=100&sort=rating')
    ]).then(function (results) {
      var catRes = results[0];
      var shopRes = results[1];

      qiCategories = (catRes && catRes.code === 0 && catRes.data) ? catRes.data : [];
      if (!qiCategories.length) console.error('[首页] 分类加载失败', catRes);

      if (shopRes && shopRes.code === 0 && shopRes.data) {
        qiAllShops = shopRes.data.list || [];
      } else {
        console.error('[首页] 店铺加载失败', shopRes);
        qiToast((shopRes && shopRes.msg) || '店铺加载失败', 'error');
      }

      qiRenderCategories();
      qiRenderRecommend();
      qiRenderRank();
    });
  }

  /* ==================== 首屏 canvas 粒子 ==================== */
  function qiInitCanvas() {
    var canvas = document.getElementById('qi-hero-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var particles = [];
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };

    function resize() {
      var ratio = window.devicePixelRatio || 1;
      var rect = canvas.parentNode.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      createParticles();
    }

    function createParticles() {
      var total = Math.max(24, Math.round(width / 26));
      particles = [];
      for (var i = 0; i < total; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 2 + 1
        });
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx = -p.vx;
        if (p.y < 0 || p.y > height) p.vy = -p.vy;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 130, 70, 0.35)';
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var dx = p.x - q.x;
          var dy = p.y - q.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(255, 120, 60, ' + (0.12 * (1 - dist / 130)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf(render);
    }

    resize();
    window.addEventListener('resize', resize);
    render();
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiInitBanner();
    qiInitSearch();
    qiInitCanvas();
    qiLoadData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
