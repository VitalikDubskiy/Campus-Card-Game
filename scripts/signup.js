const form = document.querySelector('#signupForm');
const passwordSign = document.querySelector('#signupInputPassword');
const confirmPasswordSign = document.querySelector('#signupInputPasswordConfirm');
const navFromSignupToLoginBtn = document.querySelector('#navFromSignupToLoginBtn');

const signupEye = document.querySelector('#signupEye');
const signupEyeConfirm = document.querySelector('#signupEyeConfirm');

function showPassword(img = signupEye, input = passwordSign) {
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

signupEye.addEventListener('click', () => {
  showPassword();
});

signupEyeConfirm.addEventListener('click', () => {
  showPassword(signupEyeConfirm, confirmPasswordSign);
});

navFromSignupToLoginBtn.addEventListener('click', () => {
  window.location.href = '/';
});

function invalidForm(message, btn = '#joinAvengers') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
        <div class="mistake">
          ${message}
        </div>
      `);
}

function success(message, btn = '#joinAvengers') {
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

  const email = document.querySelector(`input[name="email"]`).value.trim().toLowerCase();
  const gmailRegex = /^[a-z0-9](\.?[a-z0-9]){5,29}@gmail\.com$/;

  if (!gmailRegex.test(email)) {
    invalidForm(`Invalid EMAIL! <br> 6-30 characters + gmail.com`, '#joinAvengers', '#signupSection');
    return;
  }

  if (passwordSign.value === confirmPasswordSign.value) {
    const createUser = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: document.querySelector('input[name="username"]').value.trim(),
        password: passwordSign.value.trim(),
        email: email,
        avatar: 'assets/avatars/america.jpg',
        points: 50
      })
    });

    const response = await createUser.json();

    if (response.success) {
      success(response.message);
    } else {
      invalidForm(response.message);
    }
  } else {
    invalidForm(`PASSWORD and CONFIRM PASSWORD <br> must be identical!`);
  }
});
