// המרות של אותיות עבריות למספרים (שנים ועמודים)

const LETTER_VALUES = {
  א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9,
  י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90,
  ק: 100, ר: 200, ש: 300, ת: 400,
  ך: 20, ם: 40, ן: 50, ף: 80, ץ: 90
};

const hebrewLetters = (str) => str.replace(/[^א-ת]/g, '');

const sumLetters = (str) =>
  [...hebrewLetters(str)].reduce((sum, ch) => sum + (LETTER_VALUES[ch] || 0), 0);

// שנה עברית או לועזית -> מספר (לצורך מיון). ה'תשפ"ד -> 5784
export const getYearValue = (value) => {
  const str = String(value ?? '').trim();
  if (!str) return 0;
  if (/^\d+$/.test(str)) return parseInt(str, 10);

  const letters = hebrewLetters(str);
  let sum = sumLetters(str);
  const hasThousands = /^ה['’׳]/.test(str) || (letters.length >= 4 && letters.startsWith('ה'));
  if (hasThousands) sum += 4995;
  return sum;
};

// עמוד באותיות או במספרים -> מספר עמוד (למעבר בקובץ ה-PDF). יב -> 12, "עמ' כד" -> 24
// מחזיר null אם אי אפשר לפענח.
export const pageToNumber = (value) => {
  let str = String(value ?? '').trim();
  if (!str) return null;

  str = str.replace(/^(עמוד|עמ['’׳]?)\s*/, '');
  const firstPart = str.split(/[\s\-–,]+/)[0];

  if (/^\d+$/.test(firstPart)) return parseInt(firstPart, 10);
  const sum = sumLetters(firstPart);
  return sum > 0 ? sum : null;
};
