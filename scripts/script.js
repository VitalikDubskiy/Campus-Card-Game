const attackSpeed = 1;
let tableOffset = 4;

let isUIBlocked = false;
let isAttackPhase = false;
window.isMyTurn;
window.gameState;

let hand, cardId, playerTable, opponentTable, turnButton;

window.myPFP, window.opponentPFP, window.myName, window.opponentName;

window.globalListenersAttached;

let isOverTable;
let selectedTableSide;
let isEnoughMana;

let placeholder = document.createElement('div');
placeholder.classList.add('placeholder');

let manaLeft;
let draggedCard = null;
let zoomedCard = null;

let lastX = 0;
let nextCard;

function rescaleHand(containers) {
    const profileDiv = containers[0];
    const handDiv = containers[1];
    const cardDiv = containers[2];
    const profileVals = [13, 14, 22, 28.5, 42];
    const deckVals = [11, 13, 15, 17, 20];
    profileDiv.style.height = `clamp(0px, ${deckVals[5 - handDiv.children.length]}cqw, 150px)`;
    cardDiv.style.height = `clamp(0px, ${deckVals[5 - handDiv.children.length]}cqw, 155px)`;
}

function findClosestCard(event, container, isAnimated) {
    const cards = [...container.querySelectorAll('.card:not(.dragging)')];

    return cards.find(card => {
        const cardCords = card.getBoundingClientRect();
        return event.clientX < cardCords.left + cardCords.width / 2;
    });
}

function moveCardInHand(event, isAnimated) {
    const nextCard = findClosestCard(event, hand, isAnimated);

    const cards = [...hand.querySelectorAll('.card:not(.dragging)')]
    cards.forEach(card => {
        card.classList.remove('wide', 'extended');
    })

    if (nextCard) {
        if(isAnimated) {
            hand.classList.remove('extended');
            nextCard.classList.add('animated');
        }
        nextCard.classList.add('wide');
        hand.insertBefore(placeholder, nextCard);
    } else {
        if(isAnimated) 
            hand.classList.add('animated');
        hand.classList.add('extended');
        hand.appendChild(placeholder);
    }
}

function onMouseMove(event) {
    if (zoomedCard) {
        const cardUnderCursor = event.target.closest('.card', '.placed-card');
        
        if (cardUnderCursor && cardUnderCursor !== zoomedCard) {
            zoomedCard.classList.remove('zoomed');
            zoomedCard = cardUnderCursor;
            zoomedCard.classList.add('zoomed');
        }

        const cardIndex = Array.from(hand.children).indexOf(zoomedCard);
        if (cardIndex !== -1 && typeof socket !== 'undefined') {
            socket.emit('looking-at-card', { cardIndex: cardIndex });
        }
        return;
    }

    if (!draggedCard) return;
    const tableCords = playerTable.getBoundingClientRect();

    draggedCard.style.transition = 'none';
    isOverTable = event.clientY <= document.querySelector('.player-side').getBoundingClientRect().top;
    selectedTableSide = event.clientX <= tableCords.left + tableCords.width / 2;

    draggedCard.style.left = event.clientX + 'px';
    draggedCard.style.top = event.clientY + 'px';

    let diff = event.clientX - lastX;
    let tilt = Math.max(Math.min(diff, 35), -35);
    draggedCard.style.transform = `translate(-50%, -50%) rotate(${tilt}deg) scale(1.1)`;
    lastX = event.clientX;

    if(isMyTurn && !isEnoughMana)
        moveCardInHand(event, true);

    if(isMyTurn && !isOverTable)
        moveCardInHand(event, true);

    if(!isMyTurn) {
        moveCardInHand(event, true);
    }
}

function rescaleTable() {
    document.querySelectorAll('.hidden').forEach(el => el.remove()); 
    const amountOfFakes = Math.max(opponentTable.children[0].children.length, opponentTable.children[2].children.length,
    playerTable.children[0].children.length, playerTable.children[2].children.length,);

    const tables = [opponentTable.children[0], opponentTable.children[2], playerTable.children[0], playerTable.children[2]];
    tables.forEach(table => {
        for(let i = table.children.length; i < amountOfFakes; i++) {
            const fakeCard = document.createElement('div');
            fakeCard.classList.add('placed-card', 'hidden');
            table.appendChild(fakeCard);
        }
    })

    if(opponentTable.children[0].children.length >= 1) {
        shrinkVal = [1, 1.332, 1.5, 1.6];
        opponentTable.children[1].style.flexShrink = shrinkVal[opponentTable.children[0].children.length - 1];
        playerTable.children[1].style.flexShrink = shrinkVal[opponentTable.children[0].children.length - 1];
    }
}

function initGameReferences() {
    hand = document.getElementById('player-hand');
    playerTable = document.querySelector('.player-table');
    opponentTable = document.querySelector('.opponent-table');
    turnButton = document.getElementById('turn-button');
    isMyTurn = false;
}

function initEventListeners() {
    initGameReferences();

    if (!document.hasGameListeners) {
        document.hasGameListeners = true;

        document.addEventListener('mousedown', (event) => {
            if (draggedCard || zoomedCard) return;
            const card = event.target.closest('.card, .placed-card');

            if (!card || card.parentNode.id === 'opponent-hand') return;

            if (event.button === 2) {
                zoomedCard = card;
                card.classList.add('zoomed');
                document.addEventListener('mousemove', onMouseMove);
                
                const cardIndex = Array.from(hand.children).indexOf(zoomedCard);
                if (cardIndex !== -1 && typeof socket !== 'undefined') {
                    socket.emit('looking-at-card', { cardIndex: cardIndex });
                }
                return;
            }

            if(isUIBlocked) return;

            if(isAttackPhase) {
                if (event.button === 0 && card.classList.contains('placed-card') && !card.parentElement.parentElement.classList.contains('opponent-table') && !card.dataset.fresh) {
                    card.classList.toggle('ready');
                }
                return; 
            }

            if(card.parentNode.parentNode.classList.contains('player-table')
            || card.parentNode.parentNode.classList.contains('opponent-table')
            || card.parentNode.classList.contains('card-container'))
                return;
            
            if (event.button === 0) {
                cardId = card.dataset.cardId;
                console.log(cardId);
                draggedCard = card;

                isEnoughMana = (manaLeft - draggedCard.dataset.cardCost) >= 0;

                draggedCard.after(placeholder);
                draggedCard.classList.add('dragging');

                draggedCard.style.left = event.clientX + 'px';
                draggedCard.style.top = event.clientY + 'px';

                moveCardInHand(event, false);
                document.addEventListener('mousemove', onMouseMove);
            }
        });

        document.addEventListener('mouseup', (event) => {
            if (zoomedCard) {
                zoomedCard.classList.remove('zoomed');
                zoomedCard = null;
                if (typeof socket !== 'undefined') {
                    socket.emit('stop-looking');
                }
                if (!draggedCard) {
                    document.removeEventListener('mousemove', onMouseMove);
                }
            }

            if (!draggedCard) return;
            document.removeEventListener('mousemove', onMouseMove);
            
            const currentCard = draggedCard;
            
            let side;
            let CardWasCorrected = false;
            let cardWasPlaced = false;

            if(isOverTable && isMyTurn && isEnoughMana) {
                manaLeft -= Number(currentCard.dataset.cardCost);
                console.log(manaLeft + 1);
                [...hand.children].forEach(c => c.classList.remove('wide'));
                document.querySelectorAll('.hidden').forEach(el => el.remove());  
                
                if(playerTable.children[1].children.length <= 0) {
                    cardWasPlaced = true;
                    playerTable.children[1].appendChild(placeholder);
                    CardWasCorrected = true;
                    side = 'middle';
                }   
                else {
                    if (!selectedTableSide) {
                        if(playerTable.children[2].children.length < 4) {
                            cardWasPlaced = true;
                            playerTable.children[2].appendChild(placeholder);
                            side ='right';
                        }
                    } else {
                        if(playerTable.children[0].children.length < 4) {
                            cardWasPlaced = true;
                            playerTable.children[0].appendChild(placeholder);
                            side ='left';
                        }
                    }
                }

                const cardImgSrc = currentCard.querySelector('.cardImage').src.split('/').pop();

                if (typeof socket !== 'undefined' && cardWasPlaced) {
                    socket.emit('placed-card', { 
                        side: side,
                        cardId: cardId,
                        cardData: cardImgSrc
                    });
                }
            }
            
            const placeholderCords = placeholder.getBoundingClientRect();

            currentCard.style.transition = `all ${animSpeed}s ease-out`;
            currentCard.style.transform = 'translate(0, 0) rotate(0deg) scale(1.0)';
            currentCard.dataset.fresh = true;

            currentCard.style.left = (selectedTableSide && isOverTable && isEnoughMana && isMyTurn && !CardWasCorrected) 
            ? placeholderCords.left - 126 + 'px' 
            : placeholderCords.left + 'px';
            currentCard.style.top = placeholderCords.top - 2 + 'px';

            draggedCard = null;

            setTimeout(() => {
                currentCard.classList.remove('dragging');
                currentCard.style.transition = '';
                currentCard.style.position = '';
                currentCard.style.left = '';
                currentCard.style.top = '';
                currentCard.style.transform = '';

                if (placeholder.parentNode)
                    placeholder.replaceWith(currentCard);

                rescaleTable();

                const allCards = hand.querySelectorAll('.card');
                allCards.forEach(c => {
                    c.classList.remove('zoomed', 'wide', 'animated');
                });
                hand.classList.remove('animated', 'extended');
                
                if(cardWasPlaced) {
                    const playerSide = document.querySelector('.player-side');
                    rescaleHand(playerSide.children);
                    const manaText = document.getElementById('player-mana-span');
                    currentCard.classList.remove('card');
                    currentCard.classList.add('placed-card');
                    manaText.textContent = manaLeft;
                }
            }, animSpeed * 1000);
        });

        document.addEventListener('contextmenu', (event) => {
            event.preventDefault();
        });
    }

    if (turnButton) {
        turnButton.onclick = (e) => {
            if (!isMyTurn) return;
            e.preventDefault();
            const leftSide = Array.from(playerTable.children[0].children).reverse();
            const middleSide = Array.from(playerTable.children[1].children);
            const rightSide = Array.from(playerTable.children[2].children);
            let cardsArr = leftSide.concat(middleSide);
            cardsArr = cardsArr.concat(rightSide);

            cardsArr.forEach(card => {
                if(!card.dataset.fresh) {
                    if(!card.classList.contains('hidden'))
                        card.classList.add('available');
                }
            })
            const availableCards = cardsArr.filter(card => card.classList.contains('available'));
            turnButton.textContent = 'end turn';
            if(availableCards.length <= 0) isAttackPhase = true;

            if(isAttackPhase) {      
                turnButton.textContent = 'attack';      
                const attackingCards = cardsArr.filter(card  => {
                    return card.classList.contains('ready');
                });

                const attackingIds = attackingCards.map(card => card.dataset.cardId);
                
                cardsArr.forEach(card => {
                    card.classList.remove('ready', 'available');
                })
                
                const attackingIndices = [];

                attackingCards.forEach(card => {
                    attackingIndices.push(cardsArr.indexOf(card));
                })

                const totalWaitTime = (0.9 * attackingCards.length * 1000) + (attackSpeed * 1000);
                
                isMyTurn = false;
                updateTurnButtonUI();
                if (typeof socket !== 'undefined') {
                    socket.emit('end-turn', {
                        attackingCards: attackingIds,
                        attackingIndices: attackingIndices,
                        waitTime: totalWaitTime
                    });
                }
                const freshCards = document.querySelectorAll('[data-fresh="true"]');
                freshCards.forEach(card => card.dataset.fresh = '');
                toggleTurn(false);
            }
            isAttackPhase = !isAttackPhase;
        };
    }

    updateTurnButtonUI();
}

function replaceCardWith(tableDiv, card) {
    return new Promise((resolve) => {
        const startCords = card.getBoundingClientRect();

        const fakeCard = document.createElement('div');
        fakeCard.classList.add('card', 'hidden');
        card.parentNode.insertBefore(fakeCard, card);

        card.style.position = 'absolute';
        console.log()
        if(startCords.height < 161) {
            card.style.width = startCords.width + 'px';
            card.style.height = startCords.height + 'px';
        }
        card.style.left = startCords.left + 'px';
        card.style.top = startCords.top + 'px';
        card.style.zIndex = 1000;
        
        card.style.transition = 'left 0.3s ease-out, top 0.3s ease-out';

        const targetCords = tableDiv.getBoundingClientRect();

        requestAnimationFrame(() => {
            card.style.left = targetCords.left + 'px';
            card.style.top = targetCords.top + 'px';
        });

        setTimeout(() => {
            card.style.position = '';
            card.style.width = '';
            card.style.height = '';
            card.style.left = '';
            card.style.top = '';
            card.style.transition = '';
            card.style.zIndex = '';
            card.id = tableDiv.id;
            tableDiv.replaceWith(card);
            resolve();
        }, 300);
    });
}
async function arrangeTableCards(tableDiv) {
    isUIBlocked = true;
    if(tableDiv.children[1].firstChild === null) return;
    
    let leftAlive = Array.from(tableDiv.children[0].children)
        .filter(card => !card.classList.contains('hidden'));

    let rightAlive = Array.from(tableDiv.children[2].children)
        .filter(card => !card.classList.contains('hidden'));

    if(tableDiv.children[1].firstChild.classList.contains('hidden')) {
        if(rightAlive.length > 0) {
            await replaceCardWith(
                tableDiv.children[1].children[0],
                rightAlive[0]
            );
        }
        else if(leftAlive.length > 0) {
            await replaceCardWith(
                tableDiv.children[1].children[0],
                leftAlive[0]
            );
        }
    }

    leftAlive = Array.from(tableDiv.children[0].children)
        .filter(card => !card.classList.contains('hidden'));

    rightAlive = Array.from(tableDiv.children[2].children)
        .filter(card => !card.classList.contains('hidden'));

    for (let i = 0; i < leftAlive.length; i++) {
        let card = leftAlive[i];
        if(Array.from(tableDiv.children[0].children).indexOf(card) > i) {
            await replaceCardWith(tableDiv.children[0].children[i], card);
        }
    }

    for (let i = 0; i < rightAlive.length; i++) {
        let card = rightAlive[i];
        if(Array.from(tableDiv.children[2].children).indexOf(card) > i) {
            await replaceCardWith(tableDiv.children[2].children[i], card);
        }
    }
    isUIBlocked = false;
}

function playAnimation(isMyAttack = true) {
    if (!gameState.battles || gameState.battles.attackersInfo.length <= 0) return;
    isUIBlocked = true;
    const attackers = gameState.battles.attackersInfo;
    const defenders = gameState.battles.defendersInfo;

    attackers.forEach((item, i) => {
        const attackerCard = document.querySelector(`[data-card-id="${attackers[i].id}"]`);
        const defenderCard = document.querySelector(`[data-card-id="${defenders[i].id}"]`);

        if (attackerCard) {
            setTimeout(() => {
                const healthSpan = (isMyAttack) ? 'opponent-health-span' : 'player-health-span';
                const attackerDiscard = (isMyAttack) ? 'player-discard' : 'opponent-discard';
                const defenderDiscard = (!isMyAttack) ? 'player-discard' : 'opponent-discard';

                const longRange = (isMyAttack) ? 'long-attack' : 'opponent-long-attack';
                const shortRange = (isMyAttack) ? 'short-attack' : 'opponent-short-attack';
                const anim = (defenderCard) ? shortRange : longRange;
                attackerCard.classList.add(anim);

                setTimeout(() => {
                    let cardCords;
                    const img = document.createElement('img');
                    let heightOffset = 0;
                    if(!defenderCard) {
                        cardCords = attackerCard.getBoundingClientRect();
                        heightOffset = (isMyAttack) ? -50 : 50;
                        const healthEl = document.getElementById(healthSpan);
                        healthEl.textContent = defenders[i].hp;
                        targetElement = healthEl.parentElement;
                    } else {
                        cardCords = defenderCard.getBoundingClientRect();
                        attackerCard.querySelector('.card-health-div').children[0].textContent = `def:${attackers[i].hp}`;
                        defenderCard.querySelector('.card-health-div').children[0].textContent = `def:${defenders[i].hp}`;
                    }
                    const sources = ['pow', 'bang', 'cool', 'ouch', 'wham', 'wow' , 'zap'];
                    const randomIndex = Math.floor(Math.random() * sources.length);
                    const randomPhrase = sources[randomIndex];

                    img.src = `assets/icons/${randomPhrase}.png`;
                    img.style.top = (isMyAttack) ? cardCords.bottom + heightOffset + 'px' : cardCords.top + heightOffset + 'px';
                    img.style.left = cardCords.left + 225 + 'px';
                    img.classList.add('pow-effect');
                    
                    document.body.appendChild(img);

                    setTimeout(() => {
                        img.remove();
                    }, 500);
                }, 0.53 * 1000);
                setTimeout(() => {
                    attackerCard.classList.remove(anim);

                    if(attackers[i].hp <= 0)
                        replaceCardWith(document.getElementById(attackerDiscard), attackerCard);
                    if(defenders[i].hp <= 0)
                        replaceCardWith(document.getElementById(defenderDiscard), defenderCard);

                }, attackSpeed * 1000);
            }, 0.9 * (i + 1) * 1000);
        }
    });

    setTimeout(async () => {
        await Promise.all([
            arrangeTableCards(playerTable),
            arrangeTableCards(opponentTable)
        ]);
        rescaleTable();
        isUIBlocked = false;
    }, 1 * (attackers.length + 1.5) * 1000);
}

window.rescaleTable = rescaleTable;
window.replaceCardWith = replaceCardWith;
window.arrangeTableCards = arrangeTableCards;
window.playAnimation = playAnimation;
window.initEventListeners = initEventListeners;

function restoreGameState(state) {
    document.getElementById('player-mana-span').textContent = state.you.mana;
    manaLeft = state.you.mana;
    document.getElementById('player-health-span').textContent = state.you.hp;

    document.getElementById('opponent-mana-span').textContent = state.opponent.mana;
    document.getElementById('opponent-health-span').textContent = state.opponent.hp;
    document.querySelector('#player-profile-pic').src = gameState.you.avatar;
    document.querySelector('#player-name').textContent = gameState.you.name;
    document.querySelector('#opponent-profile-pic').src = gameState.opponent.avatar;
    document.querySelector('#opponent-name').textContent = gameState.opponent.name;

    playerHand.innerHTML = '';
    opponentHand.innerHTML = '';
    
    const lanes = ['left', 'middle', 'right'];
    lanes.forEach(lane => {
        document.getElementById(`player-${lane}-table`).innerHTML = '';
        document.getElementById(`opponent-${lane}-table`).innerHTML = '';
    });

    state.you.hand.forEach(cardData => {
        const card = spawnCard(cardData);
        playerHand.appendChild(card);
        flipCard(card, false);
    });

    state.opponent.hand.forEach(cardData => {
        const card = spawnCard(cardData);
        card.dataset.cardName = cardData.alias;
        opponentHand.appendChild(card);
    });

    lanes.forEach(lane => {
        const playerLaneDiv = document.getElementById(`player-${lane}-table`);
        const opponentLaneDiv = document.getElementById(`opponent-${lane}-table`);

        state.you.lanes[lane].forEach(cardData => {
            const card = spawnCard(cardData);
            card.classList.remove('card');
            card.classList.add('placed-card');
            flipCard(card, false);
            playerLaneDiv.appendChild(card);
        });

        state.opponent.lanes[lane].forEach(cardData => {
            const card = spawnCard(cardData);
            card.classList.remove('card');
            card.classList.add('placed-card');
            flipCard(card, false);
            opponentLaneDiv.appendChild(card);
        });
    });

    rescaleTable();
    rescaleHand(document.querySelector('.player-side').children);
    rescaleHand(document.querySelector('.opponent-side').children);
    
    console.log(">>> Game state fully restored!");
}

function updateTurnButtonUI() {
    if (!turnButton) return;
    
    turnButton.disabled = !window.isMyTurn; 
    
    if (window.isMyTurn) {
        if (isAttackPhase) {
            turnButton.style.background = '#2ecc71';
        } else {
            turnButton.style.background = '#ffcc00';
        }
    } else {
        turnButton.style.background = '';
    }
}

function toggleTurn(myTurn) {
    window.isMyTurn = myTurn;

    if (!myTurn) {
        isAttackPhase = false;
        
        document.querySelectorAll('.placed-card').forEach(card => {
            card.classList.remove('available', 'ready');
        });

        if (turnButton) {
            turnButton.disabled = true;
            turnButton.style.background = '';
            turnButton.textContent = 'enemy turn';
        }
        return;
    }
    
    if (turnButton) {
        turnButton.disabled = false;
        isAttackPhase = false;

        const leftSide = playerTable ? Array.from(playerTable.children[0].children) : [];
        const middleSide = playerTable ? Array.from(playerTable.children[1].children) : [];
        const rightSide = playerTable ? Array.from(playerTable.children[2].children) : [];
        const cardsArr = leftSide.concat(middleSide).concat(rightSide);
        
        const attackableCards = cardsArr.filter(card => !card.dataset.fresh && !card.classList.contains('hidden'));

        turnButton.textContent = 'attack';
        turnButton.style.background = '#ffcc00'; 
    }
}

window.toggleTurn = toggleTurn;
window.restoreGameState = restoreGameState;