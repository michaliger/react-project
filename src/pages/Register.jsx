import React, { useState } from 'react';
import AuthLayout, { authInputClass } from '../components/common/AuthLayout';
import { API_URL } from '../utils/config';

const MIN_PASSWORD_LENGTH = 6;

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password.trim()) {
      setStatus({ type: 'error', text: 'כל השדות חובה' });
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setStatus({ type: 'error', text: `סיסמה חייבת להיות לפחות ${MIN_PASSWORD_LENGTH} תווים` });
      return;
    }

    setBusy(true);
    setStatus({ type: 'info', text: 'יוצרת חשבון...' });

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password })
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus({ type: 'error', text: data.message || 'שגיאה בהרשמה' });
        return;
      }

      setStatus({ type: 'success', text: 'נרשמת בהצלחה! מועברת להתחברות' });
      setTimeout(() => { window.location.href = '/login'; }, 2000);
    } catch {
      setStatus({ type: 'error', text: 'שגיאה בחיבור לשרת' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="הרשמה"
      status={status}
      submitLabel="צרי חשבון"
      busy={busy}
      onSubmit={handleSubmit}
      footer={<>כבר נרשמת? <a href="/login" className="underline hover:text-white font-bold">להתחברות</a></>}
    >
      <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="שם מלא" aria-label="שם מלא" required className={authInputClass} />
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="דוא״ל" aria-label="דוא״ל" required className={authInputClass} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="סיסמה (לפחות 6 תווים)" aria-label="סיסמה" required className={authInputClass} />
    </AuthLayout>
  );
}
