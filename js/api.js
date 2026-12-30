import { loadData, saveData } from './storage.js';
import { seededIndex, localDateKey } from './utils.js';

export const API_CONFIG = {
  // A public, keyless endpoint used as an optional reading discovery source.
  readingEndpoint: 'https://dev.to/api/articles?tag=programming&per_page=12',
  // Leave endpoints empty until a trusted provider is selected. Never put secret keys in frontend code.
  challengeEndpoint: '',
  workoutEndpoint: '',
  styleEndpoint: '',
  quoteEndpoint: ''
};

const challengeLibrary = [
  { title: 'Build a Simple API', category: 'Web Development', difficulty: 3, duration: '45 min', objective: 'Create a tiny REST-style API that returns a list of projects.', learn: ['API basics', 'HTTP methods', 'JSON structure', 'async / await'], mission: 'Use JavaScript to create a small endpoint with GET and POST behaviour. Validate input and return predictable JSON.', starter: 'Create a small in-memory array and write functions that list and add records.' },
  { title: 'Design a Database Schema', category: 'Database', difficulty: 2, duration: '35 min', objective: 'Model a small task management application with a clear relational structure.', learn: ['Entities and attributes', 'Primary keys', 'Foreign keys', 'Normalization basics'], mission: 'Sketch the tables for users, projects, and tasks. Define their relationships and explain why each key exists.', starter: 'Start with three entities: User, Project, and Task.' },
  { title: 'Create a Responsive Component', category: 'UI/UX + Frontend', difficulty: 2, duration: '40 min', objective: 'Build a responsive dashboard card that remains readable on a narrow screen.', learn: ['CSS grid and flexbox', 'Responsive breakpoints', 'Visual hierarchy', 'Accessibility basics'], mission: 'Build one card with a title, description, status, and progress indicator. Test it at 320px and 1280px.', starter: 'Start with semantic HTML and one mobile-first media query.' },
  { title: 'Understand Git Branching', category: 'Developer Workflow', difficulty: 2, duration: '30 min', objective: 'Practice a clean feature branch workflow.', learn: ['Branches', 'Commits', 'Merging', 'Conflict awareness'], mission: 'Create a feature branch, make two focused commits, and merge it back into your main branch.', starter: 'Write down the exact commands and what each one changes.' },
  { title: 'Explore an AI Use Case', category: 'Artificial Intelligence', difficulty: 3, duration: '50 min', objective: 'Design a responsible AI-powered feature for a small personal app.', learn: ['Input and output design', 'Prompt structure', 'Evaluation', 'Privacy considerations'], mission: 'Choose one repetitive task. Draft an AI workflow and define how you would verify its output.', starter: 'Use a non-sensitive example and write three success criteria.' },
  { title: 'Map a Network Request', category: 'Networking', difficulty: 2, duration: '30 min', objective: 'Trace what happens when a browser requests a webpage.', learn: ['DNS', 'HTTP', 'TLS basics', 'Client-server model'], mission: 'Draw a simple sequence from URL entry to rendered page, including DNS lookup and HTTP response.', starter: 'Use a six-step flow and define every technical term in your own words.' },
  { title: 'Solve a Small Algorithm Problem', category: 'Problem Solving', difficulty: 3, duration: '40 min', objective: 'Write a function that finds duplicate values in an array.', learn: ['Arrays', 'Sets', 'Time complexity intuition', 'Testing edge cases'], mission: 'Implement a duplicate finder and test empty, unique, repeated, and mixed arrays.', starter: 'Try solving it first with a Set, then explain the approach.' },
  { title: 'Audit a Login Screen', category: 'UI/UX', difficulty: 2, duration: '35 min', objective: 'Review a login screen for usability and accessibility.', learn: ['Form labels', 'Error feedback', 'Keyboard focus', 'Contrast'], mission: 'Inspect a familiar login interface and write five improvements with user impact.', starter: 'Think about first-time users, keyboard users, and error recovery.' }
];

const readingFallback = [
  { title: 'The Foundations of the Web', source: 'MDN Web Docs', author: 'MDN contributors', category: 'Technology', minutes: 12, difficulty: 'Beginner', url: 'https://developer.mozilla.org/en-US/docs/Learn', summary: 'Understand how browsers, servers, and the web platform fit together.', points: ['A browser requests resources from a server.', 'HTML gives content structure, CSS controls presentation, and JavaScript adds behaviour.', 'HTTP is the communication protocol used by the web.', 'Accessibility and semantics are part of building a robust experience.'], action: 'Explain the journey from entering a URL to seeing a rendered page.' },
  { title: 'JavaScript: The First Principles', source: 'javascript.info', author: 'javascript.info', category: 'Programming', minutes: 15, difficulty: 'Beginner', url: 'https://javascript.info/first-steps', summary: 'Strengthen your understanding of values, variables, and program flow.', points: ['Variables store values that a program can use.', 'Data types influence the operations available to a value.', 'Conditions allow a program to make decisions.', 'Small experiments make abstract concepts easier to understand.'], action: 'Write a short script that accepts a value and responds differently based on its type.' },
  { title: 'Designing for Accessibility', source: 'web.dev', author: 'web.dev', category: 'Design', minutes: 10, difficulty: 'Intermediate', url: 'https://web.dev/learn/accessibility/', summary: 'Learn how inclusive interfaces become more usable for everyone.', points: ['Use semantic HTML before adding custom ARIA.', 'Ensure controls can be operated by keyboard.', 'Provide visible focus states and meaningful labels.', 'Do not rely on colour alone to communicate status.'], action: 'Audit one page in your project using only the keyboard.' },
  { title: 'A Practical Introduction to Git', source: 'Git Documentation', author: 'Git contributors', category: 'Developer Workflow', minutes: 13, difficulty: 'Beginner', url: 'https://git-scm.com/docs/gittutorial', summary: 'Learn the core workflow for saving and reviewing project history.', points: ['A repository tracks project history.', 'Commits capture focused changes.', 'Branches support parallel work.', 'Clear messages make history easier to understand.'], action: 'Create a repository and make three descriptive commits.' },
  { title: 'Understanding Relational Databases', source: 'PostgreSQL Docs', author: 'PostgreSQL Global Development Group', category: 'Database', minutes: 16, difficulty: 'Intermediate', url: 'https://www.postgresql.org/docs/current/tutorial.html', summary: 'Explore tables, queries, and relationships in a relational database.', points: ['Tables organize records into rows and columns.', 'Keys identify records and connect related tables.', 'SQL provides a language for querying structured data.', 'Good schema design reduces duplication and inconsistency.'], action: 'Sketch a database for a simple library with books, members, and loans.' }
];

const quoteFallback = [
  { quote: 'Small disciplines repeated daily create remarkable results.', author: 'James Clear' },
  { quote: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { quote: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { quote: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { quote: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh' },
  { quote: 'It always seems impossible until it is done.', author: 'Nelson Mandela' }
];

async function timedFetch(url, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally { clearTimeout(timer); }
}

async function cachedRequest(cacheKey, fetcher, ttlMs = 24 * 60 * 60 * 1000) {
  const cached = loadData(`api_cache_${cacheKey}`, null);
  if (cached && Date.now() - cached.savedAt < ttlMs) return { data: cached.data, source: cached.source, updatedAt: cached.savedAt, cached: true };
  try {
    const data = await fetcher();
    const record = { data, source: 'Internet source', savedAt: Date.now() };
    saveData(`api_cache_${cacheKey}`, record);
    return { data, source: record.source, updatedAt: record.savedAt, cached: false };
  } catch (error) {
    if (cached) return { data: cached.data, source: 'Cached internet source', updatedAt: cached.savedAt, cached: true, offline: true };
    throw error;
  }
}

export async function fetchDailyChallenge(dateKey = localDateKey()) {
  const index = seededIndex(`challenge-${dateKey}`, challengeLibrary.length);
  const fallback = { ...challengeLibrary[index], id: `local-${dateKey}`, date: dateKey, source: 'Curated local library', updatedAt: Date.now(), completed: false };
  if (!API_CONFIG.challengeEndpoint) return fallback;
  try {
    const result = await cachedRequest(`challenge_${dateKey}`, () => timedFetch(API_CONFIG.challengeEndpoint));
    return { ...fallback, ...result.data, id: `remote-${dateKey}`, date: dateKey, source: result.source, updatedAt: result.updatedAt };
  } catch { return fallback; }
}

export async function fetchDailyReading(dateKey = localDateKey()) {
  const index = seededIndex(`reading-${dateKey}`, readingFallback.length);
  const fallback = { ...readingFallback[index], id: `local-${dateKey}`, date: dateKey, source: 'Curated local reading library', updatedAt: Date.now(), points: readingFallback[index].points, action: readingFallback[index].action };
  try {
    const result = await cachedRequest(`reading_${dateKey}`, () => timedFetch(API_CONFIG.readingEndpoint));
    const articles = Array.isArray(result.data) ? result.data : [];
    if (!articles.length) return fallback;
    const article = articles[seededIndex(dateKey, articles.length)];
    return {
      ...fallback,
      title: article.title || fallback.title,
      source: 'DEV Community',
      author: article.user?.name || 'DEV Community author',
      category: (article.tag_list || ['Programming'])[0] || 'Programming',
      minutes: Math.max(4, Math.round((article.reading_time_minutes || fallback.minutes))),
      url: article.url || fallback.url,
      summary: article.description || fallback.summary,
      points: ['Identify the main question or problem discussed by the author.', 'Note unfamiliar terms, concepts, or tools worth revisiting.', 'Look for one example or piece of evidence that supports the article.', 'Write one practical takeaway in your own words.'],
      action: 'Read the original article and write a three-sentence summary in your own words.',
      publishedAt: article.published_at || '',
      sourceLabel: 'Internet source · DEV Community',
      updatedAt: result.updatedAt
    };
  } catch {
    return { ...fallback, sourceLabel: navigator.onLine ? 'Curated local fallback' : 'Offline local fallback' };
  }
}

export async function fetchWeeklyWorkout(weekKey = '') {
  const plans = [
    { theme: 'FOUNDATION WEEK', focus: 'Technique and consistency', note: 'Keep the effort comfortable and prioritise good form.' },
    { theme: 'MOMENTUM WEEK', focus: 'Build a steady routine', note: 'Add a little time only when the previous sessions felt manageable.' },
    { theme: 'RECOVERY WEEK', focus: 'Mobility and light movement', note: 'Use this week to move gently and recover.' }
  ];
  const plan = plans[Number(weekKey.replace(/\D/g, '').slice(-1) || 0) % plans.length];
  return { ...plan, source: 'Local workout library', updatedAt: Date.now() };
}

export async function fetchMonthlyStyleMood(monthKey = '') {
  const moods = [
    { name: 'Quiet Confidence', palette: ['#171719','#d2c6b7','#8e252e','#6f6a65'], outfit: 'Black overshirt, off-white tee, straight dark trousers.', accessories: 'Simple watch and a clean belt.', shoes: 'Minimal leather sneakers.', grooming: 'Keep hair tidy, nails clean, and skincare simple.', tip: 'Use one strong colour and keep the rest neutral.' },
    { name: 'Modern Utility', palette: ['#252a27','#a69b80','#dedbd1','#6b2029'], outfit: 'Olive outer layer, white tee, relaxed black pants.', accessories: 'Canvas bag and understated metal detail.', shoes: 'Neutral trainers or simple boots.', grooming: 'Maintain a clean silhouette and fresh basics.', tip: 'Balance relaxed pieces with one structured item.' },
    { name: 'Soft Structure', palette: ['#26242a','#b4a08e','#e5dfd5','#7f2730'], outfit: 'Textured knit, tailored trousers, light jacket.', accessories: 'Compact watch and minimal ring.', shoes: 'Low-profile sneakers or loafers.', grooming: 'Choose a low-maintenance cut that suits your routine.', tip: 'Mix texture rather than adding more colours.' }
  ];
  const index = seededIndex(`style-${monthKey}`, moods.length);
  return { ...moods[index], source: 'Curated style library · not live trend data', month: monthKey, updatedAt: Date.now() };
}

export async function fetchDailyQuote(dateKey = localDateKey()) {
  if (API_CONFIG.quoteEndpoint) {
    try {
      const result = await timedFetch(API_CONFIG.quoteEndpoint);
      return { quote: result.content || result.quote, author: result.author || 'Unknown', source: 'Internet source' };
    } catch { /* local fallback below */ }
  }
  return { ...quoteFallback[seededIndex(`quote-${dateKey}`, quoteFallback.length)], source: 'Curated local quotes' };
}
