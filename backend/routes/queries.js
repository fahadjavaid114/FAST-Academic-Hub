const express = require('express');
const router = express.Router();
const Query = require('../models/Query');
const { sendEmail } = require('../utils/mailer');

// Route for students to create a query
router.post('/create', async (req, res) => {
  try {
    const { rollNo, courseName, message, teacherId, teacherName } = req.body;
    
    if (!rollNo || !courseName || !message || !teacherId) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const newQuery = new Query({
      rollNo,
      courseName,
      message,
      teacherId,
      teacherName: teacherName || 'Teacher'
    });

    await newQuery.save();

    // Send email notification to the teacher
    try {
      const digitsOnly = rollNo.replace(/\D/g, ''); 
      const studentEmail = `f${digitsOnly}@example.test`;

      await sendEmail({
        replyTo: studentEmail,
        to: teacherId, // teacherId is actually the teacher's email
        subject: `FAST Student Portal - New Query from ${rollNo} for ${courseName}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
            <h2 style="color: #00A86B;">New Student Query</h2>
            <p><strong>Course:</strong> ${courseName}</p>
            <p><strong>Student Roll No:</strong> ${rollNo}</p>
            <p><strong>Student Contact:</strong> <a href="mailto:${studentEmail}">${studentEmail}</a></p>
            <hr style="border: 0; border-top: 1px solid #ccc; margin: 20px 0;" />
            <p><strong>Query Message:</strong></p>
            <p style="background: #f9f9f9; padding: 15px; border-radius: 6px;">${message}</p>
            <br/>
            <p>You can reply directly to this email to reach the student, or log in to the <a href="http://localhost:5173/teacher/dashboard" style="color: #00A86B; text-decoration: none;">Teacher Dashboard</a> to resolve it via the portal.</p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Failed to send teacher notification email:', emailErr.message);
      // We don't block the request if the email fails
    }

    res.status(201).json({ message: 'Query submitted successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit query' });
  }
});

// Route for teachers to get queries for their courses
router.get('/teacher/:teacherId', async (req, res) => {
  try {
    const { teacherId } = req.params;
    const queries = await Query.find({ teacherId }).sort({ createdAt: -1 });
    res.status(200).json(queries);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch queries' });
  }
});

// Route for students to view their queries
router.get('/student/:rollNo', async (req, res) => {
  try {
     const { rollNo } = req.params;
     const queries = await Query.find({ rollNo }).sort({ createdAt: -1 });
     res.status(200).json(queries);
  } catch (error) {
     res.status(500).json({ error: 'Failed to fetch queries' });
  }
});

// Route for teacher to reply and resolve a query
router.put('/:id/reply', async (req, res) => {
  try {
    const { id } = req.params;
    const { reply } = req.body;

    const query = await Query.findByIdAndUpdate(
      id,
      { reply, status: 'Resolved' },
      { new: true }
    );

    if (!query) {
       return res.status(404).json({ error: 'Query not found' });
    }
    
    // --- SEND EMAIL NOTIFICATION TO STUDENT ---
    try {
      const digitsOnly = query.rollNo.replace(/\D/g, ''); 
      const studentEmail = `f${digitsOnly}@example.test`;

      await sendEmail({
        to: studentEmail,
        subject: `FAST Student Portal - Teacher Response for ${query.courseName}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
            <h2 style="color: #00A86B;">Teacher Response Received</h2>
            <p>Your teacher, <strong>${query.teacherName}</strong>, has replied to your query regarding <strong>${query.courseName}</strong>.</p>
            <hr style="border: 0; border-top: 1px solid #ccc; margin: 20px 0;" />
            <p><strong>Your Query:</strong></p>
            <p style="background: #f9f9f9; padding: 15px; border-radius: 6px; font-style: italic;">"${query.message}"</p>
            <p><strong>Teacher's Reply:</strong></p>
            <p style="background: #e6f7ef; padding: 15px; border-radius: 6px; border-left: 5px solid #00A86B;">${reply}</p>
            <br/>
            <p>Check your full academic status here: <a href="http://localhost:5173/" style="color: #00A86B; text-decoration: none;">FAST Student Portal</a></p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Failed to send student notification email:', emailErr.message);
    }

    res.status(200).json({ message: 'Query resolved successfully!', query });
  } catch (error) {
    res.status(500).json({ error: 'Failed to resolve query' });
  }
});

module.exports = router;
