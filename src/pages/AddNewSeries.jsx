import React, { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Trash2, Users, FileText, Database, CheckCircle2, Link2, Upload, X, UserPlus, Info, MessageSquare } from 'lucide-react'
import { useNavigate, useSearchParams , useLocation } from 'react-router-dom';
import api from '../api';
import { useSelector } from 'react-redux';

const CompactField = ({ label, children, colSpan = '', widthClass = '', required = false }) => (
  <div className={`flex flex-col gap-0.5 ${colSpan} ${widthClass}`}>
    <label className="text-[11px] font-bold text-black mr-1 flex items-center gap-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
)

const SERVER_BASE_URL = (import.meta.env.VITE_API_URL || 'https://node-project-cvek.onrender.com/api').replace(/\/api\/?$/, '');

const inputClass = "w-full border border-slate-200 rounded h-8 px-2 text-[11px] focus:border-indigo-400 outline-none";
const activeVolInputClass = "w-full border border-slate-200 rounded h-7 px-2 text-[11px] font-semibold focus:border-indigo-400 outline-none";

export default function App() {
  const { currentUser } = useSelector((state) => state.user);
  const loggedInUser = currentUser || {};
  const hasUser = Object.keys(loggedInUser).length > 0;

  const isNotLoggedIn = !hasUser;
  const isAdmin = hasUser && loggedInUser.role === 'admin';
  const isViewer = hasUser && !isAdmin;
  const canAddNew = hasUser;

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const [currentPage, setCurrentPage] = useState('editor')
  const [isSaving, setIsSaving] = useState(false)
  const [dbArticles, setDbArticles] = useState([])
  const [publicationPlaces, setPublicationPlaces] = useState([]);
  const [activeVolume, setActiveVolume] = useState(0)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [noteBoxPos, setNoteBoxPos] = useState({ top: 0, left: 0 });

  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');
  const [deletePrompt, setDeletePrompt] = useState({ show: false, type: '', vIdx: null, aIdx: null, title: '' });
  const DEFAULT_SECTORS = ['ליטאי', 'חב"ד', 'דתי לאומי', 'חסידי', 'ספרדי', 'תימני'];
  const [sectors, setSectors] = useState(DEFAULT_SECTORS);
  const [openNoteFor, setOpenNoteFor] = useState(null);

  useEffect(() => {
    const target = searchParams.get('target');
    if (editId && (target === 'volume' || target === 'article') && (isViewer || isNotLoggedIn)) {
      const msg = target === 'volume'
        ? 'מצב משתמש: הנך מוסיף גליון חדש. נתוני העבר חסומים לעריכה.'
        : 'מצב משתמש: הנך מוסיף מאמר חדש. נתוני העבר חסומים לעריכה.';

      setToastMessage(msg);
      setToastType('info');
      const timer = setTimeout(() => setToastMessage(''), 6000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, isViewer, isNotLoggedIn, editId]);

  const fileInputRef = useRef(null)
  const pdfInputRef = useRef(null)

  const [series, setSeries] = useState({
    _id: '', prefixName: '', fileName: '', identifierName: '', details: '',
    editor: '', publicationPlace: '', sector: '',
    missingVolumesList: '', userNotes: '', catalogStatus: 'טיוטה',
    enteredBy: '', coverPreview: null
  })

  const isExistingSeries = !!series._id;

  const createEmptyVolume = (index) => ({
    id: Math.random().toString(36).substr(2, 9),
    volumeTitle: '', volumeNumber: (index + 1).toString(), booklet: '',
    volumeEditor: '',
    mainTopic: '', publishedFor: '', publicationYear: '',
    publicationPeriod: '', coverType: '', volumeSize: '',
    fileCompleteness: '', scanCompleteness: '',
    articlesCatalogStatus: 'ממתין',
    pdfFileName: '',
    articles: [{
      id: Math.random().toString(36).substr(2, 9), autoId: 1,
      authors: [{ titlePrefix: '', firstName: '', lastName: '', role: '' }],
      startPage: '',
      section: '',
      contentTitle: '',
      generalTopic: '',
      source: '',
      linkedArticleId: '',
      note: ''
    }]
  })

  const [volumes, setVolumes] = useState([createEmptyVolume(0)])
    // ===== נתונים שהגיעו מעמוד ה-AI =====
  const location = useLocation();
  useEffect(() => {
    const draft = location.state?.aiDraft;
    if (!draft) return;

    setSeries(prev => ({
      ...prev,
      prefixName: draft.series?.prefixName || '',
      fileName: draft.series?.fileName || '',
      identifierName: draft.series?.identifierName || ''
    }));

    const base = createEmptyVolume(0);
    const draftArticles = (draft.articles || []).map((a, i) => ({
      id: Math.random().toString(36).substr(2, 9),
      autoId: i + 1,
      authors: [{ titlePrefix: a.titlePrefix || '', firstName: a.firstName || '', lastName: a.lastName || '', role: '' }],
      startPage: a.startPage || '',
      section: a.section || '',
      contentTitle: a.contentTitle || '',
      generalTopic: '',
      source: '',
      linkedArticleId: '',
      note: a.note || ''
    }));

    setVolumes([{
      ...base,
      volumeNumber: draft.volume?.volumeNumber || '1',
      volumeTitle: draft.volume?.volumeTitle || '',
      publicationYear: draft.volume?.publicationYear || '',
      articles: draftArticles.length > 0 ? draftArticles : base.articles
    }]);
  }, []);

  useEffect(() => {
    if (editId) {
      api.get(`/series/id/${editId}`)
        .then(res => {
          const result = res.data;
          const data = result.data?.series || result.data;
          if (data) {
            setSeries({
              _id: data._id,
              prefixName: data.prefixName || '',
              fileName: data.fileName || '',
              identifierName: data.identifierName || '',
              details: data.details || '',
              editor: data.editor || '',
              publicationPlace: data.publicationPlace || '',
              sector: data.sector || '',
              missingVolumesList: data.missingVolumesList || '',
              userNotes: data.userNotes || '',
              catalogStatus: data.catalogStatus || 'טיוטה',
              enteredBy: data.enteredBy || '',
              coverPreview: data.coverImage ? `https://node-project-cvek.onrender.com/uploads/${data.coverImage}` : null,
              coverImage: data.coverImage
            });

            if (data.volumes && data.volumes.length > 0) {
              const mappedVolumes = data.volumes.map((v, vIdx) => ({
                _id: v._id,
                id: v._id,
                volumeTitle: v.volumeTitle || v.title || '',
                volumeNumber: v.volumeNumber || (vIdx + 1).toString(),
                booklet: v.booklet || '',
                volumeEditor: v.volumeEditor || '',
                mainTopic: v.mainTopic || '',
                publishedFor: v.publishedFor || '',
                publicationYear: v.publicationYear || '',
                publicationPeriod: v.publicationPeriod || '',
                coverType: v.coverType || '',
                volumeSize: v.volumeSize || '',
                fileCompleteness: v.fileCompleteness || '',
                scanCompleteness: v.scanCompleteness || '',
                articlesCatalogStatus: v.articlesCatalogStatus || 'ממתין',
                pdfFileName: v.pdfPath ? v.pdfPath.split('/').pop() : '',
                pdfPath: v.pdfPath,
                articles: v.articles && v.articles.length > 0 ? v.articles.map((art, aIdx) => ({
                  _id: art._id,
                  id: art._id,
                  autoId: aIdx + 1,
                  authors: art.authors && art.authors.length > 0 ? art.authors : [{ titlePrefix: '', firstName: '', lastName: '', role: '' }],
                  startPage: art.startPage || art.page || '',
                  section: art.section || '',
                  contentTitle: art.contentTitle || art.title || '',
                  generalTopic: art.generalTopic || '',
                  source: art.source || '',
                  linkedArticleId: art.linkedArticleId || '',
                  note: art.note || ''
                })) : [{
                  id: Math.random().toString(36).substr(2, 9), autoId: 1,
                  authors: [{ titlePrefix: '', firstName: '', lastName: '', role: '' }],
                  startPage: '', section: '', contentTitle: '', generalTopic: '', source: '', linkedArticleId: '', note: ''
                }]
              }));

              const target = searchParams.get('target');
              const targetVolId = searchParams.get('volId');

              if (target === 'volume' && canAddNew) {
                const newIdx = mappedVolumes.length;
                const commonEditor = mappedVolumes.find(v => v.volumeEditor && v.volumeEditor.trim() !== '')?.volumeEditor || '';
                mappedVolumes.push({ ...createEmptyVolume(newIdx), volumeEditor: commonEditor });
                setTimeout(() => setActiveVolume(newIdx), 100);

              } else if (target === 'article' && canAddNew) {
                let vIdx = mappedVolumes.findIndex(v => v._id === targetVolId || v.id === targetVolId);
                if (vIdx === -1 && !isNaN(targetVolId)) vIdx = parseInt(targetVolId);

                if (vIdx >= 0 && vIdx < mappedVolumes.length) {
                  mappedVolumes[vIdx].articles.push({
                    id: Math.random().toString(36).substr(2, 9),
                    autoId: mappedVolumes[vIdx].articles.length + 1,
                    authors: [{ titlePrefix: '', firstName: '', lastName: '', role: '' }],
                    startPage: '', section: '', contentTitle: '', generalTopic: '', source: '', linkedArticleId: '', note: ''
                  });
                  setTimeout(() => setActiveVolume(vIdx), 100);
                }
              }

              setVolumes(mappedVolumes);
            }
          }
        })
        .catch(err => console.error('Error fetching series for edit:', err));
    }
  }, [editId]);

  const displayYears = useMemo(() => {
    const getYearValue = (yearStr) => {
      const str = yearStr.toString().trim();
      if (/^\d+$/.test(str)) return parseInt(str, 10);

      const gematria = {
        'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9,
        'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90,
        'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400,
        'ך': 20, 'ם': 40, 'ן': 50, 'ף': 80, 'ץ': 90
      };

      let sum = 0;
      const cleanStr = str.replace(/[^א-ת]/g, '');

      for (let char of cleanStr) {
        sum += gematria[char] || 0;
      }

      if (str.startsWith("ה'") || str.startsWith("ה'") || (cleanStr.length >= 4 && cleanStr.startsWith('ה'))) {
        sum += 4995;
      }

      return sum;
    };

    const validVolumes = volumes.filter(v => v.publicationYear && v.publicationYear.trim() !== '');
    if (validVolumes.length === 0) return 'טרם הוזנו שנים';

    const uniqueYears = [...new Set(validVolumes.map(v => v.publicationYear.trim()))];
    uniqueYears.sort((a, b) => getYearValue(a) - getYearValue(b));

    const minYear = uniqueYears[0];
    const maxYear = uniqueYears[uniqueYears.length - 1];

    if (uniqueYears.length === 1 || minYear === maxYear) {
      return minYear;
    }

    return `${minYear} - ${maxYear}`;
  }, [volumes]);

  const displayEditor = useMemo(() => {
    const validEditors = volumes
      .map(v => (v.volumeEditor || '').trim())
      .filter(v => v !== '');

    if (validEditors.length === 0) return series.editor || '';

    const uniqueEditors = [...new Set(validEditors)];

    if (uniqueEditors.length > 1) return 'עורכים רבים';

    const names = uniqueEditors[0].split(/[,;/]+/).map(s => s.trim()).filter(Boolean);
    return names.length > 1 ? 'עורכים רבים' : (names[0] || '');
  }, [volumes, series.editor]);

  const addToSuggestionList = (value, list, setList) => {
    const v = (value || '').trim();
    if (v && !list.includes(v)) {
      setList(prev => [...prev, v].sort((a, b) => a.localeCompare(b, 'he')));
    }
  };

  useEffect(() => {
    api.get('/subtitles')
      .then(res => {
        const result = res.data;
        const articles = result?.data?.subtitles || result?.data || result || [];
        setDbArticles(Array.isArray(articles) ? articles : []);
      })
      .catch(err => console.error('Error fetching articles:', err));

    api.get('/series')
      .then(res => {
        const result = res.data;
        const seriesArray = result?.data?.series || result?.data || [];
        const uniquePlaces = [...new Set(seriesArray.map(s => s.publicationPlace).filter(Boolean))];
        setPublicationPlaces(uniquePlaces.sort());

        const uniqueSectors = [...new Set([...DEFAULT_SECTORS, ...seriesArray.map(s => s.sector).filter(Boolean)])];
        setSectors(uniqueSectors.sort((a, b) => a.localeCompare(b, 'he')));
      })
      .catch(err => console.error('Error fetching places:', err));
  }, []);

  const showToast = (msg, type = 'info') => {
    setToastType(type);
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 6000);
  };

  const addNewVolume = () => {
    if (!canAddNew) {
      showToast('אינך מחובר. המערכת במצב צפייה בלבד.');
      return;
    }

    const activeVolTitle = volumes[activeVolume]?.volumeTitle;
    if (!activeVolTitle || activeVolTitle.trim() === '') {
      showToast('יש להזין שם לגליון הנוכחי לפני שניתן להוסיף גליון חדש.', 'warning');
      return;
    }

    if (isViewer && isExistingSeries) {
      showToast('מצב משתמש: הנך מוסיף גליון חדש. שדות עבר חסומים לעריכה.');
    }

    const commonEditor = volumes.find(v => v.volumeEditor && v.volumeEditor.trim() !== '')?.volumeEditor || '';
    const newIdx = volumes.length;
    setVolumes([...volumes, { ...createEmptyVolume(newIdx), volumeEditor: commonEditor }]);
    setActiveVolume(newIdx);
  }

  const addNewArticle = () => {
    if (!canAddNew) {
      showToast('אינך מחובר. המערכת במצב צפייה בלבד.');
      return;
    }

    if (isViewer && !!currentVolume?._id) {
      showToast('מצב משתמש: הנך מוסיף מאמר חדש. המאמרים הקודמים חסומים לעריכה.');
    }

    const nv = [...volumes];

    const newArticle = {
      id: Math.random().toString(36).substr(2, 9),
      autoId: nv[activeVolume].articles.length + 1,
      authors: [{ titlePrefix: '', firstName: '', lastName: '', role: '' }],
      startPage: '',
      section: '',
      contentTitle: '',
      generalTopic: '',
      source: '',
      linkedArticleId: '',
      note: ''
    };

    nv[activeVolume] = {
      ...nv[activeVolume],
      articles: [...nv[activeVolume].articles, newArticle]
    };

    setVolumes(nv);
  }

  const promptRemoveVolume = (e, index) => {
    e.stopPropagation();
    if (volumes.length <= 1) {
      alert("לא ניתן למחוק את הגליון היחיד בסדרה.");
      return;
    }
    setDeletePrompt({
      show: true,
      type: 'volume',
      vIdx: index,
      aIdx: null,
      title: volumes[index].volumeTitle || `גליון ${index + 1}`
    });
  }

  const promptRemoveArticle = (vIdx, aIdx) => {
    setDeletePrompt({
      show: true,
      type: 'article',
      vIdx: vIdx,
      aIdx: aIdx,
      title: volumes[vIdx].articles[aIdx].contentTitle || `מאמר שורה ${volumes[vIdx].articles[aIdx].autoId}`
    });
  }

  const executeDeleteAction = async () => {
    if (deletePrompt.type === 'volume') {
      const vol = volumes[deletePrompt.vIdx];

      if (vol._id) {
        try {
          await api.delete(`/volumes/${vol._id}`);
        } catch (err) {
          console.error('שגיאה במחיקת גליון מהשרת:', err);
          alert('שגיאה במחיקת הגליון מהשרת: ' + (err.response?.data?.message || err.message));
          setDeletePrompt({ show: false, type: '', vIdx: null, aIdx: null, title: '' });
          return;
        }
      }

      const newVolumes = volumes.filter((_, i) => i !== deletePrompt.vIdx);
      setVolumes(newVolumes);
      setActiveVolume(Math.max(0, deletePrompt.vIdx - 1));
    } else if (deletePrompt.type === 'article') {
      const art = volumes[deletePrompt.vIdx].articles[deletePrompt.aIdx];

      if (art._id) {
        try {
          await api.delete(`/subtitles/${art._id}`);
        } catch (err) {
          console.error('שגיאה במחיקת מאמר מהשרת:', err);
          alert('שגיאה במחיקת המאמר מהשרת: ' + (err.response?.data?.message || err.message));
          setDeletePrompt({ show: false, type: '', vIdx: null, aIdx: null, title: '' });
          return;
        }
      }

      const nv = [...volumes];
      nv[deletePrompt.vIdx].articles.splice(deletePrompt.aIdx, 1);

      setVolumes(nv);
    }

    setDeletePrompt({ show: false, type: '', vIdx: null, aIdx: null, title: '' });
  }

  const currentVolume = volumes[activeVolume] || {};

  const updateVolume = (field, value) => {
    const nv = [...volumes];
    nv[activeVolume][field] = value;
    setVolumes(nv);
  }

  const updateAuthor = (vIdx, aIdx, authIdx, field, value) => {
    const nv = [...volumes];
    nv[vIdx].articles[aIdx].authors[authIdx][field] = value;
    setVolumes(nv);
  }

  const addAuthorRow = (vIdx, aIdx) => {
    const nv = [...volumes];
    nv[vIdx].articles[aIdx].authors.push({ titlePrefix: '', firstName: '', lastName: '', role: '' });
    setVolumes(nv);
  }

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleFinalSave();
    }
  }

  const handleFinalSave = async () => {
    if (isSaving) return;

    if (!series.fileName || series.fileName.trim() === '') {
      alert('יש להזין שם כותר לפני השמירה.');
      return;
    }

    setIsSaving(true);

    try {
      const dataToSave = {
        ...series,
        editor: displayEditor,
        enteredBy: series.enteredBy || loggedInUser.name || '',
        sector: (series.sector || '').trim()
      };

      const cleanVolumes = volumes.map(vol => {
        const cleanArticles = vol.articles.filter(art => {
          return Object.entries(art).some(([key, val]) => {
            if (key === 'id' || key === 'autoId') return false;
            if (key === 'authors' && Array.isArray(val)) {
              return val.some(auth =>
                (auth.firstName && auth.firstName.trim() !== '') ||
                (auth.lastName && auth.lastName.trim() !== '') ||
                (auth.titlePrefix && auth.titlePrefix.trim() !== '') ||
                (auth.role && auth.role.trim() !== '')
              );
            }
            return val && val.toString().trim() !== '';
          });
        });

        const { pdfFile, coverFile, coverPreview, ...restOfVol } = vol;

        return {
          ...restOfVol,
          articles: cleanArticles.map(art => ({
            ...art,
            startPage: pageToNumber(art.startPage)
          }))
        };
      }).filter(vol => {
        if (vol._id) return true;

        const hasBasicData =
          (vol.volumeTitle && vol.volumeTitle.trim() !== '') ||
          (vol.mainTopic && vol.mainTopic.trim() !== '') ||
          (vol.publishedFor && vol.publishedFor.trim() !== '') ||
          (vol.publicationYear && vol.publicationYear.trim() !== '') ||
          (vol.publicationPeriod && vol.publicationPeriod.trim() !== '') ||
          (vol.coverType && vol.coverType.trim() !== '') ||
          (vol.volumeSize && vol.volumeSize.trim() !== '') ||
          (vol.fileCompleteness && vol.fileCompleteness.trim() !== '') ||
          (vol.scanCompleteness && vol.scanCompleteness.trim() !== '') ||
          (vol.pdfFileName && vol.pdfFileName.trim() !== '') ||
          (vol.volumeEditor && vol.volumeEditor.trim() !== '');

        return hasBasicData || vol.articles.length > 0;
      });

      cleanVolumes.forEach((v, i) => {
        v.volumeNumber = (i + 1).toString();
      });

      const formData = new FormData();
      formData.append('seriesData', JSON.stringify(dataToSave));
      formData.append('volumes', JSON.stringify(cleanVolumes));

      if (series.coverFile) {
        formData.append('coverImage', series.coverFile);
      }

      volumes.forEach((vol, index) => {
        if (vol.pdfFile) {
          formData.append(`pdfFile_${index}`, vol.pdfFile);
        }
      });

      await api.post('/series/save-full-catalog', formData);

      setShowSuccessMessage(true);
      setTimeout(() => {
        setShowSuccessMessage(false);
        navigate('/series');
      }, 1500);

    } catch (error) {
      console.error("Save Error:", error);
      alert("הפעולה התבצעה אך הייתה שגיאת תקשורת. נא לבדוק בספרייה.");
      navigate('/series');
    } finally {
      setIsSaving(false);
    }
  };

  const updateSeriesField = (field, value) => {
    setSeries(prev => ({ ...prev, [field]: value }));
  };

  const pageToNumber = (value) => {
    const str = (value ?? '').toString().trim();
    if (!str) return '';
    if (/^\d+$/.test(str)) return parseInt(str, 10);
    const values = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400, 'ך': 20, 'ם': 40, 'ן': 50, 'ף': 80, 'ץ': 90 };
    let sum = 0;
    for (const ch of str.replace(/[^א-ת]/g, '')) sum += values[ch] || 0;
    return sum || '';
  };

  return (
    <div className="series-editor-page page-container min-h-screen">
      <div className="flex flex-col min-h-screen bg-slate-100 font-sans text-right relative pb-10" dir="rtl" onKeyDown={handleKeyDown}>

        {deletePrompt.show && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 text-center border border-gray-200">
              <div className="bg-red-100 text-red-600 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={24} />
              </div>
              <h3 className="text-lg font-black text-gray-900 mb-2">אישור מחיקה</h3>
              <p className="text-gray-700 mb-6 text-[14px]">
                האם אתה בטוח שברצונך למחוק את {deletePrompt.type === 'volume' ? 'הגליון' : 'המאמר'}:<br />
                <strong className="text-red-600 break-words">{deletePrompt.title}</strong> ?
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setDeletePrompt({ show: false, type: '', vIdx: null, aIdx: null, title: '' })}
                  className="custom-btn-style px-5 py-2 bg-gray-200 text-gray-800 font-bold rounded-lg hover:bg-gray-300 w-1/2 transition-colors"
                >
                  ביטול
                </button>
                <button
                  onClick={executeDeleteAction}
                  className="custom-btn-style px-5 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 w-1/2 transition-colors"
                >
                  מחק
                </button>
              </div>
            </div>
          </div>
        )}

        {toastMessage && (
          <div
            className={`fixed top-14 left-1/2 -translate-x-1/2 ${toastType === 'warning' ? 'bg-amber-600' : 'bg-blue-600'} px-5 py-2.5 rounded-full shadow-lg text-[12px] font-bold flex items-center gap-2 z-50 animate-in fade-in slide-in-from-top-2`}
            style={{ color: '#ffffff' }}
          >
            <Info size={16} />
            {toastMessage}
          </div>
        )}

        <header className="sticky top-0 z-50 h-12 bg-white border-b px-4 flex justify-between items-center shrink-0 shadow-sm w-full">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-indigo-600" />
            <span className="font-black text-sm text-slate-800">מערכת קטלוג תורני מאוחדת</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/series')}
              className="custom-btn-style px-4 py-1.5 bg-slate-200 text-slate-700 rounded text-xs font-bold hover:bg-slate-300 transition-colors"
            >
              חזרה לסדרות
            </button>
            <button
              onClick={handleFinalSave}
              className="custom-btn-style px-6 py-1.5 bg-black text-white rounded text-xs font-bold hover:bg-slate-800 transition-colors ..."
            >
              {isSaving ? 'שומר נתונים...' : 'שמירה סופית'}
            </button>
          </div>
        </header>

        <div className="flex flex-1 p-3 gap-3 items-start">
          <aside className="w-36 bg-white border rounded-xl flex flex-col shrink-0 shadow-sm sticky top-16" style={{ height: 'calc(100vh - 80px)' }}>
            <div className="p-2 border-b bg-slate-50 shrink-0">
              {canAddNew ? (
                <button onClick={addNewVolume} className="custom-btn-style w-full py-2 bg-indigo-600 text-white rounded text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-indigo-700">
                  <Plus size={14} className="text-white" /> הוסף גליון
                </button>
              ) : (
                <div className="text-center text-[11px] font-bold text-slate-400 py-1">רשימת גליונות</div>
              )}
            </div>
            <div className="overflow-y-auto flex-1 p-1.5 space-y-1 custom-scrollbar">
              {volumes.map((v, i) => (
                <div
                  key={v.id}
                  onClick={() => setActiveVolume(i)}
                  className={`group relative w-full text-right px-2 py-2.5 rounded text-[10px] font-bold cursor-pointer flex items-center justify-between transition-all ${activeVolume === i ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600 shadow-sm' : 'hover:bg-slate-50 text-slate-600'}`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText size={12} /> {v.volumeTitle || `גליון ${i + 1}`}
                  </div>
                  {canAddNew && volumes.length > 1 && !(isViewer && !!v._id) && (
                    <X size={12} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600" onClick={(e) => promptRemoveVolume(e, i)} />
                  )}
                </div>
              ))}
            </div>
          </aside>

          <div className="flex-1 flex flex-col gap-3 min-w-0">

            <section className="bg-white p-3 rounded-xl border shadow-sm shrink-0">
              <h3 className="text-[10px] font-black text-indigo-600 mb-2 border-b pb-1 flex items-center gap-1"><Info size={12} /> נתוני כותר כלליים</h3>
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-10 grid grid-cols-10 gap-3 items-end">
                  <CompactField label="אופי הכותר" colSpan="col-span-1">
                    <select value={series.prefixName} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, prefixName: e.target.value })} className={inputClass}>
                      <option value=""></option>
                      <option>ספרי זכרון ויובל</option>
                      <option>כתבי עת ותקופונים</option>
                      <option>ספרי קהילות</option>
                      <option>קבצי ישיבות</option>
                      <option>קבצי כוללים</option>
                      <option>קבצי קהילות ובתי כנסת</option>
                      <option>הספדים ודרשות</option>
                      <option>קבצים משפחתיים</option>
                      <option>גנוזות וכתבי יד</option>
                      <option>קבצים בודדים</option>
                      <option>עלונים</option>
                    </select>
                  </CompactField>
                  <CompactField label="שם הכותר" colSpan="col-span-2" required={true}>
                    <input value={series.fileName} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => updateSeriesField('fileName', e.target.value)} className={`${inputClass} font-semibold`} />
                  </CompactField>
                  <CompactField label="שם מזהה" colSpan="col-span-2">
                    <input value={series.identifierName} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, identifierName: e.target.value })} className={inputClass} />
                  </CompactField>
                  <CompactField label="פרטים" colSpan="col-span-5">
                    <input value={series.details} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, details: e.target.value })} className={inputClass} />
                  </CompactField>
                  <CompactField label="שם העורך" colSpan="col-span-3">
                    <input value={displayEditor} disabled className={`${inputClass} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`} title="שדה זה מתעדכן אוטומטית משדה 'עורך גליון'" />
                  </CompactField>
                  <CompactField label="מקום הוצאה" colSpan="col-span-2">
                    <input list="places-list" value={series.publicationPlace} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, publicationPlace: e.target.value })} onBlur={e => addToSuggestionList(e.target.value, publicationPlaces, setPublicationPlaces)} className={inputClass} autoComplete="off" placeholder="הקלד או בחר..." />
                    <datalist id="places-list">
                      {publicationPlaces.map((place, idx) => (
                        <option key={idx} value={place} />
                      ))}
                    </datalist>
                  </CompactField>
                  <CompactField label="השתייכות" colSpan="col-span-1">
                    <select
                      value={series.sector}
                      disabled={isNotLoggedIn || (isViewer && !!editId)}
                      onChange={e => setSeries({ ...series, sector: e.target.value })}
                      onBlur={e => addToSuggestionList(e.target.value, sectors, setSectors)}
                      className={inputClass}
                    >
                      <option value=""></option>
                      {sectors.map((s, idx) => (
                        <option key={idx} value={s}>{s}</option>
                      ))}
                    </select>
                  </CompactField>
                  <CompactField label="שנת הוצאה" colSpan="col-span-2">
                    <input
                      value={displayYears}
                      disabled
                      className={`${inputClass} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed text-center`}
                      dir="ltr"
                    />
                  </CompactField>
                  <CompactField label="סטטוס" colSpan="col-span-2">
                    <input value={series.catalogStatus} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, catalogStatus: e.target.value })} className={inputClass} />
                  </CompactField>
                  <CompactField label="גליונות חסרים" colSpan="col-span-3">
                    <input value={series.missingVolumesList} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, missingVolumesList: e.target.value })} className={inputClass} />
                  </CompactField>
                  <CompactField label="הערות מנהל" colSpan="col-span-5">
                    <input value={series.userNotes} disabled={isNotLoggedIn || (isViewer && !!editId)} onChange={e => setSeries({ ...series, userNotes: e.target.value })} className={inputClass} />
                  </CompactField>
                  <CompactField label="הוזן ע״י" colSpan="col-span-2">
                    <input value={series.enteredBy || loggedInUser.name || ''} disabled className={`${inputClass} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`} />                  </CompactField>
                </div>
                <div className="col-span-2 flex items-center justify-center border-r pr-3">
                  <div onClick={() => { if (!(isNotLoggedIn || (isViewer && !!editId))) fileInputRef.current.click() }} className={`h-32 w-full border-2 border-dashed rounded-lg flex flex-col items-center justify-center bg-slate-50 overflow-hidden ${isNotLoggedIn || (isViewer && !!editId) ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-slate-100 transition-all'}`}>
                    {series.coverPreview || series.coverImage ? (
                      <img src={series.coverPreview || `${SERVER_BASE_URL}/uploads/${series.coverImage}`} className="h-full w-full object-contain" alt="כריכה" />
                    ) : (
                      <div className="text-center text-slate-400">
                        <Upload size={24} className="mx-auto" />
                        <span className="text-[10px] block mt-1 font-semibold">העלה כריכה</span>
                      </div>
                    )}
                    <input type="file" ref={fileInputRef} hidden onChange={(e) => { const file = e.target.files[0]; if (file) { setSeries({ ...series, coverPreview: URL.createObjectURL(file), coverFile: file }); } }} />
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white p-3 rounded-xl border shadow-sm w-full border-r-8 border-r-indigo-500">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <h3 className="text-[10px] font-black text-slate-800 uppercase tracking-wider">נתוני גליון פעיל</h3>
                  <span className="bg-indigo-600 text-white text-[11px] px-3 py-0.5 rounded-full font-bold"> {activeVolume + 1}</span>
                </div>
              </div>

              <div className="flex flex-row gap-2 items-end w-full">
                <CompactField label="שם גליון" widthClass="w-[8%]" required={true}><input value={currentVolume.volumeTitle} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('volumeTitle', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="נושא ראשי" widthClass="w-[16%]"><input value={currentVolume.mainTopic} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('mainTopic', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="יצא לרגל" widthClass="w-[16%]"><input value={currentVolume.publishedFor} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('publishedFor', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="שנה" widthClass="w-[3%] min-w-[56px]"><input value={currentVolume.publicationYear} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('publicationYear', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="חודש" widthClass="w-[6%] min-w-[60px]"><input value={currentVolume.publicationPeriod} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('publicationPeriod', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="עורך גליון" widthClass="w-[12%]"><input value={currentVolume.volumeEditor || ''} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('volumeEditor', e.target.value)} className={activeVolInputClass} placeholder="ניתן להזין מספר שמות מופרדים בפסיק" /></CompactField>
                <CompactField label="הערות מערכת" widthClass="w-[15%]"><input value={currentVolume.scanCompleteness} disabled={isNotLoggedIn || (isViewer && !!currentVolume?._id)} onChange={e => updateVolume('scanCompleteness', e.target.value)} className={activeVolInputClass} /></CompactField>
                <CompactField label="קובץ" widthClass="w-[20%]">
                  <button onClick={() => { if (!(isNotLoggedIn || (isViewer && !!currentVolume?._id))) pdfInputRef.current.click() }} className={`w-full p-1.5 h-[30px] border rounded text-[11px] font-semibold flex items-center justify-center gap-1 shadow-inner ${isNotLoggedIn || (isViewer && !!currentVolume?._id) ? 'cursor-not-allowed opacity-60 bg-indigo-50' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all border-indigo-200'}`} title={currentVolume.pdfFileName || 'צרף קובץ PDF'}>
                    <Link2 size={12} className={currentVolume.pdfFileName ? "text-green-600" : "text-indigo-600"} />
                    <span className="truncate">{currentVolume.pdfFileName ? 'צורף' : 'העלה'}</span>
                  </button>
                  <input type="file" ref={pdfInputRef} hidden onChange={(e) => { const file = e.target.files[0]; if (file) { updateVolume('pdfFileName', file.name); updateVolume('pdfFile', file); } }} />
                </CompactField>
              </div>
            </section>

            <section className="bg-white rounded-xl border shadow-sm flex flex-col w-full overflow-hidden">
              <div className="p-2.5 border-b bg-slate-900 flex justify-between items-center shrink-0">
                <h4 className="text-white text-[11px] font-bold flex items-center gap-2"><Users size={14} /> מאמרים בתוך הגליון</h4>
              </div>

              <div className="w-full">
                <table className="w-full text-right text-[11px] border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-700">
                      <th className="p-2 border-l text-center w-9">#</th>
                      <th className="p-2 border-l w-20">תואר</th>
                      <th className="p-2 border-l w-28">שם משפחה</th>
                      <th className="p-2 border-l w-24">שם פרטי</th>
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
                    {currentVolume.articles.map((art, aIdx) => (
                      <tr key={art.id} className="hover:bg-slate-50/30 transition-colors h-10">
                        <td className="p-1 border-l text-center font-bold text-slate-400 align-middle">{art.autoId}</td>

                        <td className="p-1 border-l align-middle">
                          {art.authors.map((auth, authIdx) => (
                            <input key={`auth-pfx-${art.id}-${authIdx}`} value={auth.titlePrefix || ''} disabled={isNotLoggedIn || (isViewer && !!art._id)} onChange={e => updateAuthor(activeVolume, aIdx, authIdx, 'titlePrefix', e.target.value)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate mb-1 last:mb-0" placeholder="תואר" />
                          ))}
                        </td>
                        <td className="p-1 border-l align-middle">
                          {art.authors.map((auth, authIdx) => (
                            <input key={`auth-fn-${art.id}-${authIdx}`} value={auth.firstName || ''} disabled={isNotLoggedIn || (isViewer && !!art._id)} onChange={e => updateAuthor(activeVolume, aIdx, authIdx, 'firstName', e.target.value)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate mb-1 last:mb-0" placeholder="פרטי" />
                          ))}
                        </td>
                        <td className="p-1 border-l align-middle">
                          {art.authors.map((auth, authIdx) => (
                            <input key={`auth-ln-${art.id}-${authIdx}`} value={auth.lastName || ''} disabled={isNotLoggedIn || (isViewer && !!art._id)} onChange={e => updateAuthor(activeVolume, aIdx, authIdx, 'lastName', e.target.value)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate mb-1 last:mb-0" placeholder="משפחה" />
                          ))}
                        </td>
                        <td className="p-1 border-l align-middle">
                          {art.authors.map((auth, authIdx) => (
                            <div key={`auth-role-${art.id}-${authIdx}`} className="flex gap-1 items-center mb-1 last:mb-0">
                              <input value={auth.role || ''} disabled={isNotLoggedIn || (isViewer && !!art._id)} onChange={e => updateAuthor(activeVolume, aIdx, authIdx, 'role', e.target.value)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate" placeholder="תפקיד" />
                              {authIdx > 0 && !(isNotLoggedIn || (isViewer && !!art._id)) && (
                                <button onClick={() => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].authors.splice(authIdx, 1); setVolumes(nv) }} className="text-red-400 hover:text-red-600 px-1 font-bold">×</button>
                              )}
                            </div>
                          ))}
                        </td>
                        <td className="p-1 border-l align-middle">
                          <input
                            placeholder="מדור..."
                            value={art.section || ''}
                            disabled={isNotLoggedIn || (isViewer && !!art._id)}
                            className="w-full border border-slate-200 rounded h-8 px-2 text-[11px] font-semibold focus:border-indigo-400 outline-none"
                            onChange={e => {
                              const nv = [...volumes];
                              nv[activeVolume].articles[aIdx].section = e.target.value;
                              setVolumes(nv);
                            }}
                          />
                        </td>
                        <td className="p-1 border-l align-middle">
                          <input value={art.contentTitle} disabled={isNotLoggedIn || (isViewer && !!art._id)} className="w-full border border-slate-200 rounded h-8 px-2 font-semibold text-[11px] focus:border-indigo-400 outline-none" placeholder="כותרת המאמר..." onChange={e => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].contentTitle = e.target.value; setVolumes(nv) }} />
                        </td>

                        <td className="p-1 border-l align-middle">
                          <input placeholder="מקור" value={art.source || ''} disabled={isNotLoggedIn || (isViewer && !!art._id)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate" onChange={e => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].source = e.target.value; setVolumes(nv) }} />
                        </td>

                        <td className="p-1 border-l align-middle">
                          <input placeholder="נושא" value={art.generalTopic} disabled={isNotLoggedIn || (isViewer && !!art._id)} className="w-full border rounded h-8 px-1 text-[11px] font-semibold truncate" onChange={e => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].generalTopic = e.target.value; setVolumes(nv) }} />
                        </td>

                        <input
                          type="text"
                          value={art.startPage ?? ''}
                          disabled={isNotLoggedIn || (isViewer && !!art._id)}
                          className="w-full text-center border rounded h-8 px-1 text-[11px] font-semibold"
                          onChange={e => {
                            const nv = [...volumes];
                            nv[activeVolume].articles[aIdx] = {
                              ...nv[activeVolume].articles[aIdx],
                              startPage: e.target.value
                            };
                            setVolumes(nv);
                          }}
                        />


                        <td className="p-1 border-l bg-indigo-50/20 align-middle">
                          <select
                            data-last-article-field={aIdx === currentVolume.articles.length - 1 ? "true" : "false"}
                            className="w-full bg-white border rounded h-8 px-1 text-[11px] font-semibold text-indigo-800 focus:ring-1 focus:ring-indigo-400 outline-none" value={art.linkedArticleId} disabled={isNotLoggedIn || (isViewer && !!art._id)} onChange={e => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].linkedArticleId = e.target.value; setVolumes(nv) }}>
                            <option value=""></option>
                            {dbArticles && dbArticles.map(dbArt => (
                              <option key={dbArt._id} value={dbArt._id}>{dbArt.subtitleTitle || dbArt.contentTitle || 'ללא כותרת'}</option>
                            ))}
                          </select>
                        </td>

                        <td className="p-1 text-center align-middle">
                          <div className="flex items-center justify-center gap-1 relative">
                            {canAddNew && !(isViewer && !!art._id) && (
                              <button
                                type="button"
                                title="הוסף מחבר"
                                onClick={() => addAuthorRow(activeVolume, aIdx)}
                                className="custom-btn-style text-white p-1.5 rounded transition-colors"
                              >
                                <UserPlus size={14} className="text-white" />
                              </button>
                            )}
                            {canAddNew && !(isViewer && !!art._id) && (
                              <button
                                type="button"
                                title="מחק מאמר"
                                onClick={() => promptRemoveArticle(activeVolume, aIdx)}
                                className="custom-btn-style text-white p-1.5 rounded transition-colors"
                              >
                                <Trash2 size={14} className="text-white" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                if (openNoteFor === art.id) {
                                  setOpenNoteFor(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                setNoteBoxPos({ top: rect.bottom + 4, left: rect.left });
                                setOpenNoteFor(art.id);
                              }}
                              title={art.note ? art.note : 'הוסף הערה'}
                              className={`custom-btn-style p-1.5 rounded flex items-center justify-center transition-colors shrink-0 ${art.note ? 'bg-indigo-600 text-white' : 'bg-white border text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'}`}
                            >
                              <MessageSquare size={14} className={art.note ? 'text-white' : ''} />
                            </button>
                            {openNoteFor === art.id && createPortal(
                              <div
                                className="fixed z-[9999] bg-white rounded-lg shadow-lg p-3 w-48"
                                style={{ top: noteBoxPos.top, left: noteBoxPos.left }}
                              >
                                <textarea
                                  autoFocus
                                  value={art.note || ''}
                                  disabled={isNotLoggedIn || (isViewer && !!art._id)}
                                  onChange={e => { const nv = [...volumes]; nv[activeVolume].articles[aIdx].note = e.target.value; setVolumes(nv) }}
                                  onBlur={() => setOpenNoteFor(null)}
                                  className="w-full h-20 text-[11px] text-slate-800 bg-white border border-slate-200 rounded outline-none focus:border-indigo-400 resize-none font-semibold"
                                  placeholder="כתוב הערה..."
                                />
                              </div>,
                              document.body
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {canAddNew && (
                <div className="p-2 border-t bg-slate-50 sticky bottom-0 flex justify-center shrink-0 shadow-[0_-2px_6px_rgba(0,0,0,0.04)] z-10">
                  <button
                    type="button"
                    onClick={addNewArticle}
                    className="custom-btn-style bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold px-4 py-1.5 rounded transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus size={13} className="text-white" /> הוסף מאמר חדש
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
        {showSuccessMessage && (
          <div style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#876003ae',
            color: 'white',
            padding: '15px 20px',
            borderRadius: '5px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            zIndex: 1000
          }}>
            השמירה בוצעה בהצלחה! מעביר אותך לדף הספרייה...
          </div>
        )}
      </div>
    </div>
  )
}
