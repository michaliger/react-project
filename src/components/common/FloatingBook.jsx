import React from 'react';
import './FloatingBook.css';

// ספר פתוח תלת-ממדי עם דפים מתדפדפים. CSS בלבד, בלי קבצים לטעינה.
export default function FloatingBook() {
  return (
    <div className="fbook" aria-hidden="true">
      <div className="fbook-body">
        <div className="fbook-half fbook-right" />
        <div className="fbook-half fbook-left" />
        {[0, 1, 2].map((n) => <div key={n} className="fbook-leaf" style={{ animationDelay: `${n * 0.9}s` }} />)}
      </div>
    </div>
  );
}
