<div align="center">

<img src="./src/assets/images/hero_dhaka_career_1798567458088.jpg" alt="JobBridge BD — Bangladesh Career Discovery Platform Banner" width="100%" />

# JobBridge BD

**Discover Opportunities. Build Skills. Move Your Career Forward.**

A bilingual (**English / বাংলা**) Bangladesh-only job discovery and career development platform built for fresh graduates, students, and experienced professionals across all **8 divisions and 64 districts**.

[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-0284c7.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4.svg)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Auth-f59e0b.svg)](https://firebase.google.com/)
[![Tests](https://img.shields.io/badge/Tests-Vitest_14%2F14_Passing-16a34a.svg)](#testing--verification)

[Features](#key-features) • [Visual Showcase](#visual-showcase) • [Live Data Sources](#live-data-sources--auto-refresh) • [Getting Started](#getting-started) • [Deployment](#github-pages-deployment) • [Contributing](#contributing) • [Author](#author--maintainer) • [License](#license)

</div>

---

## Visual Showcase

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./src/assets/images/cat_govt_institution_1798567457193.jpg" alt="Government and Banking Circulars in Bangladesh" width="100%" />
      <br />
      <strong>Government, Central Bank & NGOs</strong>
      <br />
      <sub>BPSC, Bangladesh Bank, Teletalk All Jobs, BRAC, icddr,b & INGOs</sub>
    </td>
    <td align="center" width="33%">
      <img src="./src/assets/images/cat_internship_campus_1798567457274.jpg" alt="Bangladesh Internships and Fresh Graduate Programs" width="100%" />
      <br />
      <strong>Internships & Fresh Graduates</strong>
      <br />
      <sub>MTO programs, paid internships, apprenticeships & entry-level private jobs</sub>
    </td>
    <td align="center" width="33%">
      <img src="./src/assets/images/cat_remote_workspace_1798567457025.jpg" alt="Bangladesh-Eligible Remote Jobs" width="100%" />
      <br />
      <strong>BD-Eligible Remote & Tech</strong>
      <br />
      <sub>Filtered remote feeds open to Bangladesh, APAC & worldwide applicants</sub>
    </td>
  </tr>
</table>

---

## Snapshot of Built-In Coverage

| Metric | Current Count | Details |
| :--- | ---: | :--- |
| **Verified Inside-Bangladesh Circulars** | **69** | Government, central bank, NGO, healthcare, EdTech, telecom, RMG, banking & software roles |
| **Private-Sector BD Openings** | **46** | Sourced from Bdjobs, NextJobz & official company portals (PRAN, bKash, Robi, Square, Walton, Data Edge, 10MS, Brain Station 23, Cefalo, Enosis, WellDev, BJIT, Vivasoft, ShopUp, Evercare, Trust Bank & more) |
| **Preloaded BD-Eligible Live Remote Jobs** | **126** | Synced into `public/data/live-feeds.json` and expandable live with every click of **Refresh & Add New Jobs** |
| **Geography Coverage** | **8 / 64** | All 8 Bangladesh divisions and all 64 districts with Leaflet + OpenStreetMap visualization |
| **Job Categories** | **20** | IT, Banking & Finance, Garments/Textile, Education, Healthcare, Engineering, Sales, NGO, Govt & more |
| **Career Roadmaps & Free Resources** | **14 / 8+** | Structured beginner-to-advanced paths with live skill-demand signals and free learning platforms |

---

## Key Features

### 1. Bangladesh-Only Job Discovery
- **Quick-Filter Tabs**: `All BD & Eligible`, `Inside Bangladesh`, `Private Jobs`, `Govt & Banking`, `NGO & UN`, `Internships & Fresh Grad`, and `BD-Eligible Remote`.
- **Full Circular Transparency**: Displays **disclosed BDT salaries** (highlighted cleanly when published), **work timing/shifts**, **requirements**, **responsibilities**, **benefits**, **vacancies**, **age limits**, **education levels**, **deadlines** (Asia/Dhaka timezone), and direct original application links.
- **Disclosed Salary Only Filter**: Instantly narrow results to listings that publish exact compensation amounts.
- **Smart Search & Saved Filters**: Debounced keyword search across titles, companies, skills, requirements, timing, and locations — plus division/district cascading filters, search history, and locally saved filters.
- **On-Demand Accumulating Refresh Engine**: Clicking **Refresh & Add Live Jobs** / **Load More Live Jobs** cycles through new API pages and category batches from `Remotive`, `Jobicy`, `Arbeitnow`, and `RemoteOK`, appending unique Bangladesh-eligible openings without wiping your current list.

### 2. Career Development Suite
- **CV Builder & PDF Export**: 5 structured templates (including *Fresh Graduate* and *Technical*), live preview, print styling, and client-side PDF generation via `jsPDF`.
- **100% Browser-Local Resume Analyzer**: Upload PDF, DOCX, or TXT CVs to inspect section coverage, contact details, action verbs, and job-description keyword overlap directly in the browser using `pdfjs-dist` and `mammoth` — zero files are uploaded to any server.
- **Explainable Skill Matching**: Transparent match score across configurable weights (Skills, Education, Experience, Location, Preferences) without using protected personal attributes.
- **Application Tracker**: List, Kanban board, and Calendar views with 8 lifecycle stages, follow-up dates, private notes, and CSV export.
- **Career Roadmaps & Free Learning Library**: 14 curated tracks tailored for Bangladesh students and graduates alongside free learning resources.
- **Salary & Market Insights**: Interactive Apache ECharts charts, live USD/EUR/GBP → **BDT** converter, feed breakdown, and a Leaflet/OpenStreetMap Bangladesh division map.

### 3. Platform Trust, Moderation & Accessibility
- **Bilingual UI (English / বাংলা)** and **Light / Dark theme** toggle.
- **Employer Center**: Zod-validated submissions always enter `pending` status — nothing publishes unreviewed.
- **Admin Moderation & Safety Reporting**: Verified administrators can approve/reject listings, resolve fraud reports, and record immutable audit logs.
- **Strict Zero-Fake-Jobs Policy**: No invented employers, salaries, or deadlines; undisclosed salaries are honestly labeled rather than fabricated.

---

## Live Data Sources & Auto-Refresh

JobBridge BD aggregates **zero-cost, keyless public APIs/RSS feeds** and links out to **official Bangladesh recruitment portals** (no scraping of Bdjobs, LinkedIn, Indeed, or government websites):

| Source | Type | Refresh Schedule | Notes |
| :--- | :--- | :--- | :--- |
| **Himalayas** | Public JSON API | Every 6 hours (GitHub Actions) | Static snapshot (`public/data/live-feeds.json`), BD-eligible only |
| **We Work Remotely** | Official Public RSS | Every 6 hours (GitHub Actions) | Static snapshot, BD-eligible only |
| **Remotive** | Public CORS JSON API | 6h snapshot + live browser refresh | Rotating category queries per click |
| **Jobicy** | Public CORS JSON API | 6h snapshot + live browser refresh | APAC & worldwide remote feeds |
| **Arbeitnow** | Public CORS JSON API | 6h snapshot + live browser refresh | Cycles pages `1..10` per click |
| **RemoteOK** | Public CORS JSON API | 6h snapshot + live browser refresh | Full feed filtered to BD-eligible roles |
| **ExchangeRate-API** (`open.er-api.com`) | Public Keyless FX API | 6-hour browser cache | Approximate USD/EUR/GBP → BDT salary conversion |
| **Official BD Portals** | Direct Directory Links | Verified manually | BPSC, Bangladesh Bank, Teletalk All Jobs, BCC & 16 major BD employers |

> Foreign-only, region-locked listings (e.g., US-only, EU-only, UK-only, Canada-only) are strictly dropped during both scheduled sync and live browser refresh.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 7, Vite 8, Tailwind CSS v4, React Router (`HashRouter`), Lucide Icons |
| **Data & Auth** | Firebase Firestore & Google Authentication (`firestore.rules` audited) |
| **Charts & Maps** | Apache ECharts 6, Leaflet 1.9 + OpenStreetMap |
| **Documents & Validation** | `jsPDF`, `pdfjs-dist`, `mammoth`, `react-hook-form`, `zod` |
| **Testing & Quality** | Vitest 5, TypeScript `tsc --noEmit`, ESLint + `@firebase/eslint-plugin-security-rules` |
| **CI/CD & Hosting** | GitHub Actions & GitHub Pages (with automated 6-hour live job sync) |

---

## Project Structure

```text
├── .github/workflows/
│   ├── deploy.yml              # 6-hour job sync + test + build + GitHub Pages deploy
│   └── sync-jobs.yml           # Scheduled snapshot sync workflow
├── public/
│   ├── data/live-feeds.json    # Auto-synced Bangladesh-eligible live remote jobs snapshot
│   └── favicon.svg
├── scripts/
│   └── sync-public-feeds.mjs   # Multi-API aggregator with strict BD eligibility filter
├── src/
│   ├── app/                    # AppContext (jobs, auth, theme, language, live refresh)
│   ├── assets/images/          # Bundled hero & category banner images
│   ├── components/             # Layout, JobCard, ReportModal, shared UI
│   ├── data/
│   │   ├── bangladesh-jobs/    # 69 verified active BD circulars (govt, NGO, private)
│   │   ├── bangladesh-locations/ # 8 divisions, 64 districts & official employer portals
│   │   ├── career-paths/       # 14 roadmaps & free learning resources
│   │   └── job-categories/     # 20 categories & official job source registry
│   ├── i18n/                   # English & বাংলা translation dictionary
│   ├── pages/                  # Home, Explorer, Detail, Resume, Tracker, Insights, Admin
│   ├── repositories/           # Firestore data access layer
│   ├── schemas/                # Zod validation schemas
│   ├── services/               # Matching engine, resume analyzer, remote feeds, FX API
│   ├── types/                  # Shared TypeScript interfaces
│   └── utils/                  # BDT/Dhaka formatting, URL safety, duplicate detection
├── tests/jobbridge.test.ts     # Automated Vitest suite (14 tests)
├── firestore.rules             # Least-privilege Firestore security rules
├── CONTRIBUTING.md             # Contribution guidelines
├── LICENSE                     # MIT License
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**

### Local Setup

```bash
# 1. Clone your repository
git clone https://github.com/Rifat-009/jobbridge-bd.git
cd jobbridge-bd

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. (Optional) Refresh the live public feed snapshot locally
npm run sync:feeds

# 4. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Testing & Verification

```bash
npm run lint                       # TypeScript type-check (tsc --noEmit)
npm test                           # Vitest automated suite (14 tests)
npx eslint firestore.rules         # Firebase security rules audit
npm run build                      # Standard production build
GITHUB_PAGES=true npm run build    # GitHub Pages subpath build (/jobbridge-bd/)
```

---

## GitHub Pages Deployment

This project ships ready for **zero-cost GitHub Pages hosting**:

1. Push the code to your GitHub repository on the `main` branch.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` automatically:
   - Fetches fresh Bangladesh-eligible jobs every **6 hours** via `scripts/sync-public-feeds.mjs`.
   - Builds with `GITHUB_PAGES=true` (setting Vite's base path to `/jobbridge-bd/`).
   - Deploys `./dist` to GitHub Pages with `HashRouter` and subpath-safe assets.

> If you name your repository something other than `jobbridge-bd`, update the `base` path inside `vite.config.ts` to match `/<your-repo-name>/`.

---

## Security & Privacy

- Access control is strictly enforced by [`firestore.rules`](./firestore.rules) and audited with `@firebase/eslint-plugin-security-rules`.
- Profiles, saved jobs, applications, CVs, and learning progress are scoped solely to the signed-in user (`request.auth.uid`).
- Company contact details stay private to the owner and verified admins.
- No private API keys or credentials are hardcoded in frontend code.
- Resume parsing runs 100% locally in the browser; uploaded CVs never leave your device.

---

## Contributing

Contributions — especially verified Bangladesh job circulars, fresher programs, bug fixes, and বাংলা translation improvements — are warmly welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

---

## Author & Maintainer

**Arafat Ullah Rifat**
- Creator & Project Maintainer — **JobBridge BD**
- Email: [arafatullahrifat09@gmail.com](mailto:arafatullahrifat09@gmail.com)

If you find **JobBridge BD** helpful for Bangladesh job seekers and fresh graduates, consider giving the repository a ⭐ on GitHub!

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for full details.
