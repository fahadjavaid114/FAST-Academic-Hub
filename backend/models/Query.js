const mongoose = require('mongoose');

const querySchema = new mongoose.Schema({
  rollNo: {
    type: String,
    required: true,
    match: /^\d{2}[A-Z]-\d{4}$/, // e.g. 99F-0001
  },
  courseName: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Pending', 'Resolved'],
    default: 'Pending',
  },
  reply: {
    type: String,
    default: '',
  },
  teacherId: {
    type: String,
    required: true,
  },
  teacherName: {
    type: String,
    default: 'Teacher',
  }
}, { timestamps: true });

module.exports = mongoose.model('Query', querySchema);
