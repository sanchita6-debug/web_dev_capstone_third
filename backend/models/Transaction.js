const mongoose = require('mongoose');
module.exports = mongoose.model('Transaction', new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['topup', 'hold', 'refund', 'earning'], required: true },
    amount: { type: Number, required: true }, // signed: negative = money out
    balanceAfter: Number,
    note: String,
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  },
  { timestamps: true }
));
