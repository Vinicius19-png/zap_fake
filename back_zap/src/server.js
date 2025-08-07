const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

const users = {};
const chatHistory = {};
const unread = {};

function emitUsers() {
  io.emit('users', Object.keys(users).map(name => ({
    name,
    photo: users[name].photo,
    unreadByRoom: unread
  })));
}

io.on('connection', socket => {
  socket.on('join', data => {
    const { name, photo } = data;
    socket.data.name = name;
    users[name] = { id: socket.id, photo: photo || null };
    socket.join(name);
    emitUsers();
  });

  socket.on('startChat', other => {
    const me = socket.data.name;
    if (!me || !users[other]) return;
    const room = [me, other].sort().join('--');
    socket.join(room);
    chatHistory[room] = chatHistory[room] || [];
    unread[room] = unread[room] || {};
    unread[room][me] = unread[room][me] || 0;
    unread[room][other] = unread[room][other] || 0;
    io.to(users[other].id).emit('invite', { room, from: me });
    emitUsers();
  });

  socket.on('acceptChat', ({ room }) => {
    socket.join(room);
    unread[room][socket.data.name] = 0;
    emitUsers();
  });

  socket.on('getHistory', ({ room }) => {
    socket.emit('history', { room, history: chatHistory[room] || [] });
  });

  socket.on('message', ({ name: from, message, room }) => {
    if (!room || !message?.trim()) return;
    const ts = new Date().toISOString();
    chatHistory[room].push({ from, message, ts });
    const other = room.split('--').find(u => u !== from);
    if (other && unread[room]) unread[room][other]++;
    io.to(room).emit('message', { from, message, ts, room });
    emitUsers();
  });

  socket.on('disconnect', () => {
    const n = socket.data.name;
    delete users[n];
    emitUsers();
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
