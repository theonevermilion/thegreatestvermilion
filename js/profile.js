export function profileCompleteness(profile) {
  const fields = ['name', 'motto', 'mission', 'strengths', 'skills', 'dreams'];
  const complete = fields.filter(key => Array.isArray(profile[key]) ? profile[key].length > 0 : String(profile[key] || '').trim().length > 0).length;
  return Math.round(complete / fields.length * 100);
}
