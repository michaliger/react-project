import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, Users, UserPlus, MessageSquare } from 'lucide-react';

const authorInput = 'w-full border rounded h-8 px-1 text-[11px] font-semibold truncate mb-1 last:mb-0';
const cellInput = 'w-full border border-slate-200 rounded h-8 px-2 text-[11px] font-semibold focus:border-indigo-400 outline-none';

// הערה לכל מאמר: חלון קטן שנפתח ליד הכפתור
function NoteButton({ note, disabled, onChange }) {
  const [pos, setPos] = useState(null);

  return (
    <>
      <button
        type="button"
        title={note || 'הוסף הערה'}
        aria-label="הערה למאמר"
        onClick={(e) => {
          if (pos) return setPos(null);
          const rect = e.currentTarget.getBoundingClientRect();
          setPos({ top: rect.bottom + 4, left: rect.left });
        }}
        className={`custom-btn-style p-1.5 rounded flex items-center justify-center shrink-0 ${note ? '' : 'opacity-60'}`}
      >
        <MessageSquare size={14} className="text-white" />
      </button>
      {pos && createPortal(
        <div className="fixed z-[9999] bg-white rounded-lg shadow-lg p-3 w-48 border border-slate-200" style={{ top: pos.top, left: pos.left }}>
          <textarea
            autoFocus value={note} disabled={disabled} placeholder="כתוב הערה..." aria-label="הערה"
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => setPos(null)}
            className="w-full h-20 text-[11px] text-slate-800 bg-white border border-slate-200 rounded outline-none focus:border-indigo-400 resize-none font-semibold"
          />
        </div>,
        document.body
      )}
    </>
  );
}

function ArticleRow({ article, locked, canEdit, dbArticles, on }) {
  const set = (field) => (e) => on.change({ [field]: e.target.value });

  return (
    <tr className="hover:bg-slate-50/30 transition-colors h-10">
      <td className="p-1 border-l text-center font-bold text-slate-400 align-middle">{article.autoId}</td>

      {[
        ['titlePrefix', 'תואר'],
        ['firstName', 'פרטי'],
        ['lastName', 'משפחה']
      ].map(([field, placeholder]) => (
        <td key={field} className="p-1 border-l align-middle">
          {article.authors.map((author, i) => (
            <input
              key={i} value={author[field] || ''} disabled={locked} placeholder={placeholder} aria-label={placeholder}
              onChange={(e) => on.authorChange(i, field, e.target.value)}
              className={authorInput}
            />
          ))}
        </td>
      ))}

      <td className="p-1 border-l align-middle">
        {article.authors.map((author, i) => (
          <div key={i} className="flex gap-1 items-center mb-1 last:mb-0">
            <input
              value={author.role || ''} disabled={locked} placeholder="תפקיד" aria-label="תפקיד"
              onChange={(e) => on.authorChange(i, 'role', e.target.value)}
              className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate"
            />
            {i > 0 && !locked && (
              <button type="button" onClick={() => on.authorRemove(i)} aria-label="הסר מחבר" className="text-red-400 hover:text-red-600 px-1 font-bold" style={{ background: 'transparent', border: 'none' }}>×</button>
            )}
          </div>
        ))}
      </td>

      <td className="p-1 border-l align-middle"><input placeholder="מדור..." aria-label="מדור" value={article.section} disabled={locked} onChange={set('section')} className={cellInput} /></td>
      <td className="p-1 border-l align-middle"><input placeholder="כותרת המאמר..." aria-label="כותרת המאמר" value={article.contentTitle} disabled={locked} onChange={set('contentTitle')} className={cellInput} /></td>
      <td className="p-1 border-l align-middle"><input placeholder="מקור" aria-label="על מקור" value={article.source} disabled={locked} onChange={set('source')} className={cellInput} /></td>
      <td className="p-1 border-l align-middle"><input placeholder="נושא" aria-label="נושא" value={article.generalTopic} disabled={locked} onChange={set('generalTopic')} className={cellInput} /></td>
      <td className="p-1 border-l align-middle"><input placeholder="עמ'" aria-label="עמוד" value={article.startPage} disabled={locked} onChange={set('startPage')} className={`${cellInput} text-center`} /></td>

      <td className="p-1 border-l align-middle" style={{ backgroundColor: 'rgba(238,242,255,0.2)' }}>
        <select
          aria-label="מאמר מקושר" value={article.linkedArticleId} disabled={locked} onChange={set('linkedArticleId')}
          className="w-full bg-white border rounded h-8 px-1 text-[11px] font-semibold text-indigo-800 outline-none"
        >
          <option value="" />
          {dbArticles.map((a) => <option key={a._id} value={a._id}>{a.subtitleTitle || a.contentTitle || 'ללא כותרת'}</option>)}
        </select>
      </td>

      <td className="p-1 text-center align-middle">
        <div className="flex items-center justify-center gap-1">
          {canEdit && (
            <>
              <button type="button" title="הוסף מחבר" aria-label="הוסף מחבר" onClick={on.authorAdd} className="custom-btn-style p-1.5 rounded">
                <UserPlus size={14} className="text-white" />
              </button>
              <button type="button" title="מחק מאמר" aria-label="מחק מאמר" onClick={on.remove} className="custom-btn-style p-1.5 rounded">
                <Trash2 size={14} className="text-white" />
              </button>
            </>
          )}
          <NoteButton note={article.note} disabled={locked} onChange={(value) => on.change({ note: value })} />
        </div>
      </td>
    </tr>
  );
}

// טבלת המאמרים של הגליון הפעיל
export default function ArticlesTable({ articles, canAdd, isLocked, dbArticles, handlers }) {
  return (
    <section className="bg-white rounded-xl border shadow-sm flex flex-col w-full overflow-hidden">
      <div className="p-2.5 border-b bg-slate-900 flex items-center shrink-0">
        <h4 className="text-white text-[11px] font-bold flex items-center gap-2"><Users size={14} /> מאמרים בתוך הגליון</h4>
      </div>

      <table className="w-full text-right text-[11px] border-collapse table-fixed">
        <thead>
          <tr className="bg-slate-50 border-b text-slate-700">
            <th className="p-2 border-l text-center w-9">#</th>
            <th className="p-2 border-l w-20">תואר</th>
            <th className="p-2 border-l w-24">שם פרטי</th>
            <th className="p-2 border-l w-28">שם משפחה</th>
            <th className="p-2 border-l w-24">תפקיד</th>
            <th className="p-2 border-l w-28">מדור</th>
            <th className="p-2 border-l w-[23%]">כותרת המאמר</th>
            <th className="p-2 border-l w-24">על מקור</th>
            <th className="p-2 border-l w-24">נושאים</th>
            <th className="p-2 border-l text-center w-12">עמ'</th>
            <th className="p-2 border-l w-16">קישור</th>
            <th className="p-2 text-center w-24">פעולות</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {articles.map((article, aIdx) => {
            const locked = isLocked(article);
            return (
              <ArticleRow
                key={article.id}
                article={article}
                locked={locked}
                canEdit={canAdd && !locked}
                dbArticles={dbArticles}
                on={{
                  change: (patch) => handlers.change(aIdx, patch),
                  authorChange: (authIdx, field, value) => handlers.authorChange(aIdx, authIdx, field, value),
                  authorAdd: () => handlers.authorAdd(aIdx),
                  authorRemove: (authIdx) => handlers.authorRemove(aIdx, authIdx),
                  remove: () => handlers.remove(aIdx)
                }}
              />
            );
          })}
        </tbody>
      </table>

      {canAdd && (
        <div className="p-2 border-t bg-slate-50 sticky bottom-0 flex justify-center shrink-0 shadow-[0_-2px_6px_rgba(0,0,0,0.04)] z-10">
          <button type="button" onClick={handlers.add} className="custom-btn-style text-[11px] font-bold px-4 py-1.5 rounded flex items-center gap-1.5 shadow-sm">
            <Plus size={13} className="text-white" /> הוסף מאמר חדש
          </button>
        </div>
      )}
    </section>
  );
}
