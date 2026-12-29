import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import { t } from '../i18n/translations.ts';
import { BANGLADESH_DIVISIONS } from '../data/bangladesh-locations/index.ts';
import { VERIFIED_BD_EMPLOYER_PORTALS } from '../data/bangladesh-locations/employers.ts';
import { CAREER_PATHS } from '../data/career-paths/index.ts';
import { isInternshipOrFreshJob } from '../services/sources/remoteFeeds.ts';
import { isDeadlineExpired } from '../utils/format.ts';
import { JobCard } from '../components/jobs/JobCard.tsx';

function assetUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${relPath}`;
}

export function HomePage() {
  const {
    language,
    localJobs,
    remoteJobs,
    allJobs,
    categories,
    sources,
    loadingJobs,
    refreshingMore,
    refreshJobs,
    remoteSnapshotSyncedAt,
  } = useApp();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [division, setDivision] = useState('');
  const [category, setCategory] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (division) params.set('division', division);
    if (category) params.set('category', category);
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const officialPortals = sources.filter((s) => s.sourceType === 'official-portal');

  const activeLocal = useMemo(
    () => localJobs.filter((j) => !isDeadlineExpired(j.deadline)),
    [localJobs]
  );

  const featuredLocal = useMemo(() => activeLocal.slice(0, 6), [activeLocal]);

  const internshipPreview = useMemo(
    () =>
      allJobs
        .filter((j) => !isDeadlineExpired(j.deadline) && isInternshipOrFreshJob(j))
        .sort((a, b) => Number(!a.isExternal) - Number(!b.isExternal))
        .slice(0, 4),
    [allJobs]
  );

  const activeInternshipCount = useMemo(
    () => allJobs.filter((j) => !isDeadlineExpired(j.deadline) && isInternshipOrFreshJob(j)).length,
    [allJobs]
  );

  const bdEligibleRemotePreview = useMemo(() => remoteJobs.slice(0, 4), [remoteJobs]);

  return (
    <div>
      {/* Hero Split — balanced 2-column with items-stretch */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-4 py-10 md:px-8 lg:grid-cols-12 lg:py-14">
          <div className="flex flex-col justify-center lg:col-span-7">
            <h1 className="font-display max-w-xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl [text-wrap:balance] dark:text-white">
              {t(language, 'hero_headline')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {language === 'bn'
                ? 'শুধুমাত্র বাংলাদেশের চাকরিপ্রার্থীদের জন্য যাচাইকৃত সরকারি, ব্যাংকিং, এনজিও, টেক, ইন্টার্নশিপ এবং বাংলাদেশ-যোগ্য রিমোট চাকরি।'
                : 'Built exclusively for Bangladesh candidates — active verified government, banking, NGO, tech, internship, and Bangladesh-eligible remote opportunities.'}
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-7 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-12 dark:border-slate-700 dark:bg-slate-950"
            >
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={t(language, 'search_keyword')}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                aria-label="Division"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 sm:col-span-3 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">{t(language, 'search_location')}</option>
                {BANGLADESH_DIVISIONS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {language === 'bn' ? d.bn : d.name}
                  </option>
                ))}
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Category"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 sm:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">{t(language, 'search_category')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'bn' ? c.nameBn : c.nameEn}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap sm:col-span-2"
              >
                {t(language, 'search_btn')}
              </button>
            </form>

            {/* Honest live record counts directly derived from active Bangladesh-only records */}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Active Inside BD</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-teal-700 tabular-nums dark:text-teal-400">
                  {activeLocal.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">BD-Eligible Remote</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                  {loadingJobs && remoteJobs.length === 0 ? '—' : remoteJobs.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Intern / Entry-Level</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                  {activeInternshipCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Official BD Portals</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                  {officialPortals.length + VERIFIED_BD_EMPLOYER_PORTALS.length}
                </dd>
              </div>
            </dl>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                {remoteSnapshotSyncedAt
                  ? `Bangladesh-only active filter · Snapshot: ${new Date(remoteSnapshotSyncedAt).toLocaleString()}`
                  : 'Bangladesh-only active filter applied'}
              </p>
              <button
                type="button"
                disabled={refreshingMore}
                onClick={() => void refreshJobs(true, true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-950"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingMore ? 'animate-spin' : ''}`} />
                {refreshingMore ? 'Fetching new live jobs...' : 'Refresh & Add Live Jobs'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-200 lg:h-full dark:border-slate-800 dark:bg-slate-800">
              <img
                src={assetUrl('src/assets/images/hero_dhaka_career_1798567458088.jpg')}
                alt="Young professionals collaborating in a modern sunlit Dhaka office studio"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 md:px-8">
        {/* Track Pathways */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              to: '/internships',
              title: 'Internships & Fresh Graduates',
              desc: 'Active Bangladesh internships, BRAC/Pathao graduate programs, and entry-level roles clearly labeled with deadlines.',
              img: assetUrl('src/assets/images/cat_internship_campus_1798567457274.jpg'),
              alt: 'Bangladeshi university graduates reviewing projects on laptops',
            },
            {
              to: '/government',
              title: 'Govt & Top BD Employer Portals',
              desc: 'Direct links to BPSC, Teletalk All Jobs, Bangladesh Bank, BRAC, icddr,b, bKash, Grameenphone, banks, and tech firms.',
              img: assetUrl('src/assets/images/cat_govt_institution_1798567457193.jpg'),
              alt: 'Modern civic terracotta and glass institutional building',
            },
            {
              to: '/remote',
              title: 'Bangladesh-Eligible Remote',
              desc: 'Strictly filtered remote roles open to Bangladesh, APAC, or worldwide applicants — with live BDT reference conversion.',
              img: assetUrl('src/assets/images/cat_remote_workspace_1798567457025.jpg'),
              alt: 'Sunlit minimalist remote work desk setup',
            },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-teal-600/50 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={card.img}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="p-5">
                <h2 className="font-display text-base font-semibold text-slate-900 group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-400">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.desc}
                </p>
              </div>
            </Link>
          ))}
        </section>

        {/* Active Inside-Bangladesh Verified Jobs FIRST */}
        <section>
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Active Jobs in Bangladesh
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Verified circulars & official career openings across Dhaka, Gazipur, Chandpur & Cox’s Bazar — direct official apply links
              </p>
            </div>
            <Link
              to="/jobs?scope=inside-bd"
              className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap dark:text-teal-400"
            >
              {t(language, 'view_all')} ({activeLocal.length})
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {featuredLocal.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>

        {/* Internships & Fresh Graduate Live Opportunities */}
        {internshipPreview.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {t(language, 'section_internships')}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Active internships, entry-level roles, and fresh-graduate openings in Bangladesh and BD-eligible remote teams
                </p>
              </div>
              <Link
                to="/internships"
                className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap dark:text-teal-400"
              >
                {t(language, 'view_all')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {internshipPreview.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          </section>
        )}

        {/* Bangladesh-Eligible Remote Opportunities */}
        {bdEligibleRemotePreview.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  Bangladesh-Eligible Remote Roles
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Filtered strictly to roles open to Bangladesh, South Asia, APAC, or worldwide applicants · Region-locked jobs excluded
                </p>
              </div>
              <Link
                to="/remote"
                className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap dark:text-teal-400"
              >
                {t(language, 'view_all')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {bdEligibleRemotePreview.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          </section>
        )}

        {/* Popular Categories Grid */}
        <section>
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {t(language, 'section_categories')}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {categories.length} Bangladeshi job sectors
            </span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/jobs?category=${encodeURIComponent(cat.id)}`}
                className="flex items-center justify-between border-b border-slate-100 py-2.5 text-sm text-slate-700 hover:text-teal-700 transition-colors dark:border-slate-800/80 dark:text-slate-300 dark:hover:text-teal-400"
              >
                <span className="truncate">{language === 'bn' ? cat.nameBn : cat.nameEn}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </section>

        {/* Official Government & Top Bangladesh Employer Portals Strip */}
        <section>
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                {t(language, 'section_govt')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Direct links to BPSC, Teletalk, Bangladesh Bank, plus {VERIFIED_BD_EMPLOYER_PORTALS.length} verified Bangladesh employer career portals
              </p>
            </div>
            <Link
              to="/government"
              className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap dark:text-teal-400"
            >
              Open full directory
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {officialPortals.slice(0, 6).map((src) => (
              <a
                key={src.id}
                href={src.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-600/50 transition-colors dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {src.sourceName}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {src.attributionText}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                  Visit official portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Featured Career Paths & Career Tools */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                {t(language, 'section_careers')}
              </h2>
              <Link to="/careers" className="text-sm font-medium text-teal-700 dark:text-teal-400">
                All {CAREER_PATHS.length} paths
              </Link>
            </div>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {CAREER_PATHS.slice(0, 5).map((cp) => (
                <Link
                  key={cp.id}
                  to={`/careers?path=${cp.id}`}
                  className="flex items-center justify-between gap-4 py-3.5 hover:text-teal-700 transition-colors dark:hover:text-teal-400"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {language === 'bn' ? cp.titleBn : cp.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {cp.category} · {cp.beginnerSkills.slice(0, 3).join(', ')}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Practical Career Tools
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Free browser-first tools built for Bangladeshi students, fresh graduates, and experienced professionals.
            </p>
            <div className="mt-5 space-y-3">
              {[
                { to: '/resume', title: 'CV Builder (5 Templates)', desc: 'Create structured resumes with live preview and PDF export.' },
                { to: '/resume-analyzer', title: 'Local Resume Analyzer', desc: 'Parse PDF/DOCX right in your browser—no file uploads.' },
                { to: '/applications', title: 'Application Tracker', desc: 'Manage List, Kanban, and Calendar views with follow-up dates.' },
                { to: '/insights', title: 'Market Insights & BDT Converter', desc: 'Live charts, BD division map, and free USD/EUR/GBP to BDT rates.' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="block rounded-lg border border-slate-200 p-3 hover:border-teal-600/50 transition-colors dark:border-slate-800 dark:hover:border-teal-500/50"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Job-Seeker Safety Guidance */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t(language, 'section_safety')}
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2.5 text-sm text-slate-600 sm:grid-cols-2 dark:text-slate-300">
                <li>{t(language, 'safety_otp')}</li>
                <li>{t(language, 'safety_fee')}</li>
                <li>{t(language, 'safety_verify')}</li>
                <li>{t(language, 'safety_link')}</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
