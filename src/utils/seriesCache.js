// טעינת רשימת הסדרות פעם אחת ושמירתה בזיכרון.
// עמוד הפתיחה מתחיל לטעון ברקע, ועמוד הספרייה מקבל את הנתונים מוכנים.
import api from '../api';

const TTL_MS = 60 * 1000; // כמה זמן הנתונים נחשבים טריים

let cache = null;   // { data, time }
let pending = null; // בקשה שכבר רצה (כדי לא לשלוח פעמיים)

export const getCachedSeries = () =>
  cache && Date.now() - cache.time < TTL_MS ? cache.data : null;

// לקרוא אחרי כל שמירה / מחיקה / ייבוא, כדי שהספרייה תטען נתונים עדכניים
export const invalidateSeriesCache = () => {
  cache = null;
  pending = null;
};

export const loadSeries = () => {
  const fresh = getCachedSeries();
  if (fresh) return Promise.resolve(fresh);

  if (!pending) {
    const request = api
      .get('/series')
      .then((res) => {
        const data = res.data?.data?.series || [];
        if (pending === request) cache = { data, time: Date.now() };
        return data;
      })
      .finally(() => {
        if (pending === request) pending = null;
      });
    pending = request;
  }
  return pending;
};
