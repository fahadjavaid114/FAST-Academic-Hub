const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Teacher = require('../models/Teacher');
const Token = require('../models/Token');
const { sendEmail } = require('../utils/mailer');

// Fixed admin credentials from .env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.test';
const ADMIN_PASSWORD = process.env.ADMIN_PASS;

// =====================
// ADMIN LOGIN ROUTE
// =====================
router.post('/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (ADMIN_PASSWORD && email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    return res.status(200).json({ message: 'Admin logged in', role: 'admin', email: ADMIN_EMAIL });
  } else {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }
});

// =====================
// TEACHER LOGIN ROUTE
// =====================
router.post('/teacher/login', async (req, res) => {
  try {
    let { email, password } = req.body;
    email = email?.toLowerCase().trim();
    if (!email || !password) return res.status(400).json({ error: 'Please provide both email and password.' });

    const teacher = await Teacher.findOne({ email });
    if (!teacher) return res.status(401).json({ error: 'Invalid email. No teacher profile found.' });
    if (teacher.password !== password) return res.status(401).json({ error: 'Incorrect password.' });

    res.status(200).json({
      message: 'Login successful',
      role: 'teacher',
      email: teacher.email,
      fullName: teacher.fullName
    });
  } catch (error) {
    console.error('Teacher login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// =====================
// STUDENT MAGIC LINK ROUTE
// Student Login - Sends Magic Link
router.post('/student/login', async (req, res) => {
  let { rollNo } = req.body;
  try {
    if (!rollNo) return res.status(400).json({ error: 'Roll number is required.' });
    rollNo = rollNo.toUpperCase().trim();
    
    const digitsOnly = rollNo.replace(/\D/g, ''); 
    const studentEmail = `f${digitsOnly}@example.test`;

    // Secure Token Generation
    const secureToken = crypto.randomBytes(32).toString('hex');
    
    // Clear old tokens for this student and create new one
    await Token.deleteMany({ rollNo });
    await new Token({ rollNo, token: secureToken }).save();

    console.log(`[AUTH] New token created for ${rollNo}: ${secureToken}`);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const magicLink = `${frontendUrl}/student/dashboard?token=${secureToken}`;

    await sendEmail({
      to: studentEmail,
      subject: `FAST Student Portal - Secure Login Link [${new Date().toLocaleTimeString()}]`,
      html: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background-color: #fcfcfc; border: 1px solid #e1e1e1; border-radius: 12px; color: #1a202c;">
          <div style="text-align: center; margin-bottom: 32px;">
            <h1 style="color: #00A86B; margin: 0; font-size: 28px; letter-spacing: -0.02em;">FAST Academic Hub</h1>
          </div>
          
          <div style="background-color: #ffffff; padding: 32px; border-radius: 10px; border: 1px solid #edf2f7;">
            <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
              Hello Student (<strong>${rollNo}</strong>),<br/><br/>
              Click the button below to access your student dashboard safely.
            </p>
            
            <div style="text-align: center; margin: 40px 0;">
              <a href="${magicLink}" style="display: inline-block; padding: 16px 36px; background-color: #00A86B; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 16px;">
                Access My Dashboard
              </a>
            </div>
            
            <p style="font-size: 14px; color: #a0aec0; text-align: center;">
              This link is valid for 2 hours.
            </p>
          </div>
        </div>
      `
    });

    res.status(200).json({ 
      message: 'Magic link sent successfully', 
      sentTo: studentEmail
    });
  } catch (error) {
    console.error('[AUTH ERROR] Student login:', error);
    res.status(500).json({ error: `Failed to send magic link: ${error.message}` });
  }
});

// =====================
// STUDENT TOKEN VERIFY
// =====================
router.post('/student/verify', async (req, res) => {
  try {
    let { token } = req.body;
    if (!token) return res.status(401).json({ error: 'No token provided' });
    token = token.trim();

    console.log(`[AUTH] Verifying Token (len=${token.length}): ${token}`);
    
    // Explicitly find one
    const tokenDoc = await Token.findOne({ token: token });
    
    if (!tokenDoc) {
      console.warn(`[AUTH] TOKEN NOT FOUND in DB for: ${token}`);
      // Log all tokens for debugging (careful with privacy, but useful for local fix)
      const allTokens = await Token.find().limit(5);
      console.log(`[DEBUG] Current DB Tokens count: ${await Token.countDocuments()}`);
      return res.status(401).json({ error: 'Your login link is invalid or has expired. Please request a new one.' });
    }

    console.log(`[AUTH] Token verified successfully for student: ${tokenDoc.rollNo}`);
    res.status(200).json({ rollNo: tokenDoc.rollNo });
  } catch (err) {
    console.error('[AUTH ERROR] Token verify logic failed:', err);
    res.status(500).json({ error: 'Verification system error' });
  }
});

module.exports = router;
