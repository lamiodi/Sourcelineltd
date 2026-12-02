const express = require('express');
const crypto = require('crypto');
const { Resend } = require('resend');
const rateLimit = require('express-rate-limit');
const verifyToken = require('../middleware/authMiddleware');
require('dotenv').config();

const router = express.Router();

const DEFAULT_SENDER_EMAIL =
  (process.env.ADMIN_SENDER_EMAIL && process.env.ADMIN_SENDER_EMAIL.trim()) ||
  'fajimi.adebayo@sourcelinelimited.com';
const DEFAULT_SENDER_NAME =
  (process.env.ADMIN_SENDER_NAME && process.env.ADMIN_SENDER_NAME.trim()) ||
  'Fajimi Adebayo — Sourceline Limited';

const MAX_RECIPIENTS = 50;
const MAX_HISTORY = 50;

let injectedResendClient = undefined;
const defaultResendClient = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function getResendClient() {
  return injectedResendClient !== undefined ? injectedResendClient : defaultResendClient;
}

// Allow unit/integration tests to inject a mock Resend client
router.setResendClient = (client) => {
  injectedResendClient = client;
};

const sentHistory = [];

const emailSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many email send requests. Please wait a few minutes and try again.' }
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function parseRecipientList(input) {
  let rawItems = [];
  if (Array.isArray(input)) {
    rawItems = input.map((item) => String(item ?? ''));
  } else if (typeof input === 'string') {
    rawItems = input.split(/[,;\r\n]+/);
  }

  const seen = new Set();
  const result = [];
  for (const item of rawItems) {
    const cleaned = item.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
  }
  return result;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml({ subject, message, recipientName, branded = true }) {
  const safeSubject = escapeHtml(subject);
  const safeName = escapeHtml(recipientName ? recipientName.trim() : '');
  const safeMessageHtml = escapeHtml(message).replace(/\r\n|\r|\n/g, '<br />');
  const greetingBlock = safeName
    ? `<p style="margin: 0 0 14px 0;">Dear <strong>${safeName}</strong>,</p>`
    : '';

  if (!branded) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 640px; color: #1e293b; line-height: 1.6; font-size: 14px;">
        ${greetingBlock}
        <div>${safeMessageHtml}</div>
      </div>
    `;
  }

  return `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color: #000440; line-height: 1.6; font-size: 14px;">
      <div style="background-color: #000440; padding: 22px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #ffffff; margin: 0; font-size: 20px;">Sourceline Limited</h2>
        <p style="color: #FF6806; margin: 4px 0 0 0; font-size: 13px; font-weight: bold;">${safeSubject}</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px; background-color: #ffffff;">
        ${greetingBlock}
        <div style="color: #1e293b;">${safeMessageHtml}</div>
        <div style="margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
          <p style="margin: 0; font-weight: bold; color: #000440;">Fajimi Adebayo Suraj</p>
          <p style="margin: 2px 0 0 0;">CEO &amp; Principal Surveyor, Sourceline Limited</p>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">
            Email: <a href="mailto:${escapeHtml(DEFAULT_SENDER_EMAIL)}" style="color: #000440;">${escapeHtml(DEFAULT_SENDER_EMAIL)}</a>
            &nbsp;|&nbsp; Tel: +234 803 461 8227
          </p>
          <p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b;">
            Crown Court Terrace Vintage Estate, Sangotedo, Lagos State
          </p>
        </div>
      </div>
    </div>
  `;
}

function buildEmailText({ message, recipientName, branded = true }) {
  const trimmedName = recipientName ? String(recipientName).trim() : '';
  const greeting = trimmedName ? `Dear ${trimmedName},\n\n` : '';
  const signature = branded
    ? `\n\n--\nFajimi Adebayo Suraj\nCEO & Principal Surveyor, Sourceline Limited\n${DEFAULT_SENDER_EMAIL} | +234 803 461 8227\nCrown Court Terrace Vintage Estate, Sangotedo, Lagos State`
    : '';
  return `${greeting}${String(message ?? '').trim()}${signature}`;
}

/**
 * GET /api/email/config
 * Returns locked sender identity & provider availability (Admin only).
 */
router.get('/config', verifyToken, (req, res) => {
  res.json({
    senderEmail: DEFAULT_SENDER_EMAIL,
    senderName: DEFAULT_SENDER_NAME,
    provider: 'Resend',
    configured: Boolean(getResendClient())
  });
});

/**
 * GET /api/email/history
 * Returns recent admin-sent emails from this server session (Admin only).
 */
router.get('/history', verifyToken, (req, res) => {
  res.json(sentHistory);
});

/**
 * POST /api/email/send
 * Composes and sends an official email from fajimi.adebayo@sourcelinelimited.com (Admin only).
 */
router.post('/send', verifyToken, emailSendLimiter, async (req, res) => {
  try {
    const {
      to: rawTo,
      cc: rawCc,
      bcc: rawBcc,
      subject: rawSubject,
      message: rawMessage,
      recipientName = '',
      branded = true
    } = req.body || {};

    const to = parseRecipientList(rawTo);
    const cc = parseRecipientList(rawCc);
    const bcc = parseRecipientList(rawBcc);

    if (to.length === 0) {
      return res.status(400).json({ message: 'Please provide at least one recipient email address in "To".' });
    }

    const allRecipients = [...to, ...cc, ...bcc];
    const invalidEmails = allRecipients.filter((email) => !isValidEmail(email));
    if (invalidEmails.length > 0) {
      return res.status(400).json({
        message: `Invalid email address(es): ${invalidEmails.join(', ')}`,
        invalidEmails
      });
    }

    const uniqueTotal = new Set(allRecipients).size;
    if (uniqueTotal > MAX_RECIPIENTS) {
      return res.status(400).json({
        message: `Too many recipients (${uniqueTotal}). A maximum of ${MAX_RECIPIENTS} unique recipients is allowed per email.`
      });
    }

    const cleanSubject = String(rawSubject ?? '').replace(/[\r\n]+/g, ' ').trim();
    if (!cleanSubject) {
      return res.status(400).json({ message: 'Email subject is required.' });
    }
    if (cleanSubject.length > 200) {
      return res.status(400).json({ message: 'Email subject must be 200 characters or fewer.' });
    }

    const cleanMessage = String(rawMessage ?? '').trim();
    if (!cleanMessage) {
      return res.status(400).json({ message: 'Email message body is required.' });
    }
    if (cleanMessage.length > 20000) {
      return res.status(400).json({ message: 'Email message body must be 20,000 characters or fewer.' });
    }

    const client = getResendClient();
    if (!client) {
      return res.status(503).json({
        message: 'Email delivery service (RESEND_API_KEY) is not configured on the server.'
      });
    }

    const useBranded = branded !== false;
    const payload = {
      from: `${DEFAULT_SENDER_NAME} <${DEFAULT_SENDER_EMAIL}>`,
      replyTo: DEFAULT_SENDER_EMAIL,
      to,
      subject: cleanSubject,
      html: buildEmailHtml({
        subject: cleanSubject,
        message: cleanMessage,
        recipientName,
        branded: useBranded
      }),
      text: buildEmailText({
        message: cleanMessage,
        recipientName,
        branded: useBranded
      })
    };

    if (cc.length > 0) payload.cc = cc;
    if (bcc.length > 0) payload.bcc = bcc;

    const result = await client.emails.send(payload);
    if (result && result.error) {
      return res.status(502).json({
        message: result.error.message || 'Resend rejected the email request.'
      });
    }

    const record = {
      id: (result && result.data && result.data.id) || crypto.randomUUID(),
      from: DEFAULT_SENDER_EMAIL,
      to,
      cc,
      bcc,
      subject: cleanSubject,
      sentAt: new Date().toISOString(),
      status: 'sent'
    };

    sentHistory.unshift(record);
    if (sentHistory.length > MAX_HISTORY) {
      sentHistory.length = MAX_HISTORY;
    }

    return res.status(200).json({
      success: true,
      message: 'Email sent successfully!',
      data: record
    });
  } catch (err) {
    console.error('[Admin Email] Send error:', err.message);
    return res.status(500).json({
      message: err.message || 'An unexpected error occurred while sending the email.'
    });
  }
});

module.exports = router;
