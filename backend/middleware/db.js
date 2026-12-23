const mongoose = require('mongoose');

const connectDB = async (req, res, next) => {
  if (mongoose.connection.readyState >= 1) {
    return next();
  }

  try {
    if (!/^mongodb:\/\/127\.0\.0\.1:\d+\/academic_hub_demo(?:\?.*)?$/.test(process.env.MONGO_URI || '')) {
      return res.status(503).json({ error: 'Configure an isolated local academic_hub_demo database.' });
    }
    console.log('[DB] Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected successfully!');
    return next();
  } catch (err) {
    console.error('❌ MongoDB connection error:', err);
    return res.status(500).json({ error: 'Database connection failed. Please ensure your IP is whitelisted in MongoDB Atlas.' });
  }
};

module.exports = connectDB;
