/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台店铺管理脚本，负责品类下拉、店铺列表渲染、搜索分页以及新增/编辑/删除店铺
*/

(function () {
  'use strict';

  var qi_state = { page: 1, size: 10, total: 0, kw: '', categoryId: '' };
  var qi_list = [];
  var qi_categories = [];

  var qi_tbody = null;
  var qi_empty = null;
  var qi_paging = null;
  var qi_kw_el = null;
  var qi_category_el = null;
  var qi_form = null;
  var qi_form_category = null;
  var qi_form_error = null;
  var qi_submit_el = null;
  var qi_modal_title = null;

  function qiById(qi_id) {
    return document.getElementById(qi_id);
  }

  function qiValue(qi_id) {
    var qi_el = qiById(qi_id);
    return qi_el ? qi_el.value : '';
  }

  function qiTimeText(qi_value) {
    var qi_s = String(qi_value || '');
    return qi_s ? qi_s.slice(0, 5) : '--:--';
  }

  function qiShowError(qi_msg) {
    if (!qi_form_error) return;
    qi_form_error.textContent = qi_msg || '';
    qi_form_error.classList.toggle('qi-hidden', !qi_msg);
  }

  function qiSetSubmitting(qi_busy) {
    if (!qi_submit_el) return;
    qi_submit_el.disabled = !!qi_busy;
    qi_submit_el.textContent = qi_busy ? '保存中…' : '保存';
  }

  /* ==================== 品类下拉 ==================== */
  function qiFillCategoryOptions() {
    var qi_options = '<option value="">请选择品类</option>';
    var qi_search_options = '<option value="">全部品类</option>';
    for (var qi_i = 0; qi_i < qi_categories.length; qi_i++) {
      var qi_c = qi_categories[qi_i];
      qi_options += '<option value="' + qi_c.id + '">' + qiAdminEsc(qi_c.name) + '</option>';
      qi_search_options += '<option value="' + qi_c.id + '">' + qiAdminEsc(qi_c.name) + '</option>';
    }
    if (qi_form_category) qi_form_category.innerHTML = qi_options;
    if (qi_category_el) qi_category_el.innerHTML = qi_search_options;
  }

  function qiLoadCategories() {
    return qiAdminApi('/categories?page=1&size=100').then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0 && qi_body.data && qi_body.data.list) {
        qi_categories = qi_body.data.list;
        qiFillCategoryOptions();
      } else {
        qiAdminToast(qi_body.msg || '品类加载失败', 'error');
      }
    });
  }

  /* ==================== 列表 ==================== */
  function qiRenderRows() {
    if (!qi_tbody) return;
    if (!qi_list.length) {
      qi_tbody.innerHTML = '';
      if (qi_empty) qi_empty.classList.remove('qi-hidden');
      return;
    }
    if (qi_empty) qi_empty.classList.add('qi-hidden');

    var qi_html = '';
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      var qi_shop = qi_list[qi_i];
      var qi_addr = qi_shop.address || '-';
      var qi_summary = qi_shop.summary || '';
      qi_html += '<tr>' +
        '<td class="qi-admin-cell-id">' + qiAdminEsc(qi_shop.id) + '</td>' +
        '<td><img class="qi-admin-thumb" src="' + qiAdminEsc(qiAdminImg(qi_shop.cover)) +
        '" alt="" onerror="this.onerror=null;this.src=\'../images/placeholder.jpg\'" /></td>' +
        '<td>' +
        '<div class="qi-admin-cell-name">' + qiAdminEsc(qi_shop.name) + '</div>' +
        '<div class="qi-admin-cell-ellipsis" title="' + qiAdminEsc(qi_summary) + '">' +
        qiAdminEsc(qi_summary || '暂无简介') + '</div>' +
        '</td>' +
        '<td>' + qiAdminEsc(qi_shop.category_name || '-') + '</td>' +
        '<td class="qi-admin-cell-ellipsis" title="' + qiAdminEsc(qi_addr) + '">' +
        qiAdminEsc(qi_addr) + '</td>' +
        '<td>¥' + (Number(qi_shop.avg_cost) || 0) + '</td>' +
        '<td>' + (Number(qi_shop.rating) || 0).toFixed(1) + '</td>' +
        '<td class="qi-admin-cell-time">' + qiTimeText(qi_shop.open_time) + ' - ' +
        qiTimeText(qi_shop.close_time) + '</td>' +
        '<td>' + qiAdminStatusBadge(qi_shop.status, '上架', '下架') + '</td>' +
        '<td class="qi-admin-actions">' +
        '<button type="button" class="qi-admin-act" data-act="edit" data-id="' + qi_shop.id + '">编辑</button>' +
        '<button type="button" class="qi-admin-act qi-admin-act-danger" data-act="del" data-id="' +
        qi_shop.id + '">删除</button>' +
        '</td>' +
        '</tr>';
    }
    qi_tbody.innerHTML = qi_html;
  }

  function qiLoadList() {
    var qi_query = '?page=' + qi_state.page + '&size=' + qi_state.size;
    if (qi_state.kw) qi_query += '&kw=' + encodeURIComponent(qi_state.kw);
    if (qi_state.categoryId) qi_query += '&categoryId=' + encodeURIComponent(qi_state.categoryId);

    qiAdminApi('/shops' + qi_query).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '店铺列表加载失败', 'error');
        return;
      }
      var qi_data = qi_body.data || {};
      qi_list = qi_data.list || [];
      qi_state.total = Number(qi_data.total) || 0;
      qi_state.page = Number(qi_data.page) || qi_state.page;
      qiRenderRows();
      qiAdminRenderPaging(qi_paging, qi_state.total, qi_state.page, qi_state.size, function (qi_page) {
        qi_state.page = qi_page;
        qiLoadList();
      });
    });
  }

  /* ==================== 弹窗表单 ==================== */
  function qiOpenAdd() {
    if (!qi_form) return;
    qi_form.reset();
    qiById('qi-shop-id').value = '';
    if (qi_modal_title) qi_modal_title.textContent = '新增店铺';
    qiById('qi-shop-form-x').value = '50';
    qiById('qi-shop-form-y').value = '50';
    qiById('qi-shop-form-cost').value = '50';
    qiById('qi-shop-form-rating').value = '5';
    qiById('qi-shop-form-stay').value = '60';
    qiById('qi-shop-form-open').value = '10:00';
    qiById('qi-shop-form-close').value = '22:00';
    if (qi_form_category) {
      qi_form_category.value = qi_categories.length ? String(qi_categories[0].id) : '';
    }
    qiShowError('');
    qiAdminModalOpen('qi-shop-modal');
  }

  function qiOpenEdit(qi_id) {
    var qi_shop = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_shop = qi_list[qi_i];
        break;
      }
    }
    if (!qi_shop) return;

    qi_form.reset();
    qiById('qi-shop-id').value = qi_shop.id;
    if (qi_modal_title) qi_modal_title.textContent = '编辑店铺';
    if (qi_form_category) qi_form_category.value = String(qi_shop.category_id);
    qiById('qi-shop-form-name').value = qi_shop.name || '';
    qiById('qi-shop-form-summary').value = qi_shop.summary || '';
    qiById('qi-shop-form-cover').value = qi_shop.cover || '';
    qiById('qi-shop-form-content').value = qi_shop.content || '';
    qiById('qi-shop-form-address').value = qi_shop.address || '';
    qiById('qi-shop-form-x').value = qi_shop.x === null ? '' : qi_shop.x;
    qiById('qi-shop-form-y').value = qi_shop.y === null ? '' : qi_shop.y;
    qiById('qi-shop-form-open').value = qi_shop.open_time ? String(qi_shop.open_time).slice(0, 5) : '';
    qiById('qi-shop-form-close').value = qi_shop.close_time ? String(qi_shop.close_time).slice(0, 5) : '';
    qiById('qi-shop-form-cost').value = qi_shop.avg_cost === null ? '' : qi_shop.avg_cost;
    qiById('qi-shop-form-rating').value = qi_shop.rating === null ? '' : qi_shop.rating;
    qiById('qi-shop-form-tags').value = qi_shop.tags || '';
    qiById('qi-shop-form-stay').value = qi_shop.stay_minutes === null ? '' : qi_shop.stay_minutes;
    qiById('qi-shop-form-status').value = String(qi_shop.status);
    qiShowError('');
    qiAdminModalOpen('qi-shop-modal');
  }

  function qiCollectForm() {
    var qi_name = String(qiValue('qi-shop-form-name')).trim();
    var qi_category_id = Number(qiValue('qi-shop-form-category'));
    var qi_x = Number(qiValue('qi-shop-form-x'));
    var qi_y = Number(qiValue('qi-shop-form-y'));
    var qi_cost = Number(qiValue('qi-shop-form-cost'));
    var qi_rating = Number(qiValue('qi-shop-form-rating'));
    var qi_stay = Number(qiValue('qi-shop-form-stay'));
    var qi_open = String(qiValue('qi-shop-form-open')).trim();
    var qi_close = String(qiValue('qi-shop-form-close')).trim();
    var qi_time_re = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!qi_category_id) return { error: '请选择所属品类' };
    if (!qi_name) return { error: '店铺名称不能为空' };
    if (!Number.isFinite(qi_x) || qi_x < 0 || qi_x > 1000) return { error: '横坐标需在 0 ~ 1000 之间' };
    if (!Number.isFinite(qi_y) || qi_y < 0 || qi_y > 1000) return { error: '纵坐标需在 0 ~ 1000 之间' };
    if (!Number.isFinite(qi_cost) || qi_cost < 0) return { error: '人均消费不能小于 0' };
    if (!Number.isFinite(qi_rating) || qi_rating < 0 || qi_rating > 5) return { error: '评分需在 0 ~ 5 之间' };
    if (!Number.isFinite(qi_stay) || qi_stay < 1 || qi_stay > 600) return { error: '建议停留时间需在 1 ~ 600 分钟之间' };
    if (qi_open && !qi_time_re.test(qi_open)) return { error: '营业开始时间格式应为 HH:mm' };
    if (qi_close && !qi_time_re.test(qi_close)) return { error: '营业结束时间格式应为 HH:mm' };

    return {
      data: {
        category_id: qi_category_id,
        name: qi_name,
        summary: String(qiValue('qi-shop-form-summary')).trim(),
        cover: String(qiValue('qi-shop-form-cover')).trim(),
        content: String(qiValue('qi-shop-form-content')).trim(),
        address: String(qiValue('qi-shop-form-address')).trim(),
        x: qi_x,
        y: qi_y,
        open_time: qi_open,
        close_time: qi_close,
        avg_cost: qi_cost,
        rating: qi_rating,
        tags: String(qiValue('qi-shop-form-tags')).trim(),
        stay_minutes: qi_stay,
        status: Number(qiValue('qi-shop-form-status'))
      }
    };
  }

  function qiSubmitForm(qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_result = qiCollectForm();
    if (qi_result.error) {
      qiShowError(qi_result.error);
      return;
    }

    var qi_id = qiValue('qi-shop-id');
    var qi_is_edit = !!qi_id;
    var qi_path = qi_is_edit ? '/shops/' + encodeURIComponent(qi_id) : '/shops';

    qiSetSubmitting(true);
    qiAdminApi(qi_path, {
      method: qi_is_edit ? 'PUT' : 'POST',
      body: JSON.stringify(qi_result.data)
    }).then(function (qi_res) {
      qiSetSubmitting(false);
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0) {
        qiAdminToast(qi_body.msg || '保存成功', 'success');
        qiAdminModalClose('qi-shop-modal');
        if (!qi_is_edit) qi_state.page = 1;
        qiLoadList();
      } else {
        qiShowError(qi_body.msg || '保存失败');
      }
    });
  }

  function qiDeleteShop(qi_id) {
    var qi_shop = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_shop = qi_list[qi_i];
        break;
      }
    }
    var qi_name = qi_shop ? qi_shop.name : '该店铺';
    if (!window.confirm('确定要删除店铺「' + qi_name + '」吗？删除后不可恢复。')) return;

    qiAdminApi('/shops/' + encodeURIComponent(qi_id), { method: 'DELETE' }).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0) {
        qiAdminToast(qi_body.msg || '删除成功', 'success');
        if (qi_list.length === 1 && qi_state.page > 1) qi_state.page -= 1;
        qiLoadList();
      } else {
        qiAdminToast(qi_body.msg || '删除失败', 'error');
      }
    });
  }

  /* ==================== 事件绑定与初始化 ==================== */
  function qiBindEvents() {
    var qi_search_form = qiById('qi-shop-search');
    if (qi_search_form) {
      qi_search_form.addEventListener('submit', function (qi_event) {
        qi_event.preventDefault();
        qi_state.kw = String(qi_kw_el ? qi_kw_el.value : '').trim();
        qi_state.categoryId = String(qi_category_el ? qi_category_el.value : '');
        qi_state.page = 1;
        qiLoadList();
      });
    }

    var qi_reset_btn = qiById('qi-shop-reset');
    if (qi_reset_btn) {
      qi_reset_btn.onclick = function () {
        if (qi_kw_el) qi_kw_el.value = '';
        if (qi_category_el) qi_category_el.value = '';
        qi_state.kw = '';
        qi_state.categoryId = '';
        qi_state.page = 1;
        qiLoadList();
      };
    }

    var qi_add_btn = qiById('qi-shop-add');
    if (qi_add_btn) qi_add_btn.onclick = qiOpenAdd;

    if (qi_form) qi_form.addEventListener('submit', qiSubmitForm);

    if (qi_tbody) {
      qi_tbody.addEventListener('click', function (qi_event) {
        var qi_btn = qi_event.target.closest ? qi_event.target.closest('button[data-act]') : null;
        if (!qi_btn) return;
        var qi_id = qi_btn.getAttribute('data-id');
        var qi_act = qi_btn.getAttribute('data-act');
        if (qi_act === 'edit') qiOpenEdit(qi_id);
        if (qi_act === 'del') qiDeleteShop(qi_id);
      });
    }
  }

  function qiInit() {
    if (!qiAdminRenderLayout('shop', '店铺管理')) return;

    qi_tbody = qiById('qi-shop-tbody');
    qi_empty = qiById('qi-shop-empty');
    qi_paging = qiById('qi-shop-paging');
    qi_kw_el = qiById('qi-shop-kw');
    qi_category_el = qiById('qi-shop-category');
    qi_form = qiById('qi-shop-form');
    qi_form_category = qiById('qi-shop-form-category');
    qi_form_error = qiById('qi-shop-form-error');
    qi_submit_el = qiById('qi-shop-submit');
    qi_modal_title = qiById('qi-shop-modal-title');

    qiBindEvents();
    qiLoadCategories();
    qiLoadList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
