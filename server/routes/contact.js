const express = require('express');
const router = express.Router();
const { Resend } = require('resend');
const { body, validationResult } = require('express-validator');
const verifyToken = require('../middleware/authMiddleware');
const db = require('../db');
require('dotenv').config();

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// POST submit contact form (Public)
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Invalid email address').normalizeEmail(),
    body('phone').optional({ values: 'falsy' }).trim(),
    body('message').optional({ values: 'falsy' }).trim(),
    body('serviceType').optional({ values: 'falsy' }).trim(),
    body('location').optional({ values: 'falsy' }).trim(),
    body('landSize').optional({ values: 'falsy' }).trim(),
    body('urgency').optional({ values: 'falsy' }).trim(),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email = '', phone = '', message = '', serviceType = '', location = '', landSize = '', urgency = '' } = req.body;

    if (!phone && !email) {
      return res.status(400).json({
        errors: [{ msg: 'Please provide a phone number or email address', path: 'phone' }]
      });
    }

    if (!message && !serviceType) {
      return res.status(400).json({
        errors: [{ msg: 'Please select a service or include a message', path: 'serviceType' }]
      });
    }

    // Honeypot: bots that filled the hidden "website" field get a fake
    // success response — nothing is saved and no emails are sent.
    if (req.body.website) {
      console.warn('[Contact] Honeypot triggered — silently discarding submission.');
      return res.status(201).json({
        message: 'Inquiry submitted successfully!',
        data: { name: req.body.name, email: req.body.email || '', created_at: new Date().toISOString() }
      });
    }

    // Compose formatted message including metadata
    const metaParts = [
      serviceType ? `[Service: ${serviceType}]` : null,
      location ? `[Location: ${location}]` : null,
      landSize ? `[Land Size: ${landSize}]` : null,
      urgency ? `[Timeline: ${urgency}]` : null,
    ].filter(Boolean);

    const formattedMessage = metaParts.length > 0
      ? `${metaParts.join(' | ')}${message ? `\n\n${message}` : ''}`
      : message;

    let savedContact = { name, email, phone, message: formattedMessage, created_at: new Date().toISOString() };

    // 1. Save to Database (resilient: log warning if DB connection fails)
    try {
      const result = await db.query(
        'INSERT INTO contacts (name, email, phone, message) VALUES ($1, $2, $3, $4) RETURNING *',
        [name, email || null, phone || null, formattedMessage]
      );
      if (result.rows && result.rows.length > 0) {
        savedContact = result.rows[0];
      }
    } catch (dbErr) {
      console.warn('[Contact] Database insert warning (continuing with email delivery):', dbErr.message);
    }

    // 2. Send Emails via Resend if API key is present
    if (resend) {
      const sender = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const adminEmail = process.env.BOSS_EMAIL || 'fajimi.adebayo@sourcelineltd.com';
      const safeName = escapeHtml(name);
      const safeEmail = escapeHtml(email);
      const safePhone = escapeHtml(phone);
      const safeService = escapeHtml(serviceType || 'Not specified');
      const safeLocation = escapeHtml(location || 'Not specified');
      const safeLandSize = escapeHtml(landSize || 'Not specified');
      const safeUrgency = escapeHtml(urgency || 'Not specified');
      const safeMessage = escapeHtml(message || 'Quick option selection submitted.');

      // Admin alert email
      resend.emails.send({
        from: `Sourceline Inquiries <${sender}>`,
        to: [adminEmail],
        subject: `New Survey Inquiry from ${name}${serviceType ? ` — ${serviceType}` : ''}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; color: #000440; line-height: 1.6;">
            <div style="background-color: #000440; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h2 style="color: #ffffff; margin: 0;">New Survey Inquiry</h2>
              <p style="color: #FF6806; margin: 4px 0 0 0; font-size: 14px;">Sourceline Limited Web Portal</p>
            </div>
            <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
              <p><strong>Name:</strong> ${safeName}</p>
              <p><strong>Email:</strong> ${safeEmail ? `<a href="mailto:${safeEmail}">${safeEmail}</a>` : 'Not provided'}</p>
              <p><strong>Phone:</strong> ${safePhone ? `<a href="tel:${safePhone}">${safePhone}</a>` : 'Not provided'}</p>
              <p><strong>Service Requested:</strong> ${safeService}</p>
              <p><strong>Project Location:</strong> ${safeLocation}</p>
              <p><strong>Land Size:</strong> ${safeLandSize}</p>
              <p><strong>Timeline:</strong> ${safeUrgency}</p>
              <div style="background-color: #f8fafc; padding: 16px; border-left: 4px solid #FF6806; margin-top: 16px; border-radius: 4px;">
                <strong>Message Details:</strong><br />
                <p style="white-space: pre-line; margin: 8px 0 0 0;">${safeMessage}</p>
              </div>
            </div>
          </div>
        `
      }).catch(e => console.error('[Contact] Resend admin error:', e.message));

      // User acknowledgment email (only when an email address was provided)
      if (email) {
        resend.emails.send({
          from: `Sourceline Limited <${sender}>`,
          to: [email],
          subject: 'We have received your survey inquiry — Sourceline Limited',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; color: #000440; line-height: 1.6;">
              <div style="background-color: #000440; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
                <h2 style="color: #ffffff; margin: 0;">Sourceline Limited</h2>
                <p style="color: #FF6806; margin: 4px 0 0 0; font-size: 14px;">Precision Surveying & Geoinformatics</p>
              </div>
              <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
                <p>Dear <strong>${safeName}</strong>,</p>
                <p>Thank you for contacting Sourceline Limited regarding your project.</p>
                <p>Our team of SURCON-registered surveyors and geospatial consultants has received your inquiry. A representative will review your project requirements and attend to you shortly with a structured quotation.</p>
                <p>For immediate assistance or priority dispatch, you can also connect directly with us on WhatsApp at <a href="https://wa.me/2348034618227">+234 803 461 8227</a>.</p>
                <br />
                <p style="margin: 0;">Warm regards,</p>
                <p style="margin: 0; font-weight: bold;">Sourceline Limited Team</p>
                <p style="font-size: 12px; color: #718096; margin-top: 4px;">Crown Court Terrace Vintage Estate, Sangotedo, Lagos State</p>
              </div>
            </div>
          `
        }).catch(e => console.error('[Contact] Resend user error:', e.message));
      }
    }

    res.status(201).json({
      message: 'Inquiry submitted successfully!',
      data: savedContact
    });
  }
);

// GET all contacts (Protected - Admin only)
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM contacts ORDER BY created_at DESC');
    res.json(result.rows || []);
  } catch (err) {
    console.error('[Contact] Error fetching contacts:', err.message);
    res.status(500).json({ message: 'Error retrieving contacts', error: err.message });
  }
});

// UPDATE lead status (Protected - Admin only)
// status: pending | followed_up | quoted | closed
const VALID_STATUSES = ['pending', 'followed_up', 'quoted', 'closed'];

router.put('/:id/status', verifyToken, async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}` });
  }
  try {
    const result = await db.query(
      'UPDATE contacts SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Contact] Error updating status:', err.message);
    res.status(500).json({ message: 'Error updating status', error: err.message });
  }
});

// DELETE a contact (Protected - Admin only)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM contacts WHERE id = $1', [req.params.id]);
    res.json({ message: 'Contact deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

