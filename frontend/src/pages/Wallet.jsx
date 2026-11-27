import { useEffect, useState } from 'react';
import { api, fmtDate, rupees } from '../api';
import { useAuth } from '../context/AuthContext';

const labels = { topup: 'Top-up', hold: 'Held for ride', refund: 'Refund', earning: 'Ride earning' };

export default function Wallet() {
  const { refresh } = useAuth();
  const [w, setW] = useState({ balance: 0, transactions: [] });
  const [amount, setAmount] = useState(500);
  const [msg, setMsg] = useState(null);
  const load = () => api('/wallet').then(setW);
  useEffect(() => { load(); }, []);

  const topup = async () => {
    setMsg(null);
    try { await api('/wallet/topup', { method: 'POST', body: { amount: Number(amount) } }); await refresh(); await load(); setMsg({ ok: true, t: `${rupees(amount)} added.` }); }
    catch (e) { setMsg({ t: e.message }); }
  };

  return (
    <div className="detail">
      <div>
        <div className="card wallet-hero"><span>Wallet balance</span><b>{rupees(w.balance)}</b></div>
        <div className="card form">
          <h3 className="tight">Add money</h3>
          <div className="chips">{[100, 250, 500, 1000].map((n) => <button key={n} className={`chip-btn ${Number(amount) === n ? 'on' : ''}`} onClick={() => setAmount(n)}>{rupees(n)}</button>)}</div>
          <label>Amount<input type="number" min="10" max="10000" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.t}</p>}
          <button className="btn yellow wide" onClick={topup}>Add {rupees(amount)}</button>
          <p className="muted small">Demo wallet: no real money moves. Plug in Razorpay or Stripe in <code>walletController.topup</code>.</p>
        </div>
      </div>
      <div>
        <h3>Recent activity</h3>
        {w.transactions.length === 0 && <p className="card muted">No transactions yet.</p>}
        {w.transactions.map((t) => (
          <div className="card txn" key={t._id}>
            <div><strong>{labels[t.type]}</strong><div className="muted small">{t.note} · {fmtDate(t.createdAt)}</div></div>
            <b className={t.amount < 0 ? 'neg' : 'pos'}>{t.amount < 0 ? '−' : '+'}{rupees(Math.abs(t.amount))}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
