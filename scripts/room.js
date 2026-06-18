const cardsModule = require("../models/cards");
const usersModule = require("../models/users")
const matchModule = require("../models/matches");

class Room {
    constructor(name, player1, player2, io, onGameEnd) {
        this.name = name;
        this.io = io;
        this.onGameEnd = onGameEnd;

        this.players = {
            [player1.id]: { socket: player1.socket, name: player1.socket.user.username,
                avatar: player1.socket.user.avatar
             },
            [player2.id]: { socket: player2.socket, name: player2.socket.user.username,
                avatar: player2.socket.user.avatar
             }
        };

        this.player1Name = player1.socket.user.username; 
        this.player2Name = player2.socket.user.username;
        
        this.playerIds = [player1.id, player2.id];
        this.cardId = 0;
        this.readyPlayers = new Set(); 
        this.receivedStates = 0;
        
        this.matchStarted = false;

        this.setupEventListeners(player1.id);
        this.setupEventListeners(player2.id);
    }

    setupEventListeners(userId) {
        const player = this.players[userId];
        const socket = player.socket;

        this.clearEventListeners(socket);
        
        socket.on('player-ready', () => {
            this.readyPlayers.add(userId);
            if (this.readyPlayers.size === 2 && !this.matchStarted) {
                this.startMatch();
                this.matchStarted = true;
            }
        });

        socket.on('looking-at-card', (data) => {
            socket.broadcast.to(this.name).emit('opponent-looking-at-card', data);
        });

        socket.on('stop-looking', () => {
            socket.broadcast.to(this.name).emit('opponent-stop-looking');
        });

        socket.on('placed-card', (data) => {
            const cardData = this.gameState[userId].hand.find(cardObject => cardObject.id == data.cardId);

            if (cardData) {
                const side = data.side; 

                if (this.gameState[userId].lanes[side]) {
                    this.gameState[userId].lanes[side].push(cardData);
                    const cardIndex = this.gameState[userId].hand.findIndex(cardObject => cardObject === cardData);
                    this.gameState[userId].hand.splice(cardIndex, 1);
                }
            }
            socket.broadcast.to(this.name).emit('opponent-placed-card', data);
        });

        socket.on('received-state', () => {

            if (!this.lastTurnData && this.turnEndsAt) {

                if (this.currentTurnPlayerId === userId) {
                    socket.emit('turn-started', {
                        turnEndsAt: this.turnEndsAt
                    });
                } else {
                    socket.emit('opponent-turn-started', {
                        turnEndsAt: this.turnEndsAt
                    });
                }

                return;
            }

            this.receivedStates++;

            if (this.receivedStates >= 2 && this.lastTurnData) {

                const turnOwnerSocket = this.players[this.turnOwnerId].socket;

                turnOwnerSocket.broadcast
                    .to(this.name)
                    .emit('opponent-end-turn', this.lastTurnData);

                turnOwnerSocket.emit('play-animation');

                setTimeout(async () => {

                    this.currentTurnPlayerId =
                        this.playerIds.find(id => id !== this.turnOwnerId);

                    const opponent =
                        this.playerIds.find(id => id !== this.currentTurnPlayerId);

                    this.gameState[this.currentTurnPlayerId].mana =
                        Math.min(
                            this.gameState[this.currentTurnPlayerId].mana + 1,
                            9
                        );

                    const currentHand =
                        this.gameState[this.currentTurnPlayerId].hand.length;

                    const cardsToDraw = 5 - currentHand;

                    if (cardsToDraw > 0) {
                        this.drawFromPile(this.currentTurnPlayerId, cardsToDraw);
                    }

                    this.shout("Waiting for mana...");
                    this.syncState();

                    const isGameOver = await this.handleWinCondition();

                    if (!isGameOver) {

                        this.startTimer(30);

                        this.players[this.currentTurnPlayerId]
                            .socket
                            .emit('turn-started', {
                                turnEndsAt: this.turnEndsAt
                            });

                        this.players[opponent]
                            .socket
                            .emit('opponent-turn-started', {
                                turnEndsAt: this.turnEndsAt
                            });
                    }

                }, this.lastTurnData.waitTime);

                this.receivedStates = 0;
                this.lastTurnData = null;
            }
        });
            

        socket.on('end-turn', (data) => {
            if (this.serverTimer) {
                clearTimeout(this.serverTimer);
            }

            this.lastTurnData = data;
            this.turnOwnerId = userId;

            data.battles = this.proccessAttack(data.attackingCards);

            this.shout("Waiting for battles data...");
            this.syncState(data.battles);
        });
    }

    clearEventListeners(socket) {
        socket.removeAllListeners('looking-at-card');
        socket.removeAllListeners('stop-looking');
        socket.removeAllListeners('player-ready');
        socket.removeAllListeners('placed-card');
        socket.removeAllListeners('received-state');
        socket.removeAllListeners('end-turn');
    }

    shout(message) {
        this.io.to(this.name).emit('message', {text: message});
    }

    async startMatch() {
        this.deck = await cardsModule.getAllCards();

        this.gameState = {};
        this.playerIds.forEach(id => {
            this.gameState[id] = { 
                name: this.players[id].name,
                avatar: this.players[id].avatar,
                hp: 30, 
                hand: [],
                lanes: { left: [], middle: [], right: [] },
                mana: 0,
                drawPile: [],
                discardPile: []
            };
        });

        this.fillDrawPile();

        this.shout("Game started!");

        this.currentTurnPlayerId = this.playerIds[Math.floor(Math.random() * this.playerIds.length)];
        const opponent = this.playerIds.find(id => id !== this.currentTurnPlayerId);
        
        this.gameState[this.currentTurnPlayerId].mana =
            Math.min(this.gameState[this.currentTurnPlayerId].mana + 1, 9);
        
        this.playerIds.forEach((id) => {
            this.drawFromPile(id, 5);
        })

        this.shout("Syncing start of a match...");
        this.syncState();

        this.startTimer(30);

        this.players[this.currentTurnPlayerId].socket.emit("turn-started", {turnEndsAt: this.turnEndsAt});
        this.players[opponent].socket.emit('opponent-turn-started', {turnEndsAt: this.turnEndsAt});
    }

    drawFromPile(userId, count) {
        const player = this.players[userId];
        const playersDrawPile = this.gameState[userId].drawPile;
        const hand = this.gameState[userId].hand;

        const drawnCards = [];

        for (let i = 0; i < count; i++) {
            const card = playersDrawPile.shift();
            if (!card) break;

            hand.push(card);
            drawnCards.push(card);
        }

        player.socket.emit('receive-cards', { cards: drawnCards });
        player.socket.to(this.name).emit('opponent-draw', { cards: drawnCards });
    }

    fillDrawPile() {
        this.playerIds.forEach((userId) => {
            const userDrawPile = this.gameState[userId].drawPile;

            const tempDeck = [];

            this.deck.forEach((card) => {
                tempDeck.push(
                    { ...card, id: this.cardId++ },
                    { ...card, id: this.cardId++ }
                );
            });

            for (let i = tempDeck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [tempDeck[i], tempDeck[j]] = [tempDeck[j], tempDeck[i]];
            }

            userDrawPile.push(...tempDeck);
        });
    }

    proccessAttack (cardsIds) {
        const opponent = this.playerIds.find(id => id !== this.currentTurnPlayerId);

        const opponentState = this.gameState[opponent];

        const attackers = [];
        const defenders = [];

        Object.values(opponentState.lanes)
            .flat()
            .forEach(card => {
                defenders.push(
                    this.findCardById(card.id, this.gameState[opponent])
                );
            });
            
        cardsIds.forEach((cardsId) => {
            const found = this.findCardById(cardsId, this.gameState[this.currentTurnPlayerId]);
            if (found) {
                attackers.push(found);
            } else {
                console.warn(`Card ID ${cardsId} not found for attacking player.`);
            }
        });

        const battles = {attackersInfo: [], defendersInfo: []};
        attackers.forEach(attacker => {
            const defenderLane = opponentState.lanes[attacker.lane];

            const defender = defenderLane[attacker.index];
            if (defender) {
                console.log(
                    `Attacker [${attacker.card.alias}] Hits Defender [${defender.alias}]`
                );

                defender.defence_point -= attacker.card.attack_point;
                attacker.card.defence_point -= defender.attack_point;

                console.log(`defender hp: ${defender.defence_point}`)
                console.log(`attacker hp: ${attacker.card.defence_point}`)

                battles.attackersInfo.push({id: attacker.card.id, hp: attacker.card.defence_point});
                battles.defendersInfo.push({id: defender.id, hp: defender.defence_point})
            } else {
                console.log(
                    `Attacker [${attacker.card.alias}] hits face!`
                );

                opponentState.hp -= attacker.card.attack_point;
                console.log(`Opponent HP ${opponentState.hp}`);

                battles.attackersInfo.push({id: attacker.card.id, hp: attacker.card.defence_point});
                battles.defendersInfo.push({id: null, hp: opponentState.hp});
            }
        });

        this.handleDeadCards()

        return battles;
    }

    handleDeadCards() {
        this.playerIds.forEach(id => {
            const lanes = this.gameState[id].lanes;

            for (const side in lanes) {
                lanes[side] = lanes[side].filter(card => card.defence_point > 0);
            }

            if (lanes.middle.length === 0) {
                if (lanes.right.length > 0) {
                    lanes.middle.push(lanes.right.shift());
                } else if (lanes.left.length > 0) {
                    lanes.middle.push(lanes.left.shift());
                }
            }
        });
    }

    findCardById(cardId, playerState) {
        cardId = Number(cardId);

        for (const lane in playerState.lanes) {
            const laneCards = playerState.lanes[lane];

            const cardIndex = laneCards.findIndex(card => card.id === cardId);

            if (cardIndex !== -1) {
                return {
                    lane: lane,
                    index: cardIndex,
                    card: laneCards[cardIndex]
                };
            }
        }
        return null;
    }

    syncState(data) {
        this.playerIds.forEach(id => {
            this.players[id].socket.emit('state-update', {...this.getPublicState(id), battles: data});
        });
    }

    getPublicState(playerId) {
        const opponentId = this.playerIds.find(id => id !== playerId);

        return {
            you: {
                ...this.gameState[playerId]
            },
            opponent: {
                ...this.gameState[opponentId]
            }
        };
    }

    async handleWinCondition() {
        for (const id of this.playerIds) {
            if (this.gameState[id].hp <= 0) {
                const winnerId = this.playerIds.find(playerId => playerId !== id);
                
                if (this.serverTimer) clearTimeout(this.serverTimer);
                console.log(`Player ${this.players[id].name} Lost!`);
                
                this.matchStarted = false; 

                const newmatch = new matchModule({
                    player1_id: this.playerIds[0],
                    player2_id: this.playerIds[1],
                    winner_id: winnerId
                });
                newmatch.save().catch(err => console.error("Save match error:", err));

                await this.writeResults();

                if (typeof this.onGameEnd === 'function') {
                    this.onGameEnd(this.playerIds);
                }
                
                return true;
            }
        }
        return false;
    }

    async writeResults() {
        const winnerId = this.playerIds.find(pId => this.gameState[pId].hp > 0);
        
        for (const pId of this.playerIds) {
            const pointsChange = (pId === winnerId) ? 15 : -15;

            try {
                await usersModule.updatePoints({id: pId , points: pointsChange});
            } catch (err) {
                console.error(`Error while writing data for id:${pId}:`, err);
            }

            if (this.players[pId] && this.players[pId].socket) {
                this.players[pId].socket.emit('game-ended', pointsChange);
            }
            
            this.disconnectUser(pId);
        }
    }

    startTimer(seconds) {
        if (this.serverTimer) {
            clearTimeout(this.serverTimer);
        }

        if (seconds) {
            this.turnDuration = seconds * 1000;
            this.turnEndsAt = Date.now() + this.turnDuration;

            this.serverTimer = setTimeout(() => {
                this.handleTimeoutEndTurn();
            }, this.turnDuration + 1000);
        }
    }

    handleTimeoutEndTurn() {
        if (!this.currentTurnPlayerId) return;

        console.log(`Player ${this.players[this.currentTurnPlayerId].name} ran out of time.`);

        const mockData = {
            attackingCards: [],
            attackingIndices: [],
            waitTime: 1000
        };

        this.lastTurnData = mockData;
        this.turnOwnerId = this.currentTurnPlayerId;

        mockData.battles = this.proccessAttack(mockData.attackingCards);

        this.shout("Time's up! Syncing data...");
        this.syncState(mockData.battles);
    }

    reconnectPlayer(userId, socket) {
        console.log(`[Room] Player ${this.players[userId].name} transferring control to new socket ${socket.id}...`);
        
        if (this.players[userId].socket && this.players[userId].socket.id !== socket.id) {
            this.clearEventListeners(this.players[userId].socket);
            this.players[userId].socket.leave(this.name);
            
            this.players[userId].socket.disconnect(true);
        }

        this.players[userId].socket = socket;

        this.setupEventListeners(userId);

        socket.emit('join-room', { 
            roomname: this.name, 
            reconnect: true 
        });

        if (this.matchStarted) {
            this.shout("updating due to reconnection...");
            this.syncState();
        }
    }

    async handlePlayerAbandon(abandoningUserId) {
        console.log(`[Room] Player ${this.players[abandoningUserId].name} abandoned the match.`);
        
        const winnerId = this.playerIds.find(id => id !== abandoningUserId);

        if (!this.matchStarted) {
            if (this.serverTimer) clearTimeout(this.serverTimer);
            
            const newmatch = new matchModule({
                player1_id: this.playerIds[0],
                player2_id: this.playerIds[1],
                winner_id: winnerId
            });
            newmatch.save();

            this.playerIds.forEach((pId) => {
                const socket = this.players[pId].socket;
                if (socket) {
                    socket.emit('game-ended', pId === winnerId ? 15 : -15);
                    this.disconnectUser(pId);
                }
            });

            if (typeof this.onGameEnd === 'function') {
                this.onGameEnd(this.playerIds);
            }
            return;
        }

        this.gameState[abandoningUserId].hp = 0;
        await this.handleWinCondition();
    }

    disconnectUser(userId) {
        const socket = this.players[userId].socket;
        
        if (socket) {
            this.clearEventListeners(socket);
            socket.leave(this.name);
        }
    }
}

module.exports = Room;