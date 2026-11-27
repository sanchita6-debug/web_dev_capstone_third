const Transaction = require('../models/Transaction');
const wallet = require('../services/wallet');
const { asyncHandler, httpError } = require('../utils/helpers');

exports.getWallet = asyncHandler(async (req, res) => {
  const txns = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30);
  res.json({ balance: req.user.wallet, transactions: txns });
});

// Simulated top-up (no real payment gateway). Swap in Razorpay/Stripe here for production.
exports.topup = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount < 10 || amount > 10000) throw httpError(400, 'Top up between ₹10 and ₹10,000');
  const balance = await wallet.credit(req.user._id, amount, 'topup', 'Wallet top-up');
  res.json({ balance });
});
