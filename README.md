# Vermilion The Greatest — 2027

Personal command center for Raffly, built with HTML5, CSS3, and Vanilla JavaScript ES Modules.

## Run locally

Because this project uses JavaScript modules, run it through a local web server rather than opening `index.html` directly with `file://`.

### Option 1 — VS Code Live Server
1. Open the `vermilion-the-greatest` folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not installed.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 2 — Python
Open a terminal in the project folder and run:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## Main features

- Responsive dark / light / system theme.
- Landing screen and single-page navigation.
- Home dashboard with 2027 progress, countdown, goals, and daily mission.
- Editable profile, 2026 achievements, work timeline, and lessons.
- Bucketlist CRUD, progress, category, priority, deadlines, and filters.
- Fixed and custom schedules with a monthly calendar.
- Date-seeded daily challenge and reflection notes.
- Daily reading recommendation, source details, and personal notes.
- 12 monthly playlist records with optional Spotify embeds.
- Vermilion Starfall agency vision, mission, roadmap, and task progress.
- Income and expense tracking, monthly chart, savings calculation, and print-to-PDF report.
- Beginner-friendly weekly movement plan with exercise checklists.
- Monthly style mood and personal presentation notes.
- Daily principles checklist and reflection.
- Global search (`Ctrl + K`), notifications, JSON backup / restore, and reset.
- Automatic persistence in browser LocalStorage.

## Data & privacy

Data is stored in the current browser using the `vermilion_2027_` LocalStorage namespace. Clearing browser site data will remove it, so export a JSON backup periodically. Do not store passwords, private tokens, or confidential information here.

The optional daily reading discovery uses the public DEV Community API without an API key. Network failures fall back to a local curated reading library. Challenge, workout, style, and quote content use local curated data by default. Source labels are shown in the interface; local content is not presented as live internet content.

Browser notifications require permission and depend on browser support. This static app does not guarantee scheduled push notifications after the browser is closed.

## Project structure

```text
vermilion-the-greatest/
├── index.html
├── css/
│   ├── main.css
│   ├── theme.css
│   ├── responsive.css
│   └── animations.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── data.js
│   ├── utils.js
│   ├── api.js
│   ├── router.js (hash-based route parsing)
│   ├── calendar.js
│   ├── finance.js
│   ├── bucketlist.js
│   ├── schedule.js
│   ├── challenge.js
│   ├── reading.js
│   ├── workout.js
│   ├── styleMood.js
│   ├── playlist.js
│   ├── agency.js
│   ├── profile.js
│   └── notifications.js
└── assets/
    ├── images/
    ├── icons/
    └── fonts/
```

## Notes

- Money Saver's **Download Monthly Report PDF** opens a print-ready report. Choose **Save as PDF** in the browser print dialog.
- Spotify embeds require a valid public Spotify playlist, album, track, or episode URL.
- The website starts with editable sample records. Remove or change them as needed.
