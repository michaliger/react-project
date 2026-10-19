import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { UploadCloud, FileSpreadsheet, ArrowRight, AlertTriangle, CheckCircle2, Database, X, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../api';
import { parseCatalogSheets } from '../utils/excelImport';
import { invalidateSeriesCache } from '../utils/seriesCache';

const readWorkbook = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ.'));
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'binary' });
        const sheets = {};
        workbook.SheetNames.forEach((name) => {
          sheets[name] = XLSX.utils.sheet_to_json(workbook.Sheets[name]);
        });
        resolve(sheets);
      } catch (err) {
        reject(new Error('שגיאה בקריאת הקובץ. נא לוודא שהוא קובץ אקסל תקין.'));
      }
    };
    reader.readAsBinaryString(file);
  });

const StatCard = ({ value, label, color }) => (
  <div className="rounded-lg p-4 border" style={{ backgroundColor: `${color}12`, borderColor: `${color}55` }}>
    <div className="text-3xl font-bold" style={{ color }}>{value}</div>
    <p className="text-sm font-bold" style={{ color }}>{label}</p>
  </div>
);

const PreviewTable = ({ title, columns, rows }) => (
  <div className="bg-white rounded-lg shadow border border-slate-200 p-6">
    <h3 className="text-lg font-bold text-slate-800 mb-4">{title}</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>{columns.map((c) => <th key={c.label} className="text-right p-2">{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b hover:bg-slate-50">
              {columns.map((c) => <td key={c.label} className="p-2">{c.get(row) || '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export default function AdminExcelUpload() {
  const navigate = useNavigate();
  const { currentUser } = useSelector((state) => state.user);
  const isAdmin = currentUser && currentUser.role === 'admin';

  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null); // { seriesData, volumes, summary, warnings }
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState(null);   // שגיאה בבחירת הקובץ
  const [importError, setImportError] = useState(null);   // שגיאה בייבוא, מוצגת מתחת לכפתור
  const [success, setSuccess] = useState(false);

  if (!isAdmin) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50" dir="rtl">
        <AlertTriangle size={64} className="text-red-500 mb-4" />
        <h1 className="text-2xl font-black text-slate-800 mb-2">גישה נדחתה</h1>
        <p className="text-slate-600 mb-6">אין לך הרשאות מנהל כדי לצפות בעמוד זה.</p>
        <button onClick={() => navigate('/')} className="custom-btn-style px-6 py-2 rounded-lg font-bold">חזרה לספרייה</button>
      </div>
    );
  }

  const reset = () => {
    setFile(null);
    setParsed(null);
    setUploadError(null);
    setImportError(null);
  };

  const handleFile = async (selected) => {
    reset();
    if (!selected) return;
    if (!/\.(xlsx|xls)$/i.test(selected.name)) {
      setUploadError('נא להעלות קובץ אקסל תקין (.xlsx או .xls).');
      return;
    }
    try {
      const sheets = await readWorkbook(selected);
      setParsed(parseCatalogSheets(sheets, currentUser));
      setFile(selected);
    } catch (err) {
      setUploadError(err.message);
    }
  };

  const handleImport = async () => {
    if (!parsed || isProcessing) return;
    setIsProcessing(true);
    setImportError(null);
    try {
      const formData = new FormData();
      formData.append('seriesData', JSON.stringify(parsed.seriesData));
      formData.append('volumes', JSON.stringify(parsed.volumes));
      await api.post('/series/save-full-catalog', formData);

      invalidateSeriesCache();
      setSuccess(true);
      setTimeout(() => navigate('/series'), 2000);
    } catch (err) {
      console.error('Error importing excel:', err);
      setImportError(err.response?.data?.message || 'אירעה שגיאה בעיבוד הנתונים בשרת.');
    } finally {
      setIsProcessing(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const { seriesData, volumes, summary, warnings } = parsed || {};

  return (
    <div className="min-h-screen bg-slate-100 p-8 font-sans" dir="rtl">
      <div className="max-w-5xl mx-auto">

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800 flex items-center gap-2">
              <FileSpreadsheet className="text-emerald-600" size={32} />
              ייבוא משולב מאקסל לספרייה
            </h1>
            <p className="text-slate-500 text-sm mt-2">העלאת סדרה חדשה עם גליונות ומאמרים בקובץ אחד</p>
          </div>
          <button onClick={() => navigate('/series')} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 bg-white px-4 py-2 rounded-lg border shadow-sm font-bold">
            חזרה לספרייה <ArrowRight size={16} />
          </button>
        </div>

        {success && (
          <div className="mb-6 rounded-lg p-4 flex items-center gap-3" style={{ backgroundColor: '#ecfdf5', border: '1px solid #6ee7b7' }}>
            <CheckCircle2 size={22} color="#059669" />
            <p className="font-bold" style={{ color: '#047857' }}>הייבוא הושלם בהצלחה. מעביר אותך לספרייה...</p>
          </div>
        )}

        {uploadError && (
          <div className="mb-6 rounded-lg p-4 flex items-start gap-3" style={{ backgroundColor: '#fef2f2', border: '1px solid #fca5a5' }}>
            <AlertCircle size={20} color="#dc2626" className="flex-shrink-0 mt-0.5" />
            <p className="text-sm flex-1" style={{ color: '#b91c1c' }}>{uploadError}</p>
            <button onClick={() => setUploadError(null)} aria-label="סגירה" style={{ background: 'transparent', border: 'none' }}><X size={18} color="#dc2626" /></button>
          </div>
        )}

        {!parsed && !success && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:bg-slate-50'}`}
            >
              <label className="flex flex-col items-center cursor-pointer">
                <div className="bg-slate-100 p-4 rounded-full mb-4"><UploadCloud size={48} className="text-slate-500" /></div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">לחצי להעלאת קובץ אקסל או גרור לכאן</h3>
                <p className="text-slate-500 text-sm mb-4">הקובץ חייב להכיל 3 טאבים:</p>
                <ul className="text-slate-500 text-sm space-y-1">
                  <li>✓ <span className="font-bold">הכותר</span> - סדרה אחת בשורה אחת</li>
                  <li>✓ <span className="font-bold">הגליונות</span> - כל גליון בשורה</li>
                  <li>✓ <span className="font-bold">המאמרים</span> - כל מאמר בשורה</li>
                </ul>
                <input type="file" aria-label="קובץ אקסל" className="hidden" accept=".xlsx,.xls" onChange={(e) => handleFile(e.target.files[0])} />
              </label>
            </div>
          </div>
        )}

        {parsed && !success && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-800">פרטי הסדרה</h2>
                <span className="text-sm text-slate-500">{file?.name}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[['שם הכותר', seriesData.fileName], ['שם מזהה', seriesData.identifierName], ['עורך', seriesData.editor], ['מקום הוצאה', seriesData.publicationPlace]].map(([label, value]) => (
                  <div key={label}>
                    <span className="font-bold text-slate-600">{label}:</span>
                    <p className="text-slate-900">{value || '—'}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <StatCard value={summary.volumes} label="גליונות" color="#2563eb" />
              <StatCard value={summary.articles} label="מאמרים" color="#7c3aed" />
              <StatCard value="✓" label="מוכן לייבוא" color="#059669" />
            </div>

            {warnings.length > 0 && (
              <div className="rounded-lg p-4 text-sm" style={{ backgroundColor: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e' }}>
                <p className="font-bold mb-1">שימו לב:</p>
                <ul className="list-disc pr-5 space-y-0.5">{warnings.slice(0, 5).map((w) => <li key={w}>{w}</li>)}</ul>
              </div>
            )}

            <PreviewTable
              title="דוגמה מהגליונות"
              rows={volumes.slice(0, 3)}
              columns={[
                { label: 'מ"ס', get: (v) => v.volumeNumber },
                { label: 'שם גליון', get: (v) => v.volumeTitle },
                { label: 'שנה', get: (v) => v.publicationYear },
                { label: 'נושא ראשי', get: (v) => v.mainTopic }
              ]}
            />

            <PreviewTable
              title="דוגמה מהמאמרים"
              rows={volumes.flatMap((v) => v.articles.map((a) => ({ ...a, volumeNumber: v.volumeNumber }))).slice(0, 3)}
              columns={[
                { label: 'כותרת', get: (a) => a.contentTitle },
                { label: 'מחבר', get: (a) => `${a.authors[0].firstName} ${a.authors[0].lastName}`.trim() },
                { label: 'מ"ס גליון', get: (a) => a.volumeNumber },
                { label: "עמ'", get: (a) => a.startPage }
              ]}
            />

            <div className="flex gap-4 justify-end">
              <button onClick={reset} disabled={isProcessing} className="bg-slate-200 hover:bg-slate-300 disabled:opacity-60 text-slate-800 px-8 py-3 rounded-xl font-bold text-lg shadow-md">
                ביטול
              </button>
              <button onClick={handleImport} disabled={isProcessing} className="custom-btn-style disabled:opacity-60 px-8 py-3 rounded-xl font-black text-lg shadow-md flex items-center gap-2">
                <Database size={20} />
                {isProcessing ? 'מעבד ומעלה...' : 'בצע ייבוא לספרייה'}
              </button>
            </div>

            {importError && (
              <div className="rounded-lg p-4 flex items-start gap-3" style={{ backgroundColor: '#fef2f2', border: '1px solid #fca5a5' }} role="alert">
                <AlertCircle size={20} color="#dc2626" className="flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-bold" style={{ color: '#991b1b' }}>הייבוא נכשל</h3>
                  <p className="text-sm" style={{ color: '#b91c1c' }}>{importError}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
