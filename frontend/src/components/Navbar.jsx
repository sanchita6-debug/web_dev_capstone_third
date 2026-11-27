import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api, rupees } from '../api';
import { useAuth } from '../context/AuthContext';

const links = {
  passenger: [['/', 'Find ride', '🔍'], ['/my-bookings', 'Trips', '🎫'], ['/wallet', 'Wallet', '👛']],
  driver: [['/', 'Search', '🔍'], ['/post-ride', 'Offer', '➕'], ['/my-rides', 'Rides', '🚗'], ['/requests', 'Requests', '🙋'], ['/earnings', 'Earnings', '📈']],
  admin: [['/', 'Rides', '🔍'], ['/admin', 'Admin', '🛠']],
};

function Bell() {
  const nav = useNavigate();
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const load = () => api('/notifications').then(setData).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);

  const toggle = async () => {
    setOpen(!open);
    if (!open && data.unread) { await api('/notifications/read', { method: 'PATCH' }); setTimeout(load, 1500); }
  };
  return (
    <div className="bell">
      <button className="icon-btn" aria-label="Notifications" onClick={toggle}>🔔{data.unread > 0 && <b className="dot">{data.unread}</b>}</button>
      {open && (
        <div className="drop">
          {data.items.length === 0 && <p className="muted pad">You're all caught up.</p>}
          {data.items.map((n) => (
            <button key={n._id} className={`note ${n.read ? '' : 'new'}`} onClick={() => { setOpen(false); n.link && nav(n.link); }}>
              <strong>{n.title}</strong><span>{n.body}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const items = user ? links[user.role] : [['/', 'Find ride', '🔍']];
  return (
    <>
      <header className="nav">
        <NavLink to="/" className="brand">Ride<span>Together</span></NavLink>
        <nav className="nav-links">
          {items.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              {user.role !== 'admin' && <NavLink to="/wallet" className="chip">👛 {rupees(user.wallet)}</NavLink>}
              <Bell />
              <button className="btn ghost sm" onClick={() => { logout(); nav('/login'); }}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="btn yellow sm">Sign up</NavLink>
            </>
          )}
        </div>
      </header>
      {user && (
        <nav className="tabbar">
          {items.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/'}><span>{icon}</span>{label}</NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
