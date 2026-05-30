const nodemailer = require('nodemailer');
const { getSettings } = require('./database');

function setupTransporter(customEmail, customPass) {
  const settings = getSettings();
  const emailUser = customEmail || process.env.EMAIL_SENDER;
  const emailPass = customPass || process.env.EMAIL_PASSWORD;

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: emailUser, pass: emailPass },
    tls: { rejectUnauthorized: false }
  });
}

async function sendAppealEmail(to, subject, htmlContent, customEmail, customPass) {
  const transporter = setupTransporter(customEmail, customPass);
  return transporter.sendMail({
    from: customEmail || process.env.EMAIL_SENDER,
    to,
    subject,
    html: htmlContent
  });
}

module.exports = { setupTransporter, sendAppealEmail };
