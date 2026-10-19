import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { UserCircle, LogOut, Check } from 'lucide-react';
import { logoutUser } from '../redux/userSlice';
import { loadSeries } from '../utils/seriesCache';
import { DEFAULT_COVER_IMAGE } from '../utils/config';

// ===== עיגול התקדמות =====
const RING_SIZE = 112;
const RING_STROKE = 8;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressRing({ percent, done }) {
  return (
    <div style={{ position: 'relative', width: RING_SIZE, height: RING_SIZE }} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <svg width={RING_SIZE} height={RING_SIZE} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RADIUS} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={RING_STROKE} />
        <circle
          cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RADIUS} fill="none"
          stroke={done ? '#4ade80' : '#f59e0b'} strokeWidth={RING_STROKE} strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
          style={{ transition: 'stroke-dashoffset 0.4s ease, stroke 0.4s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontWeight: 900, fontSize: 24 }}>
        {done ? <Check size={44} color="#4ade80" strokeWidth={3} /> : `${percent}%`}
      </div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const hasUser = Object.keys(currentUser || {}).length > 0;

  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [percent, setPercent] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [wantsEnter, setWantsEnter] = useState(false);
  const startedAt = useRef(Date.now());

  // מתחילים לטעון את נתוני הספרייה כבר בעמוד הפתיחה
  const startLoading = useCallback(() => {
    startedAt.current = Date.now();
    setStatus('loading');
    setPercent(0);
    setSeconds(0);
    loadSeries().then(() => setStatus('ready')).catch(() => setStatus('error'));
  }, []);

  useEffect(() => { startLoading(); }, [startLoading]);

  // האחוזים מתקדמים לאט עד 92%, וקופצים ל-100% כשהנתונים מוכנים
  useEffect(() => {
    if (status === 'ready') { setPercent(100); return undefined; }
    if (status !== 'loading') return undefined;
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      setSeconds(Math.round(elapsed / 1000));
      setPercent(Math.round(92 * (1 - Math.exp(-elapsed / 15000))));
    }, 300);
    return () => clearInterval(timer);
  }, [status]);

  // הכניסה לספרייה רק אחרי שהנתונים מוכנים
  useEffect(() => {
    if (status !== 'ready' || !wantsEnter) return undefined;
    const timer = setTimeout(() => navigate('/series'), 400);
    return () => clearTimeout(timer);
  }, [status, wantsEnter, navigate]);

  const handleEnter = () => {
    if (status === 'error') { setWantsEnter(false); startLoading(); return; }
    setWantsEnter(true);
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    window.location.reload();
  };

  const statusText = {
    loading: seconds >= 8 ? 'השרת מתעורר, הכניסה הראשונה יכולה לקחת עד דקה...' : 'טוען את האוסף...',
    ready: 'האוסף מוכן',
    error: 'לא הצלחנו להתחבר לשרת'
  }[status];

  const buttonText =
    status === 'error' ? 'נסי שוב'
      : wantsEnter && status === 'loading' ? 'נכנסים ברגע שהנתונים מוכנים...'
        : 'כניסה לאוסף המלא';

  return (
    <section className="relative h-screen w-full overflow-hidden bg-slate-900" dir="rtl">
      <img
        src="/home-bg.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          if (e.currentTarget.src !== DEFAULT_COVER_IMAGE) e.currentTarget.src = DEFAULT_COVER_IMAGE;
        }}
      />
      <div className="absolute inset-0 bg-black/60" />

      {/* סרגל משתמש */}
      <div className="absolute top-6 right-6 left-6 z-30 flex gap-4 items-center">
        {hasUser ? (
          <>
            <div className="flex items-center gap-2 text-white bg-white/10 px-5 py-2.5 rounded-full border border-white/20 backdrop-blur-md shadow-lg">
              <UserCircle size={20} className="text-amber-400" />
              <span className="font-medium text-sm md:text-base">שלום, {currentUser.name || 'משתמש'}</span>
              {currentUser.role === 'admin' && <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-amber-700 text-white">מנהל</span>}
            </div>
            <button onClick={handleLogout} className="px-5 py-2.5 text-sm md:text-base font-medium rounded-full shadow-lg flex items-center gap-1.5 bg-white/90 text-amber-800">
              <LogOut size={16} /> התנתקות
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="px-6 py-2.5 bg-white/20 backdrop-blur-lg hover:bg-white/30 text-white text-sm md:text-base font-medium rounded-full border border-white/40 shadow-lg">
              התחברות
            </Link>
            <Link to="/register" className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white text-sm md:text-base font-bold rounded-full shadow-lg">
              הרשמה
            </Link>
          </>
        )}
      </div>

      {/* כותרת, עיגול התקדמות וכפתור כניסה */}
      <div className="relative h-full flex flex-col items-center justify-center text-center px-6 z-20 gap-8">
        <div>
          <h1 className="text-6xl md:text-7xl lg:text-9xl font-black text-white drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] leading-tight" style={{ fontFamily: 'Frank Ruhl Libre, serif' }}>
            מאגר קבצים
          </h1>
          <p className="text-amber-400 text-lg md:text-2xl mt-4 font-medium drop-shadow-md">סדרות, גליונות ומאמרים</p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <ProgressRing percent={percent} done={status === 'ready'} />
          <p className="text-white/90 text-sm font-medium" aria-live="polite">{statusText}</p>
        </div>

        <button
          onClick={handleEnter}
          disabled={wantsEnter && status === 'loading'}
          className="inline-flex items-center gap-4 px-10 py-4 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 text-white text-xl md:text-2xl font-black rounded-full shadow-[0_10px_25px_rgba(217,119,6,0.4)] transition-transform hover:scale-105 disabled:opacity-80 disabled:cursor-wait disabled:hover:scale-100"
        >
          {buttonText}
        </button>
      </div>
    </section>
  );
}
