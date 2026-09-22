const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
require('dotenv').config();

connectDB();

const app = express();

const normalizeOrigin = (url) => String(url).replace(/\/+$/, '');

const allowedOrigins = [
  process.env.CLIENT_URL,
  'https://sop-frontend-six.vercel.app',
  'http://localhost:5173',
  'http://localhost:5174'
].filter(Boolean).map(normalizeOrigin);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const requestOrigin = normalizeOrigin(origin);
    if (allowedOrigins.includes(requestOrigin)) return callback(null, true);
    if (/^http:\/\/localhost:\d+$/.test(requestOrigin)) return callback(null, true);
    // This project's Vercel frontend only: sop-frontend.vercel.app and
    // sop-frontend-<hash>-<team>.vercel.app / sop-frontend-*.vercel.app
    if (/^https:\/\/sop-frontend(-[a-z0-9]+)*\.vercel\.app$/.test(requestOrigin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/users', require('./src/routes/user.routes'));
app.use('/api/departments', require('./src/routes/department.routes'));
app.use('/api/sops', require('./src/routes/sop.routes'));
app.use('/api/approvals', require('./src/routes/approval.routes'));

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

app.use((error, req, res, next) => {
  console.error('Unhandled error:', error.message);

  if (error.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate field value'
    });
  }

  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map(val => val.message).join(', ');
    return res.status(400).json({
      success: false,
      message
    });
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
