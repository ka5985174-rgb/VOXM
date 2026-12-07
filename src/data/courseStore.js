import { courses as initialCourses } from './courses';

const KEY = 'mandora_admin_courses';
const OLD_KEY = 'mandora_courses';

export function getCourses() {
  try {
    const saved =
      localStorage.getItem(KEY) ||
      localStorage.getItem(OLD_KEY);

    if (saved) {
      const data = JSON.parse(saved);
      if (Array.isArray(data)) return data;
    }
  } catch (error) {
    console.error('Course storage error:', error);
  }

  return initialCourses;
}

export function saveCourses(data) {
  if (!Array.isArray(data)) {
    throw new Error('Invalid courses data');
  }

  const value = JSON.stringify(data);

  // حفظ النسخة نفسها تحت المفتاحين لتوافق الملفات القديمة
  localStorage.setItem(KEY, value);
  localStorage.setItem(OLD_KEY, value);

  window.dispatchEvent(new Event('mandora-courses-updated'));
}
