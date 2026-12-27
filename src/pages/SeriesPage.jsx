import React, { useState, useEffect, useMemo } from 'react';
import {
  Trash2, Search, Plus, BookOpen, FileText, Edit3, Book, LogOut, LogIn, ShieldAlert, ShieldCheck,
  UserCircle, Info, FileSpreadsheet, Filter, ChevronDown, ChevronUp, Sparkles
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';

import api from '../api';
import { logoutUser } from '../redux/userSlice';
import { loadSeries, getCachedSeries, invalidateSeriesCache } from '../utils/seriesCache';
import { smartMatch, seriesMatchesAdvanced, articleMatchesAdvanced, hasAdvanced, EMPTY_ADVANCED } from '../utils/search';
import InfoModal from '../components/library/InfoModal';
import AdvancedSearchModal from '../components/library/AdvancedSearchModal';
import FloatingBook from '../components/common/FloatingBook';
import DeleteSeriesModal from '../components/library/DeleteSeriesModal';
import LibraryStatusBar from '../components/library/LibraryStatusBar';
import PdfViewer from '../components/library/PdfViewer';
import { DEFAULT_COVER_IMAGE, coverUrl } from '../utils/config';

// ===== קבועים ופונקציות עזר =====

const EMPTY_FILTERS = { place: '', sector: '', topic: '' };

const seriesLabel = (s) => `${s.prefixName || ''} ${s.fileName || ''}`.trim();
const volumeLabel = (v, index) => v.volumeTitle || v.title || `גליון ${v.volumeNumber || index + 1}`;
const articleTitle = (a) => a.contentTitle || a.title || '';
const countArticles = (series) => (series.volumes || []).reduce((n, v) => n + (v.articles?.length || 0), 0);
const articleId = (a) => a._id || a.id;

const authorsText = (art) =>
  (art.authors || []).map((a) => `${a.titlePrefix || ''} ${a.firstName || ''} ${a.lastName || ''} ${a.role || ''}`).join(' ');

const findArticle = (seriesList, id) => {
  for (const series of seriesList) {
    const volumes = series.volumes || [];
    for (let volIndex = 0; volIndex < volumes.length; volIndex++) {
      const article = (volumes[volIndex].articles || []).find((a) => articleId(a) === id);
      if (article) return { series, volIndex, article };
    }
  }
  return null;
};

const searchInputClass =
  'w-full bg-white border border-slate-300 pr-9 pl-3 py-2 rounded-lg text-[13px] font-medium outline-none focus:border-[#755303] focus:ring-2 focus:ring-[#efe6d1] transition-all shadow-sm';
const selectClass = 'w-full p-2 rounded border border-slate-200 outline-none focus:border-[#d2b48c] bg-slate-50';

// ===== הדף =====

export default function LibraryApp() {
  const { currentUser } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const hasUser = Object.keys(currentUser || {}).length > 0;
  const isAdmin = hasUser && currentUser.role === 'admin';
  const isViewer = hasUser && !isAdmin;
  const isGuest = !hasUser;

  // נתונים
  const [allSeries, setAllSeries] = useState(() => getCachedSeries() || []);
  const [loading, setLoading] = useState(() => !getCachedSeries());
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // בחירה והצגה
  const [selectedId, setSelectedId] = useState(null);
  const [activeVolIdx, setActiveVolIdx] = useState(0);
  const [activeArticleId, setActiveArticleId] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [activeTab, setActiveTab] = useState('series');

  // חיפוש וסינון
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [advanced, setAdvanced] = useState(EMPTY_ADVANCED);
  const [showFilters, setShowFilters] = useState(false);
  const [showAdvancedModal, setShowAdvancedModal] = useState(false);

  // חלונות
  const [infoModal, setInfoModal] = useState(null);       // { type, data }
  const [deleteTarget, setDeleteTarget] = useState(null); // סדרה למחיקה

  // טעינת הנתונים (מהזיכרון אם כבר נטענו בעמוד הפתיחה)
  useEffect(() => {
    let alive = true;
    loadSeries()
      .then((data) => {
        if (!alive) return;
        setAllSeries(data);
        setLoadError(false);
        setLoading(false);
        setSelectedId((prev) => prev ?? data[0]?._id ?? null);
        setExpanded((prev) => (data[0] && Object.keys(prev).length === 0 ? { [data[0]._id]: true } : prev));
      })
      .catch(() => {
        if (!alive) return;
        setLoadError(true);
        setLoading(false);
      });
    return () => { alive = false; };
  }, [reloadKey]);

  // השהיה קצרה בחיפוש חופשי, כדי שההקלדה תהיה חלקה
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(searchTerm), 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // גלילה למאמר הנבחר
  useEffect(() => {
    if (!activeArticleId) return undefined;
    const timer = setTimeout(() => {
      document.getElementById(`art-${activeArticleId}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => clearTimeout(timer);
  }, [activeArticleId, activeVolIdx]);

  const selectedSeries = useMemo(() => allSeries.find((s) => s._id === selectedId) || null, [allSeries, selectedId]);
  const currentVol = selectedSeries?.volumes?.[activeVolIdx];
  const activeArticle = currentVol?.articles?.find((a) => articleId(a) === activeArticleId);

  const filterOptions = useMemo(() => {
    const places = new Set();
    const sectors = new Set();
    const topics = new Set();
    allSeries.forEach((s) => {
      if (s.publicationPlace) places.add(s.publicationPlace);
      if (s.sector) sectors.add(s.sector);
      (s.volumes || []).forEach((v) => (v.articles || []).forEach((a) => a.generalTopic && topics.add(a.generalTopic)));
    });
    const sorted = (set) => [...set].sort((a, b) => a.localeCompare(b, 'he'));
    return { places: sorted(places), sectors: sorted(sectors), topics: sorted(topics) };
  }, [allSeries]);

  const advancedActive = hasAdvanced(advanced);
  const filtersActive = Object.values(filters).some(Boolean);

  // התוצאות המוצגות ברשימה (לפי הלשונית, החיפוש והסינון)
  const filteredData = useMemo(() => {
    if (activeTab === 'series') {
      return allSeries.filter((s) => {
        if (filters.place && s.publicationPlace !== filters.place) return false;
        if (filters.sector && s.sector !== filters.sector) return false;
        if (advancedActive && !seriesMatchesAdvanced(s, advanced)) return false;
        return smartMatch(
          [s.prefixName, s.fileName, s.identifierName, s.details, s.editor, s.publicationPlace, s.sector, s.userNotes, s.missingVolumesList, s.catalogStatus, s.enteredBy],
          debouncedTerm
        );
      });
    }

    const results = [];
    allSeries.forEach((s) => {
      (s.volumes || []).forEach((v, volIndex) => {
        (v.articles || []).forEach((art) => {
          if (filters.topic && art.generalTopic !== filters.topic) return;
          if (advancedActive && !articleMatchesAdvanced(s, v, art, advanced)) return;
          const volTitle = volumeLabel(v, volIndex);
          const matches = smartMatch(
            [articleTitle(art), authorsText(art), art.generalTopic, art.source, art.section, art.note, art.startPage, art.page, seriesLabel(s), volTitle],
            debouncedTerm
          );
          if (matches) results.push({ ...art, seriesId: s._id, seriesName: seriesLabel(s), volTitle, volIndex });
        });
      });
    });
    return results;
  }, [activeTab, allSeries, filters, advanced, advancedActive, debouncedTerm]);

  // המספרים בשורת הסיכום
  const stats = useMemo(() => {
    const totalArticles = allSeries.reduce((n, s) => n + countArticles(s), 0);
    const isFiltered = Boolean(debouncedTerm.trim()) || filtersActive || advancedActive;
    const base = { isFiltered, totalFiles: allSeries.length, totalArticles };

    if (activeTab === 'series') {
      return {
        ...base,
        mode: 'series',
        files: filteredData.length,
        volumes: filteredData.reduce((n, s) => n + (s.volumes?.length || 0), 0),
        articles: filteredData.reduce((n, s) => n + countArticles(s), 0)
      };
    }
    return { ...base, mode: 'article', articles: filteredData.length, files: new Set(filteredData.map((i) => i.seriesId)).size };
  }, [activeTab, allSeries, filteredData, debouncedTerm, filtersActive, advancedActive]);

  // ===== פעולות =====

  const openLocation = (seriesId, volIndex = 0, artId = null) => {
    setSelectedId(seriesId);
    setActiveVolIdx(volIndex);
    setActiveArticleId(artId);
    setExpanded((prev) => ({ ...prev, [seriesId]: true }));
  };

  const toggleExpand = (seriesId, e) => {
    e.stopPropagation();
    setExpanded((prev) => ({ ...prev, [seriesId]: !prev[seriesId] }));
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchTerm('');
    setDebouncedTerm('');
    setFilters(EMPTY_FILTERS);
    setAdvanced(EMPTY_ADVANCED);
  };

  const clearAllSearch = () => {
    setSearchTerm('');
    setDebouncedTerm('');
    setFilters(EMPTY_FILTERS);
    setAdvanced(EMPTY_ADVANCED);
  };

  const openInfo = (e, type, data) => {
    e.stopPropagation();
    setInfoModal({ type, data });
  };

  const openLinkedArticle = () => {
    const found = findArticle(allSeries, infoModal?.data?.linkedArticleId);
    if (!found) {
      alert('המאמר המקושר לא נמצא בספרייה כרגע.');
      return;
    }
    openLocation(found.series._id, found.volIndex, articleId(found.article));
    setInfoModal(null);
  };

  const executeDelete = async () => {
    const id = deleteTarget?._id;
    if (!id) return;
    try {
      await api.delete(`/series/id/${id}`);
      invalidateSeriesCache();
      setAllSeries((prev) => prev.filter((s) => s._id !== id));
      setSelectedId(null);
    } catch {
      alert('שגיאה במחיקת הקובץ. ודאי שהשרת פועל ויש לך הרשאות מתאימות.');
    }
    setDeleteTarget(null);
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    window.location.reload();
  };

  const retryLoad = () => {
    invalidateSeriesCache();
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  // ===== מצבי טעינה =====

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-100">
        <FloatingBook />
        <p className="text-gray-700 text-lg font-bold mt-6">פותחים את הספרייה...</p>
        <p className="text-gray-500 text-sm">בכניסה הראשונה זה יכול לקחת עד דקה</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-100 gap-4" dir="rtl">
        <p className="text-gray-700 text-lg font-bold">לא הצלחנו לטעון את הנתונים מהשרת.</p>
        <button onClick={retryLoad} className="custom-btn-style px-6 py-2 rounded-lg font-bold">נסי שוב</button>
      </div>
    );
  }

  // ===== תצוגה =====

  const renderSeriesRow = (series) => {
    const isActive = selectedId === series._id;
    const isExpanded = Boolean(expanded[series._id]);
    const volumes = series.volumes || [];

    return (
      <div key={series._id} className="border-b border-slate-100">
        <div
          onClick={() => openLocation(series._id, 0)}
          className={`group w-full flex items-center justify-between p-2 transition-all duration-200 cursor-pointer border-r-4 ${isActive ? 'bg-[#f7f3e8]/80 border-r-[#755303] hover:bg-[#efe6d1]' : 'border-r-transparent hover:bg-[#f7f3e8] hover:border-r-[#d2b48c]'}`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-5 h-7 bg-white rounded border border-slate-200 shrink-0 overflow-hidden shadow-sm">
              <img
                src={coverUrl(series.coverImage)}
                className="w-full h-full object-cover"
                alt=""
                onError={(e) => { if (e.currentTarget.src !== DEFAULT_COVER_IMAGE) e.currentTarget.src = DEFAULT_COVER_IMAGE; }}
              />
            </div>
            <h3 className={`font-black text-[12px] truncate leading-snug ${isActive ? 'text-[#4a3402]' : 'text-gray-900'}`}>
              {seriesLabel(series)}
            </h3>
          </div>

          <div className="flex items-center gap-1 mr-2 shrink-0">
            <button
              type="button"
              onClick={(e) => openInfo(e, 'series', series)}
              className="p-1 text-gray-300 hover:text-[#755303] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all hover:scale-110"
              title="פרטי קובץ"
              aria-label={`פרטי קובץ ${seriesLabel(series)}`}
            >
              <Info size={13} />
            </button>
            {volumes.length > 0 && (
              <>
                <span className="text-[10px] font-bold text-gray-400">{volumes.length}</span>
                <button
                  type="button"
                  onClick={(e) => toggleExpand(series._id, e)}
                  className="p-1 rounded-lg hover:bg-[#efe6d1] text-gray-400 hover:text-[#5c4102] transition-colors"
                  aria-label={isExpanded ? 'סגירת גליונות' : 'הצגת גליונות'}
                >
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </>
            )}
          </div>
        </div>

        {isExpanded && volumes.length > 0 && (
          <div style={{ backgroundColor: '#fbf8f1' }}>
            {volumes.map((v, vIdx) => {
              const isVolActive = isActive && activeVolIdx === vIdx;
              return (
                <div
                  key={v._id || vIdx}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => { e.stopPropagation(); openLocation(series._id, vIdx); }}
                  onKeyDown={(e) => e.key === 'Enter' && openLocation(series._id, vIdx)}
                  className="group w-full text-right py-1.5 pr-8 pl-3 text-[11px] flex items-center justify-between cursor-pointer transition-colors hover:bg-[#f5eedc]"
                  style={{
                    backgroundColor: isVolActive ? '#f3e9d2' : undefined,
                    color: isVolActive ? '#3a2801' : '#374151',
                    fontWeight: isVolActive ? 800 : 500,
                    borderBottom: '1px solid #f0e8d6'
                  }}
                >
                  <span className="truncate">{volumeLabel(v, vIdx)}</span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => openInfo(e, 'volume', v)}
                      className="text-gray-300 hover:text-[#755303] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all hover:scale-110"
                      title="פרטי גליון"
                      aria-label={`פרטי גליון ${volumeLabel(v, vIdx)}`}
                    >
                      <Info size={13} />
                    </button>
                    <span className="text-[9px] font-bold text-gray-400">{v.articles?.length || 0}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderArticleResult = (item, idx) => {
    const isActive = activeArticleId === articleId(item);
    return (
      <button
        key={articleId(item) || `${item.seriesId}-${idx}`}
        onClick={() => openLocation(item.seriesId, item.volIndex, articleId(item))}
        className={`w-full text-right p-2 border-b border-r-4 flex flex-col min-w-0 transition-all duration-200 ${isActive ? 'bg-[#f5ead1] border-[#d2b48c] border-r-[#755303]' : 'border-slate-100 border-r-transparent hover:bg-[#f7f3e8] hover:border-r-[#d2b48c]'}`}
      >
        <div className="flex justify-between items-start mb-1 w-full">
          <div className="text-[9px] text-gray-600 font-bold truncate flex-1 min-w-0">{item.seriesName} / {item.volTitle}</div>
          {item.startPage && <div className="text-[9px] bg-slate-200 px-1.5 rounded text-gray-700 shrink-0 mr-2 font-mono">עמ' {item.startPage}</div>}
        </div>
        <div className={`font-bold text-[12px] truncate leading-tight w-full ${isActive ? 'text-[#5c4102]' : 'text-[#4a3402]'}`}>{articleTitle(item)}</div>
      </button>
    );
  };

  const tabButton = (tab, label, Icon) => (
    <button
      onClick={() => switchTab(tab)}
      className={`flex-1 py-1.5 text-[12px] font-bold rounded flex justify-center items-center gap-1.5 transition-colors border ${activeTab === tab ? 'bg-white text-[#5c4102] shadow border-white' : 'text-white/80 border-white/25 hover:bg-white/10'}`}
    >
      <Icon size={14} /> {label}
    </button>
  );

  return (
    <div className="h-screen bg-slate-100 text-gray-900 font-sans flex flex-col overflow-hidden selection:bg-[#e3d3ad]" dir="rtl">

      {infoModal && (
        <InfoModal
          type={infoModal.type}
          data={infoModal.data}
          linkedName={infoModal.type === 'article' && infoModal.data.linkedArticleId ? (() => {
            const found = findArticle(allSeries, infoModal.data.linkedArticleId);
            return found ? articleTitle(found.article) || 'למעבר למאמר המקושר' : '';
          })() : ''}
          onOpenLinked={openLinkedArticle}
          onClose={() => setInfoModal(null)}
        />
      )}

      {showAdvancedModal && (
        <AdvancedSearchModal
          values={advanced}
          onChange={setAdvanced}
          onSearch={() => setShowAdvancedModal(false)}
          onClear={() => setAdvanced(EMPTY_ADVANCED)}
          onClose={() => setShowAdvancedModal(false)}
        />
      )}

      {deleteTarget && (
        <DeleteSeriesModal name={seriesLabel(deleteTarget)} onConfirm={executeDelete} onCancel={() => setDeleteTarget(null)} />
      )}

      {/* סרגל משתמש עליון */}
      <div className="h-12 bg-[#4a3402] border-b border-[#3a2801] text-white flex items-center justify-between px-5 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-5">
          {isAdmin && <span className="flex items-center gap-1.5 text-[12px] font-black bg-[#755303] px-3 py-1 rounded text-white border border-[#8a6410]"><ShieldCheck size={14} /> מנהל מערכת ראשי</span>}
          {isViewer && <span className="flex items-center gap-1.5 text-[12px] font-black bg-[#755303] px-3 py-1 rounded text-white border border-[#8a6410]"><UserCircle size={14} /> משתמש רשום (צפייה והוספה)</span>}
          {isGuest && <span className="flex items-center gap-1.5 text-[12px] font-black bg-red-600 px-3 py-1 rounded text-white"><ShieldAlert size={14} /> אורח מנותק (צפייה בלבד)</span>}
          {hasUser && (
            <div className="text-[13px] text-[#e7d8b4] border-r border-white/20 pr-5 flex items-center gap-2">
              <span className="font-bold text-white">{currentUser.name || 'משתמש'}</span>
              <span className="opacity-40">|</span>
              <span className="opacity-80">{currentUser.email}</span>
            </div>
          )}
        </div>
        {hasUser ? (
          <button onClick={handleLogout} className="custom-btn-style flex items-center gap-2 text-[12px] font-bold text-white bg-white/10 px-4 py-1.5 rounded-lg border border-white/25"><LogOut size={14} /> התנתקות</button>
        ) : (
          <button onClick={() => navigate('/login')} className="custom-btn-style flex items-center gap-2 text-[12px] font-black text-white px-5 py-1.5 rounded-lg border border-[#8a6410]"><LogIn size={14} /> התחברות למערכת</button>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">

        {/* צד ימין: חיפוש ורשימה */}
        <aside className="border-l border-slate-200 flex flex-col bg-white shrink-0 overflow-hidden shadow-sm z-10" style={{ width: 340, minWidth: 340, maxWidth: 340 }}>
          <div className="p-3 border-b border-slate-200 bg-[#f7f3e8] shrink-0">
            {hasUser && (
              <button onClick={() => navigate('/add-series')} className="custom-btn-style w-full mb-2 flex items-center justify-center gap-2 py-2 text-white text-[13px] font-black rounded-lg shadow-sm">
                <Plus size={16} className="text-white" /> הוספת קובץ חדש
              </button>
            )}

            {isAdmin && (
              <div className="flex gap-2 mb-3">
                <button onClick={() => navigate('/admin/import')} className="custom-btn-style flex-1 flex items-center justify-center gap-1.5 py-1.5 text-white text-[11px] font-black rounded-lg shadow-sm">
                  <FileSpreadsheet size={13} className="text-white" /> ייבוא מאקסל
                </button>
                <button onClick={() => navigate('/admin/ai-toc')} className="custom-btn-style flex-1 flex items-center justify-center gap-1.5 py-1.5 text-white text-[11px] font-black rounded-lg shadow-sm">
                  <Sparkles size={13} className="text-white" /> תוכן עניינים AI
                </button>
              </div>
            )}

            <div className="flex bg-[#755303] p-1 rounded-lg mb-3 border border-[#5c4102]">
              {tabButton('series', 'קבצים', Book)}
              {tabButton('article', 'מאמרים', FileText)}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="הקלד לחיפוש חופשי..."
                  aria-label="חיפוש חופשי"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={searchInputClass}
                />
              </div>
              <button
                onClick={() => setShowAdvancedModal(true)}
                title="חיפוש מתקדם"
                aria-label="חיפוש מתקדם"
                className={`px-3 py-2 rounded-lg border-2 border-[#8a6410] shadow-sm flex items-center justify-center ${advancedActive ? 'bg-[#755303] text-white' : 'bg-white text-[#755303] hover:bg-[#f7f3e8]'}`}
              >
                <Search size={18} />
              </button>
              <button
                onClick={() => setShowFilters(!showFilters)}
                title="סינון"
                aria-label="סינון"
                className={`px-3 py-2 rounded-lg border flex items-center justify-center ${showFilters || filtersActive ? 'bg-[#f7f3e8] border-[#d2b48c] text-[#5c4102]' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50 shadow-sm'}`}
              >
                <Filter size={18} />
              </button>
            </div>

            {showFilters && (
              <div className="mt-2 p-3 bg-white rounded-lg border border-slate-200 shadow-sm space-y-2 text-[12px]">
                {activeTab === 'series' ? (
                  <>
                    <select aria-label="מקום הוצאה" value={filters.place} onChange={(e) => setFilters({ ...filters, place: e.target.value })} className={selectClass}>
                      <option value="">כל מקומות ההוצאה</option>
                      {filterOptions.places.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <select aria-label="השתייכות" value={filters.sector} onChange={(e) => setFilters({ ...filters, sector: e.target.value })} className={selectClass}>
                      <option value="">כל המגזרים</option>
                      {filterOptions.sectors.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </>
                ) : (
                  <select aria-label="נושא כללי" value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} className={selectClass}>
                    <option value="">כל הנושאים הכלליים</option>
                    {filterOptions.topics.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                )}
              </div>
            )}

            {(advancedActive || filtersActive) && (
              <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#5c4102]">
                <span>{advancedActive ? 'חיפוש מתקדם פעיל' : 'סינון פעיל'}</span>
                <button onClick={clearAllSearch} className="text-red-500 hover:text-red-700" style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                  נקה הכול
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-scroll overflow-x-hidden custom-scrollbar bg-white min-w-0">
            {filteredData.length > 0
              ? activeTab === 'series' ? filteredData.map(renderSeriesRow) : filteredData.map(renderArticleResult)
              : <div className="text-center p-8 text-gray-500 font-medium text-[13px]">לא נמצאו תוצאות התואמות לחיפוש.</div>}
          </div>

          <LibraryStatusBar stats={stats} />
        </aside>

        {/* תוכן ראשי */}
        <main className="flex-1 flex flex-col min-w-0 bg-slate-100 overflow-hidden">
          {selectedSeries ? (
            <>
              <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 shadow-sm">
                <div className="flex items-center gap-4 truncate min-w-0">
                  <div className="bg-[#755303] p-2.5 rounded-lg text-[#3a2801] shadow shrink-0"><BookOpen size={22} /></div>
                  <div className="truncate min-w-0">
                    <h2 className="text-[18px] font-black text-gray-900 leading-none truncate">{seriesLabel(selectedSeries)}</h2>
                    <div className="flex gap-3 mt-1.5 truncate">
                      {selectedSeries.sector && <span className="text-[11px] font-bold text-[#5c4102] bg-[#efe6d1] px-2 rounded border border-[#e3d3ad] shrink-0">{selectedSeries.sector}</span>}
                      {selectedSeries.publicationPlace && <span className="text-[12px] text-gray-600 font-bold truncate">{selectedSeries.publicationPlace}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 shrink-0">
                  {hasUser && (
                    <button onClick={() => navigate(`/add-series?edit=${selectedSeries._id}&target=volume`)} className="flex items-center gap-1.5 px-3.5 py-2 bg-[#f7f3e8] border border-[#d2b48c] text-[#5c4102] rounded-lg text-[13px] font-bold hover:bg-[#efe6d1] shadow-sm">
                      <Plus size={15} /> הוספת גליון
                    </button>
                  )}
                  {isAdmin && (
                    <>
                      <button onClick={() => navigate(`/add-series?edit=${selectedSeries._id}`)} className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-gray-800 rounded-lg text-[13px] font-bold hover:bg-slate-100 shadow-sm">
                        <Edit3 size={16} className="text-[#755303]" /> עריכת קובץ
                      </button>
                      <button onClick={() => setDeleteTarget(selectedSeries)} className="flex items-center gap-1.5 px-3 py-2 bg-white border border-red-300 text-red-600 rounded-lg font-bold hover:bg-red-50 shadow-sm">
                        <Trash2 size={16} /> מחיקה
                      </button>
                    </>
                  )}
                </div>
              </header>

              <div className="flex-1 flex overflow-hidden min-w-0">
                {currentVol ? (
                  <>
                    <div className="border-l border-slate-200 flex flex-col bg-white shrink-0 shadow-sm" style={{ width: 380, minWidth: 380, maxWidth: 380 }}>
                      <div className="p-4 pb-3 border-b border-[#4a3402] flex justify-between items-center bg-[#4a3402] shrink-0">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[15px] font-black text-white truncate">{volumeLabel(currentVol, activeVolIdx)}</h3>
                          <p className="text-[11px] text-[#e7d8b4] font-bold mt-0.5">רשימת מאמרים מפורטת</p>
                        </div>
                        <span className="text-[11px] font-bold text-[#4a3402] bg-[#efe6d1] px-2.5 py-1 rounded border border-[#e3d3ad] shrink-0">{currentVol.articles?.length || 0} מאמרים</span>
                      </div>

                      <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white custom-scrollbar">
                        {currentVol.articles?.length > 0 ? currentVol.articles.map((art, aIdx) => {
                          const isHighlighted = activeArticleId === articleId(art);
                          return (
                            <div
                              id={`art-${articleId(art)}`}
                              key={articleId(art) || aIdx}
                              onClick={() => setActiveArticleId(articleId(art))}
                              className={`group cursor-pointer p-2 border-b border-slate-100 border-r-4 transition-all duration-200 flex items-center gap-2 ${isHighlighted ? 'bg-[#f5ead1] border-r-[#755303]' : 'border-r-transparent hover:bg-[#f7f3e8] hover:border-r-[#d2b48c]'}`}
                            >
                              <div className="text-[9px] font-mono text-gray-400 w-7 text-center shrink-0">{art.startPage || art.page || '-'}</div>
                              <div className="flex-1 min-w-0">
                                <h4 className={`text-[11.5px] font-bold leading-tight truncate ${isHighlighted ? 'text-[#5c4102]' : 'text-gray-900'}`}>{articleTitle(art)}</h4>
                                <div className="text-[10px] text-gray-500 truncate mt-0.5">
                                  {art.authors?.[0]?.firstName} {art.authors?.[0]?.lastName || ''}
                                  {art.generalTopic && <span className="mr-2 text-[#755303]">| {art.generalTopic}</span>}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => openInfo(e, 'article', art)}
                                className="p-1 text-gray-300 hover:text-[#755303] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all hover:scale-110"
                                title="פרטי מאמר"
                                aria-label={`פרטי מאמר ${articleTitle(art)}`}
                              >
                                <Info size={13} />
                              </button>
                            </div>
                          );
                        }) : (
                          <div className="p-8 text-center text-gray-400 text-[12px]">אין מאמרים רשומים לגליון זה</div>
                        )}
                      </div>

                      {hasUser && (
                        <div className="p-3 bg-white border-t border-slate-200 shrink-0">
                          <button
                            onClick={() => navigate(`/add-series?edit=${selectedSeries._id}&target=article&volId=${currentVol._id || activeVolIdx}`)}
                            className="w-full py-2 bg-[#efe6d1] border border-[#d2b48c] text-[#4a3402] rounded-lg text-[13px] font-black hover:bg-[#e3d3ad] flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <Plus size={16} /> הוספת מאמר לגליון
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 bg-slate-300 relative shadow-inner overflow-hidden min-w-[300px]">
                      <PdfViewer pdfPath={currentVol.pdfPath} article={activeArticle} />
                    </div>
                  </>
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-500 text-[15px] font-bold bg-white">אנא בחר גליון מתוך אחת הסדרות בצד ימין</div>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center bg-slate-100 text-gray-500">
              <BookOpen size={80} className="mb-5 text-slate-300" strokeWidth={1} />
              <p className="text-2xl font-black text-gray-700">בחר קובץ וגליון מהספרייה כדי להתחיל</p>
              <p className="text-[14px] mt-2 font-medium">השתמש בתיבת החיפוש או פתח את אחת הסדרות בסרגל הימני</p>
            </div>
          )}
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #94a3b8; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #64748b; }
      `}</style>
    </div>
  );
}
