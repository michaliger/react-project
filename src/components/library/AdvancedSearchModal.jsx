import React from 'react';
import { Search } from 'lucide-react';
import ModalShell, { ModalButton } from '../common/ModalShell';
import { ADVANCED_FIELDS } from '../../utils/search';

const GROUPS = [
  { level: 'series', title: 'פרטי הקובץ' },
  { level: 'volume', title: 'פרטי הגליון' },
  { level: 'article', title: 'פרטי המאמר' }
];

const inputClass =
  'w-full p-2 border border-slate-300 rounded-lg text-[13px] outline-none focus:border-[#755303] focus:ring-2 focus:ring-[#efe6d1]';

export default function AdvancedSearchModal({ values, onChange, onSearch, onClear, onClose }) {
  return (
    <ModalShell
      title="חיפוש מתקדם"
      icon={<Search size={20} color="#ffffff" />}
      onClose={onClose}
      width={680}
      footer={
        <>
          <ModalButton onClick={onClear}>נקה</ModalButton>
          <ModalButton variant="primary" onClick={onSearch}>חיפוש</ModalButton>
        </>
      }
    >
      <p style={{ margin: '0 0 12px', fontSize: 12, color: '#64748b' }}>
        כל שדה נבדק מול השדה המתאים בלבד, וסובל שגיאות כתיב. אפשר למלא כמה שדות יחד.
      </p>

      {GROUPS.map((group) => (
        <div key={group.level} style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#755303', marginBottom: 6 }}>{group.title}</div>
          <div className="grid grid-cols-2 gap-3">
            {ADVANCED_FIELDS.filter((f) => f.level === group.level).map((field) => (
              <input
                key={field.key}
                type="text"
                placeholder={field.label}
                aria-label={field.label}
                value={values[field.key]}
                onChange={(e) => onChange({ ...values, [field.key]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && onSearch()}
                className={inputClass}
              />
            ))}
          </div>
        </div>
      ))}
    </ModalShell>
  );
}
