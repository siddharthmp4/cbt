<h1 align="center">Sarv Pariksha</h1>
<h4 align="center">परीक्षा सबकी, तैयारी पक्की - <em>Every exam. One platform.</em></h4>

## Documentation

Everything is documented in detail (with screenshots) in the PDFs in [`docs/`](docs/):

| Document | For |
|---|---|
| [User Guide - Students (login required) ](docs/SarvPariksha-User-Guide-Student.pdf) | History, certificates, AI toolkit, predictions |
| [User Guide - Teachers (login required) ](docs/SarvPariksha-Teacher-MyExams-Guide.pdf) | Exam creation, sharing, analytics, integrity |

- Questions or feedback → [contact@sarvpariksha.in](mailto:contact@sarvpariksha.in)

## Documentation site

The guides are also published as a small static site from the root of this repo — [`index.html`](index.html)
plus [`assets/`](assets/). No framework, no build step: the files in the repository root **are** the
deployed site, and the PDFs are served inline from [`docs/`](docs/).

```
.
├── index.html          # landing page, links both guides
├── 404.html            # Vercel serves this automatically on a miss
├── robots.txt
├── vercel.json         # framework: null → deployed as a static site
├── assets/
│   ├── styles.css      # light + dark, responsive, no dependencies
│   ├── app.js          # progressive enhancement only (site works without it)
│   └── favicon.svg
└── docs/
    ├── SarvPariksha-User-Guide-Student.pdf        (15 pages)
    └── SarvPariksha-Teacher-MyExams-Guide.pdf     (14 pages)
```

Preview it locally with any static server:

```bash
npx serve .          # or: python3 -m http.server 3000
```

### Deploying to Vercel

1. Push this repository to GitHub, then open **[vercel.com/new](https://vercel.com/new)** and import it.
2. Leave the defaults — [`vercel.json`](vercel.json) pins the project to a static site:
   - **Framework Preset:** `Other`
   - **Build Command:** *(empty)*
   - **Output Directory:** *(empty — the repo root)*
3. No environment variables are needed. Deploy.

`vercel.json` also sets `cleanUrls`, long-lived caching for `/assets/*`, and
`Content-Disposition: inline` on `/docs/*` so the PDFs open in the browser instead of downloading.

> **Note:** this repository contains documentation and the docs site only. The Sarv Pariksha web
> application itself is not open source — it runs at [sarvpariksha.in](https://sarvpariksha.in), and
> the desktop installers in [Releases](https://github.com/Abhay557/sarvpariksha/releases) are a
> wrapper around that live site.

---
