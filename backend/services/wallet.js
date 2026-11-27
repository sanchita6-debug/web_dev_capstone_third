const User = require('../models/User');
const Transaction = require('../models/Transaction');

// Atomic debit: only succeeds when balance is sufficient (no negative wallets, no race).
exports.debit = async (userId, amount, type, note, booking) => {
  const u = await User.findOneAndUpdate({ _id: userId, wallet: { $gte: amount } }, { $inc: { wallet: -amount } }, { new: true });
  if (!u) return false;
  await Transaction.create({ user: userId, type, amount: -amount, balanceAfter: u.wallet, note, booking });
  return true;
};

exports.credit = async (userId, amount, type, note, booking) => {
  const u = await User.findByIdAndUpdate(userId, { $inc: { wallet: amount } }, { new: true });
  await Transaction.create({ user: userId, type, amount, balanceAfter: u.wallet, note, booking });
  return u.wallet;
};
