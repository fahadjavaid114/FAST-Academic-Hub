const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  rollNo: {
    type: String,
    required: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
  },
  createdAt: {
    type: Date,
    default: Date.now
    // expires: 7200, // Temporarily disabled for troubleshooting
  }
}, { collection: 'tokens' });

module.exports = mongoose.model('Token', tokenSchema);
