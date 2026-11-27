import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'passenger', gender: 'male' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try { await register(form); nav('/'); } catch (err) { setError(err.message); }
  };

  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>Join RideTogether</h1>
      {error && <p className="error">{error}</p>}
      <div className="seg">
        {[['passenger', 'I need a ride'], ['driver', 'I offer rides']].map(([r, t]) => (
          <label key={r} className={form.role === r ? 'on' : ''}>
            <input type="radio" name="role" checked={form.role === r} onChange={() => setForm({ ...form, role: r })} />{t}
          </label>
        ))}
      </div>
      <label>Full name<input required value={form.name} onChange={set('name')} /></label>
      <div className="two">
        <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
        <label>Gender<select value={form.gender} onChange={set('gender')}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
      </div>
      <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
      <label>Password (6+ characters)<input type="password" minLength={6} required value={form.password} onChange={set('password')} /></label>
      <button className="btn">Create account</button>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
