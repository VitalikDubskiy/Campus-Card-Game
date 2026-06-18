let opponentHand;
let playerHand;
window.animSpeed = 0.1;

function spawnCard(cardObject) {
    const cardDiv = document.createElement('div');
    cardDiv.classList.add('card');

    cardDiv.dataset.cardId = cardObject.id;
    cardDiv.dataset.cardCost = cardObject.cost;
    
    const cardImg = document.createElement('img');
    cardImg.src = `/assets/cards/${cardObject.img}`;
    cardImg.classList.add('cardImage');

    cardImg.draggable = false;

    const coverImg = document.createElement('img');
    coverImg.classList.add('cardCover');
    coverImg.src = '/assets/cards/cover.jpg';
    coverImg.draggable = false;

    const costDiv = document.createElement('div');
    costDiv.classList.add('card-cost-div');
    const costSpan = document.createElement('span');
    costSpan.textContent = cardObject.cost;
    costDiv.appendChild(costSpan);

    const descDiv = document.createElement('div');
    descDiv.classList.add('card-desc-div');
    const nameSpan = document.createElement('span');
    nameSpan.classList.add('card-name-span');
    nameSpan.textContent = cardObject.alias;
    descDiv.appendChild(nameSpan);
    descDiv.style.display = 'none';

    const statsDiv = document.createElement('div');
    statsDiv.classList.add('card-stats-div');

    const healthDiv = document.createElement('div');
    healthDiv.classList.add('card-health-div');
    const healthSpan = document.createElement('span');
    healthSpan.textContent = `def:${cardObject.defence_point}`;
    healthDiv.appendChild(healthSpan);

    const attackDiv = document.createElement('div');
    attackDiv.classList.add('card-attack-div');
    const attackSpan = document.createElement('span');
    attackSpan.textContent = `atk:${cardObject.attack_point}`;
    attackDiv.appendChild(attackSpan);

    statsDiv.appendChild(attackDiv);
    statsDiv.appendChild(healthDiv);


    cardDiv.appendChild(cardImg);
    cardDiv.appendChild(costDiv);
    cardDiv.appendChild(statsDiv);
    cardDiv.appendChild(coverImg);
    cardDiv.appendChild(descDiv);


    statsDiv.style.display = 'none';
    return cardDiv;
}

function flipCard(card, isAnimated) {
        if(isAnimated) {
            card.style.transition = `transform ${animSpeed}s linear`;
            setTimeout(() => {
                card.style.transform = 'rotateY(90deg)';

                setTimeout(() => {
                    card.style.transform = 'rotateY(0deg)';
                    
                    card.children[2].style.display = '';
                    card.children[3].style.display = 'none';
                    card.children[4].style.display = '';
                    setTimeout(() => {
                        card.style.transition = '';
                    }, (animSpeed * 2) * 1000);
                }, (animSpeed) * 1000);
            }, 0.1 * 1000)
        } else {
                card.children[2].style.display = '';
                card.children[3].style.display = 'none';
                card.children[4].style.display = '';
        }
}

function takeFromDeck(div, isPlayerDeck, cardData) {
    let sideDiv = (isPlayerDeck) ? '.player-side': '.opponent-side';
    sideDiv = document.querySelector(sideDiv);
    const timeOfFlight = animSpeed * 2;
    const newCard = spawnCard(cardData);

    const localPlaceholder = document.createElement('div');
    localPlaceholder.className = 'placeholder';

    newCard.style.position = 'absolute';
    newCard.style.top =  (isPlayerDeck) ? '10%' : '85%';
    newCard.style.left = (isPlayerDeck) ? '3%' : '85%';
    newCard.style.transition = `left ${timeOfFlight}s ease-out, top ${timeOfFlight}s ease-out, transform ${timeOfFlight}s linear`;
    document.body.appendChild(newCard);

    div.classList.add('animated', 'extended');
    div.appendChild(localPlaceholder);
    
    const placeholderCords = localPlaceholder.getBoundingClientRect();
    newCard.style.top = (placeholderCords.top - 2) + 'px';
    newCard.style.left = (placeholderCords.left - 62) + 'px';

    setTimeout(() => {
        if (localPlaceholder.parentNode) {
            newCard.style.position = '';
            newCard.style.top = '';
            newCard.style.left = '';
            
            localPlaceholder.replaceWith(newCard);
            
            if(isPlayerDeck) {
                flipCard(newCard, false); 
            } else {
                newCard.dataset.cardName = cardData.alias;
            }
            rescaleHand(sideDiv.children);
        }
        div.classList.remove('animated', 'extended');
    }, timeOfFlight * 1000);
}

function fillHand(div, isPlayerDeck, cardArray) {
    let i = 0;
    let intId = setInterval(() => {
        if (i >= cardArray.length) {
            clearInterval(intId);
            setTimeout(() => {
                isUIBlocked = false;
                for (const card of div.children) {
                    card.style.transition = '';
                    card.style.transform = '';
                }
            }, animSpeed * 6 * 1000);
            return;
        }
        if(isPlayerDeck) isUIBlocked = true;
        takeFromDeck(div, isPlayerDeck, cardArray[i]);
        i++;
    }, animSpeed * 2.5 * 1000);
}

function initDeckElements() {
    opponentHand = document.getElementById('opponent-hand');
    playerHand = document.getElementById('player-hand');
}

window.initDeckElements = initDeckElements;