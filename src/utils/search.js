// חיפוש חכם בעברית: סובל שגיאות כתיב, אותיות דומות, חסרות/מיותרות (אהו"י),
// אותיות סופיות, ניקוד, גרשיים וסימני פיסוק.

const FINAL_LETTERS = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

// אותיות שקל להתבלבל ביניהן (אותו צליל או צורה דומה): עלות טעות קטנה יותר
const CONFUSABLE = new Set(['דר', 'הח', 'כק', 'טת', 'סש', 'עא', 'בכ', 'בו', 'גז', 'זצ']);

export const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '')                       // ניקוד וטעמים
    .replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c])          // אותיות סופיות
    .replace(/["'`׳״’‘“”]/g, '')                            // גרש וגרשיים
    .replace(/[-–—_.,;:!?()[\]{}/\\|]/g, ' ')               // פיסוק -> רווח
    .replace(/\s+/g, ' ')
    .trim();

const stripAhoy = (word) => word.replace(/[אהוי]/g, '') || word;

const substitutionCost = (a, b) => {
  if (a === b) return 0;
  return CONFUSABLE.has(a + b) || CONFUSABLE.has(b + a) ? 0.5 : 1;
};

// מרחק עריכה (Damerau-Levenshtein): כולל החלפת אותיות סמוכות (למשל "שלום" / "שולם")
export const editDistance = (a, b) => {
  const n = a.length;
  const m = b.length;
  if (!n) return m;
  if (!m) return n;

  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + substitutionCost(a[i - 1], b[j - 1])
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
};

// כמה טעויות מותר, לפי אורך המילה
const allowedErrors = (length) => {
  if (length <= 2) return 0;
  if (length === 3) return 0.5;
  if (length <= 7) return 1;
  return 2;
};

const wordMatches = (queryWord, textWord) => {
  if (textWord.includes(queryWord)) return true;

  const q = stripAhoy(queryWord);
  const t = stripAhoy(textWord);
  if ((q.length >= 2 || q === queryWord) && t.includes(q)) return true;

  const max = allowedErrors(q.length);
  if (max === 0) return false;

  // השוואה למילה שלמה, וגם לתחילת המילה (כדי לתפוס שגיאה בהקלדה חלקית)
  const candidates = [t, t.slice(0, q.length), t.slice(0, q.length + 1)];
  return candidates.some(
    (c) => Math.abs(c.length - q.length) <= max + 1 && editDistance(q, c) <= max
  );
};

// fields: מערך של טקסטים לחיפוש בהם. query: מה שהמשתמש הקליד.
// כל מילה בחיפוש צריכה להימצא (בערך) באחד השדות.
export const smartMatch = (fields, query) => {
  const q = normalize(query);
  if (!q) return true;

  const text = normalize(fields.filter(Boolean).join(' '));
  if (!text) return false;
  if (text.includes(q) || text.replace(/ /g, '').includes(q.replace(/ /g, ''))) return true;

  const textWords = text.split(' ');
  return q.split(' ').every((qw) => textWords.some((tw) => wordMatches(qw, tw)));
};

// ===== חיפוש מתקדם: כל שדה נבדק מול השדה המתאים בלבד =====

export const ADVANCED_FIELDS = [
  { key: 'prefixName', label: 'אופי הכותר', level: 'series' },
  { key: 'fileName', label: 'שם הכותר', level: 'series' },
  { key: 'identifierName', label: 'שם מזהה', level: 'series' },
  { key: 'details', label: 'פרטים', level: 'series' },
  { key: 'editor', label: 'שם העורך', level: 'series' },
  { key: 'publicationPlace', label: 'מקום הוצאה', level: 'series' },
  { key: 'sector', label: 'השתייכות', level: 'series' },
  { key: 'volumeTitle', label: 'שם גליון', level: 'volume' },
  { key: 'mainTopic', label: 'נושא ראשי', level: 'volume' },
  { key: 'publishedFor', label: 'יצא לרגל', level: 'volume' },
  { key: 'publicationYear', label: 'שנת הוצאה', level: 'volume' },
  { key: 'contentTitle', label: 'כותרת המאמר', level: 'article' },
  { key: 'generalTopic', label: 'נושא כללי', level: 'article' },
  { key: 'source', label: 'מקור', level: 'article' }
];

export const EMPTY_ADVANCED = Object.fromEntries(ADVANCED_FIELDS.map((f) => [f.key, '']));

export const hasAdvanced = (adv) => ADVANCED_FIELDS.some((f) => (adv[f.key] || '').trim() !== '');

const GETTERS = {
  series: (s, key) => s[key],
  volume: (v, key) => {
    if (key === 'volumeTitle') return v.volumeTitle || v.title;
    if (key === 'publishedFor') return v.publishedFor || v.occasion;
    return v[key];
  },
  article: (a, key) => (key === 'contentTitle' ? a.contentTitle || a.title : a[key])
};

const levelMatches = (level, item, adv) =>
  ADVANCED_FIELDS.filter((f) => f.level === level && (adv[f.key] || '').trim() !== '').every((f) =>
    smartMatch([GETTERS[level](item, f.key)], adv[f.key])
  );

const levelActive = (level, adv) =>
  ADVANCED_FIELDS.some((f) => f.level === level && (adv[f.key] || '').trim() !== '');

// קובץ מתאים אם הפרטים שלו מתאימים, ויש בו גליון (ובו מאמר) שמתאימים לשאר הפרטים
export const seriesMatchesAdvanced = (series, adv) => {
  if (!levelMatches('series', series, adv)) return false;
  const needVolume = levelActive('volume', adv);
  const needArticle = levelActive('article', adv);
  if (!needVolume && !needArticle) return true;

  return (series.volumes || []).some(
    (v) =>
      levelMatches('volume', v, adv) &&
      (!needArticle || (v.articles || []).some((a) => levelMatches('article', a, adv)))
  );
};

export const articleMatchesAdvanced = (series, volume, article, adv) =>
  levelMatches('series', series, adv) &&
  levelMatches('volume', volume, adv) &&
  levelMatches('article', article, adv);
