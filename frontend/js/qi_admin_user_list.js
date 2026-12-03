/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台用户管理脚本，负责用户列表渲染、搜索分页以及编辑角色/状态/邮箱与删除用户
*/

(function () {
  'use strict';

  var qi_state = { page: 1, size: 10, total: 0, kw: '' };
  var qi_list = [];

  var qi_tbody = null;
  var qi_empty = null;
  var qi_paging = null;
  var qi_kw_el = null;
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

  function qiAvatarText(qi_user) {
    var qi_name = String(qi_user.username || 'U');
    return qiAdminEsc(qi_name.charAt(0).toUpperCase());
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
      var qi_user = qi_list[qi_i];
      qi_html += '<tr>' +
        '<td class="qi-admin-cell-id">' + qiAdminEsc(qi_user.id) + '</td>' +
        '<td><span class="qi-admin-avatar">' + qiAvatarText(qi_user) + '</span>' +
        '<span class="qi-admin-cell-name">' + qiAdminEsc(qi_user.username) + '</span></td>' +
        '<td>' + qiAdminEsc(qi_user.email || '-') + '</td>' +
        '<td>' + qiAdminRoleBadge(qi_user.role) + '</td>' +
        '<td>' + qiAdminStatusBadge(qi_user.status, '正常', '禁用') + '</td>' +
        '<td class="qi-admin-cell-time">' + qiAdminDate(qi_user.created_at) + '</td>' +
        '<td class="qi-admin-actions">' +
        '<button type="button" class="qi-admin-act" data-act="edit" data-id="' + qi_user.id + '">编辑</button>' +
        '<button type="button" class="qi-admin-act qi-admin-act-danger" data-act="del" data-id="' +
        qi_user.id + '">删除</button>' +
        '</td>' +
        '</tr>';
    }
    qi_tbody.innerHTML = qi_html;
  }

  function qiLoadList() {
    var qi_query = '?page=' + qi_state.page + '&size=' + qi_state.size;
    if (qi_state.kw) qi_query += '&kw=' + encodeURIComponent(qi_state.kw);

    qiAdminApi('/users' + qi_query).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '用户列表加载失败', 'error');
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

  function qiOpenEdit(qi_id) {
    var qi_user = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_user = qi_list[qi_i];
        break;
      }
    }
    if (!qi_user) return;

    qi_form.reset();
    qiById('qi-user-id').value = qi_user.id;
    if (qi_modal_title) qi_modal_title.textContent = '编辑用户 · ' + qi_user.username;
    qiById('qi-user-form-email').value = qi_user.email || '';
    qiById('qi-user-form-role').value = qi_user.role === 'admin' ? 'admin' : 'user';
    qiById('qi-user-form-status').value = String(qi_user.status);
    qiShowError('');
    qiAdminModalOpen('qi-user-modal');
  }

  function qiSubmitForm(qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_id = qiValue('qi-user-id');
    if (!qi_id) {
      qiShowError('用户信息异常，请刷新后重试');
      return;
    }

    var qi_email = String(qiValue('qi-user-form-email')).trim();
    if (qi_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(qi_email)) {
      qiShowError('邮箱格式不正确');
      return;
    }

    var qi_payload = {
      email: qi_email,
      role: qiValue('qi-user-form-role'),
      status: Number(qiValue('qi-user-form-status'))
    };

    qiSetSubmitting(true);
    qiAdminApi('/users/' + encodeURIComponent(qi_id), {
      method: 'PUT',
      body: JSON.stringify(qi_payload)
    }).then(function (qi_res) {
      qiSetSubmitting(false);
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0) {
        qiAdminToast(qi_body.msg || '保存成功', 'success');
        qiAdminModalClose('qi-user-modal');
        qiLoadList();
      } else {
        qiShowError(qi_body.msg || '保存失败');
      }
    });
  }

  function qiDeleteUser(qi_id) {
    var qi_user = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_user = qi_list[qi_i];
        break;
      }
    }
    var qi_name = qi_user ? qi_user.username : '该用户';
    if (!window.confirm('确定要删除用户「' + qi_name + '」吗？删除后不可恢复。')) return;

    qiAdminApi('/users/' + encodeURIComponent(qi_id), { method: 'DELETE' }).then(function (qi_res) {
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
    var qi_search_form = qiById('qi-user-search');
    if (qi_search_form) {
      qi_search_form.addEventListener('submit', function (qi_event) {
        qi_event.preventDefault();
        qi_state.kw = String(qi_kw_el ? qi_kw_el.value : '').trim();
        qi_state.page = 1;
        qiLoadList();
      });
    }

    var qi_reset_btn = qiById('qi-user-reset');
    if (qi_reset_btn) {
      qi_reset_btn.onclick = function () {
        if (qi_kw_el) qi_kw_el.value = '';
        qi_state.kw = '';
        qi_state.page = 1;
        qiLoadList();
      };
    }

    if (qi_form) qi_form.addEventListener('submit', qiSubmitForm);

    if (qi_tbody) {
      qi_tbody.addEventListener('click', function (qi_event) {
        var qi_btn = qi_event.target.closest ? qi_event.target.closest('button[data-act]') : null;
        if (!qi_btn) return;
        var qi_id = qi_btn.getAttribute('data-id');
        var qi_act = qi_btn.getAttribute('data-act');
        if (qi_act === 'edit') qiOpenEdit(qi_id);
        if (qi_act === 'del') qiDeleteUser(qi_id);
      });
    }
  }

  function qiInit() {
    if (!qiAdminRenderLayout('user', '用户管理')) return;

    qi_tbody = qiById('qi-user-tbody');
    qi_empty = qiById('qi-user-empty');
    qi_paging = qiById('qi-user-paging');
    qi_kw_el = qiById('qi-user-kw');
    qi_form = qiById('qi-user-form');
    qi_form_error = qiById('qi-user-form-error');
    qi_submit_el = qiById('qi-user-submit');
    qi_modal_title = qiById('qi-user-modal-title');

    qiBindEvents();
    qiLoadList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
