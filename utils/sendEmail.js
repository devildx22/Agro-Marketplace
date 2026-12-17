async function sendEmail({ to, subject, text }) {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    console.log(`[email skipped - not configured] To: ${to} | Subject: ${subject}`);
    return { skipped: true };
  }
  let nodemailer;
  try { nodemailer = require('nodemailer'); }
  catch { console.log('[email skipped] Run: npm install nodemailer'); return { skipped: true }; }
  const transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT) || 587,
    secure: Number(EMAIL_PORT) === 465,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });
  await transporter.sendMail({ from: EMAIL_FROM || EMAIL_USER, to, subject, text });
  console.log(`[email sent] To: ${to} | Subject: ${subject}`);
  return { sent: true };
}
module.exports = { sendEmail };