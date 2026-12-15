/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻 PWA Service Worker，静态资源缓存优先、接口请求网络优先，支持离线打开已访问页面
*/

var QI_SW_CACHE = 'qi-shike-static-v3';
var QI_SW_CORE = [
  '/index.html',
  '/map.html',
  '/taste.html',
  '/shop-list.html',
  '/shop-detail.html',
  '/dish-detail.html',
  '/post-detail.html',
  '/search.html',
  '/ai-route.html',
  '/about.html',
  '/profile.html',
  '/css/qi_common.css',
  '/css/qi_index.css',
  '/css/qi_map.css',
  '/css/qi_taste.css',
  '/css/qi_shop_list.css',
  '/css/qi_shop_detail.css',
  '/css/qi_search.css',
  '/js/qi_common.js',
  '/js/qi_index.js',
  '/js/qi_map.js',
  '/js/qi_taste.js',
  '/js/qi_shop_list.js',
  '/js/qi_shop_detail.js',
  '/js/qi_search.js',
  '/js/qi_dish_detail.js',
  '/js/qi_post_detail.js',
  '/js/qi_profile.js',
  '/js/qi_ai_route.js',
  '/images/logo.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(QI_SW_CACHE).then(function (cache) {
      return Promise.all(QI_SW_CORE.map(function (url) {
        return cache.add(url).catch(function (err) {
          console.error('[SW] 预缓存失败：' + url, err);
        });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== QI_SW_CACHE && key.indexOf('qi-shike-') === 0) {
          console.log('[SW] 清理旧缓存：' + key);
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  // 接口请求：始终走网络，避免脏数据
  if (url.pathname.indexOf('/api/') === 0) {
    event.respondWith(fetch(req));
    return;
  }

  // 同源静态资源：先返回缓存，同时后台拉取最新版本回填（stale-while-revalidate），
  // 既保证离线可打开，也避免样式与脚本更新后长期读到旧文件
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        var network = fetch(req).then(function (res) {
          if (res && res.status === 200 && res.type === 'basic') {
            var copy = res.clone();
            caches.open(QI_SW_CACHE).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        }).catch(function (err) {
          console.error('[SW] 网络不可用，回退缓存：' + req.url, err);
          return hit;
        });
        return hit || network;
      })
    );
  }
});
