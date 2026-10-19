import React from 'react';
import { Info, Link2 } from 'lucide-react';
import ModalShell, { ModalButton } from '../common/ModalShell';

const TITLES = { series: 'פרטי קובץ מלאים', volume: 'פרטי גליון מלאים', article: 'פרטי מאמר מלאים' };

export const formatAuthors = (authors) => {
  if (!Array.isArray(authors)) return '';
  return authors
    .map((a) => {
      const name = `${a.titlePrefix || ''} ${a.firstName || ''} ${a.lastName || ''}`.trim();
      return name && a.role ? `${name} (${a.role})` : name;
    })
    .filter(Boolean)
    .join(' | ');
};

// כל סוג מחזיר רשימת [תווית, ערך, האם להציג ברוחב מלא]
const buildRows = (type, data) => {
  if (type === 'series') {
    const volumes = data.volumes || [];
    const articlesCount = volumes.reduce((n, v) => n + (v.articles?.length || 0), 0);
    return [
      ['אופי הכותר', data.prefixName],
      ['שם הכותר', data.fileName],
      ['שם מזהה', data.identifierName],
      ['שם העורך', data.editor],
      ['מקום הוצאה', data.publicationPlace],
      ['השתייכות', data.sector],
      ['שנות הוצאה', Array.isArray(data.publicationYears) ? data.publicationYears.join(', ') : ''],
      ['מספר גליונות', volumes.length],
      ['מספר מאמרים', articlesCount],
      ['סטטוס', data.catalogStatus],
      ['גליונות חסרים', data.missingVolumesList],
      ['הוזן ע״י', data.enteredBy],
      ['פרטים', data.details, true],
      ['הערות מנהל', data.userNotes, true]
    ];
  }
  if (type === 'volume') {
    return [
      ['שם הגליון', data.volumeTitle || data.title],
      ['מספר הגליון', data.volumeNumber],
      ['חוברת', data.booklet],
      ['נושא ראשי', data.mainTopic],
      ['יצא לרגל', data.publishedFor || data.occasion],
      ['שנת הוצאה', data.publicationYear],
      ['חודש', data.publicationPeriod || data.publicationMonth],
      ['עורך גליון', data.volumeEditor],
      ['סוג כריכה', data.coverType],
      ['גודל', data.volumeSize],
      ['שלמות קובץ', data.fileCompleteness],
      ['הערות מערכת', data.scanCompleteness],
      ['סטטוס קטלוג', data.articlesCatalogStatus],
      ['מספר מאמרים', data.articles?.length],
      ['קובץ PDF', data.pdfPath ? 'קיים במערכת' : 'לא צורף']
    ];
  }
  return [
    ['כותרת המאמר', data.contentTitle || data.title, true],
    ['מחברים', formatAuthors(data.authors), true],
    ['מדור', data.section],
    ['נושא כללי', data.generalTopic],
    ['עמוד התחלה', data.startPage || data.page],
    ['מקור', data.source],
    ['הסבר קישור', data.linkExplanation, true],
    ['הערות', data.note, true]
  ];
};

const hasValue = (v) => v !== undefined && v !== null && String(v).trim() !== '';

export default function InfoModal({ type, data, linkedName, onOpenLinked, onClose }) {
  const rows = buildRows(type, data).filter(([, value]) => hasValue(value));

  return (
    <ModalShell
      title={TITLES[type]}
      icon={<Info size={20} color="#ffffff" />}
      onClose={onClose}
      footer={<ModalButton onClick={onClose}>סגירה</ModalButton>}
    >
      <div
        style={{
          backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '4px 16px',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', columnGap: 32
        }}
      >
        {rows.map(([label, value, wide]) => (
          <div
            key={label}
            style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', gridColumn: wide ? '1 / -1' : undefined }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', letterSpacing: '0.03em' }}>{label}</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#111827', overflowWrap: 'anywhere' }}>{String(value)}</div>
          </div>
        ))}

        {type === 'article' && data.linkedArticleId && linkedName && (
          <div style={{ padding: '10px 0', gridColumn: '1 / -1' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>מאמר מקושר בספרייה</div>
            <button
              type="button"
              onClick={onOpenLinked}
              style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', color: '#755303', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Link2 size={14} color="#755303" />
              {linkedName}
            </button>
          </div>
        )}

        {rows.length === 0 && <div style={{ padding: 16, color: '#64748b' }}>אין פרטים להצגה.</div>}
      </div>
    </ModalShell>
  );
}
