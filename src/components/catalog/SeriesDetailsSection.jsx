import React, { useRef } from 'react';
import { Info, Upload } from 'lucide-react';
import CompactField, { inputClass, readOnlyClass } from './CompactField';
import { PREFIX_OPTIONS } from '../../utils/catalogModel';

// נתוני הכותר הכלליים + תמונת הכריכה
export default function SeriesDetailsSection({
  series, onChange, disabled, displayEditor, displayYears, userName,
  publicationPlaces, sectors, onPlaceCommit, onSectorCommit, coverSrc, onCoverSelected
}) {
  const coverInput = useRef(null);
  const text = (field, extraClass = '') => (
    <input
      value={series[field]}
      disabled={disabled}
      onChange={(e) => onChange({ [field]: e.target.value })}
      className={`${inputClass} ${extraClass}`}
    />
  );

  return (
    <section className="bg-white p-3 rounded-xl border shadow-sm shrink-0">
      <h3 className="text-[10px] font-black text-indigo-600 mb-2 border-b pb-1 flex items-center gap-1"><Info size={12} /> נתוני כותר כלליים</h3>
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-10 grid grid-cols-10 gap-3 items-end">
          <CompactField label="אופי הכותר" colSpan="col-span-1">
            <select value={series.prefixName} disabled={disabled} onChange={(e) => onChange({ prefixName: e.target.value })} className={inputClass}>
              <option value="" />
              {PREFIX_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </CompactField>
          <CompactField label="שם הכותר" colSpan="col-span-2" required>{text('fileName', 'font-semibold')}</CompactField>
          <CompactField label="שם מזהה" colSpan="col-span-2">{text('identifierName')}</CompactField>
          <CompactField label="פרטים" colSpan="col-span-5">{text('details')}</CompactField>
          <CompactField label="שם העורך" colSpan="col-span-3">
            <input value={displayEditor} disabled className={readOnlyClass} title="שדה זה מתעדכן אוטומטית משדה 'עורך גליון'" />
          </CompactField>
          <CompactField label="מקום הוצאה" colSpan="col-span-2">
            <input
              list="places-list" value={series.publicationPlace} disabled={disabled} autoComplete="off" placeholder="הקלד או בחר..."
              onChange={(e) => onChange({ publicationPlace: e.target.value })}
              onBlur={(e) => onPlaceCommit(e.target.value)}
              className={inputClass}
            />
            <datalist id="places-list">{publicationPlaces.map((place) => <option key={place} value={place} />)}</datalist>
          </CompactField>
          <CompactField label="השתייכות" colSpan="col-span-1">
            <select
              value={series.sector} disabled={disabled}
              onChange={(e) => onChange({ sector: e.target.value })}
              onBlur={(e) => onSectorCommit(e.target.value)}
              className={inputClass}
            >
              <option value="" />
              {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </CompactField>
          <CompactField label="שנת הוצאה" colSpan="col-span-2">
            <input value={displayYears} disabled className={`${readOnlyClass} text-center`} dir="ltr" />
          </CompactField>
          <CompactField label="סטטוס" colSpan="col-span-2">{text('catalogStatus')}</CompactField>
          <CompactField label="גליונות חסרים" colSpan="col-span-3">{text('missingVolumesList')}</CompactField>
          <CompactField label="הערות מנהל" colSpan="col-span-5">{text('userNotes')}</CompactField>
          <CompactField label="הוזן ע״י" colSpan="col-span-2">
            <input value={series.enteredBy || userName || ''} disabled className={readOnlyClass} />
          </CompactField>
        </div>

        <div className="col-span-2 flex items-center justify-center border-r pr-3">
          <div
            onClick={() => !disabled && coverInput.current?.click()}
            className={`h-32 w-full border-2 border-dashed rounded-lg flex flex-col items-center justify-center bg-slate-50 overflow-hidden ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-slate-100 transition-all'}`}
          >
            {coverSrc ? (
              <img src={coverSrc} className="h-full w-full object-contain" alt="כריכה" />
            ) : (
              <div className="text-center text-slate-400">
                <Upload size={24} className="mx-auto" />
                <span className="text-[10px] block mt-1 font-semibold">העלה כריכה</span>
              </div>
            )}
            <input
              type="file" ref={coverInput} hidden accept="image/*" aria-label="תמונת כריכה"
              onChange={(e) => e.target.files[0] && onCoverSelected(e.target.files[0])}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
