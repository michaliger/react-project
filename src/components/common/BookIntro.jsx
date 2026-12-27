import React, { useState, useEffect } from 'react';
import LazyBook from './LazyBook';
import './BookIntro.css';

const DURATION = 5000;
const seenIntro = () => { try { return sessionStorage.getItem('introSeen') === '1'; } catch { return false; } };
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// פתיחה תלת-ממדית: ספר נפתח, הדפים מתדפדפים והמצלמה נכנסת פנימה. מוצגת פעם אחת בכל ביקור.
export default function BookIntro() {
  const [visible, setVisible] = useState(() => !seenIntro() && !reducedMotion());

  const [ready, setReady] = useState(false);

  const close = () => {
    try { sessionStorage.setItem('introSeen', '1'); } catch { /* אין אחסון */ }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return undefined;
    // השעון מתחיל כשהספר מוכן. אם הטעינה נתקעת, ממשיכים אחרי 6 שניות
    const timer = setTimeout(close, ready ? DURATION : 6000);
    return () => clearTimeout(timer);
  }, [visible, ready]);

  if (!visible) return null;

  return (
    <div className={ready ? 'intro intro-play' : 'intro'}>
      <div className="intro-stage" aria-hidden="true">
        <LazyBook width={Math.min(760, window.innerWidth)} height={Math.min(520, window.innerHeight - 90)} onReady={() => setReady(true)} />
      </div>
      <button type="button" className="intro-skip" onClick={close} autoFocus>דילוג</button>
    </div>
  );
}
