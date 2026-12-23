const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Teacher = require('../models/Teacher');

// Create a new course
router.post('/create', async (req, res) => {
  try {
    const { courseName, teacherEmail, teacherName } = req.body;
    if (!courseName || !teacherEmail) {
      return res.status(400).json({ error: 'Course name and teacher email are required.' });
    }

    const existing = await Course.findOne({ courseName, teacherEmail });
    if (existing) {
      return res.status(400).json({ error: 'You already have a course with this name.' });
    }

    const course = new Course({ 
      courseName, 
      teacherEmail, 
      teacherName: teacherName || 'Teacher',
      columns: [], 
      students: [] 
    });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    console.error('Course creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all courses for a teacher
router.get('/teacher/:email', async (req, res) => {
  try {
    const courses = await Course.find({ teacherEmail: req.params.email }).sort({ createdAt: -1 });
    res.status(200).json(courses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get a single course by ID
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    // Calculate statistics
    const statistics = calculateCourseStats(course);
    
    // Use JSON safe conversion to preserve Map fields for the frontend
    const courseObj = JSON.parse(JSON.stringify(course));
    courseObj.statistics = statistics;

    res.status(200).json(courseObj);
  } catch (error) {
    console.error('Fetch course error:', error);
    res.status(500).json({ error: 'Failed to fetch course' });
  }
});

// Upload students from Excel (auto-detect columns)
router.post('/:id/upload', async (req, res) => {
  try {
    const { students, columns } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Merge new columns with existing ones (avoid duplicates)
    const existingCols = new Set(course.columns);
    columns.forEach(col => existingCols.add(col));
    course.columns = Array.from(existingCols);

    // Add/update students
    students.forEach(newStudent => {
      const existingIndex = course.students.findIndex(s => s.rollNo === newStudent.rollNo);
      if (existingIndex >= 0) {
        // Update existing student marks (merge)
        const existingMarks = course.students[existingIndex].marks || new Map();
        Object.entries(newStudent.marks || {}).forEach(([key, val]) => {
          existingMarks.set(key, val);
        });
        course.students[existingIndex].marks = existingMarks;
        if (newStudent.name) course.students[existingIndex].name = newStudent.name;
      } else {
        // Add new student
        course.students.push({
          rollNo: newStudent.rollNo,
          name: newStudent.name || '',
          marks: new Map(Object.entries(newStudent.marks || {})),
        });
      }
    });

    await course.save();
    res.status(200).json(course);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add a single student manually
router.post('/:id/student', async (req, res) => {
  try {
    const { rollNo, name, marks } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existingIndex = course.students.findIndex(s => s.rollNo === rollNo);
    if (existingIndex >= 0) {
      return res.status(400).json({ error: 'Student with this roll number already exists in this course.' });
    }

    course.students.push({ 
      rollNo, 
      name: name || '', 
      marks: new Map(Object.entries(marks || {})) 
    });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a new column to a course
router.post('/:id/column', async (req, res) => {
  try {
    const { columnName, totalMarks } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (course.columns.includes(columnName)) {
      return res.status(400).json({ error: 'Column already exists.' });
    }

    course.columns.push(columnName);
    if (totalMarks !== undefined && totalMarks !== null && !isNaN(totalMarks)) {
      if (!course.columnTotalMarks) course.columnTotalMarks = new Map();
      course.columnTotalMarks.set(columnName, Number(totalMarks));
      course.markModified('columnTotalMarks');
    }
    await course.save();
    console.log(`[COURSE] Added column ${columnName} with total marks ${totalMarks}`);
    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a column from a course
router.delete('/:id/column', async (req, res) => {
  try {
    const { columnName } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Remove from columns list
    course.columns = course.columns.filter(col => col !== columnName);

    // Remove from all students' marks maps
    course.students.forEach(student => {
      if (student.marks) {
        student.marks.delete(columnName);
      }
    });

    await course.save();
    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update total marks for a column
router.put('/:id/column/total-marks', async (req, res) => {
  try {
    const { columnName, totalMarks } = req.body;
    console.log(`[COURSE] Updating total marks for ${columnName} in course ${req.params.id} to ${totalMarks}`);
    
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (!course.columnTotalMarks) course.columnTotalMarks = new Map();
    
    const numericTotal = Number(totalMarks);
    if (isNaN(numericTotal)) {
      return res.status(400).json({ error: 'Invalid total marks value' });
    }

    course.columnTotalMarks.set(columnName, numericTotal);
    
    // Explicitly mark as modified for Map fields
    course.markModified('columnTotalMarks');
    
    await course.save();
    console.log(`[COURSE] Successfully updated total marks for ${columnName}`);
    res.status(200).json(course);
  } catch (error) {
    console.error('[COURSE ERROR] Update total marks:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a student's marks in a course
router.put('/:id/student/:rollNo', async (req, res) => {
  try {
    const { marks } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const student = course.students.find(s => s.rollNo === req.params.rollNo);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    Object.entries(marks).forEach(([key, val]) => {
      student.marks.set(key, val);
    });

    await course.save();
    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear all data from a course
router.post('/:id/clear', async (req, res) => {
  try {
    console.log(`[COURSE] Clearing data for course ${req.params.id}`);
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    course.columns = [];
    course.students = [];
    
    if (course.columnTotalMarks) {
      course.columnTotalMarks.clear();
    } else {
      course.columnTotalMarks = new Map();
    }
    
    course.markModified('columns');
    course.markModified('students');
    course.markModified('columnTotalMarks');

    await course.save();
    console.log(`[COURSE] Successfully cleared data for ${req.params.id}`);
    res.status(200).json(course);
  } catch (error) {
    console.error('[COURSE ERROR] Clear data:', error);
    res.status(500).json({ error: 'Failed to clear course data: ' + error.message });
  }
});

// Delete a course
router.delete('/:id', async (req, res) => {
  try {
    await Course.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete course' });
  }
});

// Rename a column in a course
router.put('/:id/column/rename', async (req, res) => {
  try {
    const { oldName, newName } = req.body;
    if (!oldName || !newName) return res.status(400).json({ error: 'Old and new names are required' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (course.columns.includes(newName)) {
      return res.status(400).json({ error: 'A column with the new name already exists' });
    }

    // Update columns array
    course.columns = course.columns.map(col => col === oldName ? newName : col);

    // Update all students' marks
    course.students.forEach(student => {
      if (student.marks && student.marks.has(oldName)) {
        const val = student.marks.get(oldName);
        student.marks.delete(oldName);
        student.marks.set(newName, val);
      }
    });

    // Update total marks map
    if (course.columnTotalMarks && course.columnTotalMarks.has(oldName)) {
      const totalVal = course.columnTotalMarks.get(oldName);
      course.columnTotalMarks.delete(oldName);
      course.columnTotalMarks.set(newName, totalVal);
    }

    course.markModified('columns');
    course.markModified('students');
    course.markModified('columnTotalMarks');

    await course.save();
    res.status(200).json(course);
  } catch (error) {
    console.error('Rename column error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a specific student from a course
router.delete('/:id/student/:rollNo', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    course.students = course.students.filter(s => s.rollNo !== req.params.rollNo);
    await course.save();
    res.status(200).json({ message: 'Student removed from course' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete student' });
  }
});

// Get all courses containing a specific student roll number (for student dashboard)
router.get('/student/:rollNo', async (req, res) => {
  try {
    const courses = await Course.find({ 'students.rollNo': req.params.rollNo });
    
    // Fetch all teachers for these courses to get latest names
    const teacherEmails = [...new Set(courses.map(c => c.teacherEmail))];
    const teachers = await Teacher.find({ email: { $in: teacherEmails } });
    const teacherMap = {};
    teachers.forEach(t => { teacherMap[t.email] = t.fullName; });

    const result = courses.map(course => {
      const student = course.students.find(s => s.rollNo === req.params.rollNo);
      const statistics = calculateCourseStats(course);
      
      // JSON safe conversion for student courses
      const courseObj = JSON.parse(JSON.stringify(course));

      return {
        _id: courseObj._id,
        courseName: courseObj.courseName,
        teacherEmail: courseObj.teacherEmail,
        teacherName: teacherMap[courseObj.teacherEmail] || courseObj.teacherName || 'Instructor',
        columns: courseObj.columns,
        columnTotalMarks: courseObj.columnTotalMarks,
        studentData: courseObj.students.find(s => s.rollNo === req.params.rollNo),
        statistics: statistics,
      };
    });
    res.status(200).json(result);
  } catch (error) {
    console.error('[COURSE ERROR] Student dashboard fetch:', error);
    res.status(500).json({ error: 'Failed to fetch student courses' });
  }
});

/**
 * Helper to calculate min, max, and avg for each column in a course
 */
function calculateCourseStats(course) {
  const stats = {};
  if (!course.columns || !course.students) return stats;

  course.columns.forEach(col => {
    const marks = course.students
      .map(s => {
        // Handle Map or plain object
        const val = (s.marks instanceof Map) ? s.marks.get(col) : s.marks[col];
        return parseFloat(val);
      })
      .filter(m => !isNaN(m));

    if (marks.length > 0) {
      stats[col] = {
        min: Math.min(...marks),
        max: Math.max(...marks),
        avg: parseFloat((marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(2))
      };
    } else {
      stats[col] = { min: 0, max: 0, avg: 0 };
    }
  });
  return stats;
}

module.exports = router;
