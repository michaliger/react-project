import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Database } from 'lucide-react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

import api from '../api';
import { loadSeries, invalidateSeriesCache } from '../utils/seriesCache';
import { coverUrl } from '../utils/config';
import {
  EMPTY_SERIES, DEFAULT_SECTORS, createEmptyVolume, commonEditorOf,
  mapSeriesFromServer, mapVolumeFromServer, mapDraft,
  patchVolume, patchArticle, patchAuthor, addAuthor, removeAuthor, addArticle, removeArticle,
  summarizeYears, summarizeEditors, buildSavePayload
} from '../utils/catalogModel';
import Toast from '../components/common/Toast';
import SeriesDetailsSection from '../components/catalog/SeriesDetailsSection';
import VolumeDetailsSection from '../components/catalog/VolumeDetailsSection';
import VolumeSidebar from '../components/catalog/VolumeSidebar';
import ArticlesTable from '../components/catalog/ArticlesTable';
import ConfirmDeleteModal from '../components/catalog/ConfirmDeleteModal';

const sortHebrew = (list) => [...list].sort((a, b) => a.localeCompare(b, 'he'));
const addIfNew = (list, value) => {
  const v = (value || '').trim();
  return v && !list.includes(v) ? sortHebrew([...list, v]) : list;
};

export default function AddNewSeries() {
  const { currentUser } = useSelector((state) => state.user);
  const user = currentUser || {};
  const hasUser = Object.keys(user).length > 0;
  const isAdmin = hasUser && user.role === 'admin';
  const isViewer = hasUser && !isAdmin;

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const target = searchParams.get('target');
  const targetVolId = searchParams.get('volId');

  const [series, setSeries] = useState(EMPTY_SERIES);
  const [volumes, setVolumes] = useState(() => [createEmptyVolume(0)]);
  const [activeVolume, setActiveVolume] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [dbArticles, setDbArticles] = useState([]);
  const [publicationPlaces, setPublicationPlaces] = useState([]);
  const [sectors, setSectors] = useState(DEFAULT_SECTORS);
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind, vIdx, aIdx, title }
  const [toast, setToast] = useState({ message: '', type: 'info' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, type = 'info', duration = 6000) => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    if (duration) toastTimer.current = setTimeout(() => setToast({ message: '', type: 'info' }), duration);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // ===== הרשאות: משתמש רגיל לא עורך נתונים שכבר נשמרו =====
  const lockSeries = !hasUser || (isViewer && Boolean(editId));
  const lockVolume = (vol) => !hasUser || (isViewer && Boolean(vol?._id));
  const lockArticle = (art) => !hasUser || (isViewer && Boolean(art._id));

  const currentVolume = volumes[activeVolume] || volumes[0];
  const displayYears = useMemo(() => summarizeYears(volumes), [volumes]);
  const displayEditor = useMemo(() => summarizeEditors(volumes, series.editor), [volumes, series.editor]);

  // ===== טעינה =====

  useEffect(() => {
    if (editId && !isAdmin && (target === 'volume' || target === 'article')) {
      showToast(target === 'volume'
        ? 'מצב משתמש: הנך מוסיף גליון חדש. נתוני העבר חסומים לעריכה.'
        : 'מצב משתמש: הנך מוסיף מאמר חדש. נתוני העבר חסומים לעריכה.');
    }
  }, [editId, target, isAdmin, showToast]);

  // נתונים שהגיעו מעמוד ה-AI
  useEffect(() => {
    const draft = location.state?.aiDraft;
    if (!draft || editId) return;
    const { seriesPatch, volume } = mapDraft(draft);
    setSeries((prev) => ({ ...prev, ...seriesPatch }));
    setVolumes([volume]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // עריכה של סדרה קיימת (או הוספת גליון / מאמר אליה)
  useEffect(() => {
    if (!editId) return undefined;
    let alive = true;

    api.get(`/series/id/${editId}`)
      .then((res) => {
        const data = res.data?.data?.series || res.data?.data;
        if (!alive || !data) return;

        setSeries(mapSeriesFromServer(data));
        if (!data.volumes?.length) return;

        let mapped = data.volumes.map(mapVolumeFromServer);
        let active = 0;

        if (target === 'volume' && hasUser) {
          mapped = [...mapped, createEmptyVolume(mapped.length, commonEditorOf(mapped))];
          active = mapped.length - 1;
        } else if (target === 'article' && hasUser) {
          let vIdx = mapped.findIndex((v) => v._id === targetVolId);
          if (vIdx === -1 && targetVolId !== null && !Number.isNaN(Number(targetVolId))) vIdx = parseInt(targetVolId, 10);
          if (vIdx >= 0 && vIdx < mapped.length) {
            mapped = addArticle(mapped, vIdx);
            active = vIdx;
          }
        }
        setVolumes(mapped);
        setActiveVolume(active);
      })
      .catch((err) => {
        console.error('Error fetching series for edit:', err);
        if (alive) showToast('לא הצלחנו לטעון את הסדרה לעריכה.', 'error');
      });

    return () => { alive = false; };
  }, [editId]); // eslint-disable-line react-hooks/exhaustive-deps

  // רשימות להשלמה אוטומטית: מקומות הוצאה, השתייכויות ומאמרים לקישור
  useEffect(() => {
    api.get('/subtitles')
      .then((res) => {
        const body = res.data;
        const list = body?.data?.subtitles || body?.data || body || [];
        setDbArticles(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.error('Error fetching articles:', err));

    loadSeries()
      .then((list) => {
        setPublicationPlaces(sortHebrew([...new Set(list.map((s) => s.publicationPlace).filter(Boolean))]));
        setSectors(sortHebrew([...new Set([...DEFAULT_SECTORS, ...list.map((s) => s.sector).filter(Boolean)])]));
      })
      .catch((err) => console.error('Error fetching places:', err));
  }, []);

  // ===== פעולות על הסדרה והגליונות =====

  const updateSeries = (patch) => setSeries((prev) => ({ ...prev, ...patch }));
  const updateVolume = (field, value) => setVolumes((prev) => patchVolume(prev, activeVolume, { [field]: value }));

  const selectCover = (file) => updateSeries({ coverFile: file, coverPreview: URL.createObjectURL(file) });
  const selectPdf = (file) => setVolumes((prev) => patchVolume(prev, activeVolume, { pdfFile: file, pdfFileName: file.name }));

  const addNewVolume = () => {
    if (!hasUser) return showToast('אינך מחובר. המערכת במצב צפייה בלבד.');
    if (!currentVolume.volumeTitle?.trim()) return showToast('יש להזין שם לגליון הנוכחי לפני שניתן להוסיף גליון חדש.', 'warning');
    if (isViewer && series._id) showToast('מצב משתמש: הנך מוסיף גליון חדש. שדות עבר חסומים לעריכה.');

    setVolumes((prev) => [...prev, createEmptyVolume(prev.length, commonEditorOf(prev))]);
    setActiveVolume(volumes.length);
    return undefined;
  };

  const addNewArticle = () => {
    if (!hasUser) return showToast('אינך מחובר. המערכת במצב צפייה בלבד.');
    if (isViewer && currentVolume._id) showToast('מצב משתמש: הנך מוסיף מאמר חדש. המאמרים הקודמים חסומים לעריכה.');
    setVolumes((prev) => addArticle(prev, activeVolume));
    return undefined;
  };

  const promptRemoveVolume = (index) => {
    if (volumes.length <= 1) return showToast('לא ניתן למחוק את הגליון היחיד בסדרה.', 'warning');
    setDeleteTarget({ kind: 'volume', vIdx: index, title: volumes[index].volumeTitle || `גליון ${index + 1}` });
    return undefined;
  };

  const promptRemoveArticle = (aIdx) => {
    const art = currentVolume.articles[aIdx];
    setDeleteTarget({ kind: 'article', vIdx: activeVolume, aIdx, title: art.contentTitle || `מאמר שורה ${art.autoId}` });
  };

  const executeDelete = async () => {
    const { kind, vIdx, aIdx } = deleteTarget;
    setDeleteTarget(null);
    try {
      if (kind === 'volume') {
        const vol = volumes[vIdx];
        if (vol._id) await api.delete(`/volumes/${vol._id}`);
        setVolumes((prev) => prev.filter((_, i) => i !== vIdx));
        setActiveVolume(Math.max(0, vIdx - 1));
      } else {
        const art = volumes[vIdx].articles[aIdx];
        if (art._id) await api.delete(`/subtitles/${art._id}`);
        setVolumes((prev) => removeArticle(prev, vIdx, aIdx));
      }
      invalidateSeriesCache();
    } catch (err) {
      console.error('Delete error:', err);
      showToast(`שגיאה במחיקה מהשרת: ${err.response?.data?.message || err.message}`, 'error');
    }
  };

  // ===== שמירה =====

  const handleSave = async () => {
    if (isSaving) return;
    if (!series.fileName.trim()) return showToast('יש להזין שם כותר לפני השמירה.', 'warning');

    setIsSaving(true);
    try {
      const payload = buildSavePayload({ series, volumes, editor: displayEditor, userName: user.name });

      const formData = new FormData();
      formData.append('seriesData', JSON.stringify(payload.seriesData));
      formData.append('volumes', JSON.stringify(payload.volumes));
      if (payload.coverFile) formData.append('coverImage', payload.coverFile);
      payload.pdfFiles.forEach(({ index, file }) => formData.append(`pdfFile_${index}`, file));

      await api.post('/series/save-full-catalog', formData);

      invalidateSeriesCache();
      showToast('השמירה בוצעה בהצלחה! מעביר אותך לדף הספרייה...', 'success', null);
      setTimeout(() => navigate('/series'), 1500);
    } catch (error) {
      // נשארים בדף כדי שהנתונים שהוקלדו לא יאבדו
      console.error('Save Error:', error);
      showToast(error.response?.data?.message || 'השמירה נכשלה. הנתונים שהוקלדו לא אבדו, אפשר לנסות שוב.', 'error', 10000);
    } finally {
      setIsSaving(false);
    }
    return undefined;
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };

  const articleHandlers = {
    change: (aIdx, patch) => setVolumes((prev) => patchArticle(prev, activeVolume, aIdx, patch)),
    authorChange: (aIdx, authIdx, field, value) => setVolumes((prev) => patchAuthor(prev, activeVolume, aIdx, authIdx, { [field]: value })),
    authorAdd: (aIdx) => setVolumes((prev) => addAuthor(prev, activeVolume, aIdx)),
    authorRemove: (aIdx, authIdx) => setVolumes((prev) => removeAuthor(prev, activeVolume, aIdx, authIdx)),
    remove: promptRemoveArticle,
    add: addNewArticle
  };

  return (
    <div className="series-editor-page page-container min-h-screen">
      <div className="flex flex-col min-h-screen bg-slate-100 font-sans text-right relative pb-10" dir="rtl" onKeyDown={handleKeyDown}>

        {deleteTarget && (
          <ConfirmDeleteModal kind={deleteTarget.kind} title={deleteTarget.title} onConfirm={executeDelete} onCancel={() => setDeleteTarget(null)} />
        )}
        <Toast message={toast.message} type={toast.type} />

        <header className="sticky top-0 z-40 h-12 bg-white border-b px-4 flex justify-between items-center shrink-0 shadow-sm w-full">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-indigo-600" />
            <span className="font-black text-sm text-slate-800">מערכת קטלוג תורני מאוחדת</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/series')} className="px-4 py-1.5 bg-slate-200 text-slate-700 rounded text-xs font-bold hover:bg-slate-300 transition-colors">
              חזרה לסדרות
            </button>
            <button onClick={handleSave} disabled={isSaving} className="custom-btn-style px-6 py-1.5 rounded text-xs font-bold disabled:opacity-60">
              {isSaving ? 'שומר נתונים...' : 'שמירה סופית'}
            </button>
          </div>
        </header>

        <div className="flex flex-1 p-3 gap-3 items-start">
          <VolumeSidebar
            volumes={volumes}
            activeIndex={activeVolume}
            canAdd={hasUser}
            canRemove={(v) => hasUser && !(isViewer && v._id)}
            onSelect={setActiveVolume}
            onAdd={addNewVolume}
            onRemove={promptRemoveVolume}
          />

          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <SeriesDetailsSection
              series={series}
              onChange={updateSeries}
              disabled={lockSeries}
              displayEditor={displayEditor}
              displayYears={displayYears}
              userName={user.name}
              publicationPlaces={publicationPlaces}
              sectors={sectors}
              onPlaceCommit={(value) => setPublicationPlaces((list) => addIfNew(list, value))}
              onSectorCommit={(value) => setSectors((list) => addIfNew(list, value))}
              coverSrc={series.coverPreview || (series.coverImage ? coverUrl(series.coverImage) : null)}
              onCoverSelected={selectCover}
            />

            <VolumeDetailsSection
              volume={currentVolume}
              index={activeVolume}
              disabled={lockVolume(currentVolume)}
              onChange={updateVolume}
              onPdfSelected={selectPdf}
            />

            <ArticlesTable
              articles={currentVolume.articles}
              canAdd={hasUser}
              isLocked={lockArticle}
              dbArticles={dbArticles}
              handlers={articleHandlers}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
