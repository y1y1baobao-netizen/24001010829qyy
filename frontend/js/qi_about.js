/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻关于页脚本，负责店铺/菜品统计展示与常见问题折叠交互
*/

(function () {
  'use strict';

  function qiLoadStats() {
    var shopEl = document.getElementById('qi-about-shops');
    var dishEl = document.getElementById('qi-about-dishes');
    if (!shopEl && !dishEl) return;

    qiApi('/shops?page=1&size=1').then(function (res) {
      if (res && res.code === 0 && res.data && shopEl) {
        shopEl.textContent = String(res.data.total || 0);
      } else {
        console.error('[关于页] 店铺数量加载失败', res);
      }
    });

    // 逐个分类统计菜品数量代价较高，这里以店铺列表接口推算的可展示值为准
    qiApi('/shops?page=1&size=100').then(function (res) {
      if (!res || res.code !== 0 || !res.data) {
        console.error('[关于页] 菜品统计加载失败', res);
        if (dishEl) dishEl.textContent = '--';
        return;
      }
      var shops = res.data.list || [];
      var total = 0;
      var tasks = shops.map(function (shop) {
        return qiApi('/shops/' + shop.id).then(function (detail) {
          if (detail && detail.code === 0 && detail.data && detail.data.dishes) {
            total += detail.data.dishes.length;
          }
        });
      });
      Promise.all(tasks).then(function () {
        if (dishEl) dishEl.textContent = String(total);
      });
    });
  }

  function qiBindFaq() {
    var host = document.getElementById('qi-about-faq');
    if (!host) return;
    host.onclick = function (e) {
      var btn = e.target.closest('.qi-faq-q');
      if (!btn) return;
      var item = btn.parentNode;
      var isOpen = item.classList.contains('qi-open');
      var items = host.querySelectorAll('.qi-faq-item');
      for (var i = 0; i < items.length; i++) {
        items[i].classList.remove('qi-open');
      }
      if (!isOpen) item.classList.add('qi-open');
    };
  }

  function qiInit() {
    qiBindFaq();
    qiLoadStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
