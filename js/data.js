import { uid, localDateKey } from './utils.js';

export function createInitialData() {
  const today = localDateKey();
  return {
    profile: {
      name: 'Raffly', age: 20, status: 'STUDENT · CREATIVE BUILDER', motto: 'Become the man you promised yourself you would be.', mission: 'Build a meaningful life through discipline, craft, and curiosity.',
      strengths: ['Creative thinking', 'Adaptability', 'Curiosity'], weaknesses: ['Procrastination', 'Inconsistent routines', 'Overthinking'],
      skills: ['Graphic Design', 'HTML / CSS / JavaScript', 'Laravel', 'UI/UX Fundamentals'], interests: ['Design', 'Technology', 'Film', 'Music', 'Photography'], dreams: ['Build Vermilion Starfall', 'Create meaningful projects', 'Become financially independent'],
      achievements2026: ['Gained practical work experience', 'Explored new creative and technical skills', 'Built personal web experiments'],
      lessons2026: 'Progress is built through small promises kept consistently. I need to focus less on planning the perfect version and more on finishing the next real step.',
      workExperience: [
        { id: uid('work'), year: '2026', company: 'Creative & Retail Experience', role: 'Designer / Customer Service', experience: 'Worked across visual design, retail, and daily operations.', lesson: 'Communication and consistency matter as much as technical skill.' }
      ]
    },
    goals: [
      { id: uid('goal'), title: 'Personal Growth', description: 'Build discipline and self-awareness.', target: 'Keep a consistent weekly routine', progress: 25, status: 'In progress', deadline: '2027-12-31', category: 'Personal' },
      { id: uid('goal'), title: 'Career', description: 'Grow into a stronger digital professional.', target: 'Create 3 portfolio case studies', progress: 15, status: 'In progress', deadline: '2027-09-30', category: 'Career' },
      { id: uid('goal'), title: 'Finance', description: 'Build healthy financial habits.', target: 'Track every transaction', progress: 20, status: 'In progress', deadline: '2027-12-31', category: 'Finance' }
    ],
    bucketlist: [
      { id: uid('bucket'), title: 'Publish the first Vermilion portfolio', category: 'Career', priority: 'High', deadline: '2027-04-30', description: 'Show selected experiments and case studies.', status: 'in-progress', createdAt: today },
      { id: uid('bucket'), title: 'Build a personal reading habit', category: 'Learning', priority: 'Medium', deadline: '2027-06-30', description: 'Read for at least 15 minutes on most days.', status: 'todo', createdAt: today },
      { id: uid('bucket'), title: 'Take a meaningful solo trip', category: 'Travel', priority: 'Low', deadline: '2027-11-30', description: 'Plan and document a new experience.', status: 'todo', createdAt: today }
    ],
    schedules: [
      { id: uid('schedule'), title: 'Deep work / learning', date: '2027-01-01', start: '08:00', end: '09:30', category: 'Learning', priority: 'High', description: 'Focused practice without distractions.', repeat: 'Weekdays', type: 'fixed', completed: false },
      { id: uid('schedule'), title: 'Workout / walking', date: '2027-01-01', start: '16:30', end: '17:00', category: 'Health', priority: 'Medium', description: 'Light movement and mobility.', repeat: 'Every day', type: 'fixed', completed: false },
      { id: uid('schedule'), title: 'Weekly review', date: '2027-01-03', start: '19:00', end: '19:30', category: 'Personal', priority: 'Medium', description: 'Review progress and plan the next week.', repeat: 'Weekend', type: 'custom', completed: false }
    ],
    calendarEvents: [],
    challenges: [
      { id: 'challenge_sample_1', date: '2027-01-01', title: 'Build a Simple API', category: 'Web Development', difficulty: 3, duration: '45 min', completed: false },
      { id: 'challenge_sample_2', date: '2027-01-02', title: 'Design a Database Schema', category: 'Database', difficulty: 2, duration: '35 min', completed: false },
      { id: 'challenge_sample_3', date: '2027-01-03', title: 'Create a Responsive Component', category: 'UI/UX + Frontend', difficulty: 2, duration: '40 min', completed: false }
    ],
    reading: [
      { id: 'reading_sample_1', date: '2027-01-01', title: 'The Foundations of the Web', source: 'MDN Web Docs', category: 'Technology', minutes: 12, difficulty: 'Beginner', url: 'https://developer.mozilla.org/en-US/docs/Learn', author: 'MDN contributors', summary: 'Understand how the web works before building on top of it.' },
      { id: 'reading_sample_2', date: '2027-01-02', title: 'JavaScript: The First Principles', source: 'javascript.info', category: 'Programming', minutes: 15, difficulty: 'Beginner', url: 'https://javascript.info/first-steps', author: 'javascript.info', summary: 'Strengthen your understanding of values, variables, and program flow.' },
      { id: 'reading_sample_3', date: '2027-01-03', title: 'Designing for Accessibility', source: 'web.dev', category: 'Design', minutes: 10, difficulty: 'Intermediate', url: 'https://web.dev/learn/accessibility/', author: 'web.dev', summary: 'Learn how inclusive interfaces become more usable for everyone.' }
    ],
    readingNotes: {},
    playlists: {
      '0': { name: 'First Light', mood: 'Focused / hopeful', description: 'A soundtrack for the opening chapter.', favoriteSong: '', notes: '', url: '', cover: '' },
      '1': { name: 'Quiet Momentum', mood: 'Calm / productive', description: 'Music for steady progress.', favoriteSong: '', notes: '', url: '', cover: '' }
    },
    agency: {
      vision: 'Build an independent creative studio known for thoughtful ideas, strong visual craft, and projects beyond the expected.',
      mission: 'Create meaningful visual and digital experiences while growing through experiments, collaboration, and consistent execution.',
      brand: { logo: 'In exploration', identity: 'Brutalist / experimental', color: 'Vermilion red · deep black · warm white', typography: 'Space Grotesk + Barlow Condensed', social: 'Not launched' },
      phases: [
        { id: 'phase1', name: 'Foundation', target: 'Clarify the offer, audience, and philosophy.', deadline: '2027-02-28', tasks: ['Define agency positioning', 'Write brand foundation', 'Map service structure'] },
        { id: 'phase2', name: 'Branding', target: 'Create a consistent visual identity.', deadline: '2027-04-30', tasks: ['Develop logo system', 'Define typography and colors', 'Create brand guidelines'] },
        { id: 'phase3', name: 'Portfolio', target: 'Publish credible work and experiments.', deadline: '2027-06-30', tasks: ['Select 3 case studies', 'Build portfolio website', 'Write project narratives'] },
        { id: 'phase4', name: 'First Client', target: 'Find and serve the first suitable client.', deadline: '2027-08-31', tasks: ['Prepare proposal template', 'Build outreach list', 'Deliver first project'] },
        { id: 'phase5', name: 'Revenue', target: 'Establish a repeatable revenue process.', deadline: '2027-10-31', tasks: ['Create pricing structure', 'Track project costs', 'Review client feedback'] },
        { id: 'phase6', name: 'Growth', target: 'Build systems that support sustainable growth.', deadline: '2027-12-31', tasks: ['Document workflows', 'Review yearly performance', 'Plan next growth cycle'] }
      ],
      tasks: [
        { id: uid('agency'), title: 'Write the brand foundation', category: 'Brand', progress: 45, status: 'In progress', deadline: '2027-02-28' },
        { id: uid('agency'), title: 'Explore visual identity directions', category: 'Brand', progress: 20, status: 'In progress', deadline: '2027-03-15' },
        { id: uid('agency'), title: 'Map the portfolio structure', category: 'Portfolio', progress: 10, status: 'In progress', deadline: '2027-04-30' }
      ]
    },
    transactions: [
      { id: uid('transaction'), type: 'income', date: '2027-01-02', category: 'Freelance', source: 'Design task', amount: 250000, note: 'Sample income' },
      { id: uid('transaction'), type: 'expense', date: '2027-01-02', category: 'Food', source: 'Daily meal', amount: 25000, note: 'Sample expense' },
      { id: uid('transaction'), type: 'expense', date: '2027-01-03', category: 'Transport', source: 'Transport', amount: 15000, note: 'Sample expense' }
    ],
    workout: { completed: {}, preference: 'Light / beginner-friendly' },
    styleMood: {},
    dailyCode: {},
    preferences: { theme: 'dark', currency: 'IDR', notifications: true, dailyChallengePreference: 'Programming', readingCategory: 'Technology', workoutPreference: 'Light / beginner-friendly', stylePreference: 'Minimalist', entered: false },
    notifications: [
      { id: uid('notice'), title: 'Your command center is ready', message: 'Set your first priorities for 2027.', icon: '✦', dismissed: false },
      { id: uid('notice'), title: 'Build a little every day', message: 'Your daily challenge is waiting.', icon: '⚡', dismissed: false },
      { id: uid('notice'), title: 'Track your money', message: 'Log income and expenses to see the full picture.', icon: '◉', dismissed: false }
    ]
  };
}
