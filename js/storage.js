const PREFIX = 'vermilion_2027_';

export function saveData(key, value) {
  try {
    localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Vermilion storage save failed:', error);
    return false;
  }
}

export function loadData(key, fallback = null) {
  try {
    const raw = localStorage.getItem(`${PREFIX}${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.error('Vermilion storage read failed:', error);
    return fallback;
  }
}

export function deleteData(key) {
  try { localStorage.removeItem(`${PREFIX}${key}`); return true; }
  catch (error) { console.error(error); return false; }
}

export function clearData() {
  try {
    Object.keys(localStorage).filter(key => key.startsWith(PREFIX)).forEach(key => localStorage.removeItem(key));
    return true;
  } catch (error) { console.error(error); return false; }
}

export function getAllStoredData() {
  const result = {};
  try {
    Object.keys(localStorage).filter(key => key.startsWith(PREFIX)).forEach(key => {
      try { result[key.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(key)); } catch { /* ignore invalid entries */ }
    });
  } catch (error) { console.error(error); }
  return result;
}

export function importStoredData(bundle) {
  if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle)) throw new Error('Backup file must contain a JSON object.');
  Object.entries(bundle).forEach(([key, value]) => {
    if (key.startsWith(PREFIX)) localStorage.setItem(key, JSON.stringify(value));
    else if (key !== 'exportedAt' && key !== 'app') localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
  });
}
