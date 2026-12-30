import { $, $$, escapeHTML as esc, localDateKey, parseLocalDate, formatDate, formatLongDate, formatCurrency, safeNumber, clamp, seededIndex, uid, debounce, yearProgress, currentGreeting, monthName, downloadFile } from './utils.js';
import { loadData, saveData, clearData, getAllStoredData, importStoredData } from './storage.js';
import { createInitialData } from './data.js';
import { filterBucketlist, bucketlistStats } from './bucketlist.js';
import { getAgendaForDate } from './schedule.js';
import { getCalendarDays } from './calendar.js';
import { calculateFinance, getMonthlyTotals } from './finance.js';
import { profileCompleteness } from './profile.js';
import { agencyMetrics } from './agency.js';
import { spotifyEmbedUrl } from './playlist.js';
import { buildNotifications } from './notifications.js';
import { fetchDailyChallenge, fetchDailyReading, fetchWeeklyWorkout, fetchMonthlyStyleMood, fetchDailyQuote } from './api.js';
import { getLocalDailyChallenge } from './challenge.js';
import { getLocalDailyReading } from './reading.js';
import { getWeeklyWorkoutPlan } from './workout.js';
import { generateMonthlyStyleMood } from './styleMood.js';
import { routeFromHash } from './router.js';

const ROUTES = ['home','profile','bucketlist','schedule','challenge','reading','playlist','agency','finance','workout','style','code','settings'];
const ROUTE_TITLES = { home:'HOME', profile:'PROFILE', bucketlist:'EPIC BUCKETLIST', schedule:'JADWAL', challenge:'DAILY CHALLENGE', reading:'READING', playlist:'MONTHLY PLAYLIST', agency:'AGENCY PROGRESS', finance:'MONEY SAVER', workout:'OLAHRAGA', style:'STYLE MOOD', code:'HOW TO BE A MAN', settings:'SETTINGS' };
const MONTHS = Array.from({ length: 12 }, (_, index) => monthName(index));
const BUCKET_CATEGORIES = ['Travel','Career','Money','Technology','Personal','Experience','Fun','Health','Learning'];
const EXPENSE_CATEGORIES = ['Food','Transport','Education','Entertainment','Shopping','Bills','Health','Other'];
const INCOME_CATEGORIES = ['Salary','Freelance','Business','Gift','Other'];
const AGENCY_CATEGORIES = ['Brand','Website','Portfolio','Client','Revenue','Operations'];
const RULES = ['Keep your word.','Respect people.','Learn something every day.','Take responsibility.','Stay calm under pressure.','Build useful skills.','Protect your time.','Take care of your health.','Never stop improving.','Become someone your younger self would respect.'];
const CODE_QUOTES = [
  'A man is not measured by how loud he speaks, but by how consistently he keeps his promises.',
  'Strength is responsibility carried with patience, not power used to control others.',
  'Character is what remains when nobody is watching.',
  'Be honest about your mistakes, then be brave enough to change your behaviour.',
  'Respect is not demanded. It is practised, especially when it is difficult.'
];

let state = loadData('root', null) || createInitialData();
let currentRoute = 'home';
let bucketFilter = 'all';
let calendarMonth = new Date(2027, 0, 1);
let selectedCalendarDate = '2027-01-01';
let financeMonth = '2027-01';
let workoutDay = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
let currentModal = null;
let searchOpen = false;
let notificationsOpen = false;
let mobileMoreOpen = false;
let currentSearchItems = [];
let toastTimer = null;

// Repair older or partially edited saved state without overwriting user data.
function repairState() {
  const defaults = createInitialData();
  for (const [key, value] of Object.entries(defaults)) {
    if (state[key] === undefined || state[key] === null) state[key] = value;
  }
  state.preferences = { ...defaults.preferences, ...(state.preferences || {}) };
  state.profile = { ...defaults.profile, ...(state.profile || {}) };
  state.agency = { ...defaults.agency, ...(state.agency || {}) };
  state.workout = { ...defaults.workout, ...(state.workout || {}) };
  ['goals','bucketlist','schedules','calendarEvents','challenges','reading','transactions','notifications'].forEach(key => {
    if (!Array.isArray(state[key])) state[key] = defaults[key];
  });
}
repairState();

function persist() {
  const ok = saveData('root', state);
  if (!ok) toast('Storage is full', 'Export a backup and remove some older data.', 'warning');
}

function showToast(message, detail = '', kind = 'success') {
  const root = $('#toast-root');
  const toast = document.createElement('div');
  toast.className = 'toast';
  const icon = kind === 'warning' ? '!' : kind === 'error' ? '×' : '✓';
  toast.innerHTML = `<strong>${icon} &nbsp;${esc(message)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}`;
  root.append(toast);
  setTimeout(() => toast.remove(), 3600);
}
const toast = showToast;

function pageHeader(eyebrow, title, subtitle, actions = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${esc(eyebrow)}</div><h1 class="page-title">${title}</h1>${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}</div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
}
function sectionHead(title, note = '', action = '') {
  return `<div class="section-head"><div><h2>${title}</h2>${note ? `<p>${note}</p>` : ''}</div>${action}</div>`;
}
function panel(title, body, subtitle = '', extra = '') {
  return `<section class="panel"><span class="panel-corner"></span><div class="panel-header"><div><h3 class="panel-title">${title}</h3>${subtitle ? `<p class="panel-subtitle">${subtitle}</p>` : ''}</div>${extra}</div>${body}</section>`;
}
function money(amount) { return formatCurrency(amount, state.preferences?.currency || 'IDR'); }
function safeWebURL(value = '') { try { const url = new URL(String(value), window.location.href); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } }
function button(label, action, style = 'primary', extra = '') {
  const cls = style === 'primary' ? 'btn btn-primary' : style === 'secondary' ? 'btn btn-secondary' : style === 'danger' ? 'btn btn-danger' : 'btn btn-ghost';
  return `<button type="button" class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
}
function emptyState(title, message, actionLabel = '', action = '') {
  return `<div class="empty-state"><strong>${esc(title)}</strong><p>${esc(message)}</p>${actionLabel ? `<button class="btn btn-secondary btn-small" data-action="${esc(action)}" ${action==='open-modal'?'data-type="bucket"':''}>${esc(actionLabel)}</button>` : ''}</div>`;
}
function itemActionButtons(type, id) {
  return `<div class="item-actions"><button class="mini-icon-btn" aria-label="Edit" title="Edit" data-action="edit-item" data-type="${type}" data-id="${esc(id)}">✎</button><button class="mini-icon-btn danger" aria-label="Delete" title="Delete" data-action="delete-item" data-type="${type}" data-id="${esc(id)}">×</button></div>`;
}
function statusTag(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized.includes('complete') || normalized === 'done') return '<span class="tag green-tag">COMPLETED</span>';
  if (normalized.includes('progress')) return '<span class="tag gold-tag">IN PROGRESS</span>';
  return '<span class="tag">TODO</span>';
}

function getTodayContent() {
  const today = localDateKey();
  const challenge = state.dailyContent?.challenge?.date === today ? state.dailyContent.challenge : getLocalDailyChallenge(today);
  const reading = state.dailyContent?.reading?.date === today ? state.dailyContent.reading : getLocalDailyReading(today);
  const fallbackQuotes = ['Small disciplines repeated daily create remarkable results.','Action is the foundational key to all success.','Well done is better than well said.'];
  const quote = state.dailyContent?.quote?.date === today ? state.dailyContent.quote : { quote: fallbackQuotes[seededIndex(today, fallbackQuotes.length)], author: 'VERMILION DAILY NOTE', source: 'Curated local quotes' };
  return { challenge, reading, quote };
}

async function refreshDailyContent() {
  const today = localDateKey();
  state.dailyContent = state.dailyContent || {};
  const tasks = [];
  if (state.dailyContent.challenge?.date !== today) tasks.push(fetchDailyChallenge(today).then(data => { state.dailyContent.challenge = data; }));
  if (state.dailyContent.reading?.date !== today) tasks.push(fetchDailyReading(today).then(data => { state.dailyContent.reading = data; }));
  if (state.dailyContent.quote?.date !== today) tasks.push(fetchDailyQuote(today).then(data => { state.dailyContent.quote = { ...data, date: today }; }));
  const date = new Date();
  const monthKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
  if (state.dailyContent.style?.month !== monthKey) tasks.push(fetchMonthlyStyleMood(monthKey).then(data => { state.dailyContent.style = data; }));
  const weekKey = `${date.getFullYear()}-W${Math.ceil((((date - new Date(date.getFullYear(),0,1)) / 86400000) + new Date(date.getFullYear(),0,1).getDay()) / 7)}`;
  if (state.dailyContent.workout?.weekKey !== weekKey) tasks.push(fetchWeeklyWorkout(weekKey).then(data => { state.dailyContent.workout = { ...data, weekKey }; }));
  if (tasks.length) {
    await Promise.allSettled(tasks);
    persist();
    if (currentRoute === 'home' || currentRoute === 'challenge' || currentRoute === 'reading' || currentRoute === 'style' || currentRoute === 'workout') renderPage();
  }
}

function updateHeader() {
  const date = new Date();
  const dateNode = $('#top-date');
  if (dateNode) dateNode.textContent = formatLongDate(date);
  const clock = $('#footer-clock');
  if (clock) clock.textContent = date.toLocaleTimeString('en-GB');
  const sidebarName = $('#sidebar-user-name');
  if (sidebarName) sidebarName.textContent = String(state.profile.name || 'RAFFLY').toUpperCase();
}

function setTheme(theme) {
  const chosen = ['dark','light','system'].includes(theme) ? theme : 'dark';
  state.preferences.theme = chosen;
  if (chosen === 'system') {
    const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)').matches;
    document.documentElement.dataset.theme = prefersLight ? 'light' : 'dark';
  } else document.documentElement.dataset.theme = chosen;
  persist();
}

function updateNav() {
  $$('.nav-link, .mobile-bottom-nav a').forEach(link => link.classList.toggle('active', link.dataset.route === currentRoute));
  const current = $('#breadcrumb-current');
  if (current) current.textContent = ROUTE_TITLES[currentRoute] || 'HOME';
}

function renderPage() {
  const root = $('#page-content');
  const renderer = {
    home: renderHome, profile: renderProfile, bucketlist: renderBucketlist, schedule: renderSchedule,
    challenge: renderChallenge, reading: renderReading, playlist: renderPlaylist, agency: renderAgency,
    finance: renderFinance, workout: renderWorkout, style: renderStyle, code: renderCode, settings: renderSettings
  }[currentRoute] || renderHome;
  root.innerHTML = `${navigator.onLine ? '' : '<div class="note-box" style="margin-bottom:14px"><strong>VERMILION IS CURRENTLY OFFLINE.</strong><br>Showing cached intelligence and local content until the connection returns.</div>'}${renderer()}`;
  updateNav();
  updateHeader();
  if (currentRoute === 'schedule') renderSelectedAgenda();
  if (currentRoute === 'finance') updateFinanceChart();
}

function navigate(route) {
  if (!ROUTES.includes(route)) route = 'home';
  currentRoute = route;
  if (location.hash !== `#${route}`) history.replaceState(null, '', `#${route}`);
  closeMobileMore();
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// HOME
function renderHome() {
  const now = new Date();
  const progress = yearProgress(now, 2027);
  const today = localDateKey(now);
  const { challenge, reading, quote } = getTodayContent();
  const agenda = getAgendaForDate(state.schedules, now);
  const bucketStats = bucketlistStats(state.bucketlist);
  const finance = calculateFinance(state.transactions, `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`);
  const greeting = currentGreeting(now);
  const goals = state.goals.slice(0, 4);
  const completedToday = state.challenges.some(item => item.date === today && item.completed);
  return `
    <section class="hero-panel">
      <div class="hero-copy">
        <div class="hero-badge"><span class="live-dot"></span> ${greeting} / ${esc(state.profile.name).toUpperCase()}</div>
        <h1>WELCOME TO<br><span>VERMILION</span><br>THE GREATEST.</h1>
        <p>2027 is the year of execution. Build something worth remembering.</p>
        <div class="hero-actions">${button('OPEN TODAY\'S MISSION','start-challenge','primary')}${button('VIEW BUCKETLIST','go-bucketlist','secondary')}</div>
      </div>
      <div class="hero-stats">
        <div class="stat-year">20<span>27</span></div>
        <div class="countdown"><strong>${progress.remaining} DAYS REMAINING</strong><small>UNTIL THE END OF 2027</small></div>
        <div class="year-progress"><div class="flex"><span>2027 PROGRESS</span><strong>${progress.percent}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${progress.percent}%"></div></div><div class="flex" style="margin-top:6px"><span>DAY ${progress.day} / 365</span><span>${progress.day===0?'PRE-SEASON':formatLongDate(now).split(',')[0]}</span></div></div>
      </div>
    </section>
    <div class="grid grid-4" style="margin-top:14px">
      <div class="panel metric-card"><div class="metric-top"><span class="metric-label">BUCKETLIST</span><span class="metric-icon">✦</span></div><div class="metric-value">${bucketStats.completed}<span class="muted" style="font-size:16px">/${bucketStats.total}</span></div><div class="metric-foot">${bucketStats.percent}% completed</div></div>
      <div class="panel metric-card"><div class="metric-top"><span class="metric-label">GOALS ACTIVE</span><span class="metric-icon">◎</span></div><div class="metric-value">${state.goals.filter(g => g.status !== 'Completed').length}</div><div class="metric-foot">Keep moving forward</div></div>
      <div class="panel metric-card"><div class="metric-top"><span class="metric-label">SAVINGS THIS MONTH</span><span class="metric-icon">◉</span></div><div class="metric-value" style="font-size:22px">${money(finance.savings)}</div><div class="metric-foot">Income minus expenses</div></div>
      <div class="panel metric-card"><div class="metric-top"><span class="metric-label">DAILY CHALLENGE</span><span class="metric-icon">⚡</span></div><div class="metric-value">${completedToday ? 'DONE' : 'READY'}</div><div class="metric-foot">${completedToday ? 'Mission completed today' : 'One focused session today'}</div></div>
    </div>
    <div class="grid grid-main" style="margin-top:14px">
      <div class="stack">
        ${panel('2027 OBJECTIVES', `<div class="item-list">${goals.map(goal => `<div class="goal-row"><div class="goal-icon">${goal.category === 'Finance' ? '◉' : goal.category === 'Career' ? '↗' : '✦'}</div><div class="goal-main"><strong>${esc(goal.title)}</strong><small>${esc(goal.description)}</small><div class="goal-bar"><span style="width:${clamp(goal.progress)}%"></span></div></div><div class="goal-percent">${clamp(goal.progress)}%</div><button class="mini-icon-btn" data-action="edit-item" data-type="goal" data-id="${goal.id}" aria-label="Edit goal">✎</button></div>`).join('') || emptyState('No objectives yet','Add your first goal to start.')}</div><div class="divider"></div><div class="flex space-between"><span class="tiny muted">${state.goals.length} ACTIVE OBJECTIVES</span><button class="btn btn-ghost btn-small" data-action="open-modal" data-type="goal">+ ADD GOAL</button></div>`, 'A small set of goals. Consistent execution.')}
        <div class="grid grid-2">
          ${panel('TODAY\'S MISSION', `<span class="tag red-tag">${esc(challenge.category || 'TECHNOLOGY')}</span><div class="challenge-objective">${esc(challenge.title).toUpperCase()}</div><p class="small muted">${esc(challenge.objective || 'Make progress on one technical skill today.')}</p><div class="flex space-between" style="margin-top:15px"><span class="tiny muted">${esc(challenge.duration || '30 min')} · ${'★'.repeat(challenge.difficulty || 2)}${'☆'.repeat(5-(challenge.difficulty || 2))}</span><button class="btn btn-secondary btn-small" data-action="start-challenge">OPEN MISSION ↗</button></div>`, 'One deliberate step beats ten saved tabs.')}
          ${panel('TODAY\'S READING', `<span class="tag">${esc(reading.category || 'KNOWLEDGE')}</span><h3 style="font:800 19px 'Barlow Condensed';margin:12px 0 5px">${esc(reading.title)}</h3><p class="small muted">${esc(reading.summary || '')}</p><div class="flex space-between" style="margin-top:14px"><span class="tiny muted">${esc(reading.minutes || 10)} MIN · ${esc(reading.source || 'LOCAL LIBRARY')}</span><button class="btn btn-secondary btn-small" data-action="go-reading">READ NOW ↗</button></div>`, 'Feed curiosity before the feed consumes your time.')}
        </div>
      </div>
      <div class="stack">
        ${panel('DAILY MOTIVATION', `<div class="quote-card" style="border:0;background:transparent;padding:0"><div class="quote-mark" style="font:700 36px Georgia;color:var(--red)">“</div><div class="quote-big">${esc(quote.quote || 'YOU DON\'T NEED TO BE PERFECT. KEEP MOVING.').toUpperCase()}</div><div class="quote-author">— ${esc(quote.author || 'VERMILION DAILY NOTE')}</div><div class="divider"></div><div class="tiny muted">SOURCE: ${esc(quote.source || 'LOCAL FALLBACK')}</div></div>`, 'A thought to carry into the day.')}
        ${panel('TODAY\'S SCHEDULE', `<div class="item-list">${agenda.slice(0,4).map(item => `<div class="agenda-row"><strong>${esc(item.title)}</strong><small>${esc(item.start || '--:--')} – ${esc(item.end || '--:--')} · ${esc(item.category)}</small></div>`).join('') || '<div class="empty-state"><strong>NO SCHEDULED ITEMS</strong><p>Make room for something meaningful.</p></div>'}</div><div class="divider"></div><button class="btn btn-ghost btn-small" data-action="go-schedule">OPEN CALENDAR ↗</button>`, 'Keep time intentional.')}
        ${panel('QUICK ACTIONS', `<div class="quick-actions"><button class="quick-action" data-action="open-modal" data-type="bucket"><span>✦</span><span>+ BUCKETLIST</span></button><button class="quick-action" data-action="open-modal" data-type="schedule"><span>▦</span><span>+ SCHEDULE</span></button><button class="quick-action" data-action="open-modal" data-type="transaction-income"><span>↗</span><span>+ INCOME</span></button><button class="quick-action" data-action="open-modal" data-type="transaction-expense"><span>↘</span><span>+ EXPENSE</span></button><button class="quick-action" data-action="open-modal" data-type="agency"><span>✳</span><span>+ AGENCY TASK</span></button><button class="quick-action" data-action="open-modal" data-type="goal"><span>◎</span><span>+ GOAL</span></button><button class="quick-action" data-action="open-modal" data-type="playlist"><span>♫</span><span>+ PLAYLIST</span></button></div>`, 'Small actions compound.')}
      </div>
    </div>
    <div class="grid grid-2" style="margin-top:14px">
      ${panel('CURRENT FOCUS', `<div class="flex space-between"><div><div class="eyebrow">VERMILION STARFALL</div><strong style="font:800 22px 'Barlow Condensed'">FROM ZERO TO SOMETHING GREAT.</strong><p class="small muted">${esc(state.agency.vision)}</p></div><span class="tag red-tag">INDEPENDENT</span></div><div class="progress-label"><span>AGENCY TASK PROGRESS</span><strong>${agencyMetrics(state.agency).average}%</strong></div><div class="progress-line"><span style="width:${agencyMetrics(state.agency).average}%"></span></div><div class="flex space-between" style="margin-top:13px"><span class="tiny muted">${state.agency.tasks.length} tasks in workspace</span><button class="btn btn-ghost btn-small" data-action="go-agency">OPEN AGENCY ↗</button></div>`, 'An independent creative practice, one step at a time.')}
      ${panel('BUCKETLIST PULSE', `<div class="flex space-between"><div><div class="metric-value">${bucketStats.percent}%</div><div class="tiny muted">OVERALL COMPLETION</div></div><div style="width:60%;"><div class="progress-line"><span style="width:${bucketStats.percent}%"></span></div><div class="flex space-between tiny muted" style="margin-top:9px"><span>${bucketStats.completed} completed</span><span>${bucketStats.remaining} remaining</span></div></div></div><div class="divider"></div><button class="btn btn-ghost btn-small" data-action="go-bucketlist">VIEW EPIC BUCKETLIST ↗</button>`, 'The list is a direction, not a pressure.')}
    </div>`;
}

// PROFILE
function renderProfile() {
  const p = state.profile;
  const completeness = profileCompleteness(p);
  return `${pageHeader('CHARACTER FILE / 2027', `${esc(p.name).toUpperCase()} <span>— AGE ${esc(p.age)}</span>`, 'Your profile is a living document. Edit it as you learn, build, and change.', button('SAVE PROFILE','profile-save','primary'))}
    <div class="profile-cover"><div class="profile-avatar">${esc(String(p.name || 'R').charAt(0).toUpperCase())}</div><div style="z-index:1"><div class="eyebrow">PLAYER PROFILE / ID 001</div><h2>${esc(p.name).toUpperCase()}</h2><p>${esc(p.status || 'IN PROGRESS')} · 2027</p><div class="profile-kpis"><div><strong>${completeness}%</strong><small>PROFILE BUILT</small></div><div><strong>${p.skills.length}</strong><small>SKILLS TRACKED</small></div><div><strong>${p.achievements2026.length}</strong><small>2026 NOTES</small></div></div></div></div>
    <div class="grid grid-main" style="margin-top:14px">
      <div class="stack">
        ${panel('IDENTITY & MISSION', `<form data-form="profile" id="profile-form"><div class="form-grid"><div class="form-group"><label class="form-label">Name</label><input class="form-control" name="name" value="${esc(p.name)}" required></div><div class="form-group"><label class="form-label">Age</label><input class="form-control" type="number" min="1" max="100" name="age" value="${esc(p.age)}"></div><div class="form-group full"><label class="form-label">Status</label><input class="form-control" name="status" value="${esc(p.status)}"></div><div class="form-group full"><label class="form-label">Personal Motto</label><textarea class="form-control" name="motto">${esc(p.motto)}</textarea></div><div class="form-group full"><label class="form-label">Current Mission</label><textarea class="form-control" name="mission">${esc(p.mission)}</textarea></div><div class="form-group"><label class="form-label">Strengths · comma separated</label><textarea class="form-control" name="strengths">${esc(p.strengths.join(', '))}</textarea></div><div class="form-group"><label class="form-label">Weaknesses · comma separated</label><textarea class="form-control" name="weaknesses">${esc(p.weaknesses.join(', '))}</textarea></div><div class="form-group"><label class="form-label">Skills · comma separated</label><textarea class="form-control" name="skills">${esc(p.skills.join(', '))}</textarea></div><div class="form-group"><label class="form-label">Interests · comma separated</label><textarea class="form-control" name="interests">${esc(p.interests.join(', '))}</textarea></div><div class="form-group"><label class="form-label">Dreams · comma separated</label><textarea class="form-control" name="dreams">${esc(p.dreams.join(', '))}</textarea></div></div><div class="flex" style="justify-content:flex-end;margin-top:13px"><button class="btn btn-primary" type="submit">SAVE CHARACTER FILE ↗</button></div></form>`, 'A clear view of who you are becoming.')}
        ${panel('LESSONS FROM 2026', `<form data-form="lessons"><label class="form-label">WHAT 2026 TAUGHT ME</label><textarea class="form-control" name="lessons" rows="5">${esc(p.lessons2026)}</textarea><div class="flex" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-secondary btn-small" type="submit">SAVE LESSONS</button></div></form>`, 'Carry the lesson, not the weight.')}
        ${panel('WORK EXPERIENCE 2026', `<div class="item-list">${p.workExperience.map(item => `<div class="list-item"><div class="goal-icon">↗</div><div class="item-content"><span class="item-title">${esc(item.company)} — ${esc(item.role)}</span><span class="item-meta">${esc(item.year)} · ${esc(item.experience)}</span><span class="item-meta">LESSON: ${esc(item.lesson)}</span></div>${itemActionButtons('experience', item.id)}</div>`).join('') || emptyState('NO EXPERIENCE ADDED','Add a role, project, or meaningful experience.')}</div><div class="divider"></div><button class="btn btn-secondary btn-small" data-action="open-modal" data-type="experience">+ ADD EXPERIENCE</button>`, 'YEAR → COMPANY / PROJECT → ROLE → EXPERIENCE → LESSON')}
      </div>
      <div class="stack">
        ${panel('PROFILE 2026 / ACHIEVEMENTS', `<div class="item-list">${p.achievements2026.map((item, index) => `<div class="list-item"><span class="goal-icon">✦</span><div class="item-content"><span class="item-title">${esc(item)}</span><span class="item-meta">ARCHIVED ACHIEVEMENT / 2026</span></div><button class="mini-icon-btn danger" data-action="remove-profile-list" data-list="achievements2026" data-index="${index}" aria-label="Remove achievement">×</button></div>`).join('') || emptyState('NO ACHIEVEMENTS','Add a milestone worth keeping.')}</div><div class="divider"></div><button class="btn btn-secondary btn-small" data-action="add-profile-list" data-list="achievements2026">+ ADD ACHIEVEMENT</button>`, 'Keep evidence of progress, not just ambition.')}
        ${panel('AREAS TO IMPROVE', `<div class="item-list">${p.weaknesses.map(item => `<div class="list-item"><span class="goal-icon" style="color:var(--gold)">↗</span><div class="item-content"><span class="item-title">${esc(item)}</span></div></div>`).join('')}</div>`, 'Awareness creates room for action.')}
        ${panel('CORE STRENGTHS', `<div class="flex wrap">${p.strengths.map(item => `<span class="tag green-tag">${esc(item)}</span>`).join('')}</div><div class="divider"></div><div class="section-label">CURRENT SKILLS</div><div class="flex wrap" style="margin-top:9px">${p.skills.map(item => `<span class="tag">${esc(item)}</span>`).join('')}</div>`, 'Skills are built through deliberate practice.')}
      </div>
    </div>`;
}

// BUCKETLIST
function renderBucketlist() {
  const stats = bucketlistStats(state.bucketlist);
  const items = filterBucketlist(state.bucketlist, bucketFilter);
  const filters = [['all','ALL'],['todo','TO DO'],['in-progress','IN PROGRESS'],['completed','COMPLETED'],['high','HIGH PRIORITY']];
  return `${pageHeader('MISSIONS / PERSONAL 2027', 'EPIC <span>BUCKETLIST</span>', 'A collection of experiences, milestones, and promises to make this year count.', button('+ ADD BUCKETLIST','open-modal','primary', 'data-type="bucket"'))}
    <div class="grid grid-4"><div class="stat-tile"><strong>${stats.total}</strong><small>TOTAL MISSIONS</small></div><div class="stat-tile"><strong class="green">${stats.completed}</strong><small>COMPLETED</small></div><div class="stat-tile"><strong class="gold">${stats.inProgress}</strong><small>IN PROGRESS</small></div><div class="stat-tile"><strong>${stats.remaining}</strong><small>REMAINING</small></div></div>
    <div class="panel" style="margin-top:14px"><div class="flex space-between wrap"><div><div class="eyebrow">YOUR 2027 CHECKPOINT</div><div class="flex" style="align-items:baseline;gap:8px"><strong style="font:900 34px 'Barlow Condensed'">${stats.percent}%</strong><span class="small muted">of all missions completed</span></div></div><div style="width:min(360px,100%)"><div class="progress-line"><span style="width:${stats.percent}%"></span></div></div></div></div>
    <div class="flex space-between wrap" style="margin:20px 0 12px"><div class="filter-bar">${filters.map(([key,label]) => `<button class="filter-btn ${bucketFilter===key?'active':''}" data-action="bucket-filter" data-filter="${key}">${label}</button>`).join('')}</div><span class="tiny muted">SHOWING ${items.length} / ${state.bucketlist.length}</span></div>
    <div class="item-list">${items.map(item => `<div class="list-item ${item.status==='completed'?'is-done':''}"><button class="check-btn ${item.status==='completed'?'checked':''}" data-action="toggle-bucket" data-id="${item.id}" aria-label="Toggle completion">${item.status==='completed'?'✓':''}</button><div class="item-content"><span class="item-title">${esc(item.title)}</span><span class="item-meta"><span>${esc(item.category)}</span><span>·</span><span>${esc(item.priority)} PRIORITY</span><span>·</span><span>DUE ${esc(item.deadline ? formatDate(item.deadline) : 'NO DEADLINE')}</span></span><span class="item-meta">${esc(item.description || '')}</span></div><div class="item-actions">${statusTag(item.status)}${itemActionButtons('bucket',item.id)}</div></div>`).join('') || emptyState('NOTHING IN THIS FILTER','Add a mission or choose a different filter.','+ ADD MISSION','open-modal') }</div>`;
}

// SCHEDULE & CALENDAR
function renderSchedule() {
  const year = calendarMonth.getFullYear(); const month = calendarMonth.getMonth();
  const days = getCalendarDays(year, month);
  const today = localDateKey();
  const customCount = state.schedules.filter(item => item.type !== 'fixed').length;
  return `${pageHeader('TIME MANAGEMENT / 2027', 'JADWAL <span>& CALENDAR</span>', 'Make time visible. Plan your routines, protect focus, and keep important dates in view.', button('+ ADD EVENT','open-modal','primary','data-type="schedule"'))}
    <div class="grid grid-3" style="margin-bottom:14px"><div class="stat-tile"><strong>${state.schedules.filter(item=>item.type==='fixed').length}</strong><small>FIXED ROUTINES</small></div><div class="stat-tile"><strong>${customCount}</strong><small>CUSTOM EVENTS</small></div><div class="stat-tile"><strong>${state.schedules.filter(item=>item.completed).length}</strong><small>COMPLETED ITEMS</small></div></div>
    <div class="calendar-wrap"><section class="panel"><div class="calendar-head"><div><div class="eyebrow">MONTHLY OVERVIEW</div><div class="calendar-month">${monthName(month).toUpperCase()} ${year}</div></div><div class="calendar-controls"><button class="icon-btn" data-action="schedule-prev-month" aria-label="Previous month">←</button><button class="icon-btn" data-action="schedule-today" aria-label="Go to January 2027">◎</button><button class="icon-btn" data-action="schedule-next-month" aria-label="Next month">→</button></div></div><div class="calendar-weekdays">${['MON','TUE','WED','THU','FRI','SAT','SUN'].map(day=>`<div>${day}</div>`).join('')}</div><div class="calendar-grid">${days.map(day=>{const agenda=getAgendaForDate(state.schedules,day.date);const markers=[...agenda.slice(0,3).map(item=>item.category),...state.calendarEvents.filter(e=>e.date===day.key).slice(0,2).map(e=>e.category)];return `<button class="calendar-day ${day.inMonth?'':'outside'} ${day.key===today?'today':''} ${day.key===selectedCalendarDate?'selected':''}" data-action="select-calendar-date" data-date="${day.key}"><span class="day-number">${day.date.getDate()}</span><span class="calendar-markers">${markers.slice(0,4).map(cat=>`<i class="calendar-marker ${cat==='Learning'?'blue':cat==='Health'?'green':cat==='Personal'?'gold':''}"></i>`).join('')}</span></button>`}).join('')}</div><div class="flex wrap" style="gap:12px;margin-top:13px"><span class="tiny muted"><i class="calendar-marker"></i> General</span><span class="tiny muted"><i class="calendar-marker blue"></i> Learning</span><span class="tiny muted"><i class="calendar-marker green"></i> Health</span><span class="tiny muted"><i class="calendar-marker gold"></i> Personal</span></div></section>
      <div class="stack"><section class="panel"><div class="panel-header"><div><h3 class="panel-title">SELECTED DATE</h3><p class="panel-subtitle" id="selected-date-label">${formatDate(selectedCalendarDate,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><span class="tag red-tag">AGENDA</span></div><div id="selected-agenda" class="day-agenda"></div><div class="divider"></div><button class="btn btn-secondary btn-small" data-action="add-event-selected">+ ADD TO THIS DATE</button></section>
      <section class="panel"><div class="panel-header"><div><h3 class="panel-title">FIXED SCHEDULE</h3><p class="panel-subtitle">Routines that repeat.</p></div><button class="mini-icon-btn" data-action="open-modal" data-type="schedule" title="Add routine">+</button></div><div class="item-list">${state.schedules.filter(item=>item.type==='fixed').map(item=>`<div class="list-item"><div class="item-content"><span class="item-title">${esc(item.title)}</span><span class="item-meta">${esc(item.start)} – ${esc(item.end)} · ${esc(item.repeat)}</span></div>${itemActionButtons('schedule',item.id)}</div>`).join('') || '<p class="tiny muted">No fixed routines yet.</p>'}</div></section></div></div>
    ${sectionHead('CUSTOM SCHEDULE','Manage meetings, deadlines, assignments, and personal agendas.')}
    <div class="item-list">${state.schedules.filter(item=>item.type!=='fixed').sort((a,b)=>a.date.localeCompare(b.date)).map(item=>`<div class="list-item ${item.completed?'is-done':''}"><button class="check-btn ${item.completed?'checked':''}" data-action="toggle-schedule" data-id="${item.id}">${item.completed?'✓':''}</button><div class="item-content"><span class="item-title">${esc(item.title)}</span><span class="item-meta">${esc(formatDate(item.date))} · ${esc(item.start)}–${esc(item.end)} · ${esc(item.category)} · ${esc(item.priority)}</span><span class="item-meta">${esc(item.description||'')}</span></div>${itemActionButtons('schedule',item.id)}</div>`).join('') || emptyState('NO CUSTOM EVENTS','Add a deadline, meeting, or personal agenda.')}</div>`;
}
function renderSelectedAgenda() {
  const label = $('#selected-date-label'); const root = $('#selected-agenda');
  if (!root) return;
  if (label) label.textContent = formatDate(selectedCalendarDate,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const agenda = getAgendaForDate(state.schedules, selectedCalendarDate).concat(state.calendarEvents.filter(item=>item.date===selectedCalendarDate));
  root.innerHTML = agenda.map(item=>`<div class="agenda-row"><strong>${esc(item.title)}</strong><small>${esc(item.start||'All day')} ${item.end?`– ${esc(item.end)}`:''} · ${esc(item.category||'Event')}</small></div>`).join('') || '<div class="empty-state"><strong>NO AGENDA YET</strong><p>This day is still open.</p></div>';
}

// CHALLENGE
function renderChallenge() {
  const { challenge } = getTodayContent();
  const today = localDateKey();
  const record = state.challenges.find(item=>item.date===today);
  const done = Boolean(record?.completed);
  const difficulty = Number(challenge.difficulty || 2);
  return `${pageHeader('TECHNICAL GROWTH / DAILY MISSION', 'TODAY\'S <span>CHALLENGE</span>', 'A focused daily exercise to sharpen your technical thinking and build practical confidence.', button('REFRESH CONTENT','refresh-content','secondary'))}
    <section class="feature-hero"><div class="eyebrow">DAY ${yearProgress(new Date(),2027).day || 'PRE-SEASON'} / ${today}</div><span class="tag red-tag">${esc(challenge.category || 'TECHNOLOGY')}</span><h2>${esc(challenge.title).toUpperCase()}</h2><p>${esc(challenge.objective || '')}</p><div class="hero-meta"><span>DIFFICULTY ${'★'.repeat(difficulty)}${'☆'.repeat(5-difficulty)}</span><span>EST. ${esc(challenge.duration || '30 MIN')}</span><span>SOURCE: ${esc(challenge.source || 'LOCAL LIBRARY')}</span><span>UPDATED: ${challenge.updatedAt?formatDate(new Date(challenge.updatedAt),{day:'numeric',month:'short'}):formatDate(today)}</span></div></section>
    <div class="grid grid-main" style="margin-top:14px"><div class="stack">${panel('MISSION BRIEF', `<p class="small muted">${esc(challenge.mission || 'Build one small thing, test it, and document what you learned.')}</p><div class="divider"></div><div class="section-label">WHAT YOU\'LL LEARN</div><ul class="bullet-points">${(challenge.learn||[]).map(item=>`<li>${esc(item)}</li>`).join('')}</ul><div class="note-box" style="margin-top:14px"><strong>STARTER NOTE</strong><br>${esc(challenge.starter || 'Break the work into a few small steps.')}</div><div class="flex wrap" style="margin-top:15px">${button('START CHALLENGE','start-challenge','primary')}${done?'<span class="tag green-tag">MISSION COMPLETED ✓</span>':button('MARK AS COMPLETED','complete-challenge','secondary')}</div>`, 'Understand the objective. Execute the mission. Reflect on the outcome.')}
      ${panel('CHALLENGE JOURNAL', `<form data-form="challenge-note"><label class="form-label">WHAT DID YOU BUILD OR LEARN?</label><textarea class="form-control" name="note" placeholder="Write a quick reflection...">${esc(state.challengeNotes?.[today]||'')}</textarea><div class="flex" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-secondary btn-small" type="submit">SAVE REFLECTION</button></div></form>`, 'Capture the lesson while it is fresh.')}</div>
      <div class="stack">${panel('DAILY STATUS', `<div class="metric-value">${done?'100%':'0%'}</div><div class="progress-line" style="margin:12px 0"><span style="width:${done?100:0}%"></span></div><span class="tag ${done?'green-tag':'gold-tag'}">${done?'COMPLETED':'NOT STARTED'}</span><div class="divider"></div><div class="flex space-between small"><span class="muted">Date</span><strong>${formatDate(today)}</strong></div><div class="flex space-between small" style="margin-top:8px"><span class="muted">Duration</span><strong>${esc(challenge.duration||'30 min')}</strong></div>`, 'One day, one deliberate improvement.')}
      ${panel('RECENT CHALLENGES', `<div class="item-list">${state.challenges.slice(-3).reverse().map(item=>`<div class="list-item"><div class="goal-icon">⚡</div><div class="item-content"><span class="item-title">${esc(item.title)}</span><span class="item-meta">${esc(item.date)} · ${item.completed?'COMPLETED':'OPEN'}</span></div>${item.completed?'<span class="tag green-tag">DONE</span>':'<span class="tag">OPEN</span>'}</div>`).join('')}</div>`, 'Your practice history.')}</div></div>`;
}

// READING
function renderReading() {
  const { reading } = getTodayContent(); const today = localDateKey();
  return `${pageHeader('KNOWLEDGE / DAILY READING', 'DAILY <span>READING</span>', 'A small reading ritual across technology, business, finance, psychology, and craft.', button('OPEN SOURCE ↗','open-reading-source','secondary'))}
    <section class="feature-hero"><div class="eyebrow">TODAY\'S READING · ${formatDate(today)}</div><span class="tag red-tag">${esc(reading.category || 'KNOWLEDGE')}</span><h2>${esc(reading.title).toUpperCase()}</h2><p>${esc(reading.summary || 'A curated recommendation to strengthen your understanding.')}</p><div class="hero-meta"><span>${esc(reading.source || 'LOCAL LIBRARY')}</span><span>${esc(reading.minutes || 10)} MIN READ</span><span>${esc(reading.difficulty || 'BEGINNER')}</span><span>AUTHOR: ${esc(reading.author || 'EDITORIAL LIBRARY')}</span></div></section>
    <div class="grid grid-main" style="margin-top:14px"><div class="stack">${panel('GUIDED READING POINTS', `<ol class="bullet-points">${(reading.points||[]).map(item=>`<li>${esc(item)}</li>`).join('')}</ol>`, 'The main ideas to remember.')}
      ${panel('WHAT TO LEARN', `<div class="grid grid-2"><div class="stat-tile"><small>CORE CONCEPT</small><p class="small">${esc(reading.summary||'Understand the central idea.')}</p></div><div class="stat-tile"><small>IMPORTANT TERMS</small><p class="small">${esc(reading.category||'Concepts')} · Principles · Application</p></div><div class="stat-tile"><small>PRACTICAL EXAMPLE</small><p class="small">Connect the concept to a small project or daily workflow.</p></div><div class="stat-tile"><small>THINGS TO REMEMBER</small><p class="small">Understand first. Apply second. Review often.</p></div></div><div class="note-box" style="margin-top:13px"><strong>ACTION ITEM</strong><br>${esc(reading.action||'Write a short summary in your own words.')}</div>`, 'Turn reading into something useful.')}
      </div><div class="stack">${panel('SOURCE DETAILS', `<div class="flex space-between small"><span class="muted">Source</span><strong>${esc(reading.source||'Local reading library')}</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Author</span><strong>${esc(reading.author||'Not specified')}</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Published</span><strong>${esc(reading.publishedAt?formatDate(reading.publishedAt.slice(0,10)):'Not supplied')}</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Last updated</span><strong>${reading.updatedAt?formatDate(new Date(reading.updatedAt),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Local library'}</strong></div><div class="divider"></div><div class="tiny muted">${esc(reading.sourceLabel||'Curated local reading library')}</div><a class="btn btn-secondary btn-small" href="${esc(safeWebURL(reading.url)||'#')}" target="_blank" rel="noopener" style="margin-top:13px">READ ORIGINAL ↗</a>`, 'Always visit the original source for full context.')}
      ${panel('READING NOTES', `<form data-form="reading-note"><label class="form-label">MY TAKEAWAYS</label><textarea class="form-control" name="note" rows="7" placeholder="What stood out? What will you apply?">${esc(state.readingNotes?.[today]||'')}</textarea><div class="flex space-between" style="margin-top:10px"><span class="tiny muted">Saved locally to this date.</span><button class="btn btn-primary btn-small" type="submit">SAVE NOTES</button></div></form>`, 'Your own thinking is the real outcome.')}</div></div>
    ${sectionHead('READING LIBRARY','A few references to revisit when you have time.')}
    <div class="grid grid-3">${(state.reading||[]).slice(0,3).map(item=>`<div class="panel"><span class="tag">${esc(item.category)}</span><h3 style="font:800 19px 'Barlow Condensed';margin:12px 0 5px">${esc(item.title)}</h3><p class="small muted">${esc(item.summary||'')}</p><div class="flex space-between" style="margin-top:13px"><span class="tiny muted">${esc(item.source)} · ${item.minutes} MIN</span><a href="${esc(item.url)}" target="_blank" rel="noopener" class="tiny red">OPEN ↗</a></div></div>`).join('')}</div>`;
}

// PLAYLIST
function renderPlaylist() {
  const cards = MONTHS.map((month,index)=>{
    const item = state.playlists[String(index)] || {};
    const embed = spotifyEmbedUrl(item.url);
    return `<div class="album-card"><div class="album-cover" style="background:${safeWebURL(item.cover)?`linear-gradient(0deg,#08080a66,#08080a66),url('${esc(safeWebURL(item.cover))}') center/cover`:`linear-gradient(135deg,${index%2?'#22171a':'#181a20'},#08080a)`}"><span>${String(index+1).padStart(2,'0')}</span></div><div class="album-info"><div class="flex space-between"><strong>${month.toUpperCase()}</strong><span class="tag">${item.name?'SAVED':'EMPTY'}</span></div><p>${esc(item.name||'No playlist selected')} ${item.mood?`· ${esc(item.mood)}`:''}</p>${embed?`<iframe class="spotify-frame" src="${embed}" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="Spotify playlist for ${month}"></iframe>`:''}<div class="flex space-between" style="margin-top:10px"><span class="tiny muted">${item.favoriteSong?`★ ${esc(item.favoriteSong)}`:'YOUR MONTHLY SOUNDTRACK'}</span><button class="btn btn-secondary btn-small" data-action="edit-playlist" data-month="${index}">${item.name?'EDIT':'+ ADD'}</button></div></div></div>`;
  }).join('');
  return `${pageHeader('SOUNDTRACK / 2027', 'VERMILION <span>MONTHLY PLAYLIST</span>', 'Twelve chapters. Twelve soundtracks. Keep a record of what each month felt like.', button('+ ADD PLAYLIST','open-modal','primary','data-type="playlist"'))}
    <div class="feature-hero" style="margin-bottom:14px"><div class="eyebrow">A YEAR IN SOUND</div><h2>EVERY MONTH HAS<br>ITS OWN FREQUENCY.</h2><p>Save a playlist, mood, favourite track, and a note for each month. Spotify embeds work when a valid public playlist, album, or track URL is provided.</p></div>
    <div class="grid grid-3">${cards}</div>`;
}

// AGENCY
function renderAgency() {
  const metrics = agencyMetrics(state.agency);
  const a = state.agency;
  const phases = a.phases.map((phase,index)=>{
    const phaseState = state.agency.phaseChecks?.[phase.id] || {};
    const done = phase.tasks.filter((task,i)=>phaseState[i]).length;
    const percent = phase.tasks.length ? Math.round(done/phase.tasks.length*100) : 0;
    return `<div class="roadmap-item"><div class="phase">PHASE 0${index+1}</div><h3>${esc(phase.name)}</h3><p>${esc(phase.target)}</p><div class="progress-label"><span>${done}/${phase.tasks.length} TASKS</span><strong>${percent}%</strong></div><div class="progress-line"><span style="width:${percent}%"></span></div><div class="roadmap-tasks">${phase.tasks.map((task,i)=>`<label class="roadmap-task"><input type="checkbox" data-action="toggle-phase-task" data-phase="${phase.id}" data-index="${i}" ${phaseState[i]?'checked':''}>${esc(task)}</label>`).join('')}</div><div class="tiny muted" style="margin-top:10px">TARGET: ${esc(phase.deadline)}</div></div>`;
  }).join('');
  return `${pageHeader('VERMILION STARFALL / INDEPENDENT STUDIO', 'AGENCY <span>PROGRESS</span>', 'FROM ZERO TO SOMETHING GREAT. Build the studio with intention, not noise.', button('+ ADD TASK','open-modal','primary','data-type="agency"'))}
    <div class="feature-hero"><div class="eyebrow">AGENCY VISION / ${metrics.average}% EXECUTED</div><h2>VERMILION STARFALL<br>AGENCY.</h2><p>Creative direction, design, digital experiences, and experimental projects with a clear point of view.</p><div class="hero-meta"><span>INDEPENDENT DEVELOPMENT</span><span>EXPERIMENTAL POSITIONING</span><span>BRUTALIST FOUNDATION</span></div></div>
    <div class="grid grid-main" style="margin-top:14px"><div class="stack">${panel('AGENCY VISION & MISSION', `<form data-form="agency-copy"><div class="form-group"><label class="form-label">VISION</label><textarea class="form-control" name="vision" rows="3">${esc(a.vision)}</textarea></div><div class="form-group" style="margin-top:11px"><label class="form-label">MISSION</label><textarea class="form-control" name="mission" rows="3">${esc(a.mission)}</textarea></div><div class="flex" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-secondary btn-small" type="submit">SAVE FOUNDATION</button></div></form>`, 'The reason the studio exists.')}
      ${panel('BRAND FOUNDATION', `<div class="grid grid-2">${Object.entries(a.brand).map(([key,value])=>`<div class="stat-tile"><small>${esc(key.toUpperCase())}</small><p class="small" style="margin:7px 0 0;color:var(--text)">${esc(value)}</p></div>`).join('')}</div>`, 'A system that connects name, identity, voice, and output.')}
      ${panel('AGENCY TASKS', `<div class="item-list">${a.tasks.map(task=>`<div class="list-item"><div class="goal-icon">✳</div><div class="item-content"><span class="item-title">${esc(task.title)}</span><span class="item-meta">${esc(task.category)} · ${esc(task.status)} · DUE ${esc(task.deadline||'TBD')}</span><div class="goal-bar"><span style="width:${clamp(task.progress)}%"></span></div></div><span class="goal-percent">${clamp(task.progress)}%</span>${itemActionButtons('agency',task.id)}</div>`).join('') || emptyState('NO TASKS','Add a small actionable task.')}</div>`, 'Give every idea a next action.')}
      </div><div class="stack">${panel('AGENCY PROGRESS', `<div class="metric-value">${metrics.average}%</div><div class="progress-line" style="margin:10px 0 15px"><span style="width:${metrics.average}%"></span></div>${metrics.byCategory.map(item=>`<div style="margin:12px 0"><div class="progress-label"><span>${esc(item.category.toUpperCase())}</span><strong>${item.progress}%</strong></div><div class="progress-line"><span style="width:${item.progress}%"></span></div></div>`).join('')}`, 'Average progress across agency task categories.')}
      ${panel('NEXT MILESTONE', `<div class="eyebrow">PHASE 01</div><h3 style="font:800 23px 'Barlow Condensed';margin:5px 0">FOUNDATION</h3><p class="small muted">Clarify the studio offer, audience, and philosophy before polishing the surface.</p><span class="tag gold-tag">TARGET · ${esc(a.phases[0]?.deadline||'TBD')}</span>`, 'Start with clarity, then create.')}
      </div></div>
    ${sectionHead('DEVELOPMENT ROADMAP','Six phases from foundation to sustainable growth.')}
    <div class="grid grid-3">${phases}</div>`;
}

// FINANCE
function renderFinance() {
  const report = calculateFinance(state.transactions, financeMonth);
  const savingsRate = report.rate;
  const transactions = report.filtered.sort((a,b)=>b.date.localeCompare(a.date));
  const selectedLabel = financeMonth ? `${MONTHS[Number(financeMonth.split('-')[1])-1]} ${financeMonth.split('-')[0]}` : 'ALL TIME';
  return `${pageHeader('PERSONAL FINANCE / IDR', 'MONEY <span>SAVER</span>', 'Know where your money goes. Track income, expenses, and the savings you create.', `<button class="btn btn-secondary" data-action="print-report">DOWNLOAD MONTHLY REPORT PDF</button><button class="btn btn-primary" data-action="open-modal" data-type="transaction-income">+ ADD TRANSACTION</button>`)}
    <div class="flex space-between wrap" style="margin-bottom:14px"><div><div class="eyebrow">MONTHLY REPORT</div><strong style="font:800 22px 'Barlow Condensed'">${selectedLabel.toUpperCase()}</strong></div><div class="flex"><label for="finance-month" class="form-label" style="margin:0">SELECT MONTH</label><input id="finance-month" class="form-control" type="month" style="width:155px" value="${esc(financeMonth)}"></div></div>
    <div class="grid grid-4"><div class="stat-tile"><small>TOTAL INCOME</small><strong class="green" style="font-size:22px">${money(report.income)}</strong></div><div class="stat-tile"><small>TOTAL EXPENSE</small><strong style="font-size:22px;color:#f07772">${money(report.expense)}</strong></div><div class="stat-tile"><small>TOTAL SAVINGS</small><strong style="font-size:22px">${money(report.savings)}</strong></div><div class="stat-tile"><small>SAVINGS RATE</small><strong style="font-size:22px">${savingsRate}%</strong></div></div>
    <div class="grid grid-main" style="margin-top:14px"><div class="stack">${panel('MONTHLY PERFORMANCE', `<div id="finance-chart" class="finance-chart"></div><div class="chart-legend"><span><i class="legend-dot" style="background:#78a889"></i>Income</span><span><i class="legend-dot" style="background:#e35c59"></i>Expense</span></div>`, 'Income and expense across 2027.')}
      ${panel('TRANSACTION HISTORY', `<div class="table-scroll"><table class="data-table"><thead><tr><th>Date</th><th>Type / Source</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>${transactions.map(item=>`<tr><td>${esc(formatDate(item.date))}</td><td><strong>${esc(item.source||item.note||'Transaction')}</strong><br><span class="tiny muted">${item.type.toUpperCase()}</span></td><td>${esc(item.category)}</td><td class="${item.type==='income'?'amount-positive':'amount-negative'}">${item.type==='income'?'+':'−'}${money(item.amount)}</td><td>${itemActionButtons('transaction',item.id)}</td></tr>`).join('') || `<tr><td colspan="5"><div class="empty-state"><strong>NO TRANSACTIONS</strong><p>Add your first income or expense.</p></div></td></tr>`}</tbody></table></div>`, `${transactions.length} records in selected period`)}</div>
      <div class="stack">${panel('ADD INCOME', `<p class="small muted">Record salary, freelance work, business income, gifts, or other sources.</p><button class="btn btn-secondary btn-small" data-action="open-modal" data-type="transaction-income">+ RECORD INCOME</button>`, 'Build a clear view of what comes in.')}
      ${panel('ADD EXPENSE', `<p class="small muted">Track food, transport, education, entertainment, bills, and everything else.</p><button class="btn btn-secondary btn-small" data-action="open-modal" data-type="transaction-expense">+ RECORD EXPENSE</button>`, 'Awareness before restriction.')}
      ${panel('SAVINGS CHECK', `<div class="metric-value">${money(report.savings)}</div><p class="small muted">Your net position for ${selectedLabel.toLowerCase()}.</p><div class="progress-line"><span style="width:${clamp(savingsRate)}%"></span></div><div class="flex space-between tiny muted" style="margin-top:7px"><span>SAVINGS RATE</span><strong>${savingsRate}%</strong></div>`, 'Savings = income − expense.')}
      </div></div>`;
}
function updateFinanceChart() {
  const root = $('#finance-chart'); if (!root) return;
  const totals = getMonthlyTotals(state.transactions, Number(financeMonth.slice(0,4)) || 2027);
  const max = Math.max(1, ...totals.flatMap(item=>[item.income,item.expense]));
  root.innerHTML = totals.map(item=>`<div class="chart-group"><div class="chart-bar income" style="height:${Math.max(2,item.income/max*100)}%" title="Income ${money(item.income)}"></div><div class="chart-bar expense" style="height:${Math.max(2,item.expense/max*100)}%" title="Expense ${money(item.expense)}"></div><span class="chart-month">${monthName(item.month,'short').slice(0,1)}</span></div>`).join('');
}

// WORKOUT
function renderWorkout() {
  const today = new Date();
  const weekNumber = Math.max(1, Math.ceil((((today - new Date(today.getFullYear(),0,1))/86400000) + new Date(today.getFullYear(),0,1).getDay())/7));
  const plan = getWeeklyWorkoutPlan(weekNumber);
  const activeDay = plan.days[workoutDay] || plan.days[0];
  const dateKey = `${localDateKey()}_${workoutDay}`;
  const checks = state.workout.completed[dateKey] || {};
  const completedCount = activeDay.exercises.filter((ex,i)=>checks[i]).length;
  const pct = activeDay.exercises.length ? Math.round(completedCount/activeDay.exercises.length*100) : 0;
  return `${pageHeader('WELLBEING / MOVEMENT', 'VERMILION <span>HEALTH SYSTEM</span>', 'A gentle, beginner-friendly movement structure. Adapt the plan to your energy and ability.', button('WEEKLY OVERVIEW','workout-overview','secondary'))}
    <div class="feature-hero"><div class="eyebrow">WEEK ${weekNumber} · ${esc(plan.theme)}</div><h2>${esc(plan.focus).toUpperCase()}.</h2><p>${esc(plan.source)}. Choose comfortable intensity and prioritise proper form over speed.</p><div class="hero-meta"><span>7-DAY PLAN</span><span>LIGHT / BEGINNER FRIENDLY</span><span>REST IS PART OF PROGRESS</span></div></div>
    <div class="grid grid-3" style="margin-top:14px">${plan.days.map((day,index)=>`<button class="workout-day ${workoutDay===index?'active':''}" data-action="select-workout-day" data-day="${index}" style="text-align:left;color:var(--text)"><strong>${day.day}</strong><small>${day.title}</small><small>${day.duration}</small></button>`).join('')}</div>
    <div class="grid grid-main" style="margin-top:14px"><div class="panel"><div class="panel-header"><div><div class="eyebrow">${activeDay.day}</div><h3 class="panel-title">${esc(activeDay.title)}</h3><p class="panel-subtitle">${esc(activeDay.duration)} · ${esc(activeDay.difficulty)}</p></div><span class="tag ${pct===100?'green-tag':'gold-tag'}">${pct}% COMPLETE</span></div><div class="progress-line"><span style="width:${pct}%"></span></div><div class="item-list" style="margin-top:14px">${activeDay.exercises.map((ex,index)=>`<div class="list-item"><input type="checkbox" data-action="toggle-exercise" data-index="${index}" ${checks[index]?'checked':''} style="accent-color:var(--red);width:16px;height:16px"><div class="item-content"><span class="item-title">${esc(ex.name)}</span><span class="item-meta">${esc(ex.dose)} · REST ${esc(ex.rest)}</span><span class="item-meta">${esc(ex.how)}</span></div></div>`).join('')}</div><div class="note-box" style="margin-top:13px"><strong>SAFETY NOTE</strong><br>Stop if you feel pain, dizziness, or unusual discomfort. Choose a gentler variation, rest as needed, and seek professional guidance for individual health concerns.</div></div>
      <div class="stack">${panel('FOOD GUIDE', `<div class="item-list">${[['Protein','Eggs, tofu, tempeh, fish, legumes.'],['Carbohydrates','Rice, oats, potatoes, whole grains.'],['Vegetables','Choose variety and include them regularly.'],['Fruits','Use seasonal fruit as a practical snack.'],['Healthy fats','Nuts, seeds, avocado, and suitable oils.'],['Hydration','Drink water regularly throughout the day.']].map(([title,desc])=>`<div class="list-item"><div class="goal-icon">＋</div><div class="item-content"><span class="item-title">${title}</span><span class="item-meta">${desc}</span></div></div>`).join('')}</div>`, 'General food habits, not a medical plan.')}
      ${panel('WEEKLY INTENTION', `<p class="small muted">${esc(plan.note || 'Keep your movement sustainable and enjoyable.')}</p><div class="divider"></div><div class="tiny muted">SOURCE: ${esc(plan.source)}</div><div class="tiny muted" style="margin-top:5px">WEEK NUMBER: ${weekNumber}</div><div class="tiny muted" style="margin-top:5px">LAST UPDATED: ${formatDate(new Date())}</div>`, 'Consistency over intensity.')}</div></div>`;
}

// STYLE
function renderStyle() {
  const date = new Date(); const monthKey = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
  const mood = state.dailyContent?.style?.month===monthKey ? state.dailyContent.style : generateMonthlyStyleMood(monthKey);
  return `${pageHeader('PERSONAL PRESENTATION / MONTHLY EDITION', 'STYLE <span>MOOD</span>', 'Dress with intention. Focus on fit, cleanliness, colour, and confidence rather than chasing every trend.', button('GENERATE MONTHLY MOOD','refresh-style','secondary'))}
    <section class="feature-hero"><div class="eyebrow">MONTHLY STYLE MOOD · ${monthName(date.getMonth()).toUpperCase()} ${date.getFullYear()}</div><h2>${esc(mood.name).toUpperCase()}.</h2><p>${esc(mood.tip || 'Build a clean, repeatable personal style.')}</p><div class="hero-meta"><span>MOOD: ${esc(state.preferences.stylePreference || 'MINIMALIST').toUpperCase()}</span><span>SOURCE: ${esc(mood.source || 'CURATED LOCAL LIBRARY')}</span></div></section>
    <div class="grid grid-main" style="margin-top:14px"><div class="stack">${panel('MONTHLY COLOR PALETTE', `<div class="flex wrap" style="gap:12px">${(mood.palette||[]).map(color=>`<div style="text-align:center"><div class="color-chip" style="width:64px;height:64px;border-radius:11px;background:${esc(color)}"></div><small class="tiny muted">${esc(color)}</small></div>`).join('')}</div>`, 'A restrained palette makes combinations easier.')}
      ${panel('OUTFIT FORMULA', `<div class="grid grid-2"><div class="stat-tile"><small>OUTFIT IDEA</small><p class="small">${esc(mood.outfit)}</p></div><div class="stat-tile"><small>CLOTHING COMBINATIONS</small><p class="small">${(mood.combinations||[]).map(esc).join('<br>')}</p></div><div class="stat-tile"><small>ACCESSORIES</small><p class="small">${esc(mood.accessories)}</p></div><div class="stat-tile"><small>SHOES</small><p class="small">${esc(mood.shoes)}</p></div></div>`, 'Use what you own before buying something new.')}
      </div><div class="stack">${panel('GROOMING NOTES', `<div class="item-list"><div class="list-item"><div class="goal-icon">◇</div><div class="item-content"><span class="item-title">Hair inspiration</span><span class="item-meta">${esc(mood.hair)}</span></div></div><div class="list-item"><div class="goal-icon">✦</div><div class="item-content"><span class="item-title">Grooming</span><span class="item-meta">${esc(mood.grooming)}</span></div></div><div class="list-item"><div class="goal-icon">◌</div><div class="item-content"><span class="item-title">Fragrance category</span><span class="item-meta">${esc(mood.fragrance)}</span></div></div></div>`, 'Simple routines, clean presentation.')}
      ${panel('STYLE PREFERENCES', `<form data-form="style-preferences"><label class="form-label">MY STYLE DIRECTION</label><select class="form-control select-control" name="stylePreference"><option ${state.preferences.stylePreference==='Minimalist'?'selected':''}>Minimalist</option><option ${state.preferences.stylePreference==='Smart Casual'?'selected':''}>Smart Casual</option><option ${state.preferences.stylePreference==='Streetwear'?'selected':''}>Streetwear</option><option ${state.preferences.stylePreference==='Classic'?'selected':''}>Classic</option><option ${state.preferences.stylePreference==='Experimental'?'selected':''}>Experimental</option><option ${state.preferences.stylePreference==='Formal'?'selected':''}>Formal</option><option ${state.preferences.stylePreference==='Work'?'selected':''}>Work</option><option ${state.preferences.stylePreference==='Grooming'?'selected':''}>Grooming</option></select><button class="btn btn-secondary btn-small" type="submit" style="margin-top:10px">SAVE PREFERENCE</button></form><div class="divider"></div><div class="tiny muted">TREND SOURCE: ${esc(mood.source||'Curated local library')}</div><div class="tiny muted" style="margin-top:5px">LAST UPDATED: ${mood.updatedAt?formatDate(new Date(mood.updatedAt),{day:'numeric',month:'short'}):formatDate(new Date())}</div>`, 'This edition uses a curated local library; it does not claim live trend data.')}
      </div></div>`;
}

// HOW TO BE A MAN
function renderCode() {
  const today = localDateKey();
  const quote = CODE_QUOTES[seededIndex(`code-${today}`, CODE_QUOTES.length)];
  const checked = state.dailyCode[today]?.checked || {};
  const done = RULES.filter((_,index)=>checked[index]).length;
  return `${pageHeader('PERSONAL PRINCIPLES / DAILY CODE', 'HOW TO BE <span>A MAN</span>', 'Not about being harsh or dominant. About responsibility, integrity, respect, courage, and keeping your word.')}
    <div class="feature-hero"><div class="eyebrow">DAILY CODE · ${formatDate(today)}</div><h2>CHARACTER IS<br>BUILT IN PRIVATE.</h2><p>${esc(quote)}</p><div class="hero-meta"><span>RESPONSIBILITY</span><span>DISCIPLINE</span><span>INTEGRITY</span><span>HUMILITY</span></div></div>
    <div class="grid grid-main" style="margin-top:14px"><div class="panel"><div class="panel-header"><div><h3 class="panel-title">THE TEN RULES</h3><p class="panel-subtitle">A practical checklist, not a performance.</p></div><span class="tag red-tag">${done}/10 DONE</span></div><div class="progress-line"><span style="width:${done*10}%"></span></div><div class="grid grid-2" style="margin-top:14px">${RULES.map((rule,index)=>`<label class="rule-card"><input type="checkbox" data-action="toggle-rule" data-index="${index}" ${checked[index]?'checked':''} style="accent-color:var(--red);margin-top:2px"><span class="rule-number">${String(index+1).padStart(2,'0')}</span><span><p>${esc(rule)}</p><small>DAILY PRACTICE</small></span></label>`).join('')}</div></div>
      <div class="stack">${panel('THE PRINCIPLES', `<div class="item-list">${[['Responsibility','Own your decisions and their consequences.'],['Emotional control','Pause, understand, then choose a response.'],['Respect','Treat people with dignity, including yourself.'],['Courage','Do the right thing even when it is uncomfortable.'],['Humility','Stay teachable and admit when you are wrong.'],['Independence','Build the ability to take care of your commitments.']].map(([title,desc])=>`<div class="list-item"><div class="goal-icon">✧</div><div class="item-content"><span class="item-title">${title}</span><span class="item-meta">${desc}</span></div></div>`).join('')}</div>`, 'Strength without kindness is not strength.')}
      ${panel('DAILY REFLECTION', `<form data-form="code-reflection"><label class="form-label">WHAT DID I DO TODAY THAT MATCHED MY VALUES?</label><textarea class="form-control" name="reflection" rows="5" placeholder="Be specific. Keep it honest.">${esc(state.dailyCode[today]?.reflection||'')}</textarea><button class="btn btn-secondary btn-small" type="submit" style="margin-top:10px">SAVE REFLECTION</button></form>`, 'Honesty is the beginning of improvement.')}
      </div></div>`;
}

// SETTINGS
function renderSettings() {
  const p = state.preferences;
  return `${pageHeader('SYSTEM CONTROL / PREFERENCES', 'SETTINGS <span>& BACKUP</span>', 'Manage your preferences and protect the data stored in this browser.')}
    <div class="grid grid-main"><div class="stack">${panel('GENERAL PREFERENCES', `<form data-form="settings"><div class="form-grid"><div class="form-group"><label class="form-label">Dashboard year</label><input class="form-control" value="2027" readonly aria-label="Dashboard year"></div><div class="form-group"><label class="form-label">Display name</label><input class="form-control" name="name" value="${esc(state.profile.name)}"></div><div class="form-group"><label class="form-label">Currency</label><select class="form-control select-control" name="currency"><option value="IDR" ${p.currency==='IDR'?'selected':''}>IDR / Rupiah</option><option value="USD" ${p.currency==='USD'?'selected':''}>USD / Dollar</option><option value="SGD" ${p.currency==='SGD'?'selected':''}>SGD / Singapore Dollar</option></select></div><div class="form-group"><label class="form-label">Theme</label><select class="form-control select-control" name="theme"><option value="dark" ${p.theme==='dark'?'selected':''}>Dark</option><option value="light" ${p.theme==='light'?'selected':''}>Light</option><option value="system" ${p.theme==='system'?'selected':''}>System</option></select></div><div class="form-group"><label class="form-label">Daily challenge focus</label><select class="form-control select-control" name="dailyChallengePreference"><option>Programming</option><option>Web Development</option><option>Computer Science</option><option>AI</option><option>UI/UX</option><option>Problem Solving</option></select></div><div class="form-group"><label class="form-label">Reading category</label><select class="form-control select-control" name="readingCategory"><option>Technology</option><option>Programming</option><option>Business</option><option>Finance</option><option>Psychology</option><option>Productivity</option></select></div><div class="form-group"><label class="form-label">Workout preference</label><select class="form-control select-control" name="workoutPreference"><option>Light / beginner-friendly</option><option>Moderate</option><option>Mobility focused</option></select></div></div><div class="flex wrap" style="margin-top:12px"><label class="flex small"><input type="checkbox" name="notifications" ${p.notifications?'checked':''} style="accent-color:var(--red)"> Enable in-app reminders</label></div><div class="flex" style="justify-content:flex-end;margin-top:13px"><button class="btn btn-primary" type="submit">SAVE SETTINGS</button></div></form>`, 'Your preferences stay on this device.')}
      ${panel('NOTIFICATION PERMISSION', `<p class="small muted">Browser notifications can appear while this website is open, if your browser supports them and permission is granted. This static website cannot guarantee scheduled push notifications after the browser is closed.</p><button class="btn btn-secondary btn-small" data-action="request-notifications">ENABLE BROWSER NOTIFICATIONS</button>`, 'Permission is always controlled by your browser.')}
      ${panel('API & CONTENT SOURCES', `<div class="item-list"><div class="list-item"><div class="goal-icon">↗</div><div class="item-content"><span class="item-title">Daily reading discovery</span><span class="item-meta">DEV Community public API · optional · cached daily</span></div><span class="tag green-tag">KEYLESS</span></div><div class="list-item"><div class="goal-icon">⚡</div><div class="item-content"><span class="item-title">Challenge / workout / style</span><span class="item-meta">Curated local content fallback</span></div><span class="tag">LOCAL</span></div></div><p class="tiny muted" style="margin-top:10px">No secret API keys are stored in this frontend. For private or authenticated APIs, use a backend proxy.</p>`, 'Honest source labels. Offline-safe fallbacks.')}
      </div><div class="stack">${panel('BACKUP & RESTORE', `<div class="stat-tile"><small>LOCAL DATA STATUS</small><strong style="font-size:24px">${Object.keys(state).length} MODULES</strong><p class="tiny muted">Your changes are saved automatically in browser LocalStorage.</p></div><button class="btn btn-primary" data-action="export-data" style="width:100%;margin-top:12px">↓ EXPORT ALL DATA (.JSON)</button><button class="btn btn-secondary" data-action="import-click" style="width:100%;margin-top:8px">↑ IMPORT BACKUP (.JSON)</button><input id="import-file" type="file" accept="application/json,.json" class="is-hidden"><div class="divider"></div><button class="btn btn-danger" data-action="reset-data" style="width:100%">RESET ALL DATA</button>`, 'Keep a backup before changing devices or clearing browser data.')}
      ${panel('SYSTEM INFO', `<div class="flex space-between small"><span class="muted">Application</span><strong>VERMILION THE GREATEST</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Edition</span><strong>2027 / STARFALL</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Storage</span><strong>LOCALSTORAGE</strong></div><div class="divider"></div><div class="flex space-between small"><span class="muted">Version</span><strong>1.0.0</strong></div>`, 'HTML · CSS · Vanilla JavaScript ES6+')}
      </div></div>`;
}

// MODALS / FORMS
function formField(label,name,value='',type='text',placeholder='',full=false,extra='') {
  return `<div class="form-group ${full?'full':''}"><label class="form-label" for="field-${name}">${label}</label>${type==='textarea'?`<textarea id="field-${name}" class="form-control" name="${name}" placeholder="${esc(placeholder)}" ${extra}>${esc(value)}</textarea>`:`<input id="field-${name}" class="form-control" type="${type}" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${extra}>`}</div>`;
}
function formSelect(label,name,options,value='',full=false) {
  return `<div class="form-group ${full?'full':''}"><label class="form-label" for="field-${name}">${label}</label><select id="field-${name}" class="form-control select-control" name="${name}">${options.map(option=>{const val=Array.isArray(option)?option[0]:option;const text=Array.isArray(option)?option[1]:option;return `<option value="${esc(val)}" ${String(value)===String(val)?'selected':''}>${esc(text)}</option>`}).join('')}</select></div>`;
}
function openModal(type, id = null, extraData = {}) {
  const existing = id ? findItem(type,id) : null;
  const item = existing || {};
  let title = 'ADD ITEM'; let content = ''; let submitLabel = existing ? 'SAVE CHANGES' : 'CREATE ITEM';
  if (type === 'bucket') {
    title = existing ? 'EDIT BUCKETLIST' : 'NEW BUCKETLIST';
    content = `<div class="form-grid">${formField('Title','title',item.title||'','text','What do you want to do?',true,'required')}${formSelect('Category','category',BUCKET_CATEGORIES,item.category||'Personal')}${formSelect('Priority','priority',['High','Medium','Low'],item.priority||'Medium')}${formField('Deadline','deadline',item.deadline||'','date')}${formSelect('Status','status',[['todo','To do'],['in-progress','In progress'],['completed','Completed']],item.status||'todo')}${formField('Description','description',item.description||'','textarea','Add context...',true)}</div>`;
  } else if (type === 'goal') {
    title = existing ? 'EDIT GOAL' : 'NEW GOAL';
    content = `<div class="form-grid">${formField('Title','title',item.title||'','text','Goal title',true,'required')}${formField('Category','category',item.category||'Personal')}${formField('Description','description',item.description||'','textarea','What does success look like?',true)}${formField('Target','target',item.target||'')}${formField('Progress (%)','progress',item.progress??0,'number','',false,'min="0" max="100"')}${formSelect('Status','status',['Not started','In progress','Completed'],item.status||'In progress')}${formField('Deadline','deadline',item.deadline||'','date')}</div>`;
  } else if (type === 'schedule') {
    title = existing ? 'EDIT SCHEDULE' : 'NEW SCHEDULE';
    content = `<div class="form-grid">${formField('Title','title',item.title||'','text','Event or routine title',true,'required')}${formSelect('Type','type',[['custom','Custom event'],['fixed','Fixed routine']],item.type||'custom')}${formField('Date / Start date','date',item.date||extraData.date||selectedCalendarDate,'date')}${formField('Start time','start',item.start||'09:00','time')}${formField('End time','end',item.end||'10:00','time')}${formSelect('Repeat','repeat',['No repeat','Every day','Weekdays','Weekend','Custom'],item.repeat||'No repeat')}${formField('Custom days (0 Sun – 6 Sat)','customDays',(item.customDays||[]).join(','),'text','e.g. 1,3,5')}${formSelect('Category','category',['Personal','Learning','Work','Health','Finance','Agency','Other'],item.category||'Personal')}${formSelect('Priority','priority',['High','Medium','Low'],item.priority||'Medium')}${formField('Description','description',item.description||'','textarea','Add details...',true)}</div>`;
  } else if (type === 'transaction-income' || type === 'transaction-expense' || type === 'transaction') {
    const transactionType = type==='transaction' ? item.type : type==='transaction-income' ? 'income' : 'expense';
    title = existing ? 'EDIT TRANSACTION' : transactionType==='income'?'ADD INCOME':'ADD EXPENSE';
    const cats = transactionType==='income'?INCOME_CATEGORIES:EXPENSE_CATEGORIES;
    content = `<div class="form-grid">${formSelect('Type','transactionType',[['income','Income'],['expense','Expense']],transactionType)}${formField(transactionType==='income'?'Source':'Description','source',item.source||item.note||'','text','e.g. Freelance project',false,'required')}${formField('Date','date',item.date||localDateKey(),'date', '',false,'required')}${formSelect('Category','category',cats,item.category||cats[0])}${formField('Amount (IDR)','amount',item.amount||'','number','0',false,'required min="0" step="1"')}${formField('Note','note',item.note||'','textarea','Optional note',true)}</div>`;
  } else if (type === 'agency') {
    title = existing ? 'EDIT AGENCY TASK' : 'NEW AGENCY TASK';
    content = `<div class="form-grid">${formField('Task title','title',item.title||'','text','Next action',true,'required')}${formSelect('Category','category',AGENCY_CATEGORIES,item.category||'Brand')}${formField('Progress (%)','progress',item.progress??0,'number','0–100',false,'min="0" max="100"')}${formSelect('Status','status',['Not started','In progress','Completed'],item.status||'In progress')}${formField('Deadline','deadline',item.deadline||'','date')}</div>`;
  } else if (type === 'playlist') {
    title = 'EDIT MONTHLY PLAYLIST';
    const month = String(extraData.month ?? id ?? new Date().getMonth());
    const pl = state.playlists[month] || {};
    content = `<div class="form-grid">${formSelect('Month','month',MONTHS.map((name,index)=>[String(index),name]),month)}${formField('Playlist name','name',pl.name||'')}${formField('Spotify URL','url',pl.url||'','url','https://open.spotify.com/playlist/...',true)}${formField('Cover image URL (optional)','cover',pl.cover||'','url','https://...')}${formField('Mood','mood',pl.mood||'','text','e.g. Focused / nostalgic')}${formField('Favourite song','favoriteSong',pl.favoriteSong||'')}${formField('Description','description',pl.description||'','textarea','What does this playlist sound like?',true)}${formField('Notes','notes',pl.notes||'','textarea','Monthly memories...',true)}</div>`;
  } else if (type === 'experience') {
    title = existing ? 'EDIT EXPERIENCE' : 'ADD EXPERIENCE';
    content = `<div class="form-grid">${formField('Year','year',item.year||'2026','text','2026')}${formField('Company / Project','company',item.company||'','text','Name of workplace or project',true,'required')}${formField('Role','role',item.role||'','text','Your role')}${formField('Experience','experience',item.experience||'','textarea','What did you do?',true)}${formField('Lesson','lesson',item.lesson||'','textarea','What did you learn?',true)}</div>`;
  } else { return; }
  currentModal = { type, id, extraData };
  $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-action="close-modal" aria-label="Close">×</button></div><form id="modal-form" data-form="modal"><div class="modal-body">${content}</div><div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="close-modal">CANCEL</button><button type="submit" class="btn btn-primary">${submitLabel} ↗</button></div></form></div></div>`;
  const first = $('#modal-form input, #modal-form textarea, #modal-form select'); first?.focus();
}
function findItem(type,id) {
  const source = type==='bucket'?'bucketlist':type==='goal'?'goals':type==='schedule'?'schedules':type==='transaction'||type.startsWith('transaction-')?'transactions':type==='agency'?'agency.tasks':type==='experience'?'profile.workExperience':null;
  if (!source) return null;
  if (source==='agency.tasks') return state.agency.tasks.find(item=>item.id===id);
  if (source==='profile.workExperience') return state.profile.workExperience.find(item=>item.id===id);
  return state[source].find(item=>item.id===id);
}
function upsert(list, item) {
  const index = list.findIndex(entry=>entry.id===item.id);
  if (index >= 0) list[index] = { ...list[index], ...item }; else list.push(item);
}
function closeModal() { currentModal = null; $('#modal-root').innerHTML = ''; }

function handleModalSubmit(form) {
  if (!currentModal) return;
  const data = Object.fromEntries(new FormData(form).entries());
  const { type, id, extraData } = currentModal;
  if (type === 'bucket') {
    const item = { id:id||uid('bucket'), title:data.title.trim(), category:data.category, priority:data.priority, deadline:data.deadline, description:data.description.trim(), status:data.status, createdAt:id?(findItem(type,id)?.createdAt||localDateKey()):localDateKey() };
    upsert(state.bucketlist,item);
  } else if (type === 'goal') {
    const item = { id:id||uid('goal'), title:data.title.trim(), category:data.category, description:data.description.trim(), target:data.target.trim(), progress:clamp(data.progress), status:data.status, deadline:data.deadline };
    upsert(state.goals,item);
  } else if (type === 'schedule') {
    const item = { id:id||uid('schedule'), title:data.title.trim(), date:data.date||selectedCalendarDate, start:data.start, end:data.end, category:data.category, priority:data.priority, description:data.description.trim(), repeat:data.repeat, customDays:data.repeat==='Custom'?String(data.customDays||'').split(',').map(value=>Number(value.trim())).filter(value=>Number.isInteger(value)&&value>=0&&value<=6):[], type:data.type, completed:id?(findItem(type,id)?.completed||false):false };
    upsert(state.schedules,item);
    selectedCalendarDate = item.date;
  } else if (type.startsWith('transaction')) {
    const item = { id:id||uid('transaction'), type:data.transactionType, date:data.date, source:data.source.trim(), category:data.category, amount:Math.max(0,safeNumber(data.amount)), note:data.note.trim() };
    upsert(state.transactions,item);
  } else if (type === 'agency') {
    const item = { id:id||uid('agency'), title:data.title.trim(), category:data.category, progress:clamp(data.progress), status:data.status, deadline:data.deadline };
    upsert(state.agency.tasks,item);
  } else if (type === 'playlist') {
    const month = data.month;
    state.playlists[month] = { name:data.name.trim(), url:data.url.trim(), cover:data.cover.trim(), mood:data.mood.trim(), favoriteSong:data.favoriteSong.trim(), description:data.description.trim(), notes:data.notes.trim() };
  } else if (type === 'experience') {
    const item = { id:id||uid('work'), year:data.year.trim(), company:data.company.trim(), role:data.role.trim(), experience:data.experience.trim(), lesson:data.lesson.trim() };
    upsert(state.profile.workExperience,item);
  }
  persist(); closeModal(); renderPage(); toast('Changes saved','Your update has been stored locally.');
}

function confirmDialog(title, message, confirmLabel, callback, danger = true) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop"><div class="modal-card" role="alertdialog" aria-modal="true"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-action="close-modal">×</button></div><div class="modal-body"><p class="small muted">${esc(message)}</p></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">CANCEL</button><button class="btn ${danger?'btn-danger':'btn-primary'}" data-action="confirm-callback">${esc(confirmLabel)}</button></div></div></div>`;
  $('#modal-root').querySelector('[data-action="confirm-callback"]').addEventListener('click',()=>{callback();closeModal();});
}

function handleDelete(type,id) {
  const item=findItem(type,id); if(!item) return;
  confirmDialog('DELETE THIS ITEM?',`“${item.title||item.company||item.source||'This item'}” will be removed from your local data. This action cannot be undone.`, 'DELETE',()=>{
    if(type==='bucket') state.bucketlist=state.bucketlist.filter(x=>x.id!==id);
    else if(type==='goal') state.goals=state.goals.filter(x=>x.id!==id);
    else if(type==='schedule') state.schedules=state.schedules.filter(x=>x.id!==id);
    else if(type==='transaction') state.transactions=state.transactions.filter(x=>x.id!==id);
    else if(type==='agency') state.agency.tasks=state.agency.tasks.filter(x=>x.id!==id);
    else if(type==='experience') state.profile.workExperience=state.profile.workExperience.filter(x=>x.id!==id);
    persist(); renderPage(); toast('Item deleted','Your list has been updated.');
  });
}

function handleFormSubmit(form) {
  const formType = form.dataset.form;
  if (formType === 'modal') { handleModalSubmit(form); return; }
  const data = Object.fromEntries(new FormData(form).entries());
  if (formType === 'profile') {
    state.profile.name=data.name.trim(); state.profile.age=safeNumber(data.age,state.profile.age); state.profile.status=data.status.trim(); state.profile.motto=data.motto.trim(); state.profile.mission=data.mission.trim();
    ['strengths','weaknesses','skills','interests','dreams'].forEach(key=>state.profile[key]=String(data[key]||'').split(',').map(item=>item.trim()).filter(Boolean));
    persist(); renderPage(); toast('Profile updated','Character file saved.');
  } else if (formType === 'lessons') {
    state.profile.lessons2026=data.lessons.trim(); persist(); toast('Lessons saved');
  } else if (formType === 'agency-copy') {
    state.agency.vision=data.vision.trim(); state.agency.mission=data.mission.trim(); persist(); renderPage(); toast('Agency foundation saved');
  } else if (formType === 'challenge-note') {
    const today=localDateKey(); state.challengeNotes=state.challengeNotes||{}; state.challengeNotes[today]=data.note.trim(); persist(); toast('Reflection saved');
  } else if (formType === 'reading-note') {
    const today=localDateKey(); state.readingNotes=state.readingNotes||{}; state.readingNotes[today]=data.note.trim(); persist(); toast('Reading notes saved');
  } else if (formType === 'style-preferences') {
    state.preferences.stylePreference=data.stylePreference; persist(); renderPage(); toast('Style preference saved');
  } else if (formType === 'code-reflection') {
    const today=localDateKey(); state.dailyCode[today]=state.dailyCode[today]||{checked:{}}; state.dailyCode[today].reflection=data.reflection.trim(); persist(); toast('Daily reflection saved');
  } else if (formType === 'settings') {
    state.profile.name=data.name.trim()||'Raffly'; state.preferences.currency=data.currency; state.preferences.dailyChallengePreference=data.dailyChallengePreference; state.preferences.readingCategory=data.readingCategory; state.preferences.workoutPreference=data.workoutPreference; state.preferences.notifications=form.elements.notifications.checked; setTheme(data.theme); persist(); renderPage(); updateHeader(); toast('Settings saved');
  }
}

// GLOBAL SEARCH
function openSearch() {
  searchOpen=true; $('#search-panel').classList.remove('is-hidden'); $('#global-search-input').value=''; $('#search-results').innerHTML='<div class="search-hint">Search goals, events, reading, transactions, agency tasks, and notes.</div>'; setTimeout(()=>$('#global-search-input')?.focus(),50);
}
function closeSearch() { searchOpen=false; $('#search-panel').classList.add('is-hidden'); }
function searchData(query) {
  const q=query.trim().toLowerCase(); const results=[]; if(!q) return results;
  const add=(title,detail,route,icon)=>{if(`${title} ${detail}`.toLowerCase().includes(q)) results.push({title,detail,route,icon});};
  state.bucketlist.forEach(item=>add(item.title,`Bucketlist · ${item.category} · ${item.status}`,'bucketlist','✦'));
  state.goals.forEach(item=>add(item.title,`Goal · ${item.category} · ${item.progress}%`,'home','◎'));
  state.schedules.forEach(item=>add(item.title,`Schedule · ${item.date} · ${item.category}`,'schedule','▦'));
  state.calendarEvents.forEach(item=>add(item.title,`Calendar event · ${item.date}`,'schedule','▦'));
  state.reading.forEach(item=>add(item.title,`Reading · ${item.source}`,'reading','▤'));
  state.challenges.forEach(item=>add(item.title,`Challenge · ${item.date}`,'challenge','⚡'));
  state.transactions.forEach(item=>add(item.source,`Transaction · ${item.category} · ${money(item.amount)}`,'finance','◉'));
  state.agency.tasks.forEach(item=>add(item.title,`Agency · ${item.category} · ${item.progress}%`,'agency','✳'));
  add(state.profile.lessons2026,'Profile lesson','profile','◈');
  if(state.challengeNotes) Object.entries(state.challengeNotes).forEach(([date,note])=>add(note,`Challenge note · ${date}`,'challenge','✎'));
  if(state.readingNotes) Object.entries(state.readingNotes).forEach(([date,note])=>add(note,`Reading note · ${date}`,'reading','✎'));
  return results.slice(0,20);
}
function renderSearchResults(query) {
  const results=searchData(query); currentSearchItems=results;
  $('#search-results').innerHTML=results.length?results.map((item,index)=>`<div class="search-result" data-action="search-result" data-index="${index}"><span>${item.icon}</span><div><strong>${esc(item.title)}</strong><small>${esc(item.detail)}</small></div></div>`).join(''):`<div class="search-hint">No results found for “${esc(query)}”.</div>`;
}

// NOTIFICATIONS
function renderNotifications() {
  const items=buildNotifications(state);
  const root=$('#notification-panel');
  root.innerHTML=`<div class="notification-head"><strong>NOTIFICATION CENTER</strong><button class="mini-icon-btn" data-action="close-notifications" aria-label="Close">×</button></div>${items.length?items.map(item=>`<div class="notification-item"><span class="notification-icon">${esc(item.icon||'✦')}</span><div><strong>${esc(item.title)}</strong><p>${esc(item.message)}</p></div><button class="mini-icon-btn" data-action="dismiss-notification" data-id="${esc(item.id)}" aria-label="Dismiss">×</button></div>`).join(''):'<div class="empty-state"><strong>ALL CLEAR</strong><p>No active reminders.</p></div>'}<div class="divider"></div><button class="btn btn-ghost btn-small" data-action="clear-notifications">CLEAR SAVED NOTIFICATIONS</button>`;
}
function toggleNotifications() {
  notificationsOpen=!notificationsOpen;
  if(notificationsOpen){renderNotifications();$('#notification-panel').classList.remove('is-hidden');}
  else $('#notification-panel').classList.add('is-hidden');
}

// MOBILE NAV
function openMobileMore() {
  const routes=ROUTES.filter(route=>!['home','bucketlist','schedule','finance'].includes(route));
  $('#mobile-more-grid').innerHTML=routes.map(route=>`<a href="#${route}" data-route="${route}"><span>${({'profile':'◈','challenge':'⚡','reading':'▤','playlist':'♫','agency':'✳','workout':'⬡','style':'◇','code':'✧','settings':'⚙'})[route]||'•'}</span>${ROUTE_TITLES[route]}</a>`).join('');
  mobileMoreOpen=true; $('#mobile-more-panel').classList.remove('is-hidden');
}
function closeMobileMore(){mobileMoreOpen=false;$('#mobile-more-panel').classList.add('is-hidden');}

// ACTION ROUTER
function handleAction(element) {
  const action=element.dataset.action;
  const id=element.dataset.id;
  if(action==='open-modal') openModal(element.dataset.type);
  else if(action==='edit-item') openModal(element.dataset.type,id);
  else if(action==='delete-item') handleDelete(element.dataset.type,id);
  else if(action==='close-modal') closeModal();
  else if(action==='bucket-filter'){bucketFilter=element.dataset.filter;renderPage();}
  else if(action==='toggle-bucket'){const item=state.bucketlist.find(x=>x.id===id);if(item){item.status=item.status==='completed'?'todo':'completed';persist();renderPage();}}
  else if(action==='go-bucketlist') navigate('bucketlist');
  else if(action==='go-schedule') navigate('schedule');
  else if(action==='go-reading') navigate('reading');
  else if(action==='go-agency') navigate('agency');
  else if(action==='start-challenge') openChallengeBrief();
  else if(action==='complete-challenge') completeChallenge();
  else if(action==='select-calendar-date'){selectedCalendarDate=element.dataset.date;renderPage();}
  else if(action==='schedule-prev-month'){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);renderPage();}
  else if(action==='schedule-next-month'){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);renderPage();}
  else if(action==='schedule-today'){calendarMonth=new Date(2027,0,1);selectedCalendarDate='2027-01-01';renderPage();}
  else if(action==='add-event-selected') openModal('schedule',null,{date:selectedCalendarDate});
  else if(action==='toggle-schedule'){const item=state.schedules.find(x=>x.id===id);if(item){item.completed=!item.completed;persist();renderPage();}}
  else if(action==='open-search') openSearch();
  else if(action==='close-search') closeSearch();
  else if(action==='search-result'){const item=currentSearchItems[Number(element.dataset.index)];if(item){closeSearch();navigate(item.route);}}
  else if(action==='open-notifications') toggleNotifications();
  else if(action==='close-notifications'){notificationsOpen=false;$('#notification-panel').classList.add('is-hidden');}
  else if(action==='dismiss-notification'){let notification=state.notifications.find(x=>x.id===id);if(!notification){notification={id,title:'',message:'',dismissed:true};state.notifications.push(notification);}else notification.dismissed=true;persist();renderNotifications();}
  else if(action==='clear-notifications'){state.notifications.forEach(x=>x.dismissed=true);['dynamic_bucket','dynamic_challenge'].forEach(id=>{if(!state.notifications.some(x=>x.id===id))state.notifications.push({id,title:'',message:'',dismissed:true});});persist();renderNotifications();}
  else if(action==='cycle-theme'){const next=state.preferences.theme==='dark'?'light':state.preferences.theme==='light'?'system':'dark';setTheme(next);toast('Theme changed',`Current preference: ${next}.`);}
  else if(action==='export-data') exportAllData();
  else if(action==='import-click') $('#import-file').click();
  else if(action==='reset-data') confirmDialog('RESET VERMILION?', 'This will clear all saved Vermilion 2027 data in this browser and restore the starter sample data.', 'RESET ALL',()=>{clearData();state=createInitialData();persist();navigate('home');toast('System restored','Starter data has been reloaded.');});
  else if(action==='print-report') printFinanceReport();
  else if(action==='request-notifications') requestBrowserNotifications();
  else if(action==='open-reading-source') { const reading=getTodayContent().reading; if(reading.url) window.open(reading.url,'_blank','noopener'); }
  else if(action==='refresh-content') refreshContentNow();
  else if(action==='refresh-style') refreshStyleNow();
  else if(action==='edit-playlist') openModal('playlist',null,{month:element.dataset.month});
  else if(action==='select-workout-day'){workoutDay=Number(element.dataset.day);renderPage();}
  else if(action==='toggle-exercise'){const today=localDateKey();const key=`${today}_${workoutDay}`;state.workout.completed[key]=state.workout.completed[key]||{};state.workout.completed[key][element.dataset.index]=element.checked;persist();renderPage();}
  else if(action==='toggle-rule'){const today=localDateKey();state.dailyCode[today]=state.dailyCode[today]||{checked:{}};state.dailyCode[today].checked[element.dataset.index]=element.checked;persist();renderPage();}
  else if(action==='toggle-phase-task'){const phase=element.dataset.phase;const index=element.dataset.index;state.agency.phaseChecks=state.agency.phaseChecks||{};state.agency.phaseChecks[phase]=state.agency.phaseChecks[phase]||{};state.agency.phaseChecks[phase][index]=element.checked;persist();renderPage();}
  else if(action==='add-profile-list'){const list=element.dataset.list;const value=prompt('Add a new achievement:');if(value?.trim()){state.profile[list].push(value.trim());persist();renderPage();}}
  else if(action==='remove-profile-list'){const list=element.dataset.list;state.profile[list].splice(Number(element.dataset.index),1);persist();renderPage();}
  else if(action==='open-mobile-more') openMobileMore();
  else if(action==='close-mobile-more') closeMobileMore();
  else if(action==='workout-overview') toast('Weekly workout', 'Select a day to review the exercises.');
  else if(action==='profile-save') $('#profile-form')?.requestSubmit();
}

function openChallengeBrief() {
  const {challenge}=getTodayContent();
  $('#modal-root').innerHTML=`<div class="modal-backdrop"><div class="modal-card"><div class="modal-head"><h3>MISSION BRIEF / ${esc(challenge.title).toUpperCase()}</h3><button class="icon-btn" data-action="close-modal">×</button></div><div class="modal-body"><span class="tag red-tag">${esc(challenge.category||'TECHNOLOGY')}</span><p class="challenge-objective">${esc(challenge.mission||challenge.objective||'Build something small and useful.')}</p><div class="note-box"><strong>START HERE</strong><br>${esc(challenge.starter||'Break the task into simple steps and test your work.')}</div><p class="tiny muted" style="margin-top:14px">Estimated time: ${esc(challenge.duration||'30 min')}. Remember to save a short reflection after you finish.</p></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">CLOSE</button><button class="btn btn-primary" data-action="complete-challenge">MARK COMPLETED ↗</button></div></div></div>`;
}
function completeChallenge() {
  const today=localDateKey(); const challenge=getTodayContent().challenge;
  let record=state.challenges.find(item=>item.date===today);
  if(!record){record={id:uid('challenge'),date:today,title:challenge.title,category:challenge.category,completed:false};state.challenges.push(record);}
  record.completed=true;persist();closeModal();renderPage();toast('Challenge completed','Another day, another step forward.');
}

async function refreshContentNow() {
  toast('Updating daily content','Checking available sources and local fallbacks.');
  const today=localDateKey();
  const [challenge,reading,quote]=await Promise.all([fetchDailyChallenge(today),fetchDailyReading(today),fetchDailyQuote(today)]);
  state.dailyContent=state.dailyContent||{};
  state.dailyContent.challenge=challenge;state.dailyContent.reading=reading;state.dailyContent.quote={...quote,date:today};
  persist();renderPage();toast('Daily content ready',reading.sourceLabel||reading.source||'Local fallback');
}
async function refreshStyleNow() {
  const date=new Date(); const monthKey=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
  const mood=await fetchMonthlyStyleMood(monthKey);state.dailyContent=state.dailyContent||{};state.dailyContent.style=mood;persist();renderPage();toast('Style mood refreshed',mood.source||'Local library');
}

function exportAllData() {
  const bundle={app:'Vermilion The Greatest',version:'1.0.0',exportedAt:new Date().toISOString(),...getAllStoredData(),root:state};
  downloadFile(`vermilion-the-greatest-backup-${localDateKey()}.json`,JSON.stringify(bundle,null,2));
  toast('Backup exported','Your data has been downloaded as JSON.');
}
function handleImportFile(file) {
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const bundle=JSON.parse(reader.result);
      const candidate=bundle.root || bundle;
      if(!candidate || typeof candidate!=='object' || Array.isArray(candidate)) throw new Error('Invalid backup structure.');
      confirmDialog('IMPORT BACKUP?', 'Importing will replace your current saved dashboard data with the selected backup.', 'IMPORT DATA',()=>{
        if(bundle.root) state=bundle.root;
        else if(bundle.profile || bundle.bucketlist || bundle.transactions) state=bundle;
        else importStoredData(bundle);
        repairState();persist();navigate('home');toast('Backup imported','Your dashboard has been restored.');
      },false);
    }catch(error){toast('Import failed',error.message||'The JSON file could not be read.','error');}
  };
  reader.onerror=()=>toast('Import failed','Could not read this file.','error');
  reader.readAsText(file);
}

function printFinanceReport() {
  const report=calculateFinance(state.transactions,financeMonth);
  const rows=report.filtered.map(item=>`<tr><td>${esc(formatDate(item.date))}</td><td>${esc(item.type)}</td><td>${esc(item.source||'')}</td><td>${esc(item.category)}</td><td>${money(item.amount)}</td></tr>`).join('');
  const monthLabel=`${MONTHS[Number(financeMonth.split('-')[1])-1]} ${financeMonth.split('-')[0]}`;
  const html=`<!doctype html><html><head><title>Vermilion Finance Report</title><style>body{font-family:Arial,sans-serif;padding:36px;color:#171717}h1{font-size:24px}small{color:#666}.summary{display:flex;gap:20px;margin:25px 0}.summary div{padding:14px;border:1px solid #ddd;flex:1}table{width:100%;border-collapse:collapse;margin-top:25px}th,td{text-align:left;border-bottom:1px solid #ddd;padding:10px;font-size:12px}th{background:#f3f3f3}.footer{margin-top:30px;color:#777;font-size:10px}</style></head><body><h1>VERMILION THE GREATEST</h1><p>PERSONAL FINANCE REPORT · ${esc(monthLabel)}</p><small>Prepared for ${esc(state.profile.name)} · ${new Date().toLocaleDateString('en-GB')}</small><div class="summary"><div><small>TOTAL INCOME</small><h2>${money(report.income)}</h2></div><div><small>TOTAL EXPENSE</small><h2>${money(report.expense)}</h2></div><div><small>SAVINGS</small><h2>${money(report.savings)}</h2></div><div><small>SAVINGS RATE</small><h2>${report.rate}%</h2></div></div><h3>TRANSACTION DETAILS</h3><table><thead><tr><th>Date</th><th>Type</th><th>Source</th><th>Category</th><th>Amount</th></tr></thead><tbody>${rows||'<tr><td colspan="5">No transactions for this month.</td></tr>'}</tbody></table><p class="footer">Generated by Vermilion The Greatest · Data stored locally in your browser.</p><script>window.onload=()=>window.print();</script></body></html>`;
  const win=window.open('','_blank');
  if(!win){toast('Popup blocked','Allow popups to print or save this report as PDF.','warning');return;}
  win.document.write(html);win.document.close();
}

function requestBrowserNotifications() {
  if(!('Notification' in window)){toast('Not supported','This browser does not support desktop notifications.','warning');return;}
  Notification.requestPermission().then(permission=>{
    if(permission==='granted'){new Notification('Vermilion The Greatest',{body:'Your command center is ready. Make this day count.'});toast('Notifications enabled','You granted browser notification permission.');}
    else toast('Permission not granted','You can enable notifications in browser site settings.','warning');
  });
}

// Event delegation

document.addEventListener('click', (event) => {
  const routeLink=event.target.closest('[data-route]');
  if(routeLink){event.preventDefault();navigate(routeLink.dataset.route);return;}
  const actionElement=event.target.closest('[data-action]');
  if(actionElement && !['toggle-exercise','toggle-rule','toggle-phase-task'].includes(actionElement.dataset.action)){handleAction(actionElement);}
  if(event.target.classList.contains('modal-backdrop') && event.target.dataset.action==='backdrop-close') closeModal();
});

document.addEventListener('submit', event=>{
  const form=event.target.closest('form[data-form]');
  if(!form)return;
  event.preventDefault();handleFormSubmit(form);
});

document.addEventListener('change', event=>{
  if(event.target.id==='finance-month'){financeMonth=event.target.value||'2027-01';renderPage();}
  if(event.target.id==='import-file'){handleImportFile(event.target.files?.[0]);event.target.value='';}
  const actionElement=event.target.closest('[data-action]');
  if(actionElement && ['toggle-exercise','toggle-rule','toggle-phase-task'].includes(actionElement.dataset.action)) handleAction(actionElement);
});

const debouncedSearch=debounce(value=>renderSearchResults(value),180);
$('#global-search-input').addEventListener('input',event=>debouncedSearch(event.target.value));
$('#enter-year').addEventListener('click',()=>{
  state.preferences.entered=true;persist();$('#landing').classList.add('is-hidden');$('#app-shell').classList.remove('is-hidden');navigate('home');
});
$('#mobile-menu').addEventListener('click',()=>openMobileMore());
window.addEventListener('hashchange',()=>{const route=routeFromHash();if(route!==currentRoute)navigate(route);});
window.addEventListener('online',()=>{renderPage();toast('Connection restored','Online content can refresh now.');});
window.addEventListener('offline',()=>{renderPage();toast('Offline mode','Showing cached intelligence and local content.','warning');});
window.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}
  if(event.key==='Escape'){if(searchOpen)closeSearch();if(notificationsOpen){notificationsOpen=false;$('#notification-panel').classList.add('is-hidden');}if(mobileMoreOpen)closeMobileMore();if(currentModal)closeModal();}
});
window.addEventListener('click',event=>{
  if(notificationsOpen&&!event.target.closest('#notification-panel')&&!event.target.closest('[data-action="open-notifications"]')){notificationsOpen=false;$('#notification-panel').classList.add('is-hidden');}
});

// Boot
setTheme(state.preferences.theme||'dark');
updateHeader();
setInterval(updateHeader,1000);
if(state.preferences.entered){$('#landing').classList.add('is-hidden');$('#app-shell').classList.remove('is-hidden');}
const initialRoute=routeFromHash();
if(state.preferences.entered) navigate(initialRoute);
else {currentRoute='home';renderPage();}
refreshDailyContent();
