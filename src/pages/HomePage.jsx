import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { UserCircle, LogOut } from 'lucide-react';
import { logoutUser } from '../redux/userSlice';
import LazyBook from '../components/common/LazyBook';
import BookIntro from '../components/common/BookIntro';
import { loadSeries } from '../utils/seriesCache';
import { DEFAULT_COVER_IMAGE } from '../utils/config';

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const hasUser = Object.keys(currentUser || {}).length > 0;

  // טוענים את הספרייה ברקע, כדי שעמוד הספרייה יהיה מוכן מהר ככל האפשר
  useEffect(() => { loadSeries().catch(() => {}); }, []);

  const handleLogout = () => {
    dispatch(logoutUser());
    window.location.reload();
  };

  return (
    <section className="relative h-screen w-full overflow-hidden bg-slate-900" dir="rtl">
      <BookIntro />
      <img
        src="/books.webp"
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
      <div className="relative h-full flex flex-col items-center justify-center text-center px-6 z-20 gap-6">
        <div>
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-black text-white drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] leading-tight" style={{ fontFamily: 'Frank Ruhl Libre, serif' }}>
            מאגר קבצים
          </h1>
          <p className="text-amber-400 text-lg md:text-2xl mt-4 font-medium drop-shadow-md">סדרות, גליונות ומאמרים</p>
        </div>

        <LazyBook width={Math.min(420, window.innerWidth - 32)} height={Math.round(Math.min(230, window.innerHeight * 0.28))} loop />

        <button
          onClick={() => navigate('/series')}
          className="inline-flex items-center gap-4 px-10 py-4 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 text-white text-xl md:text-2xl font-black rounded-full shadow-[0_10px_25px_rgba(58,42,8,0.6)] transition-transform hover:scale-105"
        >
          כניסה לאוסף המלא
        </button>
      </div>
    </section>
  );
}
