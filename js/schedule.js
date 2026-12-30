import { parseLocalDate } from './utils.js';

export function occursOn(item, date) {
  const keyDate = date instanceof Date ? date : parseLocalDate(date);
  if (item.type !== 'fixed') return item.date === `${keyDate.getFullYear()}-${String(keyDate.getMonth()+1).padStart(2,'0')}-${String(keyDate.getDate()).padStart(2,'0')}`;
  const startDate = parseLocalDate(item.date);
  if (keyDate < startDate) return false;
  const repeat = item.repeat || 'Every day';
  if (repeat === 'No repeat') return keyDate.toDateString() === startDate.toDateString();
  if (repeat === 'Every day') return true;
  if (repeat === 'Weekdays') return keyDate.getDay() >= 1 && keyDate.getDay() <= 5;
  if (repeat === 'Weekend') return keyDate.getDay() === 0 || keyDate.getDay() === 6;
  if (Array.isArray(item.customDays)) return item.customDays.includes(keyDate.getDay());
  return false;
}

export function getAgendaForDate(schedules, date) {
  return schedules.filter(item => occursOn(item, date)).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
}
