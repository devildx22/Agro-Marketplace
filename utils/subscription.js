const Subscription = require('../models/Subscription');

const PLANS = {
  monthly: { label: 'Monthly', price: 299, days: 30 },
  yearly: { label: 'Yearly', price: 2999, days: 365 }
};
const DAY_MS = 24 * 60 * 60 * 1000;

async function getSubscriptionStatus(userId) {
  const sub = await Subscription.findOne({ user: userId });
  if (!sub) return { active: false, plan: null, expiresAt: null, daysLeft: 0 };

  const now = new Date();
  const active = sub.expiresAt > now;
  if (!active && sub.status === 'active') {
    sub.status = 'expired';
    await sub.save();
  }
  return {
    active,
    plan: sub.plan,
    expiresAt: sub.expiresAt,
    daysLeft: active ? Math.ceil((sub.expiresAt - now) / DAY_MS) : 0
  };
}

// Buying again while active extends from the current expiry date
async function activateSubscription(userId, plan) {
  const now = new Date();
  const existing = await Subscription.findOne({ user: userId });
  const stillActive = existing && existing.expiresAt > now;
  const start = stillActive ? existing.expiresAt : now;

  return Subscription.findOneAndUpdate(
    { user: userId },
    {
      plan,
      status: 'active',
      startedAt: stillActive ? existing.startedAt : now,
      expiresAt: new Date(start.getTime() + PLANS[plan].days * DAY_MS)
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

// Automatic expiry sweep, once an hour
async function expireOverdue() {
  await Subscription.updateMany(
    { status: 'active', expiresAt: { $lte: new Date() } },
    { status: 'expired' }
  );
}
setInterval(() => expireOverdue().catch(() => {}), 60 * 60 * 1000).unref();

// Gate: farmers without an active plan cannot use Price Trends
async function requireActiveSubscription(req, res, next) {
  try {
    if (req.user?.role !== 'farmer') return next();
    const status = await getSubscriptionStatus(req.user._id);
    if (status.active) return next();
    return res.status(402).json({
      message: 'A premium subscription is required to view Price Trends.',
      code: 'SUBSCRIPTION_REQUIRED'
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { PLANS, getSubscriptionStatus, activateSubscription, requireActiveSubscription };
