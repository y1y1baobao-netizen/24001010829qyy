/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台菜品管理脚本，负责店铺下拉、菜品列表渲染、搜索分页以及新增/编辑/删除菜品
*/

(function () {
  'use strict';

  var qi_state = { page: 1, size: 10, total: 0, kw: '' };
  var qi_list = [];
  var qi_shops = [];

  var qi_tbody = null;
  var qi_empty = null;
  var qi_paging = null;
  var qi_kw_el = null;
  var qi_form = null;
  var qi_form_shop = null;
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

  /* ==================== 店铺下拉 ==================== */
  function qiLoadShops() {
    return qiAdminApi('/shops?page=1&size=100').then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '店铺列表加载失败', 'error');
        return;
      }
      qi_shops = (qi_body.data && qi_body.data.list) || [];
      var qi_options = '<option value="">请选择店铺</option>';
      for (var qi_i = 0; qi_i < qi_shops.length; qi_i++) {
        qi_options += '<option value="' + qi_shops[qi_i].id + '">' +
          qiAdminEsc(qi_shops[qi_i].name) + '</option>';
      }
      if (qi_form_shop) qi_form_shop.innerHTML = qi_options;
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
      var qi_dish = qi_list[qi_i];
      var qi_desc = qi_dish.description || '';
      qi_html += '<tr>' +
        '<td class="qi-admin-cell-id">' + qiAdminEsc(qi_dish.id) + '</td>' +
        '<td><img class="qi-admin-thumb" src="' + qiAdminEsc(qiAdminImg(qi_dish.image)) +
        '" alt="" onerror="this.onerror=null;this.src=\'../images/placeholder.jpg\'" /></td>' +
        '<td>' +
        '<div class="qi-admin-cell-name">' + qiAdminEsc(qi_dish.name) + '</div>' +
        '<div class="qi-admin-cell-ellipsis" title="' + qiAdminEsc(qi_desc) + '">' +
        qiAdminEsc(qi_desc || '暂无描述') + '</div>' +
        '</td>' +
        '<td>' + qiAdminEsc(qi_dish.shop_name || '-') + '</td>' +
        '<td>¥' + (Number(qi_dish.price) || 0).toFixed(2) + '</td>' +
        '<td>' + (Number(qi_dish.is_recommend) === 1
          ? '<span class="qi-admin-badge qi-admin-badge-warn">推荐</span>'
          : '<span class="qi-admin-badge qi-admin-badge-off">普通</span>') + '</td>' +
        '<td>' + qiAdminStatusBadge(qi_dish.status, '在售', '下架') + '</td>' +
        '<td class="qi-admin-actions">' +
        '<button type="button" class="qi-admin-act" data-act="edit" data-id="' + qi_dish.id + '">编辑</button>' +
        '<button type="button" class="qi-admin-act qi-admin-act-danger" data-act="del" data-id="' +
        qi_dish.id + '">删除</button>' +
        '</td>' +
        '</tr>';
    }
    qi_tbody.innerHTML = qi_html;
  }

  function qiLoadList() {
    var qi_query = '?page=' + qi_state.page + '&size=' + qi_state.size;
    if (qi_state.kw) qi_query += '&kw=' + encodeURIComponent(qi_state.kw);

    qiAdminApi('/dishes' + qi_query).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '菜品列表加载失败', 'error');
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
    qiById('qi-dish-id').value = '';
    if (qi_modal_title) qi_modal_title.textContent = '新增菜品';
    if (qi_form_shop) qi_form_shop.value = qi_shops.length ? String(qi_shops[0].id) : '';
    qiById('qi-dish-form-price').value = '0';
    qiById('qi-dish-form-recommend').value = '0';
    qiById('qi-dish-form-status').value = '1';
    qiShowError('');
    qiAdminModalOpen('qi-dish-modal');
  }

  function qiOpenEdit(qi_id) {
    var qi_dish = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_dish = qi_list[qi_i];
        break;
      }
    }
    if (!qi_dish) return;

    qi_form.reset();
    qiById('qi-dish-id').value = qi_dish.id;
    if (qi_modal_title) qi_modal_title.textContent = '编辑菜品';
    if (qi_form_shop) qi_form_shop.value = String(qi_dish.shop_id);
    qiById('qi-dish-form-name').value = qi_dish.name || '';
    qiById('qi-dish-form-price').value = qi_dish.price === null ? '' : qi_dish.price;
    qiById('qi-dish-form-image').value = qi_dish.image || '';
    qiById('qi-dish-form-desc').value = qi_dish.description || '';
    qiById('qi-dish-form-recommend').value = String(qi_dish.is_recommend);
    qiById('qi-dish-form-status').value = String(qi_dish.status);
    qiShowError('');
    qiAdminModalOpen('qi-dish-modal');
  }

  function qiSubmitForm(qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_shop_id = Number(qiValue('qi-dish-form-shop'));
    var qi_name = String(qiValue('qi-dish-form-name')).trim();
    var qi_price = Number(qiValue('qi-dish-form-price'));

    if (!qi_shop_id) {
      qiShowError('请选择所属店铺');
      return;
    }
    if (!qi_name) {
      qiShowError('菜品名称不能为空');
      return;
    }
    if (!Number.isFinite(qi_price) || qi_price < 0) {
      qiShowError('价格不能小于 0');
      return;
    }

    var qi_id = qiValue('qi-dish-id');
    var qi_is_edit = !!qi_id;
    var qi_path = qi_is_edit ? '/dishes/' + encodeURIComponent(qi_id) : '/dishes';
    var qi_payload = {
      shop_id: qi_shop_id,
      name: qi_name,
      price: qi_price,
      image: String(qiValue('qi-dish-form-image')).trim(),
      description: String(qiValue('qi-dish-form-desc')).trim(),
      is_recommend: Number(qiValue('qi-dish-form-recommend')),
      status: Number(qiValue('qi-dish-form-status'))
    };

    qiSetSubmitting(true);
    qiAdminApi(qi_path, {
      method: qi_is_edit ? 'PUT' : 'POST',
      body: JSON.stringify(qi_payload)
    }).then(function (qi_res) {
      qiSetSubmitting(false);
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0) {
        qiAdminToast(qi_body.msg || '保存成功', 'success');
        qiAdminModalClose('qi-dish-modal');
        if (!qi_is_edit) qi_state.page = 1;
        qiLoadList();
      } else {
        qiShowError(qi_body.msg || '保存失败');
      }
    });
  }

  function qiDeleteDish(qi_id) {
    var qi_dish = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_dish = qi_list[qi_i];
        break;
      }
    }
    var qi_name = qi_dish ? qi_dish.name : '该菜品';
    if (!window.confirm('确定要删除菜品「' + qi_name + '」吗？删除后不可恢复。')) return;

    qiAdminApi('/dishes/' + encodeURIComponent(qi_id), { method: 'DELETE' }).then(function (qi_res) {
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
    var qi_search_form = qiById('qi-dish-search');
    if (qi_search_form) {
      qi_search_form.addEventListener('submit', function (qi_event) {
        qi_event.preventDefault();
        qi_state.kw = String(qi_kw_el ? qi_kw_el.value : '').trim();
        qi_state.page = 1;
        qiLoadList();
      });
    }

    var qi_reset_btn = qiById('qi-dish-reset');
    if (qi_reset_btn) {
      qi_reset_btn.onclick = function () {
        if (qi_kw_el) qi_kw_el.value = '';
        qi_state.kw = '';
        qi_state.page = 1;
        qiLoadList();
      };
    }

    var qi_add_btn = qiById('qi-dish-add');
    if (qi_add_btn) qi_add_btn.onclick = qiOpenAdd;

    if (qi_form) qi_form.addEventListener('submit', qiSubmitForm);

    if (qi_tbody) {
      qi_tbody.addEventListener('click', function (qi_event) {
        var qi_btn = qi_event.target.closest ? qi_event.target.closest('button[data-act]') : null;
        if (!qi_btn) return;
        var qi_id = qi_btn.getAttribute('data-id');
        var qi_act = qi_btn.getAttribute('data-act');
        if (qi_act === 'edit') qiOpenEdit(qi_id);
        if (qi_act === 'del') qiDeleteDish(qi_id);
      });
    }
  }

  function qiInit() {
    if (!qiAdminRenderLayout('dish', '菜品管理')) return;

    qi_tbody = qiById('qi-dish-tbody');
    qi_empty = qiById('qi-dish-empty');
    qi_paging = qiById('qi-dish-paging');
    qi_kw_el = qiById('qi-dish-kw');
    qi_form = qiById('qi-dish-form');
    qi_form_shop = qiById('qi-dish-form-shop');
    qi_form_error = qiById('qi-dish-form-error');
    qi_submit_el = qiById('qi-dish-submit');
    qi_modal_title = qiById('qi-dish-modal-title');

    qiBindEvents();
    qiLoadShops();
    qiLoadList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
