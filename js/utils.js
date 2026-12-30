export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(value) {
  if (!value) return new Date();
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-GB', options).format(value instanceof Date ? value : parseLocalDate(value));
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' }).format(date).toUpperCase();
}

export function formatCurrency(amount = 0, currency = 'IDR') {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
}

export function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function clamp(value, min = 0, max = 100) { return Math.max(min, Math.min(max, Number(value) || 0)); }

export function seededIndex(seed, length) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) { hash ^= seed.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return Math.abs(hash >>> 0) % length;
}

export function uid(prefix = 'item') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function debounce(fn, delay = 220) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

export function yearProgress(date = new Date(), year = 2027) {
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const span = end - start;
  const elapsed = Math.max(0, Math.min(span, date - start));
  const day = date < start ? 0 : Math.min(365, Math.floor((date - start) / 86400000) + 1);
  const remaining = Math.max(0, Math.ceil((end - date) / 86400000));
  return { percent: Math.round(elapsed / span * 100), day, total: 365, remaining };
}

export function currentGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'GOOD MORNING';
  if (hour >= 11 && hour < 15) return 'GOOD AFTERNOON';
  if (hour >= 15 && hour < 19) return 'GOOD EVENING';
  return 'GOOD NIGHT';
}

export function getMonthKey(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; }
export function monthName(monthIndex, style = 'long') { return new Intl.DateTimeFormat('en-US', { month: style }).format(new Date(2027, monthIndex, 1)); }

export function downloadFile(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
  URL.revokeObjectURL(url);
}

export function textToSlug(text = '') { return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); }
