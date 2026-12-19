const STORE_ID = process.env.SSLC_STORE_ID;
const STORE_PASSWORD = process.env.SSLC_STORE_PASSWORD;
const BASE = process.env.SSLC_LIVE === 'true'
  ? 'https://securepay.sslcommerz.com'
  : 'https://sandbox.sslcommerz.com';

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:1353';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Real SSLCommerz when keys exist, otherwise the built-in simulated gateway
const MODE = STORE_ID && STORE_PASSWORD ? 'sslcommerz' : 'mock';

async function createGatewaySession({ tranId, amount, productName, customer }) {
  if (MODE === 'mock') {
    return `${BACKEND_URL}/api/payments/mock-gateway/${tranId}`;
  }

  const body = new URLSearchParams({
    store_id: STORE_ID,
    store_passwd: STORE_PASSWORD,
    total_amount: String(amount),
    currency: 'BDT',
    tran_id: tranId,
    success_url: `${BACKEND_URL}/api/payments/success`,
    fail_url: `${BACKEND_URL}/api/payments/fail`,
    cancel_url: `${BACKEND_URL}/api/payments/cancel`,
    cus_name: customer.name || 'Customer',
    cus_email: customer.email || 'customer@example.com',
    cus_add1: customer.address || 'Dhaka',
    cus_city: customer.city || 'Dhaka',
    cus_country: 'Bangladesh',
    cus_phone: customer.phone || '01700000000',
    shipping_method: 'NO',
    product_name: productName,
    product_category: 'Agro',
    product_profile: 'general'
  });

  const response = await fetch(`${BASE}/gwprocess/v4/api.php`, { method: 'POST', body });
  const data = await response.json();
  if (data.status !== 'SUCCESS' || !data.GatewayPageURL) {
    throw new Error(data.failedreason || 'The payment gateway rejected the request.');
  }
  return data.GatewayPageURL;
}

// Server-side check: never trust the browser redirect alone
async function validateTransaction(valId, payment) {
  if (MODE === 'mock') return valId === `MOCK-${payment.tranId}`;

  const query = new URLSearchParams({
    val_id: valId,
    store_id: STORE_ID,
    store_passwd: STORE_PASSWORD,
    format: 'json'
  });
  const response = await fetch(`${BASE}/validator/api/validationserverAPI.php?${query}`);
  const data = await response.json();

  return ['VALID', 'VALIDATED'].includes(data.status)
    && data.tran_id === payment.tranId
    && Math.abs(Number(data.amount) - payment.amount) < 0.01;
}

module.exports = { MODE, FRONTEND_URL, BACKEND_URL, createGatewaySession, validateTransaction };
