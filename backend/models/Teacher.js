const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    match: /@.*example\.test$/, // Must end with example.test (basic validation)
  },
  department: {
    type: String,
    default: 'Computer Science',
  },
  password: {
    type: String,
    required: true,
  }
}, { timestamps: true });

module.exports = mongoose.model('Teacher', teacherSchema);
