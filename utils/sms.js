const PROVIDER = process.env.SMS_PROVIDER || 'mock';
const API_KEY = process.env.SMS_API_KEY;
const SENDER_ID = process.env.SMS_SENDER_ID;

const SMS_MODE = PROVIDER === 'bulksmsbd' && API_KEY && SENDER_ID ? 'bulksmsbd' : 'mock';

const ERRORS = {
  1001: 'Invalid phone number',
  1002: 'Sender ID is not correct or is disabled',
  1007: 'Insufficient SMS balance',
  1011: 'User or API key not found'
};

// `to` is in the format 8801XXXXXXXXX
async function sendSms(to, message) {
  if (SMS_MODE === 'mock') {
    console.log(`[MOCK SMS] to ${to}: ${message}`);
    return;
  }

  const query = new URLSearchParams({
    api_key: API_KEY,
    type: 'text',
    number: to,
    senderid: SENDER_ID,
    message
  });
  const response = await fetch(`https://bulksmsbd.net/api/smsapi?${query}`);
  const text = await response.text();

  let code;
  try { code = Number(JSON.parse(text).response_code); } catch { code = Number.parseInt(text, 10); }

  if (code !== 202) { // 202 = submitted successfully
    console.error(`[SMS FAILED] to ${to}: code ${code} (${ERRORS[code] || 'unknown'}) raw: ${text.slice(0, 200)}`);
    throw new Error(`SMS gateway rejected the message (code ${code}).`);
  }
  console.log(`[SMS SENT] to ${to}`);
}

module.exports = { SMS_MODE, sendSms };
