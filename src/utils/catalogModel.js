// המודל של טופס הקטלוג: יצירת אובייקטים ריקים, המרה מהשרת, עדכונים בלי לשנות את
// המצב הקיים, והכנת הנתונים לשמירה. הכול פונקציות רגילות שקל לבדוק.
import { getYearValue } from './gematria';

export const PREFIX_OPTIONS = [
  'כתבי עת ותקופונים', 'ספרי זכרון ויובל', 'ספרי קהילות', 'קבצי ישיבות', 'קבצי כוללים',
  'קבצי קהילות ובתי כנסת', 'הספדים ודרשות', 'קבצים משפחתיים', 'גנוזות וכתבי יד', 'קבצים בודדים', 'עלונים'
];

export const DEFAULT_SECTORS = ['ליטאי', 'חב"ד', 'דתי לאומי', 'חסידי', 'ספרדי', 'תימני'];

const newId = () => Math.random().toString(36).slice(2, 11);
const str = (value) => (value === undefined || value === null ? '' : String(value));
const filled = (value) => str(value).trim() !== '';

// ===== יצירת אובייקטים ריקים =====

export const createEmptyAuthor = () => ({ titlePrefix: '', firstName: '', lastName: '', role: '' });

export const createEmptyArticle = (autoId = 1) => ({
  id: newId(),
  autoId,
  authors: [createEmptyAuthor()],
  startPage: '',
  section: '',
  contentTitle: '',
  generalTopic: '',
  source: '',
  linkedArticleId: '',
  note: ''
});

export const createEmptyVolume = (index = 0, volumeEditor = '') => ({
  id: newId(),
  volumeTitle: '',
  volumeNumber: String(index + 1),
  booklet: '',
  volumeEditor,
  mainTopic: '',
  publishedFor: '',
  publicationYear: '',
  publicationPeriod: '',
  coverType: '',
  volumeSize: '',
  fileCompleteness: '',
  scanCompleteness: '',
  articlesCatalogStatus: 'ממתין',
  pdfFileName: '',
  articles: [createEmptyArticle(1)]
});

export const EMPTY_SERIES = {
  _id: '', prefixName: '', fileName: '', identifierName: '', details: '', editor: '',
  publicationPlace: '', sector: '', missingVolumesList: '', userNotes: '',
  catalogStatus: 'טיוטה', enteredBy: '', coverPreview: null
};

// העורך המשותף שמועתק לגליון חדש
export const commonEditorOf = (volumes) =>
  volumes.find((v) => filled(v.volumeEditor))?.volumeEditor || '';

// ===== המרה מהשרת לטופס =====

const mapArticleFromServer = (art, index) => ({
  _id: art._id,
  id: art._id,
  autoId: index + 1,
  authors: art.authors?.length ? art.authors.map((a) => ({ ...createEmptyAuthor(), ...a })) : [createEmptyAuthor()],
  startPage: str(art.startPage ?? art.page),
  section: str(art.section),
  contentTitle: str(art.contentTitle || art.title),
  generalTopic: str(art.generalTopic),
  source: str(art.source),
  linkedArticleId: art.linkedArticleId?._id || art.linkedArticleId || '',
  note: str(art.note)
});

export const mapVolumeFromServer = (v, index) => ({
  _id: v._id,
  id: v._id,
  volumeTitle: str(v.volumeTitle || v.title),
  volumeNumber: str(v.volumeNumber || index + 1),
  booklet: str(v.booklet),
  volumeEditor: str(v.volumeEditor),
  mainTopic: str(v.mainTopic),
  publishedFor: str(v.publishedFor || v.occasion),
  publicationYear: str(v.publicationYear),
  publicationPeriod: str(v.publicationPeriod || v.publicationMonth),
  coverType: str(v.coverType),
  volumeSize: str(v.volumeSize),
  fileCompleteness: str(v.fileCompleteness),
  scanCompleteness: str(v.scanCompleteness),
  articlesCatalogStatus: v.articlesCatalogStatus || 'ממתין',
  pdfFileName: v.pdfPath ? v.pdfPath.split('/').pop() : '',
  pdfPath: v.pdfPath,
  articles: v.articles?.length ? v.articles.map(mapArticleFromServer) : [createEmptyArticle(1)]
});

export const mapSeriesFromServer = (data) => ({
  _id: data._id,
  prefixName: str(data.prefixName),
  fileName: str(data.fileName),
  identifierName: str(data.identifierName),
  details: str(data.details),
  editor: str(data.editor),
  publicationPlace: str(data.publicationPlace),
  sector: str(data.sector),
  missingVolumesList: str(data.missingVolumesList),
  userNotes: str(data.userNotes),
  catalogStatus: data.catalogStatus || 'טיוטה',
  enteredBy: str(data.enteredBy),
  coverPreview: null,
  coverImage: data.coverImage
});

// טיוטה שהגיעה מעמוד ה-AI
export const mapDraft = (draft) => {
  const base = createEmptyVolume(0);
  const articles = (draft.articles || []).map((a, i) => ({
    ...createEmptyArticle(i + 1),
    authors: [{ titlePrefix: str(a.titlePrefix), firstName: str(a.firstName), lastName: str(a.lastName), role: '' }],
    startPage: str(a.startPage),
    section: str(a.section),
    contentTitle: str(a.contentTitle),
    note: str(a.note)
  }));

  return {
    seriesPatch: {
      prefixName: str(draft.series?.prefixName),
      fileName: str(draft.series?.fileName),
      identifierName: str(draft.series?.identifierName)
    },
    volume: {
      ...base,
      volumeNumber: str(draft.volume?.volumeNumber) || '1',
      volumeTitle: str(draft.volume?.volumeTitle),
      publicationYear: str(draft.volume?.publicationYear),
      articles: articles.length > 0 ? articles : base.articles
    }
  };
};

// ===== עדכונים (מחזירים עותק חדש, לא משנים את המקור) =====

const mapAt = (list, index, fn) => list.map((item, i) => (i === index ? fn(item) : item));

export const patchVolume = (volumes, vIdx, patch) => mapAt(volumes, vIdx, (v) => ({ ...v, ...patch }));

export const patchArticle = (volumes, vIdx, aIdx, patch) =>
  mapAt(volumes, vIdx, (v) => ({ ...v, articles: mapAt(v.articles, aIdx, (a) => ({ ...a, ...patch })) }));

export const patchAuthor = (volumes, vIdx, aIdx, authIdx, patch) =>
  patchArticle(volumes, vIdx, aIdx, {
    authors: mapAt(volumes[vIdx].articles[aIdx].authors, authIdx, (a) => ({ ...a, ...patch }))
  });

export const addAuthor = (volumes, vIdx, aIdx) =>
  patchArticle(volumes, vIdx, aIdx, { authors: [...volumes[vIdx].articles[aIdx].authors, createEmptyAuthor()] });

export const removeAuthor = (volumes, vIdx, aIdx, authIdx) =>
  patchArticle(volumes, vIdx, aIdx, {
    authors: volumes[vIdx].articles[aIdx].authors.filter((_, i) => i !== authIdx)
  });

export const addArticle = (volumes, vIdx) =>
  mapAt(volumes, vIdx, (v) => ({ ...v, articles: [...v.articles, createEmptyArticle(v.articles.length + 1)] }));

export const removeArticle = (volumes, vIdx, aIdx) =>
  mapAt(volumes, vIdx, (v) => ({ ...v, articles: v.articles.filter((_, i) => i !== aIdx) }));

// ===== סיכומים לתצוגה =====

export const summarizeYears = (volumes) => {
  const years = [...new Set(volumes.map((v) => str(v.publicationYear).trim()).filter(Boolean))];
  if (years.length === 0) return 'טרם הוזנו שנים';
  years.sort((a, b) => getYearValue(a) - getYearValue(b));
  return years.length === 1 ? years[0] : `${years[0]} - ${years[years.length - 1]}`;
};

export const summarizeEditors = (volumes, fallback = '') => {
  const editors = [...new Set(volumes.map((v) => str(v.volumeEditor).trim()).filter(Boolean))];
  if (editors.length === 0) return fallback;
  if (editors.length > 1) return 'עורכים רבים';
  const names = editors[0].split(/[,;/]+/).map((s) => s.trim()).filter(Boolean);
  return names.length > 1 ? 'עורכים רבים' : names[0] || '';
};

// ===== הכנה לשמירה =====

const AUTHOR_FIELDS = ['firstName', 'lastName', 'titlePrefix', 'role'];

const hasArticleContent = (art) =>
  Object.entries(art).some(([key, value]) => {
    if (key === 'id' || key === 'autoId') return false;
    if (key === 'authors') return Array.isArray(value) && value.some((a) => AUTHOR_FIELDS.some((f) => filled(a[f])));
    return filled(value);
  });

const VOLUME_CONTENT_FIELDS = [
  'volumeTitle', 'mainTopic', 'publishedFor', 'publicationYear', 'publicationPeriod', 'coverType',
  'volumeSize', 'fileCompleteness', 'scanCompleteness', 'pdfFileName', 'volumeEditor'
];

const hasVolumeContent = (vol) => VOLUME_CONTENT_FIELDS.some((f) => filled(vol[f])) || vol.articles.length > 0;

// מחזיר את מה שנשלח לשרת. קובצי ה-PDF משויכים לפי המיקום ברשימה הסופית
// (אחרי שגליונות ריקים הוסרו), כי זה המיקום שהשרת מצפה לו.
export const buildSavePayload = ({ series, volumes, editor, userName }) => {
  const { coverFile, coverPreview, ...seriesRest } = series;
  const seriesData = {
    ...seriesRest,
    editor,
    enteredBy: series.enteredBy || userName || '',
    sector: str(series.sector).trim()
  };

  const kept = volumes
    .map((vol) => {
      const { pdfFile, coverFile: _cover, coverPreview: _preview, ...rest } = vol;
      return { pdfFile, clean: { ...rest, articles: vol.articles.filter(hasArticleContent) } };
    })
    .filter(({ clean }) => clean._id || hasVolumeContent(clean));

  const cleanVolumes = kept.map(({ clean }, i) => ({ ...clean, volumeNumber: String(i + 1) }));
  const pdfFiles = kept.flatMap(({ pdfFile }, i) => (pdfFile ? [{ index: i, file: pdfFile }] : []));

  return { seriesData, volumes: cleanVolumes, coverFile: coverFile || null, pdfFiles };
};
