/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻 AI 探店路线页脚本，负责参数选择、路线请求、时间线渲染与 Canvas 路线动画
*/

(function () {
  'use strict';

  var QI_MAX_TASTE = 6;
  var qiState = {
    startX: 30,
    startY: 35,
    startName: '春熙路',
    totalMinutes: 240,
    budget: 300,
    startTime: '10:00',
    tasteTags: [],
    route: null,
    aiAdvice: '',
    animId: null
  };

  /* ==================== 表单交互 ==================== */
  function qiBindStarts() {
    var host = document.getElementById('qi-ai-starts');
    if (!host) return;
    host.onclick = function (e) {
      var btn = e.target.closest('.qi-ai-start');
      if (!btn) return;
      var all = host.querySelectorAll('.qi-ai-start');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('qi-active');
      btn.classList.add('qi-active');
      qiState.startX = Number(btn.getAttribute('data-x')) || 0;
      qiState.startY = Number(btn.getAttribute('data-y')) || 0;
      var nameEl = btn.querySelector('.qi-ai-start-name');
      qiState.startName = nameEl ? nameEl.textContent : '起点';
    };
  }

  function qiBindSeg(hostId, onChange) {
    var host = document.getElementById(hostId);
    if (!host) return;
    host.onclick = function (e) {
      var btn = e.target.closest('.qi-ai-seg-btn');
      if (!btn) return;
      var all = host.querySelectorAll('.qi-ai-seg-btn');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('qi-active');
      btn.classList.add('qi-active');
      onChange(Number(btn.getAttribute('data-value')) || 0);
    };
  }

  function qiBindTastes() {
    var hosts = document.querySelectorAll('.qi-ai-chips');
    if (!hosts || !hosts.length) return;
    for (var hi = 0; hi < hosts.length; hi++) {
      hosts[hi].onclick = function (e) {
        var btn = e.target.closest('.qi-ai-chip');
        if (!btn) return;
        var taste = btn.getAttribute('data-taste');
        var index = qiState.tasteTags.indexOf(taste);
        if (index > -1) {
          qiState.tasteTags.splice(index, 1);
          btn.classList.remove('qi-active');
          return;
        }
        if (qiState.tasteTags.length >= QI_MAX_TASTE) {
          qiToast('最多选择 ' + QI_MAX_TASTE + ' 种偏好', 'info');
          return;
        }
        qiState.tasteTags.push(taste);
        btn.classList.add('qi-active');
      };
    }
  }

  /* ==================== 渲染 ==================== */
  function qiShowLoading(show) {
    var loading = document.getElementById('qi-ai-loading');
    if (loading) loading.classList.toggle('qi-hidden', !show);
  }

  function qiRenderBadges(data) {
    var host = document.getElementById('qi-ai-badges');
    if (!host) return;
    var html = '';
    if (data.cached) {
      html += '<span class="qi-ai-badge">24 小时内同参数结果</span>';
    }
    if (data.fallback) {
      html += '<span class="qi-ai-badge qi-ai-badge-gray">大模型暂不可用 · 模板建议</span>';
    } else {
      html += '<span class="qi-ai-badge">AI 智能建议</span>';
    }
    html += '<span class="qi-ai-badge qi-ai-badge-gray">算法：贪心 + 2-opt</span>';
    host.innerHTML = html;
  }

  function qiRenderStats(route) {
    var host = document.getElementById('qi-ai-stats');
    if (!host) return;
    var stops = route.stops || [];
    var remain = qiState.budget - (Number(route.totalCost) || 0);
    host.innerHTML =
      '<div class="qi-ai-stat"><p class="qi-ai-stat-label">途经站点</p>' +
      '<p class="qi-ai-stat-value">' + stops.length + '<small>站</small></p></div>' +
      '<div class="qi-ai-stat"><p class="qi-ai-stat-label">全程距离</p>' +
      '<p class="qi-ai-stat-value">' + (Number(route.totalDistance) || 0) + '<small>公里</small></p></div>' +
      '<div class="qi-ai-stat"><p class="qi-ai-stat-label">预计消费</p>' +
      '<p class="qi-ai-stat-value">' + (Number(route.totalCost) || 0) + '<small>元</small></p></div>' +
      '<div class="qi-ai-stat"><p class="qi-ai-stat-label">' + (remain >= 0 ? '预算剩余' : '超出预算') + '</p>' +
      '<p class="qi-ai-stat-value">' + Math.abs(remain) + '<small>元</small></p></div>';
  }

  function qiRenderTimeline(route) {
    var host = document.getElementById('qi-ai-timeline');
    if (!host) return;
    var stops = route.stops || [];
    if (!stops.length) {
      host.innerHTML = '<div class="qi-empty"><p class="qi-empty-text">没有可安排的站点</p></div>';
      return;
    }
    var html = '';
    for (var i = 0; i < stops.length; i++) {
      var s = stops[i];
      html += '<div class="qi-ai-stop">' +
        '<span class="qi-ai-stop-dot">' + s.order + '</span>' +
        '<p class="qi-ai-stop-time">' + qiEscapeHtml(s.arriveTime) + ' - ' + qiEscapeHtml(s.leaveTime) +
        ' · 停留 ' + s.stayMinutes + ' 分钟</p>' +
        '<a class="qi-ai-stop-name" href="shop-detail.html?id=' + encodeURIComponent(s.shopId) + '">' +
        qiEscapeHtml(s.shopName) + '</a>' +
        '<p class="qi-ai-stop-meta">' + qiEscapeHtml(s.address || '') + ' · 人均 ¥' + qiFormatMoney(s.cost) +
        ' · ' + Number(s.rating).toFixed(1) + ' 分</p>' +
        '<p class="qi-ai-stop-reason">' + qiEscapeHtml(s.reason || '') + '</p>' +
        '</div>';
    }
    html += '<div class="qi-ai-stop">' +
      '<span class="qi-ai-stop-dot" style="background:#2fae66;">终</span>' +
      '<p class="qi-ai-stop-time">预计 ' + qiEscapeHtml(stops[stops.length - 1].leaveTime) + ' 结束</p>' +
      '<p class="qi-ai-stop-meta">从 ' + qiEscapeHtml(qiState.startName) + ' 出发，全程约 ' +
      (Number(route.totalDistance) || 0) + ' 公里</p>' +
      '</div>';
    host.innerHTML = html;
  }

  function qiRenderAdvice(text) {
    var host = document.getElementById('qi-ai-advice-text');
    if (!host) return;
    host.textContent = text || '暂无建议';
  }

  /* ==================== Canvas 地图 ==================== */
  function qiDrawMap(route, animate) {
    var canvas = document.getElementById('qi-route-map');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var width = canvas.width;
    var height = canvas.height;
    var pad = 46;

    function mapX(x) {
      return pad + (Number(x) / 100) * (width - pad * 2);
    }
    function mapY(y) {
      return height - pad - (Number(y) / 100) * (height - pad * 2);
    }

    var stops = (route && route.stops) || [];

    function drawBase() {
      ctx.clearRect(0, 0, width, height);

      // 背景
      var bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#fdfcfb');
      bg.addColorStop(1, '#f6f1ec');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 网格
      ctx.strokeStyle = 'rgba(160, 140, 125, 0.12)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= 10; gx++) {
        var x = pad + (gx / 10) * (width - pad * 2);
        ctx.beginPath();
        ctx.moveTo(x, pad * 0.6);
        ctx.lineTo(x, height - pad * 0.6);
        ctx.stroke();
      }
      for (var gy = 0; gy <= 8; gy++) {
        var y = pad * 0.6 + (gy / 8) * (height - pad * 1.2);
        ctx.beginPath();
        ctx.moveTo(pad * 0.6, y);
        ctx.lineTo(width - pad * 0.6, y);
        ctx.stroke();
      }

      // 主干道
      ctx.strokeStyle = 'rgba(255, 200, 170, 0.55)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(pad, mapY(50));
      ctx.lineTo(width - pad, mapY(50));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mapX(50), pad);
      ctx.lineTo(mapX(50), height - pad);
      ctx.stroke();

      // 河流
      ctx.strokeStyle = 'rgba(150, 190, 220, 0.4)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(pad * 0.5, mapY(82));
      ctx.bezierCurveTo(mapX(30), mapY(70), mapX(66), mapY(28), width - pad * 0.5, mapY(18));
      ctx.stroke();
    }

    var points = [{ x: mapX(qiState.startX), y: mapY(qiState.startY), start: true }];
    for (var i = 0; i < stops.length; i++) {
      points.push({ x: mapX(stops[i].x), y: mapY(stops[i].y), stop: stops[i] });
    }

    function drawRoute(progress) {
      if (points.length < 2) return;
      ctx.strokeStyle = '#ff5a1f';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (var k = 1; k < points.length; k++) {
        ctx.lineTo(points[k].x, points[k].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 进度遮罩：未到达部分淡化处理
      if (progress < 1) {
        ctx.fillStyle = 'rgba(251, 250, 248, ' + (0.55 * (1 - progress)).toFixed(2) + ')';
        ctx.fillRect(0, 0, width, height);
      }
    }

    function drawPoint(p, index, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.start) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(47, 174, 102, 0.18)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#2fae66';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('起', p.x, p.y + 0.5);
        ctx.fillStyle = '#2fae66';
        ctx.font = '12px Microsoft YaHei';
        ctx.fillText(qiState.startName, p.x, p.y - 22);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 90, 31, 0.14)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ff5a1f';
        ctx.stroke();
        ctx.fillStyle = '#ff5a1f';
        ctx.font = 'bold 11px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.stop.order), p.x, p.y + 0.5);

        // 店名标签
        var label = String(p.stop.shopName);
        ctx.font = '12px Microsoft YaHei';
        var textWidth = ctx.measureText(label).width;
        var boxX = Math.min(Math.max(p.x - textWidth / 2 - 7, 4), width - textWidth - 18);
        var boxY = p.y + 18 + (index % 2 === 0 ? 0 : 24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(boxX, boxY, textWidth + 14, 20);
        ctx.strokeStyle = 'rgba(255, 90, 31, 0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX, boxY, textWidth + 14, 20);
        ctx.fillStyle = '#555';
        ctx.textAlign = 'left';
        ctx.fillText(label, boxX + 7, boxY + 10.5);
      }
      ctx.restore();
    }

    function drawAll(pointProgress) {
      drawBase();
      drawRoute(1);
      for (var k = 0; k < points.length; k++) {
        drawPoint(points[k], k, pointProgress(k));
      }
    }

    if (qiState.animId) {
      cancelAnimationFrame(qiState.animId);
      qiState.animId = null;
    }

    if (!animate) {
      drawAll(function () { return 1; });
      return;
    }

    var startTime = performance.now();
    var duration = 1100;

    function frame(now) {
      var t = Math.min(1, (now - startTime) / duration);
      drawBase();
      drawRoute(t);
      for (var k = 0; k < points.length; k++) {
        var delay = points.length > 1 ? (k / points.length) * 0.65 : 0;
        var alpha = Math.max(0, Math.min(1, (t - delay) / 0.25));
        drawPoint(points[k], k, alpha);
      }
      if (t < 1) {
        qiState.animId = requestAnimationFrame(frame);
      } else {
        qiState.animId = null;
      }
    }
    qiState.animId = requestAnimationFrame(frame);
  }

  /* ==================== 请求路线 ==================== */
  function qiSubmitRoute(e) {
    if (e) e.preventDefault();
    if (!qiRequireLogin()) return;

    var timeEl = document.getElementById('qi-ai-start-time');
    qiState.startTime = timeEl && timeEl.value ? timeEl.value : '10:00';

    var submitBtn = document.getElementById('qi-ai-submit');
    var result = document.getElementById('qi-ai-result');
    var empty = document.getElementById('qi-ai-empty');

    qiShowLoading(true);
    if (result) result.classList.add('qi-hidden');
    if (empty) empty.classList.add('qi-hidden');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '规划中…';
    }

    qiApi('/ai/route', {
      method: 'POST',
      body: JSON.stringify({
        startX: qiState.startX,
        startY: qiState.startY,
        totalMinutes: qiState.totalMinutes,
        budget: qiState.budget,
        tasteTags: qiState.tasteTags,
        startTime: qiState.startTime
      })
    }).then(function (res) {
      qiShowLoading(false);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '生成探店路线';
      }

      if (!res || res.code !== 0 || !res.data) {
        console.error('[AI 路线] 生成失败', res);
        qiToast((res && res.msg) || '路线生成失败，请稍后重试', 'error');
        return;
      }

      var data = res.data;
      var route = data.route || { stops: [] };
      qiState.route = route;
      qiState.aiAdvice = data.aiAdvice || '';

      if (result) result.classList.remove('qi-hidden');

      if (!route.stops || !route.stops.length) {
        var content = document.getElementById('qi-ai-result-content');
        if (content) content.classList.add('qi-hidden');
        if (empty) empty.classList.remove('qi-hidden');
        qiRenderBadges(data);
        qiToast('当前条件下没有合适的店铺，请放宽条件', 'info');
        return;
      }

      var contentEl = document.getElementById('qi-ai-result-content');
      if (contentEl) contentEl.classList.remove('qi-hidden');
      if (empty) empty.classList.add('qi-hidden');

      qiRenderBadges(data);
      qiRenderStats(route);
      qiRenderTimeline(route);
      qiRenderAdvice(data.aiAdvice);
      qiDrawMap(route, true);

      var mapCard = document.querySelector('.qi-ai-map-card');
      if (mapCard) {
        var top = mapCard.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  }

  /* ==================== 语音播报（Web Speech API） ==================== */
  var qiSpeech = { utterance: null, speaking: false };

  function qiSpeechSupported() {
    return typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  }

  // 把路线站点与 AI 建议拼成一段可朗读的解说词
  function qiBuildSpeechText() {
    var route = qiState.route || {};
    var stops = route.stops || [];
    if (!stops.length) return '';
    var parts = ['为你规划的探店路线如下。'];
    for (var i = 0; i < stops.length; i++) {
      var s = stops[i];
      parts.push('第' + (i + 1) + '站，' + s.shopName + '，预计' + s.arriveTime + '到达，人均' +
        s.cost + '元，评分' + Number(s.rating).toFixed(1) + '分。' + (s.reason || ''));
    }
    parts.push('全程预计' + (Number(route.totalDistance) || 0) + '公里。');
    if (qiState.aiAdvice) parts.push(qiState.aiAdvice);
    return parts.join('');
  }

  function qiSetSpeakBtn(speaking) {
    var btn = document.getElementById('qi-ai-speak');
    if (!btn) return;
    btn.textContent = speaking ? '停止朗读' : '语音朗读';
    if (speaking) {
      btn.classList.add('qi-ai-speak-on');
    } else {
      btn.classList.remove('qi-ai-speak-on');
    }
  }

  function qiToggleSpeech() {
    if (!qiSpeechSupported()) {
      qiToast('当前浏览器不支持语音合成，建议使用 Chrome 或 Edge', 'info');
      return;
    }
    if (qiSpeech.speaking) {
      window.speechSynthesis.cancel();
      qiSpeech.speaking = false;
      qiSetSpeakBtn(false);
      console.log('[语音播报] 已手动停止');
      return;
    }
    var text = qiBuildSpeechText();
    if (!text) {
      qiToast('请先生成探店路线', 'info');
      return;
    }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 1;
    u.pitch = 1;
    u.volume = 1;
    u.onstart = function () {
      console.log('[语音播报] 开始朗读，字数：' + text.length);
    };
    u.onend = function () {
      console.log('[语音播报] 朗读结束');
      qiSpeech.speaking = false;
      qiSetSpeakBtn(false);
    };
    u.onerror = function (err) {
      console.error('[语音播报] 朗读出错', err);
      qiSpeech.speaking = false;
      qiSetSpeakBtn(false);
    };
    qiSpeech.utterance = u;
    qiSpeech.speaking = true;
    qiSetSpeakBtn(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiBindStarts();
    qiBindSeg('qi-ai-duration', function (value) {
      if (value) qiState.totalMinutes = value;
    });
    qiBindSeg('qi-ai-budget', function (value) {
      if (value) qiState.budget = value;
    });
    qiBindTastes();

    var form = document.getElementById('qi-ai-form');
    if (form) form.onsubmit = qiSubmitRoute;

    var speakBtn = document.getElementById('qi-ai-speak');
    if (speakBtn) {
      speakBtn.onclick = qiToggleSpeech;
      if (!qiSpeechSupported()) {
        speakBtn.disabled = true;
        speakBtn.title = '当前浏览器不支持语音合成';
      }
    }

    // 首次进入绘制空地图底图
    qiDrawMap({ stops: [] }, false);

    var timeEl = document.getElementById('qi-ai-start-time');
    if (timeEl) {
      var now = new Date();
      var hour = now.getHours() + 1;
      if (hour > 21) hour = 10;
      timeEl.value = (hour < 10 ? '0' + hour : hour) + ':00';
      qiState.startTime = timeEl.value;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
