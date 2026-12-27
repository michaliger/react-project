import React from 'react';

export const authInputClass =
  'w-full px-6 py-5 bg-white/20 border border-white/30 rounded-full text-black placeholder-white/60 focus:outline-none focus:border-amber-400 transition-all text-lg';

const authButtonClass =
  'w-full py-5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xl font-bold rounded-full shadow-xl transition-all hover:scale-105 disabled:opacity-60 disabled:hover:scale-100';

const MESSAGE_COLORS = { success: 'text-green-400', error: 'text-red-400', info: 'text-amber-300' };

// המסגרת המשותפת של הדפים התחברות והרשמה
export default function AuthLayout({ title, status, submitLabel, onSubmit, busy, footer, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 to-black flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-3xl p-10 border border-amber-600/30 shadow-2xl">
        <h2 className="text-5xl font-bold text-black text-center mb-10">{title}</h2>

        <form onSubmit={onSubmit} className="space-y-6">
          {children}
          <button type="submit" disabled={busy} className={authButtonClass}>{submitLabel}</button>
        </form>

        {status?.text && (
          <p role="status" className={`text-center mt-8 text-xl font-medium ${MESSAGE_COLORS[status.type] || MESSAGE_COLORS.info}`}>
            {status.text}
          </p>
        )}

        <p className="text-center text-amber-300 mt-8 text-lg">{footer}</p>
      </div>
    </div>
  );
}
