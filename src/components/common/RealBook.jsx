import React, { useEffect, useRef } from 'react';
import { PageFlip } from 'page-flip';
import './RealBook.css';

const PAGES = 14;

// ספר אמיתי עם דפדוף (StPageFlip). loop = ספר פתוח שמדפדף כל הזמן, אחרת נפתח מכריכה סגורה.
export default function RealBook({ width = 260, loop = false }) {
  const holder = useRef(null);

  useEffect(() => {
    const root = document.createElement('div');
    holder.current.appendChild(root);
    const pages = Array.from({ length: PAGES }, (_, i) => {
      const page = document.createElement('div');
      const cover = i === 0 || i === PAGES - 1;
      page.className = cover ? 'rb-page rb-cover' : `rb-page rb-paper ${i % 2 ? 'rb-odd' : 'rb-even'}`;
      if (cover) page.dataset.density = 'hard';
      page.innerHTML = i === 0 ? '<div class="rb-face"><strong>מאגר<br>קבצים</strong><span>❖</span></div>'
        : cover ? '' : '<div class="rb-face"><div class="rb-lines"></div></div>';
      return page;
    });
    const book = new PageFlip(root, {
      width, height: Math.round(width * 1.4), size: 'fixed', showCover: true, usePortrait: false,
      flippingTime: loop ? 1100 : 650, maxShadowOpacity: 0.6, useMouseEvents: false,
    });
    book.loadFromHTML(pages);

    const timers = [];
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (loop) {
      book.turnToPage(1);
      if (!still) timers.push(setInterval(() => {
        if (book.getCurrentPageIndex() >= PAGES - 5) book.turnToPage(1);
        book.flipNext();
      }, 1600));
    } else {
      [500, 1150, 1500, 1850, 2200].forEach((ms, i) => timers.push(setTimeout(() => {
        if (i === 0) holder.current?.classList.add('rb-open');
        book.flipNext();
      }, ms)));
    }
    return () => {
      timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
      book.destroy();
    };
  }, [width, loop]);

  return (
    <div className="rb-scene" aria-hidden="true">
      <div ref={holder} className={`rb-book ${loop ? 'rb-open' : ''}`} style={{ width: width * 2, height: width * 1.4 }} />
    </div>
  );
}
