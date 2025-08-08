const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const { Figure, King, Unit, Archer, Knight } = require('../shared/Figure');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
//app.use(express.static(path.join(__dirname, 'public')));
//app.use('/shared', express.static('shared'));

// 🔧 Ścieżka do folderu public ZMIENIONA
app.use(express.static(path.join(__dirname, '../public')));

// 🔧 Ścieżka do współdzielonego kodu
app.use('/shared', express.static(path.join(__dirname, '../shared')));


// Importuj handler i podłącz do io
const registerSocketHandlers = require('./socketHandlers');


io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);
  registerSocketHandlers(io, socket);

});


// server.listen(3000, '0.0.0.0', () => console.log('Server running on http://localhost:3000'));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`, `http://localhost:${PORT}`);
});