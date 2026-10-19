// הפיכת קובץ האקסל (הכותר / הגליונות / המאמרים) לנתונים שהשרת מצפה להם.
// הפונקציה לא תלויה ב-React או בספריית האקסל: מקבלת שורות ומחזירה אובייקטים.

// ערך התא הראשון שאינו ריק מבין השמות האפשריים של העמודה
const cell = (row, ...columns) => {
  for (const column of columns) {
    const value = row[column];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim();
  }
  return '';
};

const emptyVolume = (volumeNumber, volumeTitle) => ({
  volumeNumber,
  volumeTitle,
  mainTopic: '', publishedFor: '', volumeEditor: '', publicationYear: '', publicationPeriod: '',
  articlesCatalogStatus: 'ממתין', fileCompleteness: '', scanCompleteness: '',
  volumeSize: '', coverType: '', booklet: '', pdfFileName: '',
  articles: []
});

// מוצא את שלושת הטאבים לפי שם בעברית, ואם אין - לפי הסדר
export const pickSheets = (sheets) => {
  const names = Object.keys(sheets);
  return {
    header: sheets['הכותר'] || sheets['כותר'] || sheets[names[0]] || [],
    volumes: sheets['הגליונות'] || sheets['גליונות'] || sheets[names[1]] || [],
    articles: sheets['המאמרים'] || sheets['מאמרים'] || sheets[names[2]] || []
  };
};

const parseVolumeNumber = (key, fallback) => {
  const n = parseInt(key, 10);
  return Number.isFinite(n) ? n : fallback;
};

export const parseCatalogSheets = (sheets, user) => {
  const { header, volumes: volumeRows, articles: articleRows } = pickSheets(sheets);
  const warnings = [];

  if (header.length === 0) throw new Error('טאב הכותר ריק. נא לוודא שקובץ האקסל תקין.');
  const headerRow = header[0];

  const fileName = cell(headerRow, 'שם הכותר');
  if (!fileName) throw new Error('חסר שם הכותר בטאב "הכותר". נא להשלים אותו בקובץ ולנסות שוב.');

  const seriesData = {
    prefixName: cell(headerRow, 'אופי הכותר'),
    fileName,
    identifierName: cell(headerRow, 'שם מזהה'),
    details: cell(headerRow, 'פרטי הקובץ', 'פרטים'),
    editor: cell(headerRow, 'שם העורך'),
    publicationPlace: cell(headerRow, 'מקום הוצאה'),
    sector: cell(headerRow, 'השתייכות', 'מגזר'),
    missingVolumesList: cell(headerRow, 'גליונות חסרים'),
    userNotes: cell(headerRow, 'הערות מנהל'),
    catalogStatus: cell(headerRow, 'סטטוס') || 'ממתין',
    enteredBy: cell(headerRow, 'הוזן ע"י') || user?.name || 'מנהל'
  };

  const byNumber = {};

  volumeRows.forEach((row, index) => {
    const key = cell(row, 'מ"ס', 'מספר');
    if (!key) return;
    byNumber[key] = {
      ...emptyVolume(parseVolumeNumber(key, index + 1), cell(row, 'שם גליון') || `גליון ${key}`),
      mainTopic: cell(row, 'נושא ראשי'),
      publishedFor: cell(row, 'יצא לרגל'),
      volumeEditor: cell(row, 'עורך גליון'),
      publicationYear: cell(row, 'שנה'),
      publicationPeriod: cell(row, 'חודש'),
      articlesCatalogStatus: cell(row, 'סטטוס') || 'ממתין',
      fileCompleteness: cell(row, 'שלמות קובץ'),
      scanCompleteness: cell(row, 'הערות מערכת', 'שלמות סריקה')
    };
  });

  articleRows.forEach((row, index) => {
    const key = cell(row, 'מ"ס גליון', 'מספר גליון');
    if (!key) return;

    const authorParts = {
      titlePrefix: cell(row, 'תואר'),
      firstName: cell(row, 'פרטי'),
      lastName: cell(row, 'משפחה'),
      role: cell(row, 'תפקיד')
    };
    const title = cell(row, 'כותרת המאמר', 'כותרת');
    const startPage = cell(row, "עמ'", 'עמוד');

    // שורה בלי כותרת, מחבר ועמוד היא שורה ריקה
    if (!title && !startPage && !Object.values(authorParts).some(Boolean)) return;

    if (!byNumber[key]) {
      byNumber[key] = emptyVolume(parseVolumeNumber(key, Object.keys(byNumber).length + 1), `גליון ${key} (נוצר אוטומטית)`);
      warnings.push(`מאמרים שייכים לגליון ${key} שלא מופיע בטאב הגליונות. נוצר גליון אוטומטי.`);
    }

    byNumber[key].articles.push({
      contentTitle: title || 'ללא כותרת',
      authors: [authorParts],
      startPage,
      section: cell(row, 'מדור'),
      generalTopic: cell(row, 'נושאים'),
      source: cell(row, 'על מקור'),
      note: cell(row, 'הערות'),
      linkedArticleId: null
    });
    if (!title) warnings.push(`שורה ${index + 2} בטאב המאמרים בלי כותרת.`);
  });

  const volumes = Object.values(byNumber).sort((a, b) => a.volumeNumber - b.volumeNumber);
  const articlesCount = volumes.reduce((n, v) => n + v.articles.length, 0);

  return { seriesData, volumes, summary: { volumes: volumes.length, articles: articlesCount }, warnings };
};
