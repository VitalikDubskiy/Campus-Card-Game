const historyList = document.querySelector('#historyList');
const myBtn = document.querySelector('#myHistoryBtn');
const globalBtn = document.querySelector('#globalHistoryBtn');
const leadersBtn = document.querySelector('#leaderBoardBtn');
const headMatchWin = document.querySelector('#headMatchWin');
const headMatchLose = document.querySelector('#headMatchLose');
const winRate = document.querySelector('#winRate');
const winLoseStats = document.querySelector('#winLoseStats');
const pagination = document.querySelector('#pagination');

pagination.addEventListener('click', (event) => {
  const clickedBtn = event.target.closest('.pag-num');
  
  if (clickedBtn && !clickedBtn.classList.contains('active')) {
    const targetPage = Number(clickedBtn.dataset.page);

    document.querySelectorAll('.tab-btn').forEach((tab) => {
      if (tab.classList.contains('active')) {
        switch(tab.innerText) {
          case 'Global Matches':
            renderGlobalHistoryPage(targetPage);
            break;

          case 'My History':
            renderYourHistoryPage(targetPage);
            break;

          case 'Leader Board':
            renderLeadersPage(targetPage);
            break;
        }
      }
    });

    document.querySelector('.main-content').scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
});

myBtn.addEventListener('click', () => {
  renderYourHistoryPage(1);
});

globalBtn.addEventListener('click', () => {
  renderGlobalHistoryPage(1);
});

leadersBtn.addEventListener('click', async () => {
  renderLeadersPage(1);
});

async function getLeaders(page) {
  const response = await fetch(`/api/leaders?page=${page}`);
  const obj = await response.json();

  let leadersHTML = '';

  obj.leaders.forEach((leader) => {
    let rankClass = leader.user_rank <= 3 ? `rank-${leader.user_rank}` : 'rank-other';

    leadersHTML += `
      <div class="history-item leaders-container">
        <div class="match-main leader-match-main">
          
          <div class="leader-info-left">
            <div class="leader-badge ${rankClass}"># ${leader.user_rank}</div>
            <div class="leader-name">${leader.username}</div>
          </div>

          <div class="leader-info-right">
            <div class="leader-points">
              <span class="pts-label">POINTS:</span>
              <span class="pts-value">${leader.points}</span>
            </div>
          </div>

        </div>
      </div>
    `;
  });

  let pagiHTML = '';

  if (obj.total > 0) {
    pagiHTML += '<div class="pag-numbers">';

    for (let i = 1; i <= obj.total; i++) {
      const isActive = i === page ? 'active' : '';

      pagiHTML += `
        <button class="pag-num ${isActive}" data-page="${i}">${i}</button>
      `;
    }

    pagiHTML += '</div>';
  } else {
    pagiHTML = '';
  }

  return {
    leadersHTML,
    pagiHTML
  };
}

async function renderLeadersPage(page) {
  leadersBtn.classList.add('active');
  
  myBtn.classList.remove('active');
  globalBtn.classList.remove('active');

  const responseHTMLs = await getLeaders(page);
  
  historyList.innerHTML = responseHTMLs.leadersHTML;
  pagination.innerHTML = responseHTMLs.pagiHTML;
}

async function renderYourHistoryPage(page) {
  myBtn.classList.add('active');

  globalBtn.classList.remove('active');
  leadersBtn.classList.remove('active');

  const responseHTMLs = await getYourHistory(page);
  
  historyList.innerHTML = responseHTMLs.matchesHTML;
  pagination.innerHTML = responseHTMLs.pagiHTML;

  
}

async function getYourStats() {
  const response = await fetch(`/api/matches/history/me/stats`);
  const { matchWin, matchLose, winRatePersentage } = await response.json();

  if (matchWin === 0 && matchLose === 0) {
    winLoseStats.style.display = 'none';
    return;
  }

  headMatchWin.textContent = `WIN: ${matchWin}`;
  headMatchLose.textContent = `LOSE: ${matchLose}`;
  winRate.textContent = `WIN RATE: ${winRatePersentage}%`;
  winLoseStats.style.display = 'block';
}

async function getYourHistory(page) {
  await getYourStats();
  const response = await fetch(`/api/matches/history/me?page=${page}`);
  const obj = await response.json();
  
  if (obj.matches.length === 0) {
    return {
      matchesHTML: `
        <div class="history-empty-state">
          <h3>No matches yet</h3>
          <p>Your legend hasn't started. <br> Play your first game to see your results here!</p>
        </div>
      `,
      pagiHTML: ''
    };
  }

  let matchesHTML = '';

  obj.matches.forEach((match) => {
    const isWin = match.winner === 'You';
    const statusText = isWin ? 'Victory' : 'Defeat';
    const statusClass = isWin ? 'win' : 'loss';

    matchesHTML += `
      <div class="history-item ${statusClass}">
          <div class="match-main">
              <div class="status-badge">${statusText}</div>
              <div class="opponent-info">
                  <span class="vs">vs</span>
                  <span class="opponent-name">${match.player_two}</span>
              </div>
          </div>
          <div class="match-details">
          <span class="match-date">ID: ${match.id}</span>
              <span class="match-date">${match.date}</span>
          </div>
      </div>
    `;
  });

  let pagiHTML = '';

  if (obj.total > 0) {
    pagiHTML += '<div class="pag-numbers">';

    for (let i = 1; i <= obj.total; i++) {
      const isActive = i === page ? 'active' : '';

      pagiHTML += `
        <button class="pag-num ${isActive}" data-page="${i}">${i}</button>
      `;
    }

    pagiHTML += '</div>';
  } else {
    pagiHTML = '';
  }

  return {
    matchesHTML,
    pagiHTML
  };
}

async function renderGlobalHistoryPage(page) {
  globalBtn.classList.add('active');

  myBtn.classList.remove('active');
  leadersBtn.classList.remove('active');

  const responseHTMLs = await getGlobalHistory(page);
  
  historyList.innerHTML = responseHTMLs.matchesHTML;
  pagination.innerHTML = responseHTMLs.pagiHTML;
}

async function getGlobalHistory(page = 1) {
  const response = await fetch(`/api/matches/history/global?page=${page}`);
  const obj = await response.json();

  if (obj.matches.length === 0) {
    return {
      matchesHTML: `
        <div class="history-empty-state">
          <h3>No matches yet</h3>
          <p>Your legend hasn't started. <br> Play your first game to see your results here!</p>
        </div>
      `,
      pagiHTML: ''
    };
  }

  let matchesHTML = '';

  obj.matches.forEach((match) => {
    matchesHTML += `<div class="history-item global-item">
        <div class="match-main">
            <div class="player-block">
                <span class="player-name">${match.player_one}</span>
                <span class="vs-label">VS</span>
                <span class="player-name">${match.player_two}</span>
            </div>
            <div class="winner-badge">
                Winner: <span>${match.winner}</span>
            </div>
        </div>
        <div class="match-details">
          <span class="match-date">ID: ${match.id}</span>
          <span class="match-date">${match.date}</span>
        </div>
    </div>
    `;
  });

  let pagiHTML = '';

  if (obj.total > 0) {
    pagiHTML += '<div class="pag-numbers">';

    for (let i = 1; i <= obj.total; i++) {
      const isActive = i === page ? 'active' : '';

      pagiHTML += `
        <button class="pag-num ${isActive}" data-page="${i}">${i}</button>
      `;
    }

    pagiHTML += '</div>';
  } else {
    pagiHTML = '';
  }

  return {
    matchesHTML,
    pagiHTML
  };
}

document.addEventListener('DOMContentLoaded', async(event) => {
  myBtn.click();
});
