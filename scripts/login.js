const form = document.querySelector('#loginForm');
const password = document.querySelector('#loginInputPassword');
const navToSignupBtn = document.querySelector('#navToSignupBtn');
const navToForgotBtn = document.querySelector('#navToForgotBtn');
const loginEye = document.querySelector('#loginEye');

loginEye.addEventListener('click', (event) => {
  if (loginEye.src.endsWith('close.png')) {
    loginEye.src = "assets/icons/eye-open.png";
    loginEye.style.marginTop = '4px'
    password.type = "text";
  } else {
    loginEye.src = "assets/icons/eye-close.png";
    loginEye.style.marginTop = '0'
    password.type = "password";
  }
});

navToSignupBtn.addEventListener('click', () => {
  window.location.href = '/signup';
});

navToForgotBtn.addEventListener('click', () => {
  window.location.href = '/forgot-password';
});

function invalidForm(message, btn = '#accessSystem') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
        <div class="mistake">
          ${message}
        </div>
      `);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      username: document.querySelector('input[name="username"]').value.trim(),
      password: document.querySelector('input[name="password"]').value.trim()
    })
  });

  const data = await response.json();

  if (data.success) {
    window.location.href = `/home`;
  } else {
    invalidForm(data.message);
  }
});
