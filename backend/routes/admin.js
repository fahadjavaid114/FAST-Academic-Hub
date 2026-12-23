const express = require('express');
const router = express.Router();
const Teacher = require('../models/Teacher');
const {hashPassword} = require('../utils/passwords');
const { sendEmail } = require('../utils/mailer');

// The fixed admin email
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.test';

// Create a new teacher
router.post('/teachers', async (req, res) => {
  try {
    console.log('--- Teacher Creation Request Received ---');


    const { fullName, email, department, password, adminEmail } = req.body;
    if (typeof email !== 'string' || !/^[^@\s]+@example\.test$/i.test(email) || typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({error: 'Use a synthetic example.test email and an 8–128 character password.'});

    if (adminEmail !== ADMIN_EMAIL) {
      console.log('Auth check failed:', adminEmail, 'vs', ADMIN_EMAIL);
      return res.status(403).json({ error: 'Unauthorized. Only admin can create teachers.' });
    }

    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'All fields (name, email, password) are required.' });
    }

    if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      return res.status(400).json({ error: 'This email is reserved for the Portal Admin and cannot be assigned to a teacher.' });
    }

    const existing = await Teacher.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'A teacher with this email already exists.' });
    }

    const newTeacher = new Teacher({
      fullName,
      email,
      department,
      password: hashPassword(password)
    });

    console.log('Attempting to save to MongoDB...');
    await newTeacher.save();
    console.log('Teacher saved successfully!');

    // --- SEND EMAIL ---
    try {
      await sendEmail({
        to: email,
        subject: 'FAST Student Portal - Your Teacher Credentials',
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #00A86B;">Welcome to FAST Portal, ${fullName}!</h2>
            <p>Your teacher profile has been created. Use the credentials below to login:</p>
            <div style="background: #f4f4f4; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Password:</strong> ${password}</p>
            </div>
            <p>Access the portal here: <a href="http://localhost:5173/">FAST Student Portal</a></p>
            <hr/>
            <p style="font-size: 0.8rem; color: #666;">This is an automated message from the Admin Dashboard.</p>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Failed to email teacher credentials:', emailErr.message);
      // Still return success for teacher creation
    }

    res.status(201).json({ message: 'Teacher demo profile created. No email sent.', teacher: { _id: newTeacher._id, fullName, email, department } });
  } catch (error) {
    console.error('SERVER ERROR LOG:', error);
    res.status(500).json({ error: 'Database Error: ' + (error.message || 'Unknown error') });
  }
});

// Get all teachers
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await Teacher.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json(teachers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch teachers' });
  }
});

// Delete a teacher
router.delete('/teachers/:id', async (req, res) => {
  try {
    const adminEmail = req.query.adminEmail || req.body.adminEmail; 

    if (adminEmail !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    await Teacher.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Teacher removed successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete teacher' });
  }
});

module.exports = router;
