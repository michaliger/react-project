import React, { useState, useEffect } from 'react';
import RealBook from './RealBook';
import './BookIntro.css';

const DURATION = 3600;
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
        <RealBook width={Math.min(260, Math.round(window.innerWidth * 0.42))} />
      </div>
      <button type="button" className="intro-skip" onClick={close} autoFocus>דילוג</button>
    </div>
  );
}
