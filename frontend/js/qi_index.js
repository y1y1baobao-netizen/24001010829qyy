/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：大众点评风格首页脚本——动态渲染 10 个分类入口与热门帖子 feed；顶部城市可选下拉；按屏幕宽度等比缩放页面
*/

(function () {
  'use strict';

  // 大众点评 10 个分类对应的 iconfont 图标名
  var QI_CAT_ICONS = {
    '美食': 'icon-kaoji',
    '景点/周边游': 'icon-lvyoujingdian',
    '酒店/民宿': 'icon-zhongjian',
    '休闲/玩乐': 'icon-jiubei',
    '猫眼电影': 'icon-maoyandianying',
    '丽人/美发': 'icon-nvren',
    '美团外卖': 'icon-meituanwaimai',
    '健身/运动': 'icon-yaling',
    '按摩/足疗': 'icon-zuliaoanmo'
  };

  var QI_SHELL_BASE_WIDTH = 920; // 基准宽度：值越大整体缩放越小
  var QI_CITY_LIST = ['北京', '上海', '成都', '重庆', '广州', '杭州', '深圳', '南京', '西安', '武汉'];
  var QI_CITY_KEY = 'qi_dp_city';

  // ---------- 城市下拉 ----------
  function qiInitCityMenu() {
    var qiBtn = document.getElementById('qi-dp-city-btn');
    var qiText = document.getElementById('qi-dp-city-text');
    var qiMenu = document.getElementById('qi-dp-city-menu');
    if (!qiBtn || !qiText || !qiMenu) return;

    // 读取上次选中的城市，否则默认上海
    try {
      var qiSaved = localStorage.getItem(QI_CITY_KEY);
      if (qiSaved && QI_CITY_LIST.indexOf(qiSaved) > -1) {
        qiText.textContent = qiSaved;
      }
    } catch (e) {}

    // 渲染菜单
    var qiHtml = '';
    var qiCur = qiText.textContent.trim();
    QI_CITY_LIST.forEach(function (qiName) {
      qiHtml += '<a class="qi-dp-city-item' + (qiName === qiCur ? ' qi-dp-city-on' : '') + '" href="javascript:;" data-city="' + qiName + '">' + qiName + '</a>';
    });
    qiMenu.innerHTML = qiHtml;

    function qiOpen() {
      qiMenu.classList.add('qi-dp-city-show');
      qiBtn.setAttribute('aria-expanded', 'true');
    }
    function qiClose() {
      qiMenu.classList.remove('qi-dp-city-show');
      qiBtn.setAttribute('aria-expanded', 'false');
    }
    function qiToggle(qiEvent) {
      qiEvent.preventDefault();
      if (qiMenu.classList.contains('qi-dp-city-show')) qiClose(); else qiOpen();
    }

    qiBtn.addEventListener('click', qiToggle);

    qiMenu.addEventListener('click', function (qiEvent) {
      var qiTarget = qiEvent.target;
      if (!qiTarget || !qiTarget.getAttribute) return;
      var qiCity = qiTarget.getAttribute('data-city');
      if (!qiCity) return;
      qiText.textContent = qiCity;
      try { localStorage.setItem(QI_CITY_KEY, qiCity); } catch (e) {}
      qiClose();
      // 更新选中态
      var qiOnes = qiMenu.querySelectorAll('.qi-dp-city-on');
      for (var i = 0; i < qiOnes.length; i++) qiOnes[i].classList.remove('qi-dp-city-on');
      qiTarget.classList.add('qi-dp-city-on');
    });

    // 点击菜单外关闭
    document.addEventListener('click', function (qiEvent) {
      if (!qiMenu.classList.contains('qi-dp-city-show')) return;
      if (qiMenu.contains(qiEvent.target) || qiBtn.contains(qiEvent.target)) return;
      qiClose();
    });
  }

  // ---------- 搜索框 ----------
  function qiInitDpSearch() {
    var qiForm = document.getElementById('qi-dp-search');
    var qiInput = document.getElementById('qi-dp-search-input');
    if (!qiForm || !qiInput) return;

    qiForm.addEventListener('submit', function (qiEvent) {
      qiEvent.preventDefault();
      var qiKeyword = qiInput.value.trim();
      if (!qiKeyword) { qiInput.focus(); return; }
      window.location.href = 'search.html?kw=' + encodeURIComponent(qiKeyword);
    });
  }

  // ---------- 等比缩放 ----------
  function qiApplyZoom() {
    var qiShell = document.getElementById('qi-dp-shell');
    if (!qiShell) return;
    var qiVw = window.innerWidth || document.documentElement.clientWidth || QI_SHELL_BASE_WIDTH;
    var qiZoom = (qiVw - 40) / QI_SHELL_BASE_WIDTH;
    if (qiZoom < 1) qiZoom = 1;
    if (qiZoom > 2.2) qiZoom = 2.2;
    qiShell.style.zoom = String(qiZoom);
  }

  // ---------- 渲染分类 ----------
  function qiRenderCategories(qiCats) {
    var qiWrap = document.getElementById('qi-dp-categories');
    if (!qiWrap || !Array.isArray(qiCats)) return;
    var qiHtml = '';
    qiCats.forEach(function (qiCat) {
      var qiHref = 'shop-list.html?categoryId=' + encodeURIComponent(qiCat.id);
      var qiName = qiCat.name || '';
      var qiIcon = QI_CAT_ICONS[qiName];
      qiHtml += '<a class="qi-dp-category" href="' + qiHref + '">';
      if (qiName === 'KTV') {
        qiHtml += '<img class="qi-dp-category-icon qi-dp-ktv-icon" src="images/dp-ktv.png" alt="" />';
      } else if (qiIcon) {
        qiHtml += '<svg class="qi-dp-svg qi-dp-category-icon" aria-hidden="true"><use href="#' + qiIcon + '"></use></svg>';
      } else {
        qiHtml += '<span class="qi-dp-category-icon qi-dp-category-texticon">' + (qiName.charAt(0) || '') + '</span>';
      }
      qiHtml += '<span>' + qiName + '</span>';
      qiHtml += '</a>';
    });
    qiWrap.innerHTML = qiHtml;
  }

  // 空心爱心图标（描边风格，与大众点评卡片点赞样式一致）
  var QI_HEART_SVG = '<svg class="qi-dp-note-like-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.1s-7.3-4.6-7.3-9.6a4.25 4.25 0 0 1 7.3-2.9 4.25 4.25 0 0 1 7.3 2.9c0 5-7.3 9.6-7.3 9.6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- 渲染 feed 帖子卡片（大众点评样式：作者头像·昵称·标题·♥点赞） ----------
  function qiRenderFeed(qiPosts) {
    var qiWrap = document.getElementById('qi-dp-feed');
    if (!qiWrap || !Array.isArray(qiPosts)) return;
    var qiHtml = '';
    qiPosts.forEach(function (qiPost) {
      var qiHref = 'post-detail.html?id=' + encodeURIComponent(qiPost.id);
      var qiCover = qiPost.shop_cover || 'images/placeholder.jpg';
      var qiAvatar = qiPost.avatar || 'images/avatar-1.jpg';
      var qiUser = qiPost.username || '匿名用户';
      var qiTitle = (qiPost.content || '').trim();
      // 标题截断：取前 22 字，多行换行由 CSS 控制；若帖子文本本身太短则直接用
      if (qiTitle.length > 24) qiTitle = qiTitle.slice(0, 24) + '…';
      var qiLikes = Number(qiPost.like_count) || 0;
      qiHtml += '<article class="qi-dp-note">';
      qiHtml += '  <a class="qi-dp-note-cover" href="' + qiHref + '"><img src="' + qiCover + '" alt="" onerror="this.onerror=null;this.src=\'images/placeholder.jpg\'" /></a>';
      qiHtml += '  <div class="qi-dp-note-body">';
      qiHtml += '    <a class="qi-dp-note-title" href="' + qiHref + '">' + qiTitle + '</a>';
      qiHtml += '    <div class="qi-dp-note-meta qi-dp-note-feed-meta">';
      qiHtml += '      <a class="qi-dp-note-user" href="' + qiHref + '">';
      qiHtml += '        <img class="qi-dp-note-avatar" src="' + qiAvatar + '" alt="" onerror="this.onerror=null;this.src=\'images/avatar-1.jpg\'" />';
      qiHtml += '        <span class="qi-dp-note-nick">' + qiUser + '</span>';
      qiHtml += '      </a>';
      qiHtml += '      <span class="qi-dp-note-like">' + QI_HEART_SVG + qiLikes + '</span>';
      qiHtml += '    </div>';
      qiHtml += '  </div>';
      qiHtml += '</article>';
    });
    qiWrap.innerHTML = qiHtml;
  }

  // ---------- 首页轮播（3 张海报，自动播放 + 箭头 + 呼吸指示点） ----------
  var QI_BANNER_LIST = [
    { qiImg: 'images/banner-1.jpg', qiTag: '限时活动', qiTitle: '秋冬暖锅季', qiDesc: '精选川渝火锅 · 人均 5 折起', qiHref: 'shop-list.html?categoryId=1' },
    { qiImg: 'images/banner-2.jpg', qiTag: '城市漫游', qiTitle: '周末好去处', qiDesc: '景点 · 民宿 · 咖啡一次逛够', qiHref: 'shop-list.html?categoryId=2' },
    { qiImg: 'images/banner-3.jpg', qiTag: 'AI 探店', qiTitle: '一键生成探店路线', qiDesc: '选好口味和预算，AI 帮你排好时间线', qiHref: 'ai-route.html' }
  ];

  function qiInitBanner() {
    var qiBox = document.getElementById('qi-dp-banner');
    var qiTrack = document.getElementById('qi-dp-banner-track');
    var qiDots = document.getElementById('qi-dp-banner-dots');
    var qiPrev = document.getElementById('qi-dp-banner-prev');
    var qiNext = document.getElementById('qi-dp-banner-next');
    if (!qiBox || !qiTrack || !qiDots) return;

    var qiSlides = '';
    var qiDotHtml = '';
    QI_BANNER_LIST.forEach(function (qiItem, qiIdx) {
      qiSlides += '<a class="qi-dp-banner-item" href="' + qiItem.qiHref + '">';
      qiSlides += '  <img src="' + qiItem.qiImg + '" alt="' + qiItem.qiTitle + '" />';
      qiSlides += '  <span class="qi-dp-banner-mask"></span>';
      qiSlides += '  <span class="qi-dp-banner-text">';
      qiSlides += '    <em>' + qiItem.qiTag + '</em>';
      qiSlides += '    <strong>' + qiItem.qiTitle + '</strong>';
      qiSlides += '    <small>' + qiItem.qiDesc + '</small>';
      qiSlides += '  </span>';
      qiSlides += '</a>';
      qiDotHtml += '<button class="qi-dp-banner-dot' + (qiIdx === 0 ? ' qi-dp-banner-dot-on' : '') + '" type="button" data-index="' + qiIdx + '" aria-label="第 ' + (qiIdx + 1) + ' 张"></button>';
    });
    qiTrack.innerHTML = qiSlides;
    qiDots.innerHTML = qiDotHtml;

    var qiTotal = QI_BANNER_LIST.length;
    var qiCur = 0;
    var qiTimer = null;

    function qiGoTo(qiTarget) {
      qiCur = ((qiTarget % qiTotal) + qiTotal) % qiTotal;
      qiTrack.style.transform = 'translateX(-' + (qiCur * 100) + '%)';
      var qiDotNodes = qiDots.querySelectorAll('.qi-dp-banner-dot');
      for (var qiI = 0; qiI < qiDotNodes.length; qiI++) {
        if (qiI === qiCur) qiDotNodes[qiI].classList.add('qi-dp-banner-dot-on');
        else qiDotNodes[qiI].classList.remove('qi-dp-banner-dot-on');
      }
    }
    function qiStop() { if (qiTimer) { clearInterval(qiTimer); qiTimer = null; } }
    function qiPlay() { qiStop(); qiTimer = setInterval(function () { qiGoTo(qiCur + 1); }, 4000); }

    qiDots.addEventListener('click', function (qiEvent) {
      var qiDot = qiEvent.target;
      while (qiDot && qiDot !== qiDots && !qiDot.getAttribute('data-index')) qiDot = qiDot.parentNode;
      if (!qiDot || qiDot === qiDots) return;
      qiGoTo(Number(qiDot.getAttribute('data-index')) || 0);
    });
    if (qiPrev) qiPrev.addEventListener('click', function () { qiGoTo(qiCur - 1); });
    if (qiNext) qiNext.addEventListener('click', function () { qiGoTo(qiCur + 1); });
    qiBox.addEventListener('mouseenter', qiStop);
    qiBox.addEventListener('mouseleave', qiPlay);
    qiPlay();
  }

  // ---------- 拉取数据 ----------
  function qiLoadHomeData() {
    fetch('/api/categories')
      .then(function (qiRes) { return qiRes.json(); })
      .then(function (qiJson) {
        console.log('[首页] 分类数据：', qiJson);
        if (qiJson && qiJson.code === 0) qiRenderCategories(qiJson.data);
      })
      .catch(function (qiErr) { console.error('[首页] 分类加载失败：', qiErr); });

    fetch('/api/feed?size=10')
      .then(function (qiRes) { return qiRes.json(); })
      .then(function (qiJson) {
        console.log('[首页] feed 数据：', qiJson);
        if (qiJson && qiJson.code === 0 && qiJson.data) qiRenderFeed(qiJson.data.list || qiJson.data);
      })
      .catch(function (qiErr) { console.error('[首页] feed 加载失败：', qiErr); });
  }

  function qiInit() {
    qiInitDpSearch();
    qiInitCityMenu();
    qiInitBanner();
    qiApplyZoom();
    qiLoadHomeData();
    qiIndexRegisterSW();
  }

  // 首页不引用 qi_common.js，这里单独注册 Service Worker，使首页也支持离线访问
  function qiIndexRegisterSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    navigator.serviceWorker.register('/sw.js').then(function (reg) {
      console.log('[PWA] 首页 Service Worker 注册成功，作用域：' + reg.scope);
    }).catch(function (err) {
      console.error('[PWA] 首页 Service Worker 注册失败', err);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
  window.addEventListener('resize', qiApplyZoom);
})();
