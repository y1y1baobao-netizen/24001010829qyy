/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻注册页脚本，负责图形验证码、注册表单校验与注册请求
*/

(function () {
  'use strict';

  var qiCaptchaCode = '';
  var qiCaptchaToken = '';
  var qiSubmitting = false;

  function qiDrawCaptcha(qi_code) {
    var canvas = document.getElementById('qi-register-captcha-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var width = canvas.width;
    var height = canvas.height;

    qiCaptchaCode = String(qi_code || '');
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, width, height);

    for (var i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.strokeStyle = 'rgba(255, 90, 31, ' + (0.12 + Math.random() * 0.2).toFixed(2) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (var k = 0; k < 28; k++) {
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120, 120, 120, 0.35)';
      ctx.fill();
    }

    var colors = ['#e64a12', '#b45309', '#c2410c', '#9a3412'];
    for (var j = 0; j < qiCaptchaCode.length; j++) {
      ctx.save();
      ctx.font = 'bold ' + (22 + Math.floor(Math.random() * 4)) + 'px Arial';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = colors[j % colors.length];
      ctx.translate(14 + j * 26, height / 2 + (Math.random() * 8 - 4));
      ctx.rotate(Math.random() * 0.4 - 0.2);
      ctx.fillText(qiCaptchaCode[j], 0, 0);
      ctx.restore();
    }
  }

  // 验证码由后端生成，前端只负责绘制，token 随注册请求一并提交校验
  function qiRefreshCaptcha() {
    var input = document.getElementById('qi-register-captcha');
    if (input) input.value = '';
    qiApi('/user/captcha').then(function (res) {
      if (res && res.code === 0 && res.data) {
        qiCaptchaToken = res.data.token;
        qiDrawCaptcha(res.data.code);
      } else {
        console.error('[注册页] 验证码获取失败：', res);
      }
    });
  }

  function qiShowError(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('qi-hidden', !msg);
  }

  function qiShowAlert(msg) {
    var el = document.getElementById('qi-register-form-error');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('qi-hidden', !msg);
  }

  function qiValidate(data) {
    var valid = true;
    if (!/^[A-Za-z0-9_]{4,20}$/.test(data.username)) {
      qiShowError('qi-register-username-error', '用户名需为 4~20 位字母、数字或下划线');
      valid = false;
    } else {
      qiShowError('qi-register-username-error', '');
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      qiShowError('qi-register-email-error', '邮箱格式不正确');
      valid = false;
    } else {
      qiShowError('qi-register-email-error', '');
    }

    if (data.password.length < 6) {
      qiShowError('qi-register-password-error', '密码长度不能少于 6 位');
      valid = false;
    } else {
      qiShowError('qi-register-password-error', '');
    }

    if (data.password2 !== data.password) {
      qiShowError('qi-register-password2-error', '两次输入的密码不一致');
      valid = false;
    } else {
      qiShowError('qi-register-password2-error', '');
    }
    return valid;
  }

  function qiSubmitRegister(e) {
    e.preventDefault();
    if (qiSubmitting) return;
    qiShowAlert('');

    var usernameEl = document.getElementById('qi-register-username');
    var emailEl = document.getElementById('qi-register-email');
    var passwordEl = document.getElementById('qi-register-password');
    var password2El = document.getElementById('qi-register-password2');
    var captchaEl = document.getElementById('qi-register-captcha');

    var data = {
      username: usernameEl ? usernameEl.value.trim() : '',
      email: emailEl ? emailEl.value.trim() : '',
      password: passwordEl ? passwordEl.value : '',
      password2: password2El ? password2El.value : ''
    };
    var captcha = captchaEl ? captchaEl.value.trim() : '';

    if (!qiValidate(data)) return;

    if (captcha.length !== 4 || captcha !== qiCaptchaCode) {
      qiShowError('qi-register-captcha-error', '验证码不正确，请重新输入');
      qiRefreshCaptcha();
      return;
    }
    qiShowError('qi-register-captcha-error', '');

    qiSubmitting = true;
    var submitBtn = document.getElementById('qi-register-submit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '注册中…';
    }

    qiApi('/user/register', {
      method: 'POST',
      body: JSON.stringify({
        username: data.username,
        email: data.email,
        password: data.password,
        captchaToken: qiCaptchaToken,
        captchaCode: captcha
      })
    }).then(function (res) {
      qiSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '注 册';
      }

      if (!res || res.code !== 0 || !res.data) {
        qiShowAlert((res && res.msg) || '注册失败，请稍后重试');
        qiRefreshCaptcha();
        return;
      }

      qiSetToken(res.data.token || '');
      qiSetUser(res.data.user || null);
      qiToast('注册成功，正在进入个人中心', 'success');
      setTimeout(function () {
        location.href = 'profile.html';
      }, 500);
    });
  }

  function qiInit() {
    if (qiGetToken()) {
      qiToast('你已登录，正在返回个人中心', 'info');
      setTimeout(function () {
        location.href = 'profile.html';
      }, 600);
      return;
    }

    qiRefreshCaptcha();

    var canvas = document.getElementById('qi-register-captcha-canvas');
    if (canvas) canvas.onclick = qiRefreshCaptcha;
    var refresh = document.getElementById('qi-register-captcha-refresh');
    if (refresh) refresh.onclick = qiRefreshCaptcha;

    var form = document.getElementById('qi-register-form');
    if (form) form.onsubmit = qiSubmitRegister;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
