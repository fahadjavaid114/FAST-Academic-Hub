const express = require('express');
const router = express.Router();
const Marks = require('../models/Marks');

// Route for Teacher to upload a batch of marks (from Excel)
router.post('/upload', async (req, res) => {
  try {
    const { marksData, teacherId, courseName } = req.body;
    
    // Structure expected:
    // marksData: [{ rollNo, studentName, obtainedMarks, totalMarks }, ...]

    if (!marksData || !Array.isArray(marksData) || marksData.length === 0) {
      return res.status(400).json({ error: 'No marks data provided' });
    }

    // append teacherId and courseName to each record
    const formattedData = marksData.map((record) => {
      // Very basic validation matching schema requirements
      if (!record.rollNo || !record.studentName || record.obtainedMarks == null || record.totalMarks == null) {
        throw new Error(`Invalid record format found for Roll No: ${record.rollNo || 'Unknown'}`);
      }

      return {
        ...record,
        teacherId,
        courseName
      };
    });

    // Save batch to database
    // update if rollNo+courseName already exists, otherwise insert (Upsert)
    const operations = formattedData.map(record => ({
      updateOne: {
        filter: { rollNo: record.rollNo, courseName: record.courseName },
        update: { $set: record },
        upsert: true
      }
    }));

    await Marks.bulkWrite(operations);

    res.status(200).json({ message: `Successfully uploaded/updated ${marksData.length} records.` });
  } catch (error) {
    console.error('Error uploading marks:', error);
    res.status(500).json({ error: error.message || 'Failed to upload marks' });
  }
});

// Route for students to view their marks
router.get('/:rollNo', async (req, res) => {
  try {
    const { rollNo } = req.params;
    const marks = await Marks.find({ rollNo });
    res.status(200).json(marks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch marks' });
  }
});

// Route for teachers to view marks of a course
router.get('/course/:courseName', async (req, res) => {
  try {
     const { courseName } = req.params;
     const marks = await Marks.find({ courseName });
     res.status(200).json(marks);
  } catch(error) {
     res.status(500).json({ error: 'Failed to fetch marks for course' });
  }
});

module.exports = router;
