/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台分类管理脚本，负责品类列表渲染、分页以及新增/编辑/删除品类
*/

(function () {
  'use strict';

  var qi_state = { page: 1, size: 10, total: 0 };
  var qi_list = [];

  var qi_tbody = null;
  var qi_empty = null;
  var qi_paging = null;
  var qi_count_el = null;
  var qi_form = null;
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
      var qi_category = qi_list[qi_i];
      qi_html += '<tr>' +
        '<td class="qi-admin-cell-id">' + qiAdminEsc(qi_category.id) + '</td>' +
        '<td class="qi-admin-cell-name">' + qiAdminEsc(qi_category.name) + '</td>' +
        '<td>' + (Number(qi_category.sort) || 0) + '</td>' +
        '<td>' + (Number(qi_category.shopCount) || 0) + '</td>' +
        '<td>' + qiAdminStatusBadge(qi_category.status, '显示', '隐藏') + '</td>' +
        '<td class="qi-admin-actions">' +
        '<button type="button" class="qi-admin-act" data-act="edit" data-id="' +
        qi_category.id + '">编辑</button>' +
        '<button type="button" class="qi-admin-act qi-admin-act-danger" data-act="del" data-id="' +
        qi_category.id + '">删除</button>' +
        '</td>' +
        '</tr>';
    }
    qi_tbody.innerHTML = qi_html;
  }

  function qiLoadList() {
    qiAdminApi('/categories?page=' + qi_state.page + '&size=' + qi_state.size).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '品类列表加载失败', 'error');
        return;
      }
      var qi_data = qi_body.data || {};
      qi_list = qi_data.list || [];
      qi_state.total = Number(qi_data.total) || 0;
      qi_state.page = Number(qi_data.page) || qi_state.page;
      if (qi_count_el) qi_count_el.textContent = '共 ' + qi_state.total + ' 个品类';
      qiRenderRows();
      qiAdminRenderPaging(qi_paging, qi_state.total, qi_state.page, qi_state.size, function (qi_page) {
        qi_state.page = qi_page;
        qiLoadList();
      });
    });
  }

  function qiOpenAdd() {
    if (!qi_form) return;
    qi_form.reset();
    qiById('qi-category-id').value = '';
    if (qi_modal_title) qi_modal_title.textContent = '新增品类';
    qiById('qi-category-form-sort').value = '0';
    qiById('qi-category-form-status').value = '1';
    qiShowError('');
    qiAdminModalOpen('qi-category-modal');
  }

  function qiOpenEdit(qi_id) {
    var qi_category = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_category = qi_list[qi_i];
        break;
      }
    }
    if (!qi_category) return;

    qi_form.reset();
    qiById('qi-category-id').value = qi_category.id;
    if (qi_modal_title) qi_modal_title.textContent = '编辑品类';
    qiById('qi-category-form-name').value = qi_category.name || '';
    qiById('qi-category-form-sort').value = Number(qi_category.sort) || 0;
    qiById('qi-category-form-status').value = String(qi_category.status);
    qiShowError('');
    qiAdminModalOpen('qi-category-modal');
  }

  function qiSubmitForm(qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_name = String(qiValue('qi-category-form-name')).trim();
    var qi_sort = Number(qiValue('qi-category-form-sort'));
    if (!qi_name) {
      qiShowError('品类名称不能为空');
      return;
    }
    if (qi_name.length > 50) {
      qiShowError('品类名称不能超过 50 个字符');
      return;
    }
    if (!Number.isFinite(qi_sort)) {
      qiShowError('排序值不合法');
      return;
    }

    var qi_id = qiValue('qi-category-id');
    var qi_is_edit = !!qi_id;
    var qi_path = qi_is_edit ? '/categories/' + encodeURIComponent(qi_id) : '/categories';
    var qi_payload = {
      name: qi_name,
      sort: qi_sort,
      status: Number(qiValue('qi-category-form-status'))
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
        qiAdminModalClose('qi-category-modal');
        if (!qi_is_edit) qi_state.page = 1;
        qiLoadList();
      } else {
        qiShowError(qi_body.msg || '保存失败');
      }
    });
  }

  function qiDeleteCategory(qi_id) {
    var qi_category = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_category = qi_list[qi_i];
        break;
      }
    }
    var qi_name = qi_category ? qi_category.name : '该品类';
    if (!window.confirm('确定要删除品类「' + qi_name + '」吗？删除后不可恢复。')) return;

    qiAdminApi('/categories/' + encodeURIComponent(qi_id), { method: 'DELETE' }).then(function (qi_res) {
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

  function qiBindEvents() {
    var qi_add_btn = qiById('qi-category-add');
    if (qi_add_btn) qi_add_btn.onclick = qiOpenAdd;

    if (qi_form) qi_form.addEventListener('submit', qiSubmitForm);

    if (qi_tbody) {
      qi_tbody.addEventListener('click', function (qi_event) {
        var qi_btn = qi_event.target.closest ? qi_event.target.closest('button[data-act]') : null;
        if (!qi_btn) return;
        var qi_id = qi_btn.getAttribute('data-id');
        var qi_act = qi_btn.getAttribute('data-act');
        if (qi_act === 'edit') qiOpenEdit(qi_id);
        if (qi_act === 'del') qiDeleteCategory(qi_id);
      });
    }
  }

  function qiInit() {
    if (!qiAdminRenderLayout('category', '分类管理')) return;

    qi_tbody = qiById('qi-category-tbody');
    qi_empty = qiById('qi-category-empty');
    qi_paging = qiById('qi-category-paging');
    qi_count_el = qiById('qi-category-count');
    qi_form = qiById('qi-category-form');
    qi_form_error = qiById('qi-category-form-error');
    qi_submit_el = qiById('qi-category-submit');
    qi_modal_title = qiById('qi-category-modal-title');

    qiBindEvents();
    qiLoadList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
