<h1 align="center">Sarv Pariksha</h1>
<h4 align="center">परीक्षा सबकी, तैयारी पक्की - <em>Every exam. One platform.</em></h4>

A free computer-based test platform for Indian exam aspirants, plus the documentation for it.
Everything in this repository deploys to Vercel as a **static site** — no build step, no
environment variables, no database.

## Try it

| | |
|---|---|
| 🎓 **Test platform** | [`/app/`](app/) — sit a full-length mock paper in the browser |
| 📖 **Documentation** | [`/`](index.html) — the landing page, with both PDF guides |

Four papers ship with the platform: a 12-minute sample test, JEE Main (15 Q, +4/−1),
NEET (16 Q, +4/−1) and a UPSC Polity mini test (10 Q, +2/−⅓). **49 questions**, each with a
written explanation that is shown after submission.

## Documentation

Everything is documented in detail (with screenshots) in the PDFs in [`docs/`](docs/):

| Document | For |
|---|---|
| [User Guide - Students (login required) ](docs/SarvPariksha-User-Guide-Student.pdf) | History, certificates, AI toolkit, predictions |
| [User Guide - Teachers (login required) ](docs/SarvPariksha-Teacher-MyExams-Guide.pdf) | Exam creation, sharing, analytics, integrity |

- Questions or feedback → [contact@sarvpariksha.in](mailto:contact@sarvpariksha.in)

## What the platform does

**Students**

- Timed papers with a **wall-clock** countdown — closing the tab does not pause it, and the paper
  auto-submits and is still scored if the window closes while you are away
- **Question palette** in the real exam's five states: answered, not answered, marked for review,
  answered & marked, not visited
- **Mark for review**, clear response, section tabs, jump to any question
- **Keyboard shortcuts**: `1`–`4` pick a choice, `N`/`P` navigate, `M` mark, `C` clear
- **Numerical questions** scored against a per-question tolerance (`5.50` matches `5.5`)
- Responses **auto-save** every 15 s, so a refresh resumes exactly where you left off
- Instant result: score ring, accuracy, section-wise breakdown, and a question-wise review with
  your answer, the right answer, the marks and the explanation — filterable by outcome
- Attempt history with best / average, and per-question time spent

**Teachers**

- Build papers with multiple sections, MCQs and numericals, per-question topic, difficulty and
  explanation, and a **per-paper marking scheme**
- Inline validation that names the exact question at fault
- **Export** any paper to JSON and **import** it on another device
- **Analytics** per paper: average score, accuracy and time, plus every question ranked by correct
  rate so the hardest ones surface first

## Repository layout

```
.
├── index.html              # landing page — platform intro + both PDF guides
├── 404.html                # served automatically by Vercel on a miss
├── vercel.json             # framework: null → deployed as a static site
├── robots.txt
├── assets/                 # landing page styles, script, favicon
├── app/                    # the test platform (single-page app, hash routing)
│   ├── index.html
│   ├── assets/app.css      # light + dark, responsive, no dependencies
│   └── js/
│       ├── main.js         # app shell + router
│       ├── seed.js         # the 49-question library
│       ├── store.js        # state, persistence, scoring engine, analytics
│       ├── ui.js           # escaping, icons, toasts, modals, formatting
│       ├── student.js      # dashboard · exam detail · runner · result · history
│       └── teacher.js      # my exams · builder · analytics · export/import
├── docs/                   # the two PDF user guides
└── tests/engine.test.mjs   # dependency-free test suite
```

## Tests

The scoring engine is covered by a suite that runs on plain Node — no install, no test runner:

```bash
node tests/engine.test.mjs
```

117 assertions covering seeding and question integrity, the marking arithmetic for every paper
type, numerical tolerance, question-state transitions, persistence across a reload, expiry
auto-submit, analytics aggregation, teacher authoring, and HTML escaping of untrusted input.

## Running locally

Any static server will do — there is nothing to build:

```bash
npx serve .            # or: python3 -m http.server 3000
```

Then open `http://localhost:3000/app/`.

## Deploying to Vercel

1. Push this repository, then open **[vercel.com/new](https://vercel.com/new)** and import it.
2. Leave the defaults — [`vercel.json`](vercel.json) pins the project to a static site:
   - **Framework Preset:** `Other`
   - **Build Command:** *(empty)*
   - **Output Directory:** *(empty — the repo root)*
3. No environment variables are needed. Deploy.

`vercel.json` also sets `cleanUrls`, long-lived caching for `/assets/*` and `/app/assets/*`, and
`Content-Disposition: inline` on `/docs/*` so the PDFs open in the browser instead of downloading.

> **Deliberately no `package.json`.** Adding one would make Vercel detect a Node project and run a
> build. The platform is plain ES modules served as static files, which is why it deploys
> untouched.

## Notes and limits

- **Persistence is per-browser.** Papers, attempts and results live in `localStorage` under one
  versioned key. That is what lets the site deploy with no backend — and it means clearing site
  data clears your history. `store.js` is the only module that touches storage, so swapping in
  Supabase or any other backend means reimplementing `load` and `persist` and nothing else.
- **This repository does not contain the original closed-source web application.** The upstream
  project it was forked from has only ever published documentation, license notices and compiled
  desktop installers that wrap the live site at [sarvpariksha.in](https://sarvpariksha.in). The
  platform in [`app/`](app/) is an independent implementation built to run entirely on static
  hosting.

---
