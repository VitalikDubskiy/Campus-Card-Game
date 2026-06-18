const express = require('express');
const cookieParser = require('cookie-parser');
const routes = require('./routes/router');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const cookie = require('cookie');
const checkToken = require('./controllers/token');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const Room = require("./scripts/room");
const Queue = require("./scripts/queue");

app.use(express.static(path.join(__dirname, 'public/styles')));
app.use('/scripts', express.static(path.join(__dirname, 'scripts')));
app.use('/assets', express.static(path.join(__dirname, 'public/assets')));

app.use(express.json());
app.use(cookieParser());

app.use('/', routes);

const onlinePlayers = new Map();
const matchmaking = new Queue();

const disconnectTimeouts = new Map();
const activeRooms = new Map();

io.on('connection', (socket) => {
    const header = socket.handshake.headers.cookie;
    if (!header) return socket.disconnect();

    const cookies = cookie.parse(header);
    const user = checkToken(cookies.token);

    if (!user) return socket.disconnect();

    const userId = user.id;
    socket.user = user;

    if (disconnectTimeouts.has(userId)) {
        clearTimeout(disconnectTimeouts.get(userId));
        disconnectTimeouts.delete(userId);
        console.log(`User ${user.username} returned`);
    }

    if (activeRooms.has(userId)) {
        const room = activeRooms.get(userId);
        
        const oldSocket = room.players[userId]?.socket;
        if (oldSocket && oldSocket.id !== socket.id) {
            oldSocket.leave(room.name);
            room.clearEventListeners(oldSocket);
            oldSocket.emit('shame-disconnect', 'Disconnected');
        }

        socket.join(room.name);

        room.reconnectPlayer(userId, socket);
        
        console.log(`User ${user.username} switched active socket to room ${room.name}`);
        
        socket.emit('join-room', { 
            roomname: `${room.player1Name} VS ${room.player2Name}`,
            reconnect: true 
        });
    }

    if (!onlinePlayers.has(userId)) {
        onlinePlayers.set(userId, new Set());
    }

    onlinePlayers.get(userId).add(socket.id);

    console.log(`\nConnected: ${user.username}`);

    if (matchmaking.has(userId)) {
        console.log(`User ${user.username} reconnected. Sending matchmaking status.`);
        socket.emit('matchmaking');
    }

    socket.on("join-matchmaking", () => {
        if (!matchmaking.has(userId)) {
            matchmaking.add(userId);
            console.log(`User ${socket.user.username} joined the queue. Total: ${matchmaking.size}`);
        }

        socket.emit('matchmaking');

        if (matchmaking.size >= 2) {
            const player1Id = matchmaking.shift();
            const player2Id = matchmaking.shift();

            const p1SocketIds = [...onlinePlayers.get(player1Id)];
            const p2SocketIds = [...onlinePlayers.get(player2Id)];

            const p1SocketId = p1SocketIds[p1SocketIds.length - 1];
            const p2SocketId = p2SocketIds[p2SocketIds.length - 1];

            const socket1 = io.sockets.sockets.get(p1SocketId);
            const socket2 = io.sockets.sockets.get(p2SocketId);

            const player1 = {id: player1Id, socket: socket1}
            const player2 = {id: player2Id, socket: socket2}

            if (socket1 && socket2) {
                const roomName = `room_${player1.socket.user.username}_${player2.socket.user.username}`;
                
                socket1.join(roomName);
                socket2.join(roomName);

                p1SocketIds.forEach(sid => { if(sid !== p1SocketId) io.sockets.sockets.get(sid)?.leave(roomName) });
                p2SocketIds.forEach(sid => { if(sid !== p2SocketId) io.sockets.sockets.get(sid)?.leave(roomName) });

                const newRoom = new Room(roomName, player1, player2, io, (finishedPlayerIds) => {
                    finishedPlayerIds.forEach(id => activeRooms.delete(id));
                    console.log(`\n<<< ROOM CLOSED: ${roomName}`);
                });
                console.log(`\n>>> ROOM CREATED: ${newRoom.player1Name} VS ${newRoom.player2Name}`);
                console.log(`Total queue size: ${matchmaking.size}`);
                
                io.to(roomName).emit('join-room', { roomname: `${newRoom.player1Name} VS ${newRoom.player2Name}` });
                
                activeRooms.set(player1Id, newRoom);
                activeRooms.set(player2Id, newRoom);
                
                socket1.emit('leave-matchmaking');
                socket2.emit('leave-matchmaking');
            }
        }
    });

    socket.on('leave-matchmaking', () => {
        if (matchmaking.has(userId)) {
            matchmaking.remove(userId);
            console.log(`User ${socket.user.username} left the queue. Total: ${matchmaking.size}`);
        }
        socket.emit('leave-matchmaking');
    })

    socket.on('disconnect', () => {
        const userSockets = onlinePlayers.get(userId);
        if (userSockets) {
            userSockets.delete(socket.id);
            
            console.log(`Disconnected ${user.username}'s socket.`);

           if (userSockets.size === 0) {
                const timeout = setTimeout(() => {
                    onlinePlayers.delete(userId);
                    matchmaking.remove(userId);
                    disconnectTimeouts.delete(userId);
                    console.log(`User ${user.username} has been offline for 20s.`);

                    if (activeRooms.has(userId)) {
                        const room = activeRooms.get(userId);
                        room.handlePlayerAbandon(userId);
                    }
                }, 20000);

                disconnectTimeouts.set(userId, timeout);
            }
        }
    });
});

app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'views', 'lost.html'));
});

server.listen(3000, () => {
    console.log('Server is listening on port 3000');
});