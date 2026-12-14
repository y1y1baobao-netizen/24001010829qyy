/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
文件说明：口味画像与个性化推荐页脚本——请求 /recommend/taste 与 /recommend/personal，Canvas 2D 自绘五维雷达并带绘制动画，
          渲染品类权重条与带推荐理由的店铺卡片
*/

(function () {
  'use strict';

  var qiRadarData = [];
  var qiRadarProgress = 0;
  var qiRadarTimer = null;

  var QI_AXIS_COLORS = ['#ff5a1f', '#2fb67c', '#e8a33d', '#4a90e2', '#a45ee5'];

  /* ==================== 雷达图绘制 ==================== */
  function qiRadarCanvas() {
    return document.getElementById('qi-taste-canvas');
  }

  function qiSetupCanvas(canvas) {
    var qiWrap = canvas.parentNode;
    var qiW = qiWrap.clientWidth || 392;
    var qiH = 320;
    var qiDpr = window.devicePixelRatio || 1;
    canvas.width = qiW * qiDpr;
    canvas.height = qiH * qiDpr;
    canvas.style.height = qiH + 'px';
    var qiCtx = canvas.getContext('2d');
    qiCtx.setTransform(qiDpr, 0, 0, qiDpr, 0, 0);
    return { ctx: qiCtx, w: qiW, h: qiH };
  }

  function qiRadarGeometry(qiW, qiH, qiCount) {
    var qiCx = qiW / 2;
    var qiCy = qiH / 2;
    var qiR = Math.min(qiW, qiH) / 2 - 44;
    var qiAngles = [];
    for (var i = 0; i < qiCount; i++) {
      qiAngles.push(-Math.PI / 2 + (Math.PI * 2 * i) / qiCount);
    }
    return { cx: qiCx, cy: qiCy, r: qiR, angles: qiAngles };
  }

  function qiDrawRadar() {
    var canvas = qiRadarCanvas();
    if (!canvas || !qiRadarData.length) return;
    var qi = qiSetupCanvas(canvas);
    var qiCtx = qi.ctx;
    var qiGeo = qiRadarGeometry(qi.w, qi.h, qiRadarData.length);

    qiCtx.clearRect(0, 0, qi.w, qi.h);

    // 背景网格：4 层五边形
    for (var lv = 1; lv <= 4; lv++) {
      var qiRr = qiGeo.r * (lv / 4);
      qiCtx.beginPath();
      for (var i = 0; i < qiGeo.angles.length; i++) {
        var qiX = qiGeo.cx + Math.cos(qiGeo.angles[i]) * qiRr;
        var qiY = qiGeo.cy + Math.sin(qiGeo.angles[i]) * qiRr;
        if (i === 0) qiCtx.moveTo(qiX, qiY); else qiCtx.lineTo(qiX, qiY);
      }
      qiCtx.closePath();
      qiCtx.fillStyle = lv % 2 === 0 ? 'rgba(255, 90, 31, 0.03)' : '#ffffff';
      qiCtx.fill();
      qiCtx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      qiCtx.lineWidth = 1;
      qiCtx.stroke();
    }

    // 轴线
    qiGeo.angles.forEach(function (qiA) {
      qiCtx.beginPath();
      qiCtx.moveTo(qiGeo.cx, qiGeo.cy);
      qiCtx.lineTo(qiGeo.cx + Math.cos(qiA) * qiGeo.r, qiGeo.cy + Math.sin(qiA) * qiGeo.r);
      qiCtx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      qiCtx.stroke();
    });

    // 数据多边形（按进度缩放）
    var qiPts = qiRadarData.map(function (qiItem, qiIdx) {
      var qiRatio = Math.max(0, Math.min(100, Number(qiItem.value) || 0)) / 100 * qiRadarProgress;
      return {
        x: qiGeo.cx + Math.cos(qiGeo.angles[qiIdx]) * qiGeo.r * qiRatio,
        y: qiGeo.cy + Math.sin(qiGeo.angles[qiIdx]) * qiGeo.r * qiRatio
      };
    });

    qiCtx.beginPath();
    qiPts.forEach(function (qiP, qiIdx) {
      if (qiIdx === 0) qiCtx.moveTo(qiP.x, qiP.y); else qiCtx.lineTo(qiP.x, qiP.y);
    });
    qiCtx.closePath();
    var qiGrad = qiCtx.createRadialGradient(qiGeo.cx, qiGeo.cy, 10, qiGeo.cx, qiGeo.cy, qiGeo.r);
    qiGrad.addColorStop(0, 'rgba(255, 138, 61, 0.42)');
    qiGrad.addColorStop(1, 'rgba(255, 90, 31, 0.14)');
    qiCtx.fillStyle = qiGrad;
    qiCtx.fill();
    qiCtx.strokeStyle = '#ff5a1f';
    qiCtx.lineWidth = 2;
    qiCtx.stroke();

    // 数据点
    qiPts.forEach(function (qiP, qiIdx) {
      qiCtx.beginPath();
      qiCtx.arc(qiP.x, qiP.y, 4, 0, Math.PI * 2);
      qiCtx.fillStyle = QI_AXIS_COLORS[qiIdx % QI_AXIS_COLORS.length];
      qiCtx.fill();
      qiCtx.strokeStyle = '#fff';
      qiCtx.lineWidth = 1.6;
      qiCtx.stroke();
    });

    // 轴标签
    qiCtx.textAlign = 'center';
    qiCtx.textBaseline = 'middle';
    qiRadarData.forEach(function (qiItem, qiIdx) {
      var qiA = qiGeo.angles[qiIdx];
      var qiLx = qiGeo.cx + Math.cos(qiA) * (qiGeo.r + 26);
      var qiLy = qiGeo.cy + Math.sin(qiA) * (qiGeo.r + 22);
      qiCtx.font = '600 13px "Microsoft YaHei", sans-serif';
      qiCtx.fillStyle = '#222';
      qiCtx.fillText(qiItem.name, qiLx, qiLy - 8);
      qiCtx.font = '12px "Microsoft YaHei", sans-serif';
      qiCtx.fillStyle = QI_AXIS_COLORS[qiIdx % QI_AXIS_COLORS.length];
      qiCtx.fillText(String(Math.round(qiItem.value * qiRadarProgress)), qiLx, qiLy + 10);
    });
  }

  function qiAnimateRadar() {
    if (qiRadarTimer) cancelAnimationFrame(qiRadarTimer);
    var qiStart = 0;
    function qiStep(qiTs) {
      if (!qiStart) qiStart = qiTs;
      var qiT = Math.min(1, (qiTs - qiStart) / 700);
      qiRadarProgress = 1 - Math.pow(1 - qiT, 3);
      qiDrawRadar();
      if (qiT < 1) {
        qiRadarTimer = requestAnimationFrame(qiStep);
      } else {
        qiRadarProgress = 1;
        qiDrawRadar();
      }
    }
    qiRadarTimer = requestAnimationFrame(qiStep);
  }

  // 悬停轴标签提示
  function qiBindRadarHover() {
    var canvas = qiRadarCanvas();
    var tip = document.getElementById('qi-taste-tip');
    if (!canvas || !tip) return;
    canvas.addEventListener('mousemove', function (qiEvent) {
      if (!qiRadarData.length) return;
      var qiRect = canvas.getBoundingClientRect();
      var qi = qiSetupCanvas(canvas);
      var qiGeo = qiRadarGeometry(qi.w, qi.h, qiRadarData.length);
      var qiMx = qiEvent.clientX - qiRect.left;
      var qiMy = qiEvent.clientY - qiRect.top;
      var qiBest = -1;
      var qiBestDist = 34;
      qiGeo.angles.forEach(function (qiA, qiIdx) {
        var qiLx = qiGeo.cx + Math.cos(qiA) * (qiGeo.r + 26);
        var qiLy = qiGeo.cy + Math.sin(qiA) * (qiGeo.r + 16);
        var qiD = Math.sqrt((qiMx - qiLx) * (qiMx - qiLx) + (qiMy - qiLy) * (qiMy - qiLy));
        if (qiD < qiBestDist) {
          qiBestDist = qiD;
          qiBest = qiIdx;
        }
      });
      if (qiBest < 0) {
        tip.hidden = true;
        return;
      }
      var qiItem = qiRadarData[qiBest];
      tip.hidden = false;
      tip.textContent = qiItem.name + '：' + Math.round(qiItem.value) + ' 分';
      tip.style.left = qiMx + 'px';
      tip.style.top = qiMy + 'px';
    });
    canvas.addEventListener('mouseleave', function () {
      tip.hidden = true;
    });
  }

  /* ==================== 画像与推荐渲染 ==================== */
  function qiRenderProfile(qiData) {
    var qiRadar = qiData.radar || [];
    qiRadarData = qiRadar;
    qiRadarProgress = 0;
    qiAnimateRadar();

    var qiDims = document.getElementById('qi-taste-dims');
    qiDims.innerHTML = qiRadar.map(function (qiItem, qiIdx) {
      return '<li><b style="color:' + QI_AXIS_COLORS[qiIdx % QI_AXIS_COLORS.length] + '">' +
        Math.round(qiItem.value) + '</b>' + qiEscapeHtml(qiItem.name) + '</li>';
    }).join('');

    var qiSummary = qiData.summary || {};
    document.getElementById('qi-taste-fav').textContent = qiSummary.favorite_count || 0;
    document.getElementById('qi-taste-cmt').textContent = qiSummary.comment_count || 0;
    document.getElementById('qi-taste-cost').textContent = qiSummary.avg_cost ? qiSummary.avg_cost + ' 元' : '--';
    document.getElementById('qi-taste-band').textContent = '常去价位：' + (qiSummary.price_band || '--') +
      '　最常吃：' + (qiSummary.top_category || '--');

    var qiTags = document.getElementById('qi-taste-tags');
    qiTags.innerHTML = (qiSummary.top_tags || []).map(function (qiTag) {
      return '<em>' + qiEscapeHtml(qiTag) + '</em>';
    }).join('');

    document.getElementById('qi-taste-mode').textContent = qiData.cold_start ? '冷启动：参考全站高分' : '基于行为数据';

    var qiRank = document.getElementById('qi-taste-rank');
    var qiCats = qiData.category_rank || [];
    if (!qiCats.length) {
      qiRank.innerHTML = '<li class="qi-taste-loading">还没有收藏或评价记录，先收藏几家店试试</li>';
    } else {
      var qiMax = Math.max.apply(null, qiCats.map(function (qiC) { return qiC.weight; })) || 1;
      qiRank.innerHTML = qiCats.map(function (qiC) {
        return '<li><span class="qi-taste-rank-name">' + qiEscapeHtml(qiC.name) + '</span>' +
          '<span class="qi-taste-rank-bar"><i data-w="' + Math.round(qiC.weight / qiMax * 100) + '"></i></span>' +
          '<span class="qi-taste-rank-val">' + qiC.weight + '</span></li>';
      }).join('');
      requestAnimationFrame(function () {
        var qiBars = qiRank.querySelectorAll('.qi-taste-rank-bar i');
        for (var i = 0; i < qiBars.length; i++) {
          qiBars[i].style.width = qiBars[i].getAttribute('data-w') + '%';
        }
      });
    }
  }

  function qiRenderReco(qiData) {
    var qiList = document.getElementById('qi-taste-list');
    var qiRows = qiData.list || [];
    document.getElementById('qi-taste-reco-hint').textContent = qiData.cold_start
      ? '冷启动：全站高分推荐'
      : '按与你口味画像的匹配度排序';

    if (!qiRows.length) {
      qiList.innerHTML = '<p class="qi-taste-loading">暂无推荐结果，先去店铺列表逛逛吧</p>';
      return;
    }

    qiList.innerHTML = qiRows.map(function (qiS) {
      var qiCover = qiS.cover || 'images/placeholder.jpg';
      var qiReasons = (qiS.reasons || []).map(function (qiR, qiIdx) {
        return '<span class="' + (qiIdx === 0 ? 'qi-taste-reason-hot' : '') + '">' + qiEscapeHtml(qiR) + '</span>';
      }).join('');
      return '<article class="qi-taste-item">' +
        '<a class="qi-taste-item-cover" href="shop-detail.html?id=' + qiS.id + '">' +
        '<img src="' + qiEscapeHtml(qiCover) + '" alt="" onerror="qiImgFallback(this)" /></a>' +
        '<div class="qi-taste-item-body">' +
        '<div class="qi-taste-item-top">' +
        '<a class="qi-taste-item-name" href="shop-detail.html?id=' + qiS.id + '">' + qiEscapeHtml(qiS.name) + '</a>' +
        '<span class="qi-taste-score">匹配 <b>' + qiS.score + '</b></span>' +
        '</div>' +
        '<p class="qi-taste-item-meta">' + qiEscapeHtml(qiS.category_name || '') + ' · 人均 ' +
        qiFormatMoney(qiS.avg_cost) + ' 元 · 评分 ' + Number(qiS.rating || 0).toFixed(1) + '</p>' +
        '<div class="qi-taste-item-reasons">' + qiReasons + '</div>' +
        '</div>' +
        '</article>';
    }).join('');
  }

  /* ==================== 加载 ==================== */
  function qiLoadTaste() {
    var qiLogin = document.getElementById('qi-taste-login');
    var qiBody = document.getElementById('qi-taste-body');

    if (!qiGetToken()) {
      qiLogin.hidden = false;
      qiBody.hidden = true;
      return;
    }
    qiLogin.hidden = true;
    qiBody.hidden = false;

    qiApi('/recommend/taste').then(function (res) {
      if (!res || res.code !== 0) {
        qiToast((res && res.msg) || '口味画像加载失败', 'error');
        return;
      }
      console.log('[口味画像] 画像数据：', res.data);
      qiRenderProfile(res.data);
    });

    qiApi('/recommend/personal?size=8').then(function (res) {
      if (!res || res.code !== 0) {
        qiToast((res && res.msg) || '推荐加载失败', 'error');
        return;
      }
      console.log('[口味画像] 推荐数据：', res.data);
      qiRenderReco(res.data);
    });
  }

  function qiInit() {
    qiBindRadarHover();
    qiLoadTaste();
    document.getElementById('qi-taste-refresh').addEventListener('click', function () {
      qiToast('正在重新计算口味画像…', 'info');
      qiLoadTaste();
    });
    window.addEventListener('resize', qiDebounce(function () {
      qiDrawRadar();
    }, 200));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
