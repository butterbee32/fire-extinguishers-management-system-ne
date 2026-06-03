/**
 * FEMS - SMTP and dev-console email delivery.
 * Exports sendEmail, sendOtpEmail, isSmtpConfigured.
 */

const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  if (user && !host) {
    console.warn(
      '[Email] SMTP_USER is set but SMTP_HOST is empty — OTP emails are NOT sent over the network, only printed to this console.'
    );
  }
  return Boolean(host && user);
}

function isDevEmailLog() {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.OTP_LOG_TO_CONSOLE === 'true'
  );
}

function logEmailToConsole({ to, subject, text }) {
  console.log('\n========== EMAIL ==========');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(text);
  console.log('===========================\n');
}

async function sendEmail({ to, subject, text }) {
  if (isDevEmailLog()) {
    logEmailToConsole({ to, subject, text });
  }

  if (!isSmtpConfigured()) {
    return { mode: isDevEmailLog() ? 'console' : 'skipped' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
    });
    console.log(`[Email] Sent via SMTP to ${to} (${info.messageId || 'ok'})`);
    return { mode: 'smtp' };
  } catch (err) {
    console.error('[Email] SMTP send failed:', err.message);
    if (isDevEmailLog()) {
      console.log('[Email] OTP is in the console block above — use that code.');
      return { mode: 'console-fallback' };
    }
    throw err;
  }
}

async function sendOtpEmail(email, otp, purpose = 'verification') {
  const subject =
    purpose === 'password_reset'
      ? 'TZW FEMS — Password reset code'
      : 'TZW FEMS — Email verification code';
  const text = `Your verification code is: ${otp}\n\nThis code expires in 15 minutes.\n\n— TZW LTD Fire Extinguisher Management System`;
  return sendEmail({ to: email, subject, text });
}

module.exports = { sendEmail, sendOtpEmail, isSmtpConfigured };
