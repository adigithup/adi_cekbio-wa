require('dotenv').config();
const { createServer } = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { initAllDb } = require('./config/database');
const { logger } = require('./utils/logger');

const PORT = process.env.PORT || 3000;

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

// Simpan io ke app agar bisa diakses di controller
app.set('io', io);

io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Inisialisasi database
initAllDb();

httpServer.listen(PORT, () => {
  logger.info(`✅ ADI FIX MERAH WEBSET berjalan di port ${PORT}`);
});

module.exports = { io };
