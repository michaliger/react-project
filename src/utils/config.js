// הגדרות משותפות: כתובות השרת וקישורים לקבצים

export const API_URL = import.meta.env.VITE_API_URL || 'https://node-project-cvek.onrender.com/api';
export const SERVER_BASE_URL = API_URL.replace(/\/api\/?$/, '');
export const DEFAULT_COVER_IMAGE = `${SERVER_BASE_URL}/uploads/books.jpg`;

// כתובת מלאה (למשל Cloudinary) נשארת כמו שהיא, ושם קובץ רגיל מושלם לכתובת בשרת
export const fileUrl = (path) => {
  const raw = String(path || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http')) return raw;
  return `${SERVER_BASE_URL}/uploads/${raw.replace(/^\/?(uploads\/)?/i, '')}`;
};

export const coverUrl = (cover) => fileUrl(cover) || DEFAULT_COVER_IMAGE;
