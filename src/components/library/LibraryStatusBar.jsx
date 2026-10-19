import React from 'react';

const fmt = (n) => Number(n).toLocaleString('he-IL');

// שורת סיכום בתחתית הרשימה: משתנה לפי החיפוש, הסינון והלשונית
export default function LibraryStatusBar({ stats }) {
  const { mode, isFiltered, files, volumes, articles, totalFiles, totalArticles } = stats;

  const main =
    mode === 'series'
      ? isFiltered ? `מוצגים ${fmt(files)} מתוך ${fmt(totalFiles)} קבצים` : `${fmt(files)} קבצים בספרייה`
      : isFiltered ? `נמצאו ${fmt(articles)} מאמרים מתוך ${fmt(totalArticles)}` : `${fmt(articles)} מאמרים בספרייה`;

  const sub =
    mode === 'series'
      ? `${fmt(volumes)} גליונות · ${fmt(articles)} מאמרים`
      : `ב-${fmt(files)} קבצים`;

  return (
    <div
      data-testid="library-status"
      style={{ flexShrink: 0, borderTop: '1px solid #e3d3ad', backgroundColor: '#f7f3e8', padding: '8px 12px' }}
    >
      <div style={{ fontSize: 12, fontWeight: 900, color: '#4a3402' }}>{main}</div>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#755303' }}>{sub}</div>
    </div>
  );
}
