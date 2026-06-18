const form = document.querySelector('#forgotPasswordForm');
const navFromForgotToLoginBtn = document.querySelector('#navFromForgotToLoginBtn');
navFromForgotToLoginBtn.addEventListener('click', () => {
  window.location.href = '/';
});

function invalidForm(message, btn = '#sendEmail') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
    <div class="mistake">
      ${message}
    </div>
  `);
}

function success(message, btn = '#sendEmail') {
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
  }, 3000);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.querySelector(`#forgotPasswordForm input`).value.trim().toLowerCase();
  const gmailRegex = /^[a-z0-9](\.?[a-z0-9]){5,29}@gmail\.com$/;

  if (!gmailRegex.test(email)) {
    invalidForm(`Invalid EMAIL! <br> 6-30 characters + gmail.com`);
    return;
  }

  const response = await fetch('/api/auth/password-reset/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: email
    })
  });

  const answer = await response.json();

  if (answer.success) {
    success(`Reset link was sent!`);
  } else {
    invalidForm(`There is no account with that email address!`);
  }
});
