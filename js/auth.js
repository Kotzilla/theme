/**
 * Shared Auth & Error Pages runtime:
 * - Light/Dark theme toggle button
 * - Password visibility eye toggle
 * - Live 4-bar password strength meter (Sign Up)
 * - 6-digit OTP auto-advance + paste handler + resend countdown (2FA)
 * - 2-step Forgot Password flow
 * - Maintenance countdown timer
 */
(function () {
  'use strict';

  function notify(msg, variant, icon) {
    if (window.KTToast && typeof window.KTToast.show === 'function') {
      window.KTToast.show({
        message: msg,
        variant: variant || 'primary',
        icon: icon ? '<i class="ti ti-' + icon + ' text-lg"></i>' : undefined,
        position: 'top-end',
      });
    }
  }

  function init() {
    // 1. Standalone light/dark toggle
    document.querySelectorAll('[data-auth-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var html = document.documentElement;
        var next = html.classList.contains('dark') ? 'light' : 'dark';
        html.classList.remove('light', 'dark');
        html.classList.add(next);
        if (window.ThemeStorage) window.ThemeStorage.set('theme-mode', next);
        else { try { localStorage.setItem('theme-mode', next); } catch (_) {} }
      });
    });

    // 2. Password show/hide eye toggle
    document.querySelectorAll('[data-pw-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-pw-toggle'));
        if (!target) return;
        var show = target.type === 'password';
        target.type = show ? 'text' : 'password';
        var icon = btn.querySelector('i');
        if (icon) {
          icon.classList.toggle('ti-eye', !show);
          icon.classList.toggle('ti-eye-off', show);
        }
      });
    });

    // 3. Password strength meter (Sign Up)
    var pwInput = document.querySelector('[data-pw-strength-input]');
    var pwBars = document.querySelectorAll('[data-pw-bar]');
    var pwLabel = document.querySelector('[data-pw-strength-label]');
    if (pwInput && pwBars.length) {
      pwInput.addEventListener('input', function () {
        var val = pwInput.value || '';
        var score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/\d/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        var colors = ['bg-muted', 'bg-destructive', 'bg-warning', 'bg-info', 'bg-success'];
        var labels = ['Enter at least 8 characters', 'Weak password', 'Fair password', 'Good password', 'Strong password'];

        pwBars.forEach(function (bar, i) {
          bar.className = 'h-1.5 flex-1 rounded-full transition-colors ' + (i < score ? colors[score] : 'bg-muted');
        });
        if (pwLabel) pwLabel.textContent = labels[score];
      });
    }

    // 4. Sign In & Sign Up demo form submit
    document.querySelectorAll('[data-auth-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var kind = form.getAttribute('data-auth-form');
        if (kind === 'signin') {
          notify('Signed in successfully! Redirecting to dashboard…', 'success', 'circle-check');
          setTimeout(function () { window.location.href = 'index.html'; }, 850);
        } else if (kind === 'signup') {
          notify('Account created! Redirecting to 2FA verification…', 'success', 'user-check');
          setTimeout(function () { window.location.href = 'auth-two-factor.html'; }, 850);
        } else if (kind === 'forgot') {
          var emailEl = form.querySelector('input[type="email"]');
          var sentEmail = document.querySelector('[data-forgot-email]');
          if (sentEmail && emailEl && emailEl.value) sentEmail.textContent = emailEl.value;
          var step1 = document.querySelector('[data-forgot-step="1"]');
          var step2 = document.querySelector('[data-forgot-step="2"]');
          if (step1) step1.classList.add('hidden');
          if (step2) step2.classList.remove('hidden');
          notify('Password reset link sent (demo).', 'success', 'mail-check');
        } else if (kind === 'otp') {
          var code = Array.prototype.map.call(document.querySelectorAll('[data-otp-digit]'), function (el) { return el.value; }).join('');
          if (code.length < 6) {
            notify('Please enter all 6 verification digits.', 'warning', 'alert-triangle');
            return;
          }
          notify('Verification code accepted! Opening dashboard…', 'success', 'shield-check');
          setTimeout(function () { window.location.href = 'index.html'; }, 850);
        } else if (kind === 'reset-password') {
          var newPw = document.getElementById('rp_pw');
          var confirmPw = document.getElementById('rp_confirm');
          if (newPw && confirmPw && newPw.value !== confirmPw.value) {
            notify('Passwords do not match. Please check and try again.', 'warning', 'alert-triangle');
            return;
          }
          notify('Password updated successfully! Redirecting to Sign In…', 'success', 'circle-check');
          setTimeout(function () { window.location.href = 'auth-signin.html'; }, 850);
        } else if (kind === 'confirm-password') {
          notify('Identity confirmed! Resuming session…', 'success', 'shield-check');
          setTimeout(function () { window.location.href = 'index.html'; }, 850);
        } else if (kind === 'maintenance-notify') {
          notify('You’ll be notified as soon as systems are back online.', 'success', 'bell-check');
          form.reset();
        }
      });
    });

    // Reset back to Step 1 on Forgot Password
    var retryForgot = document.querySelector('[data-forgot-retry]');
    if (retryForgot) {
      retryForgot.addEventListener('click', function () {
        var step1 = document.querySelector('[data-forgot-step="1"]');
        var step2 = document.querySelector('[data-forgot-step="2"]');
        if (step1) step1.classList.remove('hidden');
        if (step2) step2.classList.add('hidden');
      });
    }

    // 5. 6-digit OTP auto-advance & paste
    var otpInputs = Array.prototype.slice.call(document.querySelectorAll('[data-otp-digit]'));
    if (otpInputs.length) {
      otpInputs.forEach(function (input, idx) {
        input.addEventListener('input', function () {
          input.value = input.value.replace(/\D/g, '').slice(0, 1);
          if (input.value && idx < otpInputs.length - 1) {
            otpInputs[idx + 1].focus();
          }
        });
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Backspace' && !input.value && idx > 0) {
            otpInputs[idx - 1].focus();
          }
        });
        input.addEventListener('paste', function (e) {
          var text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, otpInputs.length);
          if (!text) return;
          e.preventDefault();
          text.split('').forEach(function (ch, i) {
            if (otpInputs[i]) otpInputs[i].value = ch;
          });
          var focusIdx = Math.min(text.length, otpInputs.length - 1);
          otpInputs[focusIdx].focus();
        });
      });
    }

    // Resend OTP countdown
    var resendBtn = document.querySelector('[data-otp-resend]');
    if (resendBtn) {
      resendBtn.addEventListener('click', function () {
        notify('A new 6-digit verification code has been sent (demo).', 'info', 'mail');
        var secs = 30;
        resendBtn.disabled = true;
        var orig = 'Resend code';
        resendBtn.textContent = 'Resend in ' + secs + 's';
        var timer = setInterval(function () {
          secs--;
          if (secs <= 0) {
            clearInterval(timer);
            resendBtn.disabled = false;
            resendBtn.textContent = orig;
          } else {
            resendBtn.textContent = 'Resend in ' + secs + 's';
          }
        }, 1000);
      });
    }

    // Resend Verify Email countdown
    var verifyResendBtn = document.querySelector('[data-verify-resend]');
    if (verifyResendBtn) {
      verifyResendBtn.addEventListener('click', function () {
        notify('A new verification link has been sent to your inbox (demo).', 'success', 'mail-check');
        var secs = 30;
        verifyResendBtn.disabled = true;
        var origHtml = verifyResendBtn.innerHTML;
        verifyResendBtn.textContent = 'Resend available in ' + secs + 's';
        var timer = setInterval(function () {
          secs--;
          if (secs <= 0) {
            clearInterval(timer);
            verifyResendBtn.disabled = false;
            verifyResendBtn.innerHTML = origHtml;
          } else {
            verifyResendBtn.textContent = 'Resend available in ' + secs + 's';
          }
        }, 1000);
      });
    }

    // 6. Maintenance live countdown (starts at 01:42:18)
    var cdH = document.querySelector('[data-maint-h]');
    var cdM = document.querySelector('[data-maint-m]');
    var cdS = document.querySelector('[data-maint-s]');
    if (cdH && cdM && cdS) {
      var remaining = 1 * 3600 + 42 * 60 + 18;
      var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
      setInterval(function () {
        if (remaining > 0) remaining--;
        cdH.textContent = pad2(Math.floor(remaining / 3600));
        cdM.textContent = pad2(Math.floor((remaining % 3600) / 60));
        cdS.textContent = pad2(remaining % 60);
      }, 1000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
