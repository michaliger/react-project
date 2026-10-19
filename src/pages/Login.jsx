import React, { useState } from 'react';
import AuthLayout, { authInputClass } from '../components/common/AuthLayout';
import { API_URL } from '../utils/config';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus({ type: 'info', text: 'מתחברת...' });

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus({ type: 'error', text: data.message || 'שגיאה בהתחברות' });
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setStatus({ type: 'success', text: 'התחברת בהצלחה!' });
      setTimeout(() => { window.location.href = '/series'; }, 1500);
    } catch {
      setStatus({ type: 'error', text: 'אין חיבור לשרת. נא לנסות שוב בעוד רגע.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="התחברות"
      status={status}
      submitLabel="התחברי"
      busy={busy}
      onSubmit={handleSubmit}
      footer={<>אין לך חשבון? <a href="/register" className="underline hover:text-white font-bold">להרשמה</a></>}
    >
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="דוא״ל" aria-label="דוא״ל" required className={authInputClass} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="סיסמה" aria-label="סיסמה" required className={authInputClass} />
    </AuthLayout>
  );
}
