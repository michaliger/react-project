import React, { useRef } from 'react';
import { Link2 } from 'lucide-react';
import CompactField, { volumeInputClass } from './CompactField';

// נתוני הגליון הפעיל
export default function VolumeDetailsSection({ volume, index, disabled, onChange, onPdfSelected }) {
  const pdfInput = useRef(null);
  const field = (name, label, widthClass, extra = {}) => (
    <CompactField label={label} widthClass={widthClass} required={extra.required}>
      <input
        value={volume[name] || ''} disabled={disabled} placeholder={extra.placeholder}
        onChange={(e) => onChange(name, e.target.value)}
        className={volumeInputClass}
      />
    </CompactField>
  );

  return (
    <section className="bg-white p-3 rounded-xl border shadow-sm w-full border-r-8 border-r-indigo-500">
      <div className="flex items-center gap-3 mb-2">
        <h3 className="text-[10px] font-black text-slate-800 uppercase tracking-wider">נתוני גליון פעיל</h3>
        <span className="bg-indigo-600 text-white text-[11px] px-3 py-0.5 rounded-full font-bold">{index + 1}</span>
      </div>

      <div className="flex flex-row gap-2 items-end w-full">
        {field('volumeTitle', 'שם גליון', 'w-[8%]', { required: true })}
        {field('mainTopic', 'נושא ראשי', 'w-[16%]')}
        {field('publishedFor', 'יצא לרגל', 'w-[16%]')}
        {field('publicationYear', 'שנה', 'w-[3%] min-w-[56px]')}
        {field('publicationPeriod', 'חודש', 'w-[6%] min-w-[60px]')}
        {field('volumeEditor', 'עורך גליון', 'w-[12%]', { placeholder: 'ניתן להזין מספר שמות מופרדים בפסיק' })}
        {field('scanCompleteness', 'הערות מערכת', 'w-[15%]')}
        <CompactField label="קובץ" widthClass="w-[20%]" as="div">
          <button
            type="button" disabled={disabled}
            onClick={() => pdfInput.current?.click()}
            title={volume.pdfFileName || 'צרף קובץ PDF'}
            className={`w-full p-1.5 h-[30px] border rounded text-[11px] font-semibold flex items-center justify-center gap-1 shadow-inner bg-indigo-50 ${disabled ? 'cursor-not-allowed opacity-60' : 'text-indigo-700 hover:bg-indigo-100 transition-all border-indigo-200'}`}
          >
            <Link2 size={12} className={volume.pdfFileName ? 'text-green-600' : 'text-indigo-600'} />
            <span className="truncate">{volume.pdfFileName ? 'צורף' : 'העלה'}</span>
          </button>
          <input
            type="file" ref={pdfInput} hidden accept=".pdf,application/pdf" aria-label="קובץ PDF של הגליון"
            onChange={(e) => e.target.files[0] && onPdfSelected(e.target.files[0])}
          />
        </CompactField>
      </div>
    </section>
  );
}
