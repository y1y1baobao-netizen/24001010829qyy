/*
 * 姓名：齐英伊 | 学号：24001010829
 * 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash
 */

(function () {
  'use strict';

  var qi_form = document.getElementById('qi_db_form');
  var qi_user_input = document.getElementById('qi_db_user');
  var qi_password_input = document.getElementById('qi_db_password');
  var qi_submit_btn = document.getElementById('qi_db_submit');
  var qi_result_box = document.getElementById('qi_db_result');
  var qi_result_title = qi_result_box.querySelector('.qi_result_title');
  var qi_result_msg = qi_result_box.querySelector('.qi_result_msg');
  var qi_result_detail = qi_result_box.querySelector('.qi_result_detail');

  // 展示连接结果（type：ok / error）
  function qi_show_result(qi_type, qi_title, qi_msg, qi_details) {
    qi_result_box.hidden = false;
    qi_result_box.classList.remove('qi_result--ok', 'qi_result--error');
    qi_result_box.classList.add(qi_type === 'ok' ? 'qi_result--ok' : 'qi_result--error');
    qi_result_title.textContent = qi_title;
    qi_result_msg.textContent = qi_msg;
    qi_result_detail.innerHTML = '';

    if (qi_details && qi_details.length) {
      for (var qi_i = 0; qi_i < qi_details.length; qi_i++) {
        var qi_li = document.createElement('li');
        var qi_label = document.createElement('span');
        qi_label.textContent = qi_details[qi_i].label + '：';
        qi_li.appendChild(qi_label);
        qi_li.appendChild(document.createTextNode(qi_details[qi_i].value));
        qi_result_detail.appendChild(qi_li);
      }
    }
  }

  // 提交连接请求
  qi_form.addEventListener('submit', function (qi_event) {
    qi_event.preventDefault();

    var qi_user = qi_user_input.value.trim();
    var qi_password = qi_password_input.value;

    if (!qi_user || !qi_password) {
      qi_show_result('error', '连接失败', '请输入用户名和密码');
      return;
    }

    qi_submit_btn.disabled = true;
    qi_submit_btn.textContent = '连接中...';
    qi_result_box.hidden = true;

    fetch('/api/db/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: qi_user, password: qi_password })
    })
      .then(function (qi_response) {
        return qi_response.json();
      })
      .then(function (qi_data) {
        console.log('数据库连接响应：', qi_data);

        if (qi_data.code === 0) {
          qi_show_result('ok', qi_data.msg, '已成功连接 MySQL 服务', [
            { label: '主机', value: qi_data.data.host },
            { label: '用户名', value: qi_data.data.user },
            { label: 'MySQL 版本', value: qi_data.data.version },
            { label: '连接耗时', value: qi_data.data.cost + ' ms' }
          ]);
        } else {
          qi_show_result('error', '连接失败', qi_data.msg);
        }
      })
      .catch(function (qi_error) {
        console.error('数据库连接请求失败：', qi_error);
        qi_show_result('error', '连接失败', '请求服务器失败，请确认后端服务已启动');
      })
      .finally(function () {
        qi_submit_btn.disabled = false;
        qi_submit_btn.textContent = '连接数据库';
      });
  });
})();
