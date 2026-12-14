/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻店铺详情页脚本，负责店铺信息展示、收藏切换、菜品与相关店铺渲染、评论分页加载与发表评价；
          新增吸顶区块 Tab 导航（滚动同步高亮）、封面与菜品图片灯箱、收藏心跳动画
*/

(function () {
  'use strict';

  var QI_COMMENT_SIZE = 5;
  var QI_TAB_STICKY_TOP = 64;
  var QI_TAB_HEIGHT = 48;
  var QI_FAV_BEAT_MS = 620;

  var qiShopId = 0;
  var qiShop = null;
  var qiRootEl = null;
  var qiCrumbEl = null;
  var qiFavOn = false;
  var qiFavBusy = false;
  var qiCommentPage = 0;
  var qiCommentTotal = 0;
  var qiCommentRendered = 0;
  var qiCommentLoading = false;
  var qiCommentRating = 5;

  /* ==================== 工具 ==================== */
  function qiTimeText(t) {
    return t ? String(t).slice(0, 5) : '--:--';
  }

  function qiTextToBr(str) {
    return qiEscapeHtml(str || '').replace(/\r\n|\r|\n/g, '<br />');
  }

  function qiRatingTip(rating) {
    var score = Number(rating) || 0;
    if (score >= 4.7) return '口碑极佳，值得专程前往';
    if (score >= 4.3) return '评价不错，回头客很多';
    if (score >= 3.8) return '整体表现稳定';
    return '评价一般，可作备选';
  }

  function qiTagHtml(tags, limit) {
    var arr = String(tags || '').split(',').filter(function (t) {
      return String(t).trim() !== '';
    }).slice(0, limit || 6);
    var html = '';
    for (var i = 0; i < arr.length; i++) {
      html += '<span class="qi-tag">' + qiEscapeHtml(String(arr[i]).trim()) + '</span>';
    }
    return html;
  }

  function qiEmptyHtml(title, tip) {
    return '<div class="qi_shop_error">' +
      '<div class="qi-empty">' +
      '<img class="qi_empty_img" src="images/icon-search.svg" alt="" />' +
      '<p class="qi-empty-text">' + qiEscapeHtml(title) + '</p>' +
      '<p class="qi-empty-tip">' + qiEscapeHtml(tip || '') + '</p>' +
      '<a class="qi-btn qi-btn-ghost" href="shop-list.html">返回店铺列表</a>' +
      '</div>' +
      '</div>';
  }

  /* ==================== 骨架屏 ==================== */
  function qiRenderSkeleton() {
    var infoLines = '';
    var widths = ['qi_shop_w60', 'qi_shop_w90', 'qi_shop_w70', 'qi_shop_w50', 'qi_shop_w40'];
    for (var i = 0; i < widths.length; i++) {
      infoLines += '<div class="qi-loading-line ' + widths[i] + '"></div>';
    }
    var blockLines = '';
    for (var k = 0; k < 4; k++) {
      blockLines += '<div class="qi-loading-line ' + (k === 0 ? 'qi_shop_w30' : 'qi_shop_w90') + '"></div>';
    }
    qiRootEl.innerHTML =
      '<div class="qi_shop_skeleton">' +
      '<div class="qi-loading qi_shop_skeleton_media"></div>' +
      '<div class="qi_shop_skeleton_info">' + infoLines + '</div>' +
      '</div>' +
      '<div class="qi_shop_skeleton_block">' + blockLines + '</div>';
  }

  /* ==================== 卡片模板 ==================== */
  function qiDishCardHtml(dish) {
    var cover = dish.image || 'images/placeholder.jpg';
    var badge = Number(dish.is_recommend) === 1
      ? '<span class="qi_shop_dish_badge">招牌推荐</span>'
      : '';
    return '<a class="qi-dish-card" href="dish-detail.html?id=' + encodeURIComponent(dish.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(dish.name) + '" onerror="qiImgFallback(this)" />' +
      badge +
      '</div>' +
      '<div class="qi-dish-card-body">' +
      '<h3 class="qi-dish-card-name">' + qiEscapeHtml(dish.name) + '</h3>' +
      '<p class="qi-dish-card-desc">' + qiEscapeHtml(dish.description || '') + '</p>' +
      '<div class="qi-dish-card-foot">' +
      '<span class="qi-price"><small>¥</small>' + qiFormatMoney(dish.price) + '</span>' +
      '<span class="qi_shop_dish_more">查看详情</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  function qiRelatedCardHtml(shop) {
    var cover = shop.cover || 'images/placeholder.jpg';
    var rating = Number(shop.rating) || 0;
    return '<a class="qi-shop-card" href="shop-detail.html?id=' + encodeURIComponent(shop.id) + '">' +
      '<div class="qi-cover">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '<span class="qi_shop_card_badge">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      (rating >= 4.6 ? '<span class="qi_shop_card_rank">人气推荐</span>' : '') +
      '</div>' +
      '<div class="qi-shop-card-body">' +
      '<h3 class="qi-shop-card-name">' + qiEscapeHtml(shop.name) + '</h3>' +
      '<p class="qi-shop-card-summary">' + qiEscapeHtml(shop.summary || '') + '</p>' +
      '<div class="qi-shop-card-meta">' +
      '<span>' + qiRenderStars(shop.rating) + '</span>' +
      '<span class="qi_shop_card_cost">人均<strong>¥' + qiFormatMoney(shop.avg_cost) + '</strong></span>' +
      '</div>' +
      '<div class="qi_shop_card_tags">' + qiTagHtml(shop.tags, 2) + '</div>' +
      '<div class="qi_shop_card_info">' +
      '<span class="qi_shop_card_info_icon">◎</span>' +
      '<span class="qi_shop_card_info_text">' + qiEscapeHtml(shop.address || '地址待补充') + '</span>' +
      '</div>' +
      '</div>' +
      '</a>';
  }

  function qiCommentItemHtml(c) {
    var avatar = c.avatar
      ? '<span class="qi-avatar qi_comment_avatar"><img src="' + qiEscapeHtml(c.avatar) +
        '" alt="" onerror="qiImgFallback(this)" /></span>'
      : '<span class="qi-avatar qi_comment_avatar"></span>';
    return '<div class="qi_comment_item">' + avatar +
      '<div class="qi_comment_main">' +
      '<div class="qi_comment_head">' +
      '<span class="qi_comment_name">' + qiEscapeHtml(c.username || '匿名用户') + '</span>' +
      '<span class="qi_comment_stars">' + qiRenderStars(c.rating) + '</span>' +
      '<span class="qi_comment_date">' + qiEscapeHtml(qiFormatDate(c.created_at)) + '</span>' +
      '</div>' +
      '<p class="qi_comment_text">' + qiEscapeHtml(c.content) + '</p>' +
      '</div>' +
      '</div>';
  }

  /* ==================== 页面渲染 ==================== */
  function qiRenderShop(data) {
    var shop = data.shop;
    var dishes = data.dishes || [];
    var related = data.related || [];
    qiShop = shop;

    var cover = shop.cover || 'images/placeholder.jpg';
    var dishHtml = '';
    for (var i = 0; i < dishes.length; i++) {
      dishHtml += qiDishCardHtml(dishes[i]);
    }
    var relatedHtml = '';
    for (var k = 0; k < related.length; k++) {
      relatedHtml += qiRelatedCardHtml(related[k]);
    }

    qiRootEl.innerHTML =
      '<div class="qi_shop_hero">' +
      '<div class="qi_shop_hero_media">' +
      '<img src="' + qiEscapeHtml(cover) + '" alt="' + qiEscapeHtml(shop.name) + '" onerror="qiImgFallback(this)" />' +
      '<span class="qi_shop_cat_badge">' + qiEscapeHtml(shop.category_name || '美食') + '</span>' +
      '</div>' +
      '<div class="qi_shop_hero_info">' +
      '<h1 class="qi_shop_title" title="' + qiEscapeHtml(shop.name) + '">' + qiEscapeHtml(shop.name) + '</h1>' +
      '<div class="qi_shop_hero_meta">' +
      '<span class="qi_shop_stars">' + qiRenderStars(shop.rating) + '</span>' +
      '<span class="qi_shop_rating_tip">' + qiEscapeHtml(qiRatingTip(shop.rating)) + '</span>' +
      '</div>' +
      '<ul class="qi_shop_meta_list">' +
      '<li class="qi_shop_meta_item"><span class="qi_shop_meta_icon">¥</span>人均消费<strong>¥' +
      qiFormatMoney(shop.avg_cost) + '</strong></li>' +
      '<li class="qi_shop_meta_item"><span class="qi_shop_meta_icon">◎</span>' +
      qiEscapeHtml(shop.address || '地址待补充') + '</li>' +
      '<li class="qi_shop_meta_item"><span class="qi_shop_meta_icon">◷</span>营业时间 ' +
      qiTimeText(shop.open_time) + ' - ' + qiTimeText(shop.close_time) + '</li>' +
      '<li class="qi_shop_meta_item"><span class="qi_shop_meta_icon">⌛</span>建议停留 ' +
      (Number(shop.stay_minutes) || 60) + ' 分钟</li>' +
      '</ul>' +
      '<div class="qi_shop_tags">' + qiTagHtml(shop.tags, 6) + '</div>' +
      '<p class="qi_shop_summary">' + qiEscapeHtml(shop.summary || '这家店还没有填写简介') + '</p>' +
      '<div class="qi_shop_actions">' +
      '<button type="button" class="qi-btn qi-btn-ghost" id="qi-shop-fav">☆ 收藏</button>' +
      '<a class="qi-btn qi-btn-primary" href="ai-route.html">AI 规划路线</a>' +
      '<a class="qi-btn" href="shop-list.html">返回列表</a>' +
      '</div>' +
      '</div>' +
      '</div>' +

      '<section class="qi_shop_section" id="qi-section-overview">' +
      '<h2 class="qi-section-title">店铺介绍</h2>' +
      '<div class="qi_shop_content">' + qiTextToBr(shop.content || shop.summary || '暂无详细介绍') + '</div>' +
      '</section>' +

      '<section class="qi_shop_section" id="qi-section-dishes">' +
      '<h2 class="qi-section-title">招牌菜品</h2>' +
      (dishHtml
        ? '<div class="qi_shop_dish_grid">' + dishHtml + '</div>'
        : '<p class="qi_shop_empty_tip">这家店还没有上传菜品</p>') +
      '</section>' +

      '<section class="qi_shop_section" id="qi-section-comments">' +
      '<h2 class="qi-section-title">用户评价<span class="qi_comment_total" id="qi-comment-total">共 0 条</span></h2>' +
      '<div class="qi_comment_list" id="qi-comment-list"></div>' +
      '<div class="qi_comment_more qi-hidden" id="qi-comment-more-wrap">' +
      '<button type="button" class="qi-btn" id="qi-comment-more">加载更多评价</button>' +
      '</div>' +
      '<div class="qi_comment_form_area" id="qi-comment-form-area"></div>' +
      '</section>' +

      '<section class="qi_shop_section">' +
      '<h2 class="qi-section-title">相关推荐</h2>' +
      (relatedHtml
        ? '<div class="qi_shop_related_grid">' + relatedHtml + '</div>'
        : '<p class="qi_shop_empty_tip">暂无同品类推荐</p>') +
      '</section>';

    var cur = qiCrumbEl ? qiCrumbEl.querySelector('.qi-breadcrumb-current') : null;
    if (cur) cur.textContent = shop.name;
    document.title = shop.name + ' | 食刻';

    qiRenderCommentForm();
    qiBindEvents();
    qiInitDetailTabs(dishes.length > 0);
    qiLoadFavoriteState();
    qiLoadComments(1, true);
  }

  /* ==================== 区块 Tab 导航 ==================== */
  function qiInitDetailTabs(hasDishes) {
    var host = document.getElementById('qi-detail-tabs');
    if (!host) return;
    host.classList.remove('qi-hidden');

    var btns = host.querySelectorAll('.qi-detail-tab');
    for (var i = 0; i < btns.length; i++) {
      var target = btns[i].getAttribute('data-target');
      var section = target ? document.getElementById(target) : null;
      if (!section) {
        btns[i].classList.add('qi-hidden');
        continue;
      }
      if (target === 'qi-section-dishes' && !hasDishes) {
        btns[i].classList.add('qi-detail-tab--disabled');
        btns[i].setAttribute('disabled', 'disabled');
        btns[i].title = '这家店还没有上传菜品';
      }
    }

    host.onclick = function (e) {
      var btn = e.target.closest('.qi-detail-tab');
      if (!btn || btn.disabled) return;
      var id = btn.getAttribute('data-target');
      var section = id ? document.getElementById(id) : null;
      if (!section) return;
      var top = section.getBoundingClientRect().top + window.pageYOffset -
        (QI_TAB_STICKY_TOP + QI_TAB_HEIGHT + 8);
      if ('scrollBehavior' in document.documentElement.style) {
        window.scrollTo({ top: top, behavior: 'smooth' });
      } else {
        window.scrollTo(0, top);
      }
      qiSetActiveTab(id);
      console.log('[店铺详情] Tab 跳转到', id);
    };

    qiBindTabScrollSync();
  }

  function qiSetActiveTab(id) {
    var btns = document.querySelectorAll('#qi-detail-tabs .qi-detail-tab');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-target') === id) {
        btns[i].classList.add('qi-active');
      } else {
        btns[i].classList.remove('qi-active');
      }
    }
  }

  function qiBindTabScrollSync() {
    var ticking = false;
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      raf(function () {
        var line = QI_TAB_STICKY_TOP + QI_TAB_HEIGHT + 12;
        var ids = ['qi-section-overview', 'qi-section-dishes', 'qi-section-comments'];
        var current = ids[0];
        for (var i = 0; i < ids.length; i++) {
          var el = document.getElementById(ids[i]);
          if (!el) continue;
          if (el.getBoundingClientRect().top <= line) current = ids[i];
        }
        qiSetActiveTab(current);
        ticking = false;
      });
    }, false);
  }

  /* ==================== 图片灯箱 ==================== */
  function qiOpenLightbox(src, alt) {
    if (!src) return;
    var box = document.getElementById('qi-lightbox');
    var img = document.getElementById('qi-lightbox-img');
    if (!box || !img) return;
    img.src = src;
    img.alt = alt || '店铺图片';
    box.classList.add('qi-lightbox--open');
    document.body.classList.add('qi-no-scroll');
  }

  function qiCloseLightbox() {
    var box = document.getElementById('qi-lightbox');
    if (!box) return;
    box.classList.remove('qi-lightbox--open');
    document.body.classList.remove('qi-no-scroll');
  }

  function qiBindLightbox() {
    if (!qiRootEl) return;
    qiRootEl.addEventListener('click', function (e) {
      var img = e.target.closest('.qi_shop_hero_media img, .qi-dish-card .qi-cover img');
      if (!img) return;
      e.preventDefault();
      e.stopPropagation();
      qiOpenLightbox(img.getAttribute('src'), img.getAttribute('alt'));
    });
    var box = document.getElementById('qi-lightbox');
    if (box) {
      box.onclick = function (e) {
        if (e.target === box) qiCloseLightbox();
      };
    }
    var closeBtn = document.getElementById('qi-lightbox-close');
    if (closeBtn) closeBtn.onclick = qiCloseLightbox;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (box && box.classList.contains('qi-lightbox--open')) qiCloseLightbox();
    });
  }

  /* 收藏按钮心跳动画（不改变原有收藏逻辑） */
  function qiPlayFavBeat(btn) {
    if (!btn) return;
    btn.classList.remove('qi-fav-beat');
    void btn.offsetWidth;
    btn.classList.add('qi-fav-beat');
    setTimeout(function () {
      btn.classList.remove('qi-fav-beat');
    }, QI_FAV_BEAT_MS);
  }

  /* ==================== 评价表单 ==================== */
  function qiRenderCommentForm() {
    var host = document.getElementById('qi-comment-form-area');
    if (!host) return;
    if (!qiGetToken()) {
      var redirect = encodeURIComponent(location.pathname + location.search);
      host.innerHTML = '<div class="qi_comment_login">' +
        '<span>登录后即可发表你的真实探店体验</span>' +
        '<a class="qi-btn qi-btn-primary qi-btn-sm" href="login.html?redirect=' + redirect + '">去登录</a>' +
        '</div>';
      return;
    }
    var user = qiGetUser() || {};
    var name = qiEscapeHtml(user.nickname || user.username || '美食家');
    var avatar = user.avatar
      ? '<span class="qi-avatar qi-avatar-sm"><img src="' + qiEscapeHtml(user.avatar) +
        '" alt="" onerror="qiImgFallback(this)" /></span>'
      : '<span class="qi-avatar qi-avatar-sm"></span>';
    var stars = '';
    for (var i = 1; i <= 5; i++) {
      stars += '<button type="button" class="qi_star_btn qi_star_on" data-score="' + i + '">★</button>';
    }
    host.innerHTML = '<div class="qi_comment_form">' +
      '<div class="qi_comment_form_head">' + avatar + '<span>以 <strong>' + name + '</strong> 的身份发表评价</span></div>' +
      '<div class="qi_star_picker" id="qi-star-picker">' +
      '<span class="qi_star_picker_label">评分</span>' + stars +
      '<span class="qi_star_picker_tip" id="qi-star-tip">5.0 分</span>' +
      '</div>' +
      '<textarea class="qi_comment_input" id="qi-comment-input" maxlength="200" ' +
      'placeholder="说说这家店的味道、环境和服务…（2~200 字）"></textarea>' +
      '<div class="qi_comment_form_foot">' +
      '<span class="qi_comment_count" id="qi-comment-count">0/200</span>' +
      '<button type="button" class="qi-btn qi-btn-primary" id="qi-comment-submit">发表评价</button>' +
      '</div>' +
      '</div>';

    qiCommentRating = 5;
    qiBindCommentForm();
  }

  function qiSetRating(score) {
    qiCommentRating = score;
    var btns = document.querySelectorAll('#qi-star-picker .qi_star_btn');
    for (var i = 0; i < btns.length; i++) {
      var n = Number(btns[i].getAttribute('data-score'));
      if (n <= score) {
        btns[i].classList.add('qi_star_on');
      } else {
        btns[i].classList.remove('qi_star_on');
      }
    }
    var tip = document.getElementById('qi-star-tip');
    if (tip) tip.textContent = score.toFixed(1) + ' 分';
  }

  function qiBindCommentForm() {
    var picker = document.getElementById('qi-star-picker');
    if (picker) {
      picker.onclick = function (e) {
        var btn = e.target.closest('.qi_star_btn');
        if (!btn) return;
        qiSetRating(Number(btn.getAttribute('data-score')) || 5);
      };
    }
    var input = document.getElementById('qi-comment-input');
    var counter = document.getElementById('qi-comment-count');
    if (input && counter) {
      input.oninput = function () {
        var len = Array.from(String(input.value || '')).length;
        counter.textContent = len + '/200';
      };
    }
    var submit = document.getElementById('qi-comment-submit');
    if (submit) {
      submit.onclick = qiSubmitComment;
    }
  }

  function qiSubmitComment() {
    var input = document.getElementById('qi-comment-input');
    var btn = document.getElementById('qi-comment-submit');
    if (!input || !btn || btn.disabled) return;
    var content = String(input.value || '').trim();
    var len = Array.from(content).length;
    if (len < 2 || len > 200) {
      qiToast('评论内容需为 2~200 字', 'error');
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = '发布中…';
    qiApi('/shops/' + qiShopId + '/comments', {
      method: 'POST',
      body: JSON.stringify({ content: content, rating: qiCommentRating })
    }).then(function (res) {
      btn.disabled = false;
      btn.textContent = '发表评价';
      if (!res || res.code !== 0) {
        console.error('[店铺详情] 评论提交失败', res);
        qiToast((res && res.msg) || '评论提交失败，请稍后重试', 'error');
        return;
      }
      console.log('[店铺详情] 评论提交成功', res.data);
      qiToast('评价发表成功', 'success');
      input.value = '';
      var counter = document.getElementById('qi-comment-count');
      if (counter) counter.textContent = '0/200';
      qiSetRating(5);
      qiLoadComments(1, true);
    });
  }

  /* ==================== 评论加载 ==================== */
  function qiLoadComments(page, replace) {
    if (qiCommentLoading || !qiShopId) return;
    qiCommentLoading = true;
    var moreBtn = document.getElementById('qi-comment-more');
    if (moreBtn) {
      moreBtn.disabled = true;
      moreBtn.textContent = '加载中…';
    }
    qiApi('/shops/' + qiShopId + '/comments?page=' + page + '&size=' + QI_COMMENT_SIZE)
      .then(function (res) {
        qiCommentLoading = false;
        if (!res || res.code !== 0 || !res.data) {
          console.error('[店铺详情] 评论加载失败', res);
          qiToast((res && res.msg) || '评论加载失败', 'error');
          if (moreBtn) {
            moreBtn.disabled = false;
            moreBtn.textContent = '加载更多评价';
          }
          return;
        }
        var list = res.data.list || [];
        var listEl = document.getElementById('qi-comment-list');
        if (!listEl) return;
        qiCommentTotal = Number(res.data.total) || 0;
        qiCommentPage = page;

        var html = '';
        for (var i = 0; i < list.length; i++) {
          html += qiCommentItemHtml(list[i]);
        }
        if (replace) {
          listEl.innerHTML = html || '<p class="qi_comment_empty">还没有评价，快来写下你的第一条体验吧～</p>';
          qiCommentRendered = list.length;
        } else {
          if (qiCommentRendered === 0) listEl.innerHTML = '';
          listEl.innerHTML += html;
          qiCommentRendered += list.length;
        }

        var totalEl = document.getElementById('qi-comment-total');
        if (totalEl) totalEl.textContent = '共 ' + qiCommentTotal + ' 条';

        var wrap = document.getElementById('qi-comment-more-wrap');
        if (wrap) {
          if (qiCommentRendered < qiCommentTotal) {
            wrap.classList.remove('qi-hidden');
          } else {
            wrap.classList.add('qi-hidden');
          }
        }
        if (moreBtn) {
          moreBtn.disabled = false;
          moreBtn.textContent = '加载更多评价';
        }
        console.log('[店铺详情] 评论数据', page, list);
      });
  }

  /* ==================== 收藏 ==================== */
  function qiUpdateFavBtn() {
    var btn = document.getElementById('qi-shop-fav');
    if (!btn) return;
    btn.textContent = qiFavOn ? '★ 已收藏' : '☆ 收藏';
    if (qiFavOn) {
      btn.classList.add('qi_shop_fav_active');
    } else {
      btn.classList.remove('qi_shop_fav_active');
    }
  }

  function qiLoadFavoriteState() {
    if (!qiGetToken()) return;
    qiApi('/favorites').then(function (res) {
      if (!res || res.code !== 0) {
        console.error('[店铺详情] 收藏状态加载失败', res);
        qiToast((res && res.msg) || '收藏状态加载失败', 'error');
        return;
      }
      var list = res.data || [];
      qiFavOn = false;
      for (var i = 0; i < list.length; i++) {
        if (String(list[i].shop_id) === String(qiShopId)) {
          qiFavOn = true;
          break;
        }
      }
      qiUpdateFavBtn();
      console.log('[店铺详情] 收藏状态', qiFavOn, list);
    });
  }

  function qiToggleFavorite() {
    if (!qiGetToken()) {
      qiToast('请先登录后再收藏店铺', 'info');
      setTimeout(function () {
        location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname + location.search);
      }, 800);
      return;
    }
    if (qiFavBusy) return;
    qiFavBusy = true;
    var btn = document.getElementById('qi-shop-fav');
    if (btn) btn.disabled = true;

    // 离线模式：写入 IndexedDB 队列，联网后由 qi_common.js 自动同步
    if (!navigator.onLine && typeof qiOfflineEnqueue === 'function') {
      var qiOffAction = qiFavOn ? 'remove' : 'add';
      qiOfflineEnqueue(qiShopId, qiOffAction).then(function () {
        qiFavBusy = false;
        if (btn) btn.disabled = false;
        qiFavOn = !qiFavOn;
        qiUpdateFavBtn();
        qiPlayFavBeat(btn);
        qiToast('当前离线，操作已缓存，联网后自动同步', 'success');
      }).catch(function (qiErr) {
        qiFavBusy = false;
        if (btn) btn.disabled = false;
        console.error('[店铺详情] 离线收藏缓存失败', qiErr);
        qiToast('离线缓存失败，请稍后重试', 'error');
      });
      return;
    }

    var request;
    if (qiFavOn) {
      request = qiApi('/favorites/' + qiShopId, { method: 'DELETE' });
    } else {
      request = qiApi('/favorites', {
        method: 'POST',
        body: JSON.stringify({ shopId: qiShopId })
      });
    }

    request.then(function (res) {
      qiFavBusy = false;
      if (btn) btn.disabled = false;
      if (res && res.code === 1003) {
        qiFavOn = true;
        qiUpdateFavBtn();
        qiToast('该店铺已在收藏夹中', 'info');
        return;
      }
      if (!res || res.code !== 0) {
        console.error('[店铺详情] 收藏操作失败', res);
        qiToast((res && res.msg) || '收藏操作失败', 'error');
        return;
      }
      qiFavOn = !qiFavOn;
      qiUpdateFavBtn();
      qiPlayFavBeat(btn);
      console.log('[店铺详情] 收藏状态切换为', qiFavOn, res.data);
      qiToast(qiFavOn ? '已收藏该店铺' : '已取消收藏', 'success');
    });
  }

  /* ==================== 事件绑定 ==================== */
  function qiBindEvents() {
    var favBtn = document.getElementById('qi-shop-fav');
    if (favBtn) favBtn.onclick = qiToggleFavorite;

    var moreBtn = document.getElementById('qi-comment-more');
    if (moreBtn) {
      moreBtn.onclick = function () {
        qiLoadComments(qiCommentPage + 1, false);
      };
    }
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    qiRootEl = document.getElementById('qi_shop_root');
    qiCrumbEl = document.getElementById('qi_shop_crumb');
    if (!qiRootEl) return;

    var raw = qiGetQuery('id');
    if (!/^\d+$/.test(raw) || parseInt(raw, 10) <= 0) {
      console.error('[店铺详情] 无效的店铺 ID', raw);
      qiToast('店铺 ID 不合法', 'error');
      qiRootEl.innerHTML = qiEmptyHtml('店铺不存在', '请检查链接是否正确，或返回店铺列表重新选择');
      return;
    }
    qiShopId = parseInt(raw, 10);
    qiRenderSkeleton();
    qiBindLightbox();

    qiApi('/shops/' + qiShopId).then(function (res) {
      if (!res || res.code !== 0 || !res.data || !res.data.shop) {
        console.error('[店铺详情] 店铺加载失败', res);
        qiRootEl.innerHTML = qiEmptyHtml('店铺不存在', (res && res.msg) || '该店铺可能已下架，去看看其他好店吧');
        qiToast((res && res.msg) || '店铺加载失败', 'error');
        return;
      }
      console.log('[店铺详情] 店铺数据', res.data);
      qiRenderShop(res.data);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
