import React from 'react';
import { Eye, ExternalLink } from 'lucide-react';
import { pageToNumber } from '../../utils/gematria';
import { fileUrl } from '../../utils/config';

// כתובת הקובץ. אם נבחר מאמר, נפתח בעמוד שלו (אותיות עבריות מומרות למספר)
export const buildPdfUrls = (pdfPath, article) => {
  const base = fileUrl(pdfPath);
  if (!base) return null;

  const page = pageToNumber(article?.startPage || article?.page);
  const pageParam = page ? `#page=${page}` : '';

  return {
    embedded: `${base}${pageParam}${pageParam ? '&' : '#'}view=FitH&toolbar=0`,
    external: `${base}${pageParam}`
  };
};

export default function PdfViewer({ pdfPath, article }) {
  const urls = buildPdfUrls(pdfPath, article);

  if (!urls) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-gray-500 p-8 text-center bg-slate-100">
        <Eye size={48} className="text-slate-300 mb-4" />
        <h4 className="font-black text-gray-700 text-[16px]">קובץ ה-PDF לא נמצא</h4>
        <p className="text-[13px] mt-1.5 text-gray-500 max-w-[250px] leading-relaxed">הקובץ רשום במערכת אך טרם הועלה PDF לגליון זה.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-slate-900 h-10 flex justify-between items-center text-white px-4 shrink-0 shadow-md">
        <span className="text-[12px] font-bold tracking-wide flex items-center gap-2"><Eye size={14} /> תצוגת מסמך מלאה</span>
        <a href={urls.external} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-gray-200 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 border border-slate-700">
          <ExternalLink size={12} /> פתיחה בחלון נפרד
        </a>
      </div>
      <iframe key={urls.embedded} src={urls.embedded} className="w-full h-full border-none bg-gray-300" title="תצוגת מסמך" />
    </div>
  );
}
