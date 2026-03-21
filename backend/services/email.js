const nodemailer = require('nodemailer');

let transporter;

const isMailConfigured = () => (
  Boolean(process.env.SMTP_HOST)
  && Boolean(process.env.SMTP_PORT)
  && Boolean(process.env.SMTP_USER)
  && Boolean(process.env.SMTP_PASS)
);

const getTransporter = () => {
  if (transporter) return transporter;

  if (!isMailConfigured()) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  return transporter;
};

const sendPasswordResetOtpEmail = async ({ to, otp }) => {
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: 'Email service is not configured'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await client.sendMail({
    from,
    to,
    subject: 'Educatta Password Reset OTP',
    text: `Your Educatta password reset OTP is ${otp}. It is valid for 10 minutes. If you did not request this, ignore this email.`,
    html: `<p>Your Educatta password reset OTP is:</p><h2 style="letter-spacing:2px;">${otp}</h2><p>This code is valid for <strong>10 minutes</strong>.</p><p>If you did not request this, you can ignore this email.</p>`
  });

  return { sent: true };
};

module.exports = {
  sendPasswordResetOtpEmail,
  isMailConfigured
};
