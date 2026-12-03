/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台登录页脚本，负责表单校验、登录请求、保存管理员登录态并跳转仪表盘
*/

(function () {
  'use strict';

  var qi_form = document.getElementById('qi-admin-login-form');
  var qi_username_el = document.getElementById('qi-admin-username');
  var qi_password_el = document.getElementById('qi-admin-password');
  var qi_error_el = document.getElementById('qi-admin-login-error');
  var qi_submit_el = document.getElementById('qi-admin-login-submit');

  if (!qi_form) return;

  function qiShowError(qi_msg) {
    if (!qi_error_el) return;
    qi_error_el.textContent = qi_msg || '';
    qi_error_el.classList.toggle('qi-hidden', !qi_msg);
  }

  function qiSetLoading(qi_loading) {
    if (!qi_submit_el) return;
    qi_submit_el.disabled = !!qi_loading;
    qi_submit_el.textContent = qi_loading ? '登录中…' : '登 录';
  }

  qi_form.addEventListener('submit', function (qi_event) {
    qi_event.preventDefault();
    qiShowError('');

    var qi_username = String(qi_username_el ? qi_username_el.value : '').trim();
    var qi_password = String(qi_password_el ? qi_password_el.value : '');

    if (!qi_username) {
      qiShowError('请输入管理员账号');
      if (qi_username_el) qi_username_el.focus();
      return;
    }
    if (!qi_password) {
      qiShowError('请输入登录密码');
      if (qi_password_el) qi_password_el.focus();
      return;
    }

    qiSetLoading(true);
    qiAdminApi('/login', {
      method: 'POST',
      body: JSON.stringify({ username: qi_username, password: qi_password })
    }).then(function (qi_res) {
      qiSetLoading(false);
      var qi_body = qi_res.body || {};
      if (qi_res.status === 200 && qi_body.code === 0 && qi_body.data && qi_body.data.token) {
        qiAdminSetAuth(qi_body.data.token, qi_body.data.user);
        qiAdminToast(qi_body.msg || '登录成功', 'success');
        setTimeout(function () {
          location.href = 'dashboard.html';
        }, 300);
        return;
      }
      qiShowError(qi_body.msg || '登录失败，请检查账号与密码');
    });
  });
})();
