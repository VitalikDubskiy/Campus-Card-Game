const form = document.querySelector('#resetPasswordForm')

const resetPassword = document.querySelector('#resetPasswordInput');
const resetPasswordConfirm = document.querySelector('#resetPasswordInputConfirm');

const resetEye = document.querySelector('#resetPasswordEye');
const resetEyeConfirm = document.querySelector('#resetPasswordEyeConfirm');

const token = new URLSearchParams(window.location.search).get('token');

function showPassword(img = resetEye, input = resetPassword) {
  if (img.src.endsWith('close.png')) {
    img.src = "assets/icons/eye-open.png";
    img.style.marginTop = '4px';
    input.type = "text";
  } else {
    img.src = "assets/icons/eye-close.png";
    img.style.marginTop = '0';
    input.type = "password";
  }
}

resetEye.addEventListener('click', () => {
  showPassword();
});

resetEyeConfirm.addEventListener('click', () => {
  showPassword(resetEyeConfirm, resetPasswordConfirm);
});

function invalidForm(message, btn = '#savePassword') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
        <div class="mistake">
          ${message}
        </div>
      `);
}

function success(message, btn = '#savePassword') {
  form.reset();

  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
        <div class="mistake" style="background-color: #21a665;">
          ${message}
          </div>
      `);

  setTimeout(() => {
    document.querySelector(`.mistake`).remove();
    window.location.href = '/';
  }, 2000);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!token) {
    return invalidForm(`You don't have permission <br> to change your password! <br> <br> <a href="/" style="text-decoration: none">GO TO LOGIN</a>`);
  }

  if (resetPassword.value === resetPasswordConfirm.value) {
    const response = await fetch('/api/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token,
        newPassword: resetPassword.value.trim()
      })
    });

    const data = await response.json();

    if (data.success) {
      success(data.message)
    } else {
      invalidForm(data.message);
    }
  } else {
    invalidForm(`NEW PASSWORD and CONFIRM PASSWORD <br> must be identical!`);
  }
});
