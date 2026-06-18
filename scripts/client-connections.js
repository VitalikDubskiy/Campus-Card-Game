const mainContent = document.querySelector('.main-content');
const gameOver = document.querySelector('#gameOver');
const sidebar = document.querySelector('.sidebar');

const playBtn = document.querySelectorAll("#playBtn");
const playBtnDescripion = document.getElementById('statusText');
const logoutBtn = document.querySelector('#logoutBtn');

let timerInterval = null;
let turnEndsAt = null;

let isReconnecting = false;

window.socket = io({});

socket.on('play-animation', () => {
    playAnimation();
})

socket.on('message', (data) => {
    console.log(data.text);
});

const currentQueueStatus = sessionStorage.getItem('inQueue');
updateQueueUI(currentQueueStatus);

socket.on('state-update', data => {
    gameState = data;
    manaLeft = gameState.you.mana;

    if (isReconnecting) {
        setTimeout(() => {
            restoreGameState(data);
            isReconnecting = false;
        
            socket.emit('received-state');
        }, 500)
    }
    else {
        document.getElementById('opponent-mana-span').textContent = gameState.opponent.mana;
        document.getElementById('player-mana-span').textContent = gameState.you.mana;
        document.querySelector('#player-profile-pic').src = gameState.you.avatar;
        document.querySelector('#player-name').textContent = gameState.you.name;
        document.querySelector('#opponent-profile-pic').src = gameState.opponent.avatar;
        document.querySelector('#opponent-name').textContent = gameState.opponent.name;
        socket.emit('received-state');
    }
    
})

socket.on('turn-started', (data) => {
    isMyTurn = true;
    toggleTurn(true);
    
    turnEndsAt = data.turnEndsAt;
    startTimer();
    
    if(isMyTurn) {
        const messageDiv = document.querySelector('.popup-message');
        const messageText = messageDiv.children[0];

        messageDiv.style.backgroundColor = 'green';
        messageDiv.style.boxShadow = '0px 0px 55px 1px green';
        messageDiv.style.opacity = '100%';
        messageText.textContent = 'your turn!';

        setTimeout(() => {
            messageDiv.style.opacity = '0%';
        }, 2.5 * 1000);

        console.log("my turn!");
    }
})

socket.on('opponent-turn-started', (data) => {
    toggleTurn(false);

    turnEndsAt = data.turnEndsAt;
    startTimer();
    
    const messageDiv = document.querySelector('.popup-message');
    const messageText = messageDiv.children[0];

    messageDiv.style.backgroundColor = 'red';
    messageDiv.style.boxShadow = '0px 0px 55px 1px red';
    messageDiv.style.opacity = '100%';
    messageText.textContent = "opponent's turn!";

    setTimeout(() => {
        if (messageDiv) {
            messageDiv.style.opacity = '0%';
        }
    }, 2500);

    console.log("opponent turn!");
});

socket.on('shame-disconnect', (text) => {
    console.log(text);
    const messageDiv = document.querySelector('.popup-message');
    const messageText = messageDiv.children[0];

    messageDiv.style.backgroundColor = 'red';
    messageDiv.style.boxShadow = '0px 0px 55px 1px red';
    messageDiv.style.opacity = '100%';
    messageText.textContent = text;
})

socket.on('matchmaking', () => {
    sessionStorage.setItem('inQueue', 'true');
    updateQueueUI(sessionStorage.getItem('inQueue'));
})

socket.on('leave-matchmaking', () => {
    sessionStorage.setItem('inQueue', 'false');
    updateQueueUI(sessionStorage.getItem('inQueue'));
})

socket.on('join-room', async (data) => {
    sessionStorage.setItem('inQueue', 'false');
    updateQueueUI('false');

    globalListenersAttached = false;

    if (data.reconnect) {
        isReconnecting = true;
        globalListenersAttached = false;
        console.log("trying to reconnect");
    }

    try {
        const response = await fetch('/game-screen');
        const html = await response.text();
        
        if (sidebar) sidebar.style.display = 'none';
        mainContent.innerHTML = html;
        
        mainContent.style.padding = '0';
        mainContent.style.margin = '0';
        mainContent.style.maxWidth = '100%';

        initDeckElements();
        initEventListeners();
        
        socket.emit('player-ready');

    } catch (err) {
        console.error("Error while loading game:", err);
    }
});

socket.on('receive-cards', (data) => {
    fillHand(playerHand, true, data.cards);
});

socket.on('opponent-draw', (data) => {
    console.log(`opponent recived ${data.cards.length} cards`)
    fillHand(opponentHand, false, data.cards);
});

let opponentLookingAtCard = null;

socket.on('opponent-looking-at-card', (data) => {
    const allCards = [...opponentHand.querySelectorAll('.card')];
    const selectedCard = allCards[data.cardIndex];

    if (opponentLookingAtCard) {
        opponentLookingAtCard.classList.remove('opponent-zoomed');
    }

    if (selectedCard) {
        selectedCard.classList.add('opponent-zoomed');
        opponentLookingAtCard = selectedCard;
    }
})

socket.on('opponent-stop-looking', () => {
    if (opponentLookingAtCard) {
        opponentLookingAtCard.classList.remove('opponent-zoomed');
        opponentLookingAtCard = null;
    }
});

socket.on('opponent-placed-card', (data) => {
    const rightSide = document.getElementById('opponent-right-table');
    const middleSide = document.getElementById('opponent-middle-table');
    const leftSide = document.getElementById('opponent-left-table');
    const allCards = [...opponentHand.querySelectorAll('.card')]
    console.log(`opponent placed ${data.cardData} on ${data.side} side`);

    const selectedCard = document.querySelector(`[data-card-id="${data.cardId}"]`);
    let opponentTableSide;

    document.querySelectorAll('.hidden').forEach(el => el.remove());
    if(leftSide.children.length <= 0 && middleSide.children.length <= 0 && rightSide.children.length <= 0) 
        opponentTableSide = middleSide;
    else 
        opponentTableSide = data.side === 'left' ? leftSide : rightSide;

    if (opponentTableSide) {
        const startCords = selectedCard.getBoundingClientRect();

        const tempPlaceholder = document.createElement('div');
        tempPlaceholder.classList.add('placeholder');
        opponentTableSide.appendChild(tempPlaceholder);
        
        const endCords = tempPlaceholder.getBoundingClientRect();

        selectedCard.style.position = 'absolute';
        selectedCard.style.margin = '0';
        selectedCard.style.left = startCords.left + 'px';
        selectedCard.style.top = startCords.top + 'px';
        selectedCard.style.transition = 'none';
        selectedCard.offsetHeight; 

        selectedCard.style.transition = `left ${animSpeed * 3}s ease-out, top ${animSpeed * 3}s ease-out`;

        selectedCard.style.left = (data.side === 'left') 
            ? (endCords.left - 126) + 'px' 
            : endCords.left + 'px';
        selectedCard.style.top = (endCords.top - 2) + 'px';
        
        setTimeout(() => {
            selectedCard.style.transition = '';
            selectedCard.style.position = '';
            selectedCard.style.left = '';
            selectedCard.style.top = '';
            selectedCard.style.transform = '';

            if (tempPlaceholder.parentNode)
                tempPlaceholder.replaceWith(selectedCard);

            const opponentSide = document.querySelector('.opponent-side');
            rescaleHand(opponentSide.children);
            rescaleTable();

            selectedCard.classList.remove('card');
            selectedCard.classList.add('placed-card');
            flipCard(selectedCard, true);
        }, animSpeed * 3 * 1000);
    }
});

socket.on('opponent-end-turn', (data) => {
    const attackSpeed = 1;

    playAnimation(false);
});

playBtn.forEach((el) => {
    el.addEventListener("click", () => {
        if (sessionStorage.getItem("inQueue") === 'true') {
            socket.emit('leave-matchmaking');
        }
        else {
            socket.emit('join-matchmaking');
        }
    });
})

logoutBtn.addEventListener('click', () => {
    sessionStorage.setItem('inQueue', 'false');
    window.location.href = '/logout';
});

function updateQueueUI(isInQueue) {
    if (playBtn) {
        if (isInQueue === 'true') {
            playBtn.forEach((el) => {
                el.classList.add('searching');
                el.childNodes[0].textContent = "Cancel ";
            });
            if (playBtnDescripion) {
                playBtnDescripion.textContent = "Searching for opponent...";
            }
        } else {
            playBtn.forEach((el) => {
                el.classList.remove('searching');
                el.childNodes[0].textContent = "Play ";
            });
            if (playBtnDescripion) {
                playBtnDescripion.textContent = "Find opponent (1v1)";
            }
        }
    }
}

socket.on('game-ended', (points) => {
    printWinScreen(points);
})

async function printWinScreen (points) {
    const gameOverRes = await fetch('/game-over');
    const gameOverHTML = await gameOverRes.text();

    gameOver.innerHTML = gameOverHTML;

    if (points < 0) {
        document.querySelector('#game-result-container').classList.remove('game-res-win-state');
        document.querySelector('#game-result-container').classList.add('game-res-lose-state');
        document.querySelector('.game-res-val').textContent = points;
    } else {
        document.querySelector('.game-res-val').textContent = `+${points}`;
    }
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        const now = Date.now();
        
        const remaining = turnEndsAt - now;
        const percent = Math.max(0, remaining / 30000);

        const bar = document.getElementById('timer-fill');
        const value = document.querySelector('.timer-value');

        if (bar) {
            bar.style.width = (percent * 100) + '%';
            value.textContent = Math.max(0, Math.floor(remaining / 1000));
        }

        if (remaining <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;

            if (typeof isMyTurn !== 'undefined' && isMyTurn) {
                isMyTurn = false;

                const attackingCards = []; 
                if (typeof getAttackingCards === 'function') {
                    attackingCards.push(...getAttackingCards());
                }

                socket.emit('end-turn', {
                    attackingCards: [],
                    attackingIndices: [],
                    waitTime: 1000
                });

                console.log("Time's up! Turn ended automatically.");
            }
        }
    }, 50);
}