const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  courseName: {
    type: String,
    required: true,
  },
  teacherEmail: {
    type: String,
    required: true,
  },
  teacherName: {
    type: String,
    default: 'Teacher',
  },
  // Dynamic columns like 'Quiz 1', 'Assignment 1', 'Mids', 'Final Exam'
  columns: [{
    type: String,
  }],
  // Students with dynamic marks stored as a Map
  students: [{
    rollNo: {
      type: String,
      required: true,
      match: /^99F-\d{4}$/
    },
    name: {
      type: String,
      default: '',
    },
    marks: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    }
  }],
  columnTotalMarks: {
    type: Map,
    of: Number,
    default: {},
  },
}, { timestamps: true });

// Compound index: one course name per teacher
courseSchema.index({ courseName: 1, teacherEmail: 1 }, { unique: true });

module.exports = mongoose.model('Course', courseSchema);
