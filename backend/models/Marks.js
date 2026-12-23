const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema({
  courseName: {
    type: String,
    required: true,
  },
  rollNo: {
    type: String,
    required: true,
    match: /^\d{2}[A-Z]-\d{4}$/, // e.g. 99F-0001
  },
  studentName: {
    type: String,
    required: true,
  },
  obtainedMarks: {
    type: Number,
    required: true,
  },
  totalMarks: {
    type: Number,
    required: true,
  },
  teacherId: {
    type: String,
    required: true, // Simplified teacher linking
  }
}, { timestamps: true });

module.exports = mongoose.model('Marks', marksSchema);
