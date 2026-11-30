/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 */

(function () {
  'use strict';

  var qi_canvas = document.getElementById('qi_bg_canvas');
  var qi_ctx = qi_canvas.getContext('2d');
  var qi_width = 0;
  var qi_height = 0;
  var qi_particles = [];
  var qi_pointer = { x: -9999, y: -9999 };
  var QI_LINK_DIST = 130;
  var QI_POINTER_DIST = 170;

  // 根据视口尺寸重建画布与粒子
  function qi_resize() {
    var qi_ratio = window.devicePixelRatio || 1;
    qi_width = window.innerWidth;
    qi_height = window.innerHeight;
    qi_canvas.width = Math.floor(qi_width * qi_ratio);
    qi_canvas.height = Math.floor(qi_height * qi_ratio);
    qi_canvas.style.width = qi_width + 'px';
    qi_canvas.style.height = qi_height + 'px';
    qi_ctx.setTransform(qi_ratio, 0, 0, qi_ratio, 0, 0);
    qi_create_particles();
  }

  // 生成粒子
  function qi_create_particles() {
    var qi_total = Math.min(110, Math.max(36, Math.round((qi_width * qi_height) / 16000)));
    qi_particles = [];
    for (var qi_i = 0; qi_i < qi_total; qi_i++) {
      qi_particles.push({
        x: Math.random() * qi_width,
        y: Math.random() * qi_height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.6 + 0.9
      });
    }
  }

  // 绘制一帧背景动画
  function qi_render() {
    qi_ctx.clearRect(0, 0, qi_width, qi_height);

    // 粒子位移并循环边界
    for (var qi_i = 0; qi_i < qi_particles.length; qi_i++) {
      var qi_p = qi_particles[qi_i];
      qi_p.x += qi_p.vx;
      qi_p.y += qi_p.vy;
      if (qi_p.x < -20) {
        qi_p.x = qi_width + 20;
      } else if (qi_p.x > qi_width + 20) {
        qi_p.x = -20;
      }
      if (qi_p.y < -20) {
        qi_p.y = qi_height + 20;
      } else if (qi_p.y > qi_height + 20) {
        qi_p.y = -20;
      }
    }

    // 粒子之间的连线
    for (var qi_i2 = 0; qi_i2 < qi_particles.length; qi_i2++) {
      for (var qi_j = qi_i2 + 1; qi_j < qi_particles.length; qi_j++) {
        var qi_a = qi_particles[qi_i2];
        var qi_b = qi_particles[qi_j];
        var qi_dx = qi_a.x - qi_b.x;
        var qi_dy = qi_a.y - qi_b.y;
        var qi_dist = Math.sqrt(qi_dx * qi_dx + qi_dy * qi_dy);
        if (qi_dist < QI_LINK_DIST) {
          qi_ctx.beginPath();
          qi_ctx.strokeStyle = 'rgba(111, 140, 255, ' + (0.22 * (1 - qi_dist / QI_LINK_DIST)).toFixed(3) + ')';
          qi_ctx.lineWidth = 1;
          qi_ctx.moveTo(qi_a.x, qi_a.y);
          qi_ctx.lineTo(qi_b.x, qi_b.y);
          qi_ctx.stroke();
        }
      }
    }

    // 鼠标与粒子的连线
    for (var qi_k = 0; qi_k < qi_particles.length; qi_k++) {
      var qi_c = qi_particles[qi_k];
      var qi_mdx = qi_c.x - qi_pointer.x;
      var qi_mdy = qi_c.y - qi_pointer.y;
      var qi_mdist = Math.sqrt(qi_mdx * qi_mdx + qi_mdy * qi_mdy);
      if (qi_mdist < QI_POINTER_DIST) {
        qi_ctx.beginPath();
        qi_ctx.strokeStyle = 'rgba(76, 225, 194, ' + (0.32 * (1 - qi_mdist / QI_POINTER_DIST)).toFixed(3) + ')';
        qi_ctx.lineWidth = 1;
        qi_ctx.moveTo(qi_c.x, qi_c.y);
        qi_ctx.lineTo(qi_pointer.x, qi_pointer.y);
        qi_ctx.stroke();
      }
    }

    // 绘制粒子
    for (var qi_m = 0; qi_m < qi_particles.length; qi_m++) {
      var qi_dot = qi_particles[qi_m];
      qi_ctx.beginPath();
      qi_ctx.fillStyle = 'rgba(76, 225, 194, 0.78)';
      qi_ctx.shadowColor = 'rgba(76, 225, 194, 0.65)';
      qi_ctx.shadowBlur = 6;
      qi_ctx.arc(qi_dot.x, qi_dot.y, qi_dot.r, 0, Math.PI * 2);
      qi_ctx.fill();
      qi_ctx.shadowBlur = 0;
    }

    window.requestAnimationFrame(qi_render);
  }

  window.addEventListener('resize', qi_resize);

  window.addEventListener('mousemove', function (qi_event) {
    qi_pointer.x = qi_event.clientX;
    qi_pointer.y = qi_event.clientY;
  });

  window.addEventListener('mouseout', function () {
    qi_pointer.x = -9999;
    qi_pointer.y = -9999;
  });

  qi_resize();
  qi_render();
})();
