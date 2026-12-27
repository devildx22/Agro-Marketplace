async function sendEmail({ to, subject, text }) {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    console.log(`[email skipped - not configured] To: ${to} | Subject: ${subject}`);
    return { skipped: true };
  }
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: Number(EMAIL_PORT) || 587,
      secure: Number(EMAIL_PORT) === 465,
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
      connectionTimeout: 3000,
      greetingTimeout: 3000,
      socketTimeout: 5000,
    });
    await transporter.sendMail({ from: EMAIL_FROM || EMAIL_USER, to, subject, text });
    console.log(`[email sent] To: ${to} | Subject: ${subject}`);
    return { sent: true };
  } catch (error) {
    console.warn('[email skipped - SMTP unavailable]', error.message);
    return { skipped: true };
  }
}
module.exports = { sendEmail };