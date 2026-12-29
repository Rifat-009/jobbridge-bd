import { ShieldAlert } from 'lucide-react';
import { OFFICIAL_JOB_SOURCES } from '../data/job-categories/index.ts';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          About JobBridge BD
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          JobBridge BD is a Bangladesh-first job discovery and career development platform built for students, fresh graduates, experienced professionals, remote workers, and employers.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold">Data Integrity & Anti-Scraping Commitment</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-300">
          <li>We never scrape Bdjobs, LinkedIn, Indeed, or Bangladesh government portals.</li>
          <li>We never invent fake jobs, salaries, employers, or application deadlines.</li>
          <li>Every external opportunity shows its original source attribution and links directly to the original application page.</li>
          <li>Live feeds automatically sync every 6 hours via GitHub Actions into a CORS-free snapshot, and refresh every 15 minutes in active browser tabs from CORS-enabled free public APIs.</li>
          <li>Private Bangladesh employer links in our directory (BRAC, icddr,b, banks, telecom, fintech, tech, pharma, UN agencies) link directly to official career portals without scraping.</li>
          <li>All employer submissions enter moderation review before becoming publicly visible.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-white">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          Job-Seeker Safety Guidelines
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-300">
          <li>Never share OTPs, banking credentials, NID copies, or account passwords with unverified recruiters.</li>
          <li>Avoid sending recruitment fees to personal mobile-banking accounts.</li>
          <li>Verify government circulars directly on the issuing ministry portal, BPSC, or Teletalk All Jobs.</li>
          <li>Use the Report Listing button on any opportunity that appears suspicious, expired, or misleading.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold">Privacy & Local-First CV Processing</h2>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          The Resume Analyzer processes PDF, DOCX, and TXT files strictly inside your browser tab using PDF.js and Mammoth.js. Your CV file is never uploaded to any external AI service or third-party server. Candidate profiles, saved jobs, applications, and cloud-saved resumes are strictly scoped to your authenticated user ID via database security rules.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold">Configured Data Sources</h2>
        <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
          {OFFICIAL_JOB_SOURCES.map((s) => (
            <li key={s.id} className="py-2.5">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{s.sourceName}</p>
              <p className="text-slate-500 dark:text-slate-400">{s.termsNotes}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
