const form = document.querySelector('form');
const playNavMenu = document.querySelector('#playNavMenu');
const profileNavMenu = document.querySelector('#profileNavMenu');
const playView = document.querySelector('#playView');
const profileView = document.querySelector('#profileView');

const users_id = document.querySelectorAll('#id');
const users_username = document.querySelectorAll('#username');
const users_avatar = document.querySelectorAll('#avatar');
const users_points = document.querySelectorAll('#points');
const users_rank = document.querySelectorAll('#rank');
let users_email;

const deleteModal = document.querySelector('#deleteModal');
const cancelDelete = document.querySelector('#cancelDelete');
const confirmDelete = document.querySelector('#confirmDelete');

const cardsView = document.querySelector('#cardsView');
const cardsNavMenu = document.querySelector('#cardsNavMenu');
const cardCount = document.querySelector('#cardCount');
const cardsGrid = document.querySelector('#cardsGrid');
let cardsFromDB;

const howToPlay = document.querySelector('#howToPlay');
const howToPlayNavMenu = document.querySelector('#howToPlayNavMenu');

document.querySelector('.avatar-large>button').addEventListener('click', () => {
  document.querySelector('.modal').style.display = 'block';
});

document.querySelector('.close-modal').addEventListener('click', () => {
  document.querySelector('.modal').style.display = 'none';
});

document.querySelectorAll('.avatar-grid>img').forEach((img) => {
  img.addEventListener('click', () => {
    users_avatar[1].src = img.src;

    document.querySelector('.modal').style.display = 'none';
  });
});

function changeMenues(block, menu) {
  playView.style.display = 'none';
  profileView.style.display = 'none';
  cardsView.style.display = 'none';
  howToPlay.style.display = 'none';

  playNavMenu.classList.remove('active');
  profileNavMenu.classList.remove('active');
  cardsNavMenu.classList.remove('active');
  howToPlayNavMenu.classList.remove('active');

  if (block === playView) {
    block.style.display = 'flex';
  } else {
    block.style.display = 'block';
  }

  menu.classList.add('active');
}

async function getAllCards() {
  const response = await fetch('/api/cards');
  const cards = await response.json();
  cardsFromDB = cards;
  sortCardsBy();
}

function sortCardsBy(sortValue = 'cost-desc') {
  switch(sortValue) {
    case 'cost-desc':
      cardsFromDB.sort((a, b) => b.cost - a.cost);
      break;

    case 'cost-asc':
      cardsFromDB.sort((a, b) => a.cost - b.cost);
      break;

    case 'atk-desc':
      cardsFromDB.sort((a, b) => b.attack_point - a.attack_point);
      break;

    case 'atk-asc':
      cardsFromDB.sort((a, b) => a.attack_point - b.attack_point);
      break;

    case 'def-desc':
      cardsFromDB.sort((a, b) => b.defence_point - a.defence_point);
      break;

    case 'def-asc':
      cardsFromDB.sort((a, b) => a.defence_point - b.defence_point);
      break;
  }

  let html = '';
  cardCount.textContent = `Total: ${cardsFromDB.length}`;

  cardsFromDB.forEach((card) => {
    html += `
      
      <div class="card-item">
        <div class="card-cost-badge">${card.cost}</div>
        <img src="/assets/cards/${card.img}" class="card-image" alt="${card.alias}">
        
        <div class="card-info">
          <div class="card-name">${card.alias}</div>
          <div class="card-description">${card.description}</div>
        </div>

        <div class="card-stats-footer">
            <div class="stat-value attack">
                <span>ATK: ${card.attack_point}</span>
            </div>
            <div class="stat-value health">
                <span>DEF: ${card.defence_point}</span>
            </div>
        </div>
      </div>
    `;
  });

  cardsGrid.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', () => {
    const customSelect = document.getElementById('customSortSelect');
    
    if (customSelect) {
        const trigger = customSelect.querySelector('.custom-select-trigger');
        const options = customSelect.querySelectorAll('.custom-option');
        const textDisplay = customSelect.querySelector('.custom-select-text');

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            customSelect.classList.toggle('open');
        });

        options.forEach(option => {
            option.addEventListener('click', () => {
                options.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                textDisplay.textContent = option.textContent;
                customSelect.classList.remove('open');
                const sortValue = option.getAttribute('sort');
                sortCardsBy(sortValue);
              });
        });

        document.addEventListener('click', (e) => {
            if (!customSelect.contains(e.target)) {
                customSelect.classList.remove('open');
            }
        });
    }
});

cardsNavMenu.addEventListener('click', async (event) => {
  event.preventDefault();
  changeMenues(cardsView, cardsNavMenu);
});

playNavMenu.addEventListener('click', (event) => {
  event.preventDefault();
  changeMenues(playView, playNavMenu);
});

howToPlayNavMenu.addEventListener('click', (event) => {
  event.preventDefault();
  changeMenues(howToPlay, howToPlayNavMenu);
});

profileNavMenu.addEventListener('click', (event) => {
  event.preventDefault();

  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector('#usernameInput').value = users_username[0].textContent;
  document.querySelector('#emailInput').value = users_email;
  users_avatar[1].src = users_avatar[0].src;
  changeMenues(profileView, profileNavMenu);
});

async function infoFromToken() {
  const response = await fetch('/api/users/me');
  const data = await response.json();

  users_id.forEach((el) => {
    el.innerText = `ID: ${data.id}`;
  });
  
  users_username.forEach((el) => {
    el.innerText = `${data.username}`;
  });

  users_points.forEach((el) => {
    el.innerText = `POINTS: ${data.points}`;
  });
  
  users_rank.forEach((el) => {
    el.innerText = `RANK: ${data.rank}`;
  });

  document.querySelector('#usernameInput').value = `${data.username}`;

  if (!data.avatar) {
    users_avatar.forEach((el) => {
      el.src = 'assets/avatars/america.jpg';
    });
  } else {
    users_avatar.forEach((el) => {
      el.src = `${data.avatar}`;
    });
  }

  users_email = data.email;
  document.querySelector('#emailInput').value = `${data.email}`;
}

document.addEventListener('DOMContentLoaded', async (event) => {
  infoFromToken();
  getAllCards();
});

function invalidForm(message, btn = '#saveChanges') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
    <div class="mistake">
      ${message}
    </div>
    `);
}

function success(message, btn = '#saveChanges') {
  if (document.querySelector(`.mistake`) !== null) {
    document.querySelector(`.mistake`).remove();
  }

  document.querySelector(`${btn}`).insertAdjacentHTML('beforebegin', `
    <div class="mistake" style="color: #21a665;">
      ${message}
    </div>
    `);

  setTimeout(() => {
    document.querySelector(`.mistake`).remove();
  }, 3000);
}

document.querySelector('#deleteAccount').addEventListener('click', () => {
  deleteModal.style.display = 'flex';
});

cancelDelete.addEventListener('click', () => {
  deleteModal.style.display = 'none';
});

confirmDelete.addEventListener('click', async () => {
  await fetch('/api/users/me', {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: users_id[0].textContent.split(' ')[1],
      username: users_username[0].textContent,
      email: users_email
    })
  });

  window.location.href = '/';
});


form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const newUsername = document.querySelector('#usernameInput').value;
  const avatar = document.querySelector('#avatar').src;
  const newEmail = document.querySelector('#emailInput').value.trim().toLowerCase();
  const gmailRegex = /^[a-z0-9](\.?[a-z0-9]){5,29}@gmail\.com$/;

  if (!gmailRegex.test(newEmail)) {
    invalidForm(`Invalid EMAIL! <br> 6-30 characters + gmail.com`);
    return;
  }

  if (users_username[0].textContent === newUsername
    && users_email === newEmail && users_avatar[0].src === users_avatar[1].src
  ) {
    if (document.querySelector(`.mistake`) !== null) {
      document.querySelector(`.mistake`).remove();
    }

    return;
  }

  const response = await fetch('/api/users/me', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: users_id[0].textContent.split(' ')[1],
      username: newUsername.trim(),
      email: newEmail,
      avatar: users_avatar[1].src
    })
  });


  const data = await response.json();

  if (data.success === false) {
    if (data.message.split(' ')[3] === 'EMAIL') {
      invalidForm(data.message);
    } else {
      invalidForm(data.message);
    }
  } else {
    success(data.message);
    infoFromToken();
    
    window.socket.disconnect();
    window.socket.connect();
  }
});
