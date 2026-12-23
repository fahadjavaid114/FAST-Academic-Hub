require('dotenv').config();
const express = require('express');
const cors = require('cors');

const marksRoutes = require('./routes/marks');
const queryRoutes = require('./routes/queries');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '2mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.path.split('/').slice(0, 3).join('/')}`);
  next();
});

const connectDB = require('./middleware/db');

// Apply Database Connection Middleware to all API routes
app.use('/api', connectDB);

// Routes
app.use('/api/marks', marksRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('FAST Student Portal API is running');
});

// Export for Vercel serverless
module.exports = app;

// Start server only if not imported (local development)
if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}
