/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台评论管理脚本，负责评论列表渲染、搜索分页以及审核状态编辑与删除评论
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
      var qi_comment = qi_list[qi_i];
      var qi_content = qi_comment.content || '';
      var qi_username = qi_comment.username || '匿名用户';
      qi_html += '<tr>' +
        '<td class="qi-admin-cell-id">' + qiAdminEsc(qi_comment.id) + '</td>' +
        '<td><span class="qi-admin-avatar">' +
        qiAdminEsc(String(qi_username).charAt(0).toUpperCase()) + '</span>' +
        qiAdminEsc(qi_username) + '</td>' +
        '<td>' + qiAdminEsc(qi_comment.shop_name || '-') + '</td>' +
        '<td class="qi-admin-cell-ellipsis" title="' + qiAdminEsc(qi_content) + '">' +
        qiAdminEsc(qi_content || '-') + '</td>' +
        '<td>' + (Number(qi_comment.rating) || 0).toFixed(1) + '</td>' +
        '<td>' + qiAdminStatusBadge(qi_comment.status, '正常', '隐藏') + '</td>' +
        '<td class="qi-admin-cell-time">' + qiAdminDate(qi_comment.created_at) + '</td>' +
        '<td class="qi-admin-actions">' +
        '<button type="button" class="qi-admin-act" data-act="edit" data-id="' +
        qi_comment.id + '">编辑</button>' +
        '<button type="button" class="qi-admin-act qi-admin-act-danger" data-act="del" data-id="' +
        qi_comment.id + '">删除</button>' +
        '</td>' +
        '</tr>';
    }
    qi_tbody.innerHTML = qi_html;
  }

  function qiLoadList() {
    var qi_query = '?page=' + qi_state.page + '&size=' + qi_state.size;
    if (qi_state.kw) qi_query += '&kw=' + encodeURIComponent(qi_state.kw);

    qiAdminApi('/comments' + qi_query).then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '评论列表加载失败', 'error');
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
    var qi_comment = null;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      if (Number(qi_list[qi_i].id) === Number(qi_id)) {
        qi_comment = qi_list[qi_i];
        break;
      }
    }
    if (!qi_comment) return;

    qi_form.reset();
    qiById('qi-comment-id').value = qi_comment.id;
    if (qi_modal_title) qi_modal_title.textContent = '审核评论 · #' + qi_comment.id;
    qiById('qi-comment-content').textContent = qi_comment.content || '（无内容）';
    qiById('qi-comment-form-status').value = String(qi_comment.status);
    qiShowError('');
    qiAdminModalOpen('qi-comment-modal');
  }

  function qiSubmitForm(qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_id = qiValue('qi-comment-id');
    if (!qi_id) {
      qiShowError('评论信息异常，请刷新后重试');
      return;
    }

    qiSetSubmitting(true);
    qiAdminApi('/comments/' + encodeURIComponent(qi_id), {
      method: 'PUT',
      body: JSON.stringify({ status: Number(qiValue('qi-comment-form-status')) })
    }).then(function (qi_res) {
      qiSetSubmitting(false);
      var qi_body = qi_res.body || {};
      if (qi_body.code === 0) {
        qiAdminToast(qi_body.msg || '保存成功', 'success');
        qiAdminModalClose('qi-comment-modal');
        qiLoadList();
      } else {
        qiShowError(qi_body.msg || '保存失败');
      }
    });
  }

  function qiDeleteComment(qi_id) {
    if (!window.confirm('确定要删除这条评论吗？删除后不可恢复。')) return;

    qiAdminApi('/comments/' + encodeURIComponent(qi_id), { method: 'DELETE' }).then(function (qi_res) {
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
    var qi_search_form = qiById('qi-comment-search');
    if (qi_search_form) {
      qi_search_form.addEventListener('submit', function (qi_event) {
        qi_event.preventDefault();
        qi_state.kw = String(qi_kw_el ? qi_kw_el.value : '').trim();
        qi_state.page = 1;
        qiLoadList();
      });
    }

    var qi_reset_btn = qiById('qi-comment-reset');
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
        if (qi_act === 'del') qiDeleteComment(qi_id);
      });
    }
  }

  function qiInit() {
    if (!qiAdminRenderLayout('comment', '评论管理')) return;

    qi_tbody = qiById('qi-comment-tbody');
    qi_empty = qiById('qi-comment-empty');
    qi_paging = qiById('qi-comment-paging');
    qi_kw_el = qiById('qi-comment-kw');
    qi_form = qiById('qi-comment-form');
    qi_form_error = qiById('qi-comment-form-error');
    qi_submit_el = qiById('qi-comment-submit');
    qi_modal_title = qiById('qi-comment-modal-title');

    qiBindEvents();
    qiLoadList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
