import React, { useState, useEffect } from 'react';
import './BookIntro.css';

const DURATION = 2550;
const seenIntro = () => { try { return sessionStorage.getItem('introSeen') === '1'; } catch { return false; } };
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// פתיחה תלת-ממדית: ספר נפתח, הדפים מתדפדפים והמצלמה נכנסת פנימה. מוצגת פעם אחת בכל ביקור.
export default function BookIntro() {
  const [visible, setVisible] = useState(() => !seenIntro() && !reducedMotion());

  const close = () => {
    try { sessionStorage.setItem('introSeen', '1'); } catch { /* אין אחסון */ }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(close, DURATION);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="intro">
      <div className="intro-stage" aria-hidden="true">
        <div className="book">
          <div className="book-back" />
          <div className="book-page book-first">סדרות<br />גליונות<br />ומאמרים</div>
          {[1, 2, 3, 4, 5].map((n) => <div key={n} className="book-page leaf" style={{ '--n': n }} />)}
          <div className="book-cover">
            <div className="cover-front"><strong>מאגר קבצים</strong></div>
            <div className="cover-inside" />
          </div>
        </div>
      </div>
      <button type="button" className="intro-skip" onClick={close} autoFocus>דילוג</button>
    </div>
  );
}
