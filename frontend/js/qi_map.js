/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
文件说明：城市美食地图页脚本，使用 Canvas 2D 绘制店铺分布、入场动画、悬浮提示，并与分类/价位/评分筛选双向联动
*/

(function () {
  'use strict';

  // 分类配色（按分类 ID 升序循环取色）
  var QI_MAP_PALETTE = ['#ff5a1f', '#f0a500', '#2f9e44', '#1c7ed6', '#ae3ec9', '#e8590c', '#0ca678', '#d6336c', '#5c7cfa', '#868e96'];

  var qiMapState = {
    all: [],
    list: [],
    cat: 0,
    cost: '0',
    rating: 0,
    hoverId: 0,
    points: [],
    colors: {},
    ctx: null,
    dpr: 1,
    w: 0,
    h: 0,
    progress: 1,
    animStart: 0,
    animating: false
  };

  /* ==================== 1. 工具 ==================== */
  function qiMapEaseOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function qiMapRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function qiMapEl(id) {
    return document.getElementById(id);
  }

  /* ==================== 2. 数据加载 ==================== */
  function qiMapLoad() {
    var page = 1;
    var size = 50;
    var acc = [];

    function step() {
      return qiApi('/shops?page=' + page + '&size=' + size + '&sort=rating').then(function (res) {
        console.log('[地图] /api/shops 第 ' + page + ' 页响应', res);
        if (!res || res.code !== 0) {
          console.error('[地图] 店铺列表接口返回异常', res);
          return acc;
        }
        var data = res.data || {};
        var list = data.list || [];
        acc = acc.concat(list);
        var total = Number(data.total || 0);
        if (list.length && acc.length < total && page < 12) {
          page += 1;
          return step();
        }
        return acc;
      });
    }

    return step().catch(function (err) {
      console.error('[地图] 加载店铺失败', err);
      return [];
    });
  }

  /* ==================== 3. 分类与图例 ==================== */
  function qiMapBuildCategory() {
    var st = qiMapState;
    var map = {};
    var order = [];
    st.all.forEach(function (shop) {
      var id = Number(shop.category_id);
      if (!map[id]) {
        map[id] = { id: id, name: shop.category_name || '其他', count: 0 };
        order.push(map[id]);
      }
      map[id].count += 1;
    });
    order.sort(function (a, b) { return a.id - b.id; });
    order.forEach(function (item, idx) {
      st.colors[item.id] = QI_MAP_PALETTE[idx % QI_MAP_PALETTE.length];
    });
    return order;
  }

  function qiMapRenderCategories(cats) {
    var host = qiMapEl('qi-map-categories');
    var legend = qiMapEl('qi-map-legend');
    if (!host || !legend) return;

    var chipHtml = '<span class="qi-map-chip qi-map-chip-active" data-cat="0">全部</span>';
    var legendHtml = '';
    cats.forEach(function (item) {
      chipHtml += '<span class="qi-map-chip" data-cat="' + item.id + '">' + qiEscapeHtml(item.name) + '</span>';
      legendHtml += '<li><i class="qi-map-legend-dot" style="background:' + qiMapState.colors[item.id] + '"></i>' +
        qiEscapeHtml(item.name) + '<span class="qi-map-legend-count">' + item.count + '</span></li>';
    });

    host.innerHTML = chipHtml;
    legend.innerHTML = legendHtml;

    host.onclick = function (e) {
      var target = e.target;
      if (!target || !target.getAttribute || target.getAttribute('data-cat') === null) return;
      var cat = Number(target.getAttribute('data-cat') || 0);
      qiMapState.cat = cat;
      var chips = host.querySelectorAll('.qi-map-chip');
      for (var i = 0; i < chips.length; i++) {
        if (Number(chips[i].getAttribute('data-cat')) === cat) {
          chips[i].classList.add('qi-map-chip-active');
        } else {
          chips[i].classList.remove('qi-map-chip-active');
        }
      }
      qiMapApply();
    };
  }

  /* ==================== 4. 筛选 ==================== */
  function qiMapMatch(shop) {
    var st = qiMapState;
    if (st.cat && Number(shop.category_id) !== Number(st.cat)) return false;
    var cost = Number(shop.avg_cost || 0);
    if (st.cost === '1' && cost > 50) return false;
    if (st.cost === '2' && (cost <= 50 || cost > 100)) return false;
    if (st.cost === '3' && (cost <= 100 || cost > 200)) return false;
    if (st.cost === '4' && cost <= 200) return false;
    if (st.rating && Number(shop.rating) < Number(st.rating)) return false;
    return true;
  }

  function qiMapApply() {
    var st = qiMapState;
    st.list = st.all.filter(qiMapMatch);
    st.hoverId = 0;
    qiMapRenderStats();
    qiMapRenderList();
    qiMapLayoutPoints();
    qiMapStartAnim();
  }

  /* ==================== 5. 统计与洞察 ==================== */
  function qiMapRenderStats() {
    var st = qiMapState;
    var list = st.list;
    var countEl = qiMapEl('qi-map-hero-count');
    var ratingEl = qiMapEl('qi-map-hero-rating');
    var costEl = qiMapEl('qi-map-hero-cost');
    var countTip = qiMapEl('qi-map-count');
    var insight = qiMapEl('qi-map-insight');

    if (!list.length) {
      if (countEl) countEl.textContent = '0';
      if (ratingEl) ratingEl.textContent = '--';
      if (costEl) costEl.textContent = '--';
      if (countTip) countTip.textContent = '共 0 家';
      if (insight) insight.innerHTML = '<li>当前条件下没有可展示的店铺。</li>';
      return;
    }

    var sumRating = 0;
    var sumCost = 0;
    var cheapest = list[0];
    var priciest = list[0];
    var best = list[0];
    list.forEach(function (shop) {
      sumRating += Number(shop.rating || 0);
      sumCost += Number(shop.avg_cost || 0);
      if (Number(shop.avg_cost) < Number(cheapest.avg_cost)) cheapest = shop;
      if (Number(shop.avg_cost) > Number(priciest.avg_cost)) priciest = shop;
      if (Number(shop.rating) > Number(best.rating)) best = shop;
    });

    var avgRating = (sumRating / list.length).toFixed(1);
    var avgCost = Math.round(sumCost / list.length);

    if (countEl) countEl.textContent = String(list.length);
    if (ratingEl) ratingEl.textContent = avgRating;
    if (costEl) costEl.textContent = '¥' + avgCost;
    if (countTip) countTip.textContent = '共 ' + list.length + ' 家 · 平均评分 ' + avgRating + ' · 平均人均 ¥' + avgCost;

    if (insight) {
      insight.innerHTML =
        '<li>当前范围内共 <b>' + list.length + '</b> 家店铺，覆盖 <b>' + qiMapCatCount(list) + '</b> 个分类。</li>' +
        '<li>评分最高：<b>' + qiEscapeHtml(best.name) + '</b>（' + Number(best.rating).toFixed(1) + ' 分）。</li>' +
        '<li>最亲民：<b>' + qiEscapeHtml(cheapest.name) + '</b>，人均 ¥' + Number(cheapest.avg_cost) + '。</li>' +
        '<li>最适合犒劳自己：<b>' + qiEscapeHtml(priciest.name) + '</b>，人均 ¥' + Number(priciest.avg_cost) + '。</li>';
    }
  }

  function qiMapCatCount(list) {
    var seen = {};
    var n = 0;
    list.forEach(function (shop) {
      var key = String(shop.category_id);
      if (!seen[key]) {
        seen[key] = 1;
        n += 1;
      }
    });
    return n;
  }

  /* ==================== 6. Canvas 绘制 ==================== */
  function qiMapSetupCanvas() {
    var canvas = qiMapEl('qi-map-canvas');
    var wrap = qiMapEl('qi-map-canvas-wrap');
    if (!canvas || !wrap) return;
    var dpr = window.devicePixelRatio || 1;
    var w = wrap.clientWidth;
    var h = wrap.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    qiMapState.ctx = canvas.getContext('2d');
    qiMapState.dpr = dpr;
    qiMapState.w = w;
    qiMapState.h = h;
    qiMapLayoutPoints();
  }

  function qiMapLayoutPoints() {
    var st = qiMapState;
    var padX = 48;
    var padY = 38;
    var innerW = st.w - padX * 2;
    var innerH = st.h - padY * 2;
    st.points = st.list.map(function (shop, idx) {
      return {
        shop: shop,
        x: padX + (Number(shop.x) / 100) * innerW,
        y: padY + (Number(shop.y) / 100) * innerH,
        r: 4 + Math.max(0, Math.min(1, (Number(shop.rating) - 4) / 1)) * 6,
        idx: idx
      };
    });
  }

  function qiMapDrawBackground(ctx) {
    var st = qiMapState;
    ctx.fillStyle = '#fbfcfd';
    ctx.fillRect(0, 0, st.w, st.h);

    // 网格
    ctx.strokeStyle = '#eef1f4';
    ctx.lineWidth = 1;
    var gap = 44;
    var x;
    for (x = 0; x <= st.w; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, st.h);
      ctx.stroke();
    }
    for (var y = 0; y <= st.h; y += gap) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(st.w, y);
      ctx.stroke();
    }

    // 主干道
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    var roads = [
      [0.08, 0.24, 0.92, 0.30],
      [0.12, 0.72, 0.88, 0.66],
      [0.26, 0.06, 0.32, 0.94],
      [0.72, 0.08, 0.68, 0.92]
    ];
    roads.forEach(function (r) {
      ctx.beginPath();
      ctx.moveTo(r[0] * st.w, r[1] * st.h);
      ctx.lineTo(r[2] * st.w, r[3] * st.h);
      ctx.stroke();
    });

    // 河流
    ctx.strokeStyle = '#e6f0fa';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(0, st.h * 0.52);
    ctx.bezierCurveTo(st.w * 0.3, st.h * 0.40, st.w * 0.55, st.h * 0.66, st.w, st.h * 0.50);
    ctx.stroke();

    // 中心商圈虚线圈
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(st.w / 2, st.h / 2, Math.min(st.w, st.h) * 0.30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 90, 31, 0.30)';
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('中心商圈', st.w / 2, st.h / 2 - Math.min(st.w, st.h) * 0.30 - 8);
  }

  function qiMapDrawPoints(ctx, ts) {
    var st = qiMapState;
    var hover = null;

    st.points.forEach(function (p) {
      var local = st.progress >= 1 ? 1 : Math.max(0, Math.min(1, (st.progress - p.idx * 0.02) / 0.75));
      if (local <= 0) return;
      var k = qiMapEaseOut(local);
      var isHover = Number(p.shop.id) === Number(st.hoverId);
      var color = st.colors[Number(p.shop.category_id)] || '#868e96';
      var r = p.r * k * (isHover ? 1.35 : 1);

      // 外光晕
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + (isHover ? 9 : 5), 0, Math.PI * 2);
      ctx.fillStyle = color + (isHover ? '38' : '1f');
      ctx.fill();

      // 主体
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.35 + 0.65 * k;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = isHover ? 2.5 : 1.6;
      ctx.strokeStyle = isHover ? '#fff' : 'rgba(255,255,255,0.92)';
      ctx.stroke();

      if (isHover) hover = p;
    });

    // 悬停名称
    if (hover) {
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1c1e22';
      ctx.fillText(hover.shop.name, hover.x, hover.y - hover.r - 14);
    }
  }

  function qiMapDraw() {
    var st = qiMapState;
    var ctx = st.ctx;
    if (!ctx) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, st.w, st.h);
    qiMapDrawBackground(ctx);
    qiMapDrawPoints(ctx, 0);
  }

  function qiMapStartAnim() {
    var st = qiMapState;
    st.progress = 0;
    st.animStart = 0;
    if (st.animating) return;
    st.animating = true;

    function frame(ts) {
      if (!st.animStart) st.animStart = ts;
      var t = Math.min(1, (ts - st.animStart) / 720);
      st.progress = t;
      qiMapDraw();
      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        st.progress = 1;
        st.animating = false;
        qiMapDraw();
      }
    }
    window.requestAnimationFrame(frame);
  }

  /* ==================== 7. Canvas 交互 ==================== */
  function qiMapFindPoint(mx, my) {
    var st = qiMapState;
    var best = null;
    var bestDist = 1e9;
    st.points.forEach(function (p) {
      var dx = p.x - mx;
      var dy = p.y - my;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < p.r + 9 && d < bestDist) {
        bestDist = d;
        best = p;
      }
    });
    return best;
  }

  function qiMapBindCanvas() {
    var canvas = qiMapEl('qi-map-canvas');
    var tip = qiMapEl('qi-map-tip');
    var wrap = qiMapEl('qi-map-canvas-wrap');
    if (!canvas || !tip || !wrap) return;

    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var p = qiMapFindPoint(mx, my);
      qiMapState.hoverId = p ? Number(p.shop.id) : 0;
      if (p) {
        canvas.style.cursor = 'pointer';
        var color = qiMapState.colors[Number(p.shop.category_id)] || '#868e96';
        tip.innerHTML =
          '<div class="qi-map-tip-name">' + qiEscapeHtml(p.shop.name) + '</div>' +
          '<div class="qi-map-tip-row">' + qiEscapeHtml(p.shop.category_name || '') +
          ' · 评分 ' + Number(p.shop.rating).toFixed(1) + ' · 人均 ¥' + Number(p.shop.avg_cost) + '</div>' +
          '<div class="qi-map-tip-row">' + qiEscapeHtml(p.shop.address || '') + '</div>' +
          '<span class="qi-map-tip-tag" style="border-left:3px solid ' + color + '">点击查看详情</span>';
        var tipX = p.x + 16;
        var tipY = p.y - 12;
        if (tipX + 240 > qiMapState.w) tipX = p.x - 250;
        if (tipY < 8) tipY = 8;
        tip.style.left = tipX + 'px';
        tip.style.top = tipY + 'px';
        tip.classList.add('qi-map-tip-show');
      } else {
        canvas.style.cursor = 'crosshair';
        tip.classList.remove('qi-map-tip-show');
      }
      qiMapDraw();
    });

    canvas.addEventListener('mouseleave', function () {
      qiMapState.hoverId = 0;
      tip.classList.remove('qi-map-tip-show');
      qiMapDraw();
    });

    canvas.addEventListener('click', function (e) {
      var rect = canvas.getBoundingClientRect();
      var p = qiMapFindPoint(e.clientX - rect.left, e.clientY - rect.top);
      if (p) {
        window.location.href = 'shop-detail.html?id=' + p.shop.id;
      }
    });

    window.addEventListener('resize', function () {
      qiMapSetupCanvas();
      qiMapLayoutPoints();
      qiMapDraw();
    });
  }

  /* ==================== 8. 结果列表 ==================== */
  function qiMapRenderList() {
    var st = qiMapState;
    var host = qiMapEl('qi-map-list');
    var empty = qiMapEl('qi-map-empty');
    if (!host) return;

    if (empty) empty.hidden = st.list.length > 0;

    var html = '';
    st.list.forEach(function (shop) {
      var cover = shop.cover || 'images/shop-1.jpg';
      html += '<a class="qi-map-card" data-id="' + shop.id + '" href="shop-detail.html?id=' + shop.id + '">' +
        '<div class="qi-map-card-cover">' +
        '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(shop.name) + '" loading="lazy" onerror="this.src=\'images/shop-1.jpg\'" />' +
        '<span class="qi-map-card-cat">' + qiEscapeHtml(shop.category_name || '') + '</span>' +
        '</div>' +
        '<div class="qi-map-card-body">' +
        '<h3 class="qi-map-card-name">' + qiEscapeHtml(shop.name) + '</h3>' +
        '<div class="qi-map-card-meta"><span class="qi-map-card-score">' + Number(shop.rating).toFixed(1) + ' 分</span>' +
        '<span>人均 ¥' + Number(shop.avg_cost) + '</span></div>' +
        '<p class="qi-map-card-addr">' + qiEscapeHtml(shop.address || '') + '</p>' +
        '</div></a>';
    });
    host.innerHTML = html;

    host.onmouseover = function (e) {
      var card = e.target.closest ? e.target.closest('.qi-map-card') : null;
      if (!card) return;
      qiMapState.hoverId = Number(card.getAttribute('data-id'));
      qiMapHighlightCard(qiMapState.hoverId);
      qiMapDraw();
    };

    host.onmouseout = function (e) {
      var card = e.target.closest ? e.target.closest('.qi-map-card') : null;
      if (!card) return;
      qiMapState.hoverId = 0;
      qiMapHighlightCard(0);
      qiMapDraw();
    };
  }

  function qiMapHighlightCard(id) {
    var host = qiMapEl('qi-map-list');
    if (!host) return;
    var cards = host.querySelectorAll('.qi-map-card');
    for (var i = 0; i < cards.length; i++) {
      if (Number(cards[i].getAttribute('data-id')) === Number(id)) {
        cards[i].classList.add('qi-map-card-active');
      } else {
        cards[i].classList.remove('qi-map-card-active');
      }
    }
  }

  /* ==================== 9. 筛选控件 ==================== */
  function qiMapBindFilters() {
    var cost = qiMapEl('qi-map-cost');
    var rating = qiMapEl('qi-map-rating');
    var reset = qiMapEl('qi-map-reset');

    if (cost) {
      cost.onchange = function () {
        qiMapState.cost = cost.value;
        qiMapApply();
      };
    }
    if (rating) {
      rating.onchange = function () {
        qiMapState.rating = Number(rating.value);
        qiMapApply();
      };
    }
    if (reset) {
      reset.onclick = function () {
        qiMapState.cat = 0;
        qiMapState.cost = '0';
        qiMapState.rating = 0;
        if (cost) cost.value = '0';
        if (rating) rating.value = '0';
        var chips = document.querySelectorAll('#qi-map-categories .qi-map-chip');
        for (var i = 0; i < chips.length; i++) {
          if (chips[i].getAttribute('data-cat') === '0') {
            chips[i].classList.add('qi-map-chip-active');
          } else {
            chips[i].classList.remove('qi-map-chip-active');
          }
        }
        qiMapApply();
      };
    }
  }

  /* ==================== 10. 初始化 ==================== */
  function qiMapInit() {
    qiMapLoad().then(function (shops) {
      var st = qiMapState;
      st.all = shops || [];
      var cats = qiMapBuildCategory();
      qiMapRenderCategories(cats);
      qiMapSetupCanvas();
      qiMapBindCanvas();
      qiMapBindFilters();
      qiMapApply();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiMapInit);
  } else {
    qiMapInit();
  }
})();
