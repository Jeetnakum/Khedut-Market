const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? (process.env.CLIENT_URL || 'http://localhost:5173')
      : true,
    methods: ['GET', 'POST'],
  },
});
app.set('io', io);

// Middleware
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? (process.env.CLIENT_URL || 'http://localhost:5173')
    : true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/crops', require('./routes/cropRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/prices', require('./routes/priceRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/demands', require('./routes/demandRoutes'));
app.use('/api/locations', require('./routes/locationRoutes'));
app.use('/api/uploads', require('./routes/uploadRoutes'));
app.use('/api/offers', require('./routes/offerRoutes'));
app.use('/api/saved-crops', require('./routes/savedCropRoutes'));

// Health check (includes MongoDB status)
app.get('/', (req, res) => {
  res.json({
    message: '🌾 Khedut Market API is running!',
    database: mongoose.connection.name,
    dbConnected: mongoose.connection.readyState === 1,
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.name,
    host: mongoose.connection.host,
    dbConnected: mongoose.connection.readyState === 1,
  });
});

// Socket.io connection
require('./socket/socketHandler')(io);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Server Error' });
});

// MongoDB connection + Server start
const PORT = process.env.PORT || 5000;

const { syncGujaratApmcPrices } = require('./utils/apmcSyncService');

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected');
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      // Sync official data.gov.in Gujarat daily APMC rates on boot and every 15 minutes
      syncGujaratApmcPrices({ force: false })
        .then((r) => {
          if (r?.synced) {
            console.log(`📈 Synced ${r.count} live Gujarat APMC prices (data.gov.in)`);
          }
        })
        .catch(() => {});

      const bgSyncTimer = setInterval(() => {
        syncGujaratApmcPrices({ force: true }).catch(() => {});
      }, 15 * 60 * 1000);
      if (bgSyncTimer.unref) bgSyncTimer.unref();
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
