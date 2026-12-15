/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻登录页脚本，负责 Canvas 图形验证码、表单校验、登录请求与登录态保存
*/

(function () {
  'use strict';

  var qiCaptchaCode = '';
  var qiCaptchaToken = '';
  var qiSubmitting = false;

  /* ==================== 图形验证码 ==================== */
  function qiDrawCaptcha(qi_code) {
    var canvas = document.getElementById('qi-login-captcha-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var width = canvas.width;
    var height = canvas.height;

    qiCaptchaCode = String(qi_code || '');

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, width, height);

    // 干扰线
    for (var i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.strokeStyle = 'rgba(255, 90, 31, ' + (0.12 + Math.random() * 0.2).toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 干扰点
    for (var k = 0; k < 28; k++) {
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120, 120, 120, 0.35)';
      ctx.fill();
    }

    // 数字
    var colors = ['#e64a12', '#b45309', '#c2410c', '#9a3412'];
    for (var j = 0; j < qiCaptchaCode.length; j++) {
      ctx.save();
      ctx.font = 'bold ' + (22 + Math.floor(Math.random() * 4)) + 'px Arial';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = colors[j % colors.length];
      var x = 14 + j * 26;
      var y = height / 2 + (Math.random() * 8 - 4);
      var rotate = (Math.random() * 0.4 - 0.2);
      ctx.translate(x, y);
      ctx.rotate(rotate);
      ctx.fillText(qiCaptchaCode[j], 0, 0);
      ctx.restore();
    }
  }

  // 从后端获取验证码（服务端生成并保存 token，前端只负责绘制）
  function qiRefreshCaptcha() {
    var input = document.getElementById('qi-login-captcha');
    if (input) input.value = '';
    qiApi('/user/captcha').then(function (res) {
      if (res && res.code === 0 && res.data) {
        qiCaptchaToken = res.data.token;
        qiDrawCaptcha(res.data.code);
      } else {
        console.error('[登录页] 验证码获取失败：', res);
      }
    });
  }

  /* ==================== 校验与提示 ==================== */
  function qiShowError(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.classList.remove('qi-hidden');
    } else {
      el.textContent = '';
      el.classList.add('qi-hidden');
    }
  }

  function qiShowAlert(msg) {
    var el = document.getElementById('qi-login-form-error');
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.classList.remove('qi-hidden');
    } else {
      el.textContent = '';
      el.classList.add('qi-hidden');
    }
  }

  function qiValidate(username, password) {
    var valid = true;
    if (!/^[A-Za-z0-9_]{4,20}$/.test(username)) {
      qiShowError('qi-login-username-error', '用户名需为 4~20 位字母、数字或下划线');
      valid = false;
    } else {
      qiShowError('qi-login-username-error', '');
    }
    if (password.length < 6) {
      qiShowError('qi-login-password-error', '密码长度不能少于 6 位');
      valid = false;
    } else {
      qiShowError('qi-login-password-error', '');
    }
    return valid;
  }

  /* ==================== 登录提交 ==================== */
  function qiSubmitLogin(e) {
    e.preventDefault();
    if (qiSubmitting) return;
    qiShowAlert('');

    var usernameEl = document.getElementById('qi-login-username');
    var passwordEl = document.getElementById('qi-login-password');
    var captchaEl = document.getElementById('qi-login-captcha');
    var username = usernameEl ? usernameEl.value.trim() : '';
    var password = passwordEl ? passwordEl.value : '';
    var captcha = captchaEl ? captchaEl.value.trim() : '';

    if (!qiValidate(username, password)) return;

    if (captcha.length !== 4 || captcha !== qiCaptchaCode) {
      qiShowError('qi-login-captcha-error', '验证码不正确，请重新输入');
      qiRefreshCaptcha();
      return;
    }
    qiShowError('qi-login-captcha-error', '');

    qiSubmitting = true;
    var submitBtn = document.getElementById('qi-login-submit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '登录中…';
    }

    qiApi('/user/login', {
      method: 'POST',
      body: JSON.stringify({
        username: username,
        password: password,
        captchaToken: qiCaptchaToken,
        captchaCode: captcha
      })
    }).then(function (res) {
      qiSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '登 录';
      }

      if (!res || res.code !== 0 || !res.data) {
        qiShowAlert((res && res.msg) || '登录失败，请稍后重试');
        qiRefreshCaptcha();
        return;
      }

      qiSetToken(res.data.token || '');
      qiSetUser(res.data.user || null);
      qiToast('登录成功，欢迎回来', 'success');

      var redirect = qiGetQuery('redirect');
      var target = 'index.html';
      if (redirect) {
        try {
          target = decodeURIComponent(redirect);
        } catch (err) {
          target = redirect;
        }
        if (target.charAt(0) !== '/' && !/^[a-z0-9_-]+\.html/i.test(target)) {
          target = 'index.html';
        }
      }
      setTimeout(function () {
        location.href = target;
      }, 400);
    });
  }

  /* ==================== 初始化 ==================== */
  function qiInit() {
    if (qiGetToken()) {
      qiToast('你已登录，正在返回个人中心', 'info');
      setTimeout(function () {
        location.href = 'profile.html';
      }, 600);
      return;
    }

    qiRefreshCaptcha();

    var canvas = document.getElementById('qi-login-captcha-canvas');
    if (canvas) canvas.onclick = qiRefreshCaptcha;
    var refresh = document.getElementById('qi-login-captcha-refresh');
    if (refresh) refresh.onclick = qiRefreshCaptcha;

    var form = document.getElementById('qi-login-form');
    if (form) form.onsubmit = qiSubmitLogin;

    var usernameEl = document.getElementById('qi-login-username');
    if (usernameEl) {
      usernameEl.onblur = function () {
        var value = usernameEl.value.trim();
        if (value && !/^[A-Za-z0-9_]{4,20}$/.test(value)) {
          qiShowError('qi-login-username-error', '用户名需为 4~20 位字母、数字或下划线');
        } else {
          qiShowError('qi-login-username-error', '');
        }
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
