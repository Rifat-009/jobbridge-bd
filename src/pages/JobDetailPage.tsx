import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ClipboardPlus, ExternalLink, Flag, ShieldAlert } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import { getJobById } from '../repositories/firestoreRepo.ts';
import type { JobListing } from '../types/index.ts';
import {
  formatDateDhaka,
  formatSalaryRange,
  humanizeLabel,
  isDeadlineExpired,
  sanitizeExternalUrl,
} from '../utils/format.ts';
import { calculateJobMatch, DEFAULT_MATCH_WEIGHTS } from '../services/jobs/matching.ts';
import { convertCurrencyToBDT } from '../services/sources/currencyService.ts';
import { formatBDT } from '../utils/format.ts';
import { ReportModal } from '../components/jobs/ReportModal.tsx';
import { t } from '../i18n/translations.ts';

export function JobDetailPage() {
  const { id } = useParams();
  const decodedId = id ? decodeURIComponent(id) : '';
  const {
    language,
    allJobs,
    profile,
    exchangeRates,
    isJobSaved,
    toggleSaveJob,
    trackJobApplication,
  } = useApp();

  const [fetchedJob, setFetchedJob] = useState<JobListing | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [weights, setWeights] = useState(DEFAULT_MATCH_WEIGHTS);

  const jobFromContext = useMemo(
    () => allJobs.find((j) => j.id === decodedId) ?? null,
    [allJobs, decodedId]
  );
  const job = jobFromContext ?? fetchedJob;

  useEffect(() => {
    const isExtId =
      decodedId.startsWith('bd_') ||
      decodedId.startsWith('remotive_') ||
      decodedId.startsWith('arbeitnow_') ||
      decodedId.startsWith('himalayas_') ||
      decodedId.startsWith('jobicy_') ||
      decodedId.startsWith('remoteok_') ||
      decodedId.startsWith('wwr_');
    if (jobFromContext || !decodedId || isExtId) {
      return;
    }
    setLoading(true);
    void getJobById(decodedId)
      .then((res) => setFetchedJob(res))
      .catch(() => setFetchedJob(null))
      .finally(() => setLoading(false));
  }, [decodedId, jobFromContext]);

  const match = useMemo(() => {
    if (!job) return null;
    return calculateJobMatch(job, profile ?? {}, weights);
  }, [job, profile, weights]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-white border border-slate-200 dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-lg font-semibold">Listing not found</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This listing may have expired, been removed, or come from an external feed that refreshed.
        </p>
        <Link
          to="/jobs"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Explorer
        </Link>
      </div>
    );
  }

  const saved = isJobSaved(job.id);
  const expired = isDeadlineExpired(job.deadline);
  const safeApplyUrl = sanitizeExternalUrl(job.applicationUrl);
  const safeSourceUrl = sanitizeExternalUrl(job.sourceUrl);
  const salaryText = formatSalaryRange(
    job.salaryMin,
    job.salaryMax,
    job.salaryCurrency || 'BDT',
    job.salaryPeriod || 'monthly',
    job.salaryDisplayText
  );

  const bdtEstimateText = (() => {
    const cur = (job.salaryCurrency || '').toUpperCase();
    if (!cur || cur === 'BDT' || !exchangeRates) return null;
    const min = job.salaryMin || 0;
    const max = job.salaryMax || 0;
    if (min <= 0 && max <= 0) return null;
    const estMin = min > 0 ? convertCurrencyToBDT(min, cur, exchangeRates) : null;
    const estMax = max > 0 ? convertCurrencyToBDT(max, cur, exchangeRates) : null;
    if (estMin && estMax && estMin !== estMax) {
      return `≈ ${formatBDT(estMin)} – ${formatBDT(estMax)}/${job.salaryPeriod === 'yearly' ? 'yr' : job.salaryPeriod || 'yr'}`;
    }
    const single = estMax ?? estMin;
    return single ? `≈ ${formatBDT(single)}/${job.salaryPeriod === 'yearly' ? 'yr' : job.salaryPeriod || 'yr'}` : null;
  })();

  return (
    <div className="space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to listings
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {job.companyName}
              <span className="mx-1.5">·</span>
              {t(language, 'source_label')}: {job.sourceName}
              <span className="mx-1.5">·</span>
              {humanizeLabel(job.verificationStatus)}
            </p>
            <h1 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {job.title}
            </h1>
            <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
              <span>{job.workMode === 'remote' ? (job.externalEligibility || 'Remote') : `${job.locationDistrict}, ${job.locationDivision}`}</span>
              <span>·</span>
              <span>{humanizeLabel(job.jobType)}</span>
              <span>·</span>
              <span>{humanizeLabel(job.workMode)}</span>
              <span>·</span>
              <span>{humanizeLabel(job.experienceLevel)}</span>
              {expired && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">Expired</span>
                </>
              )}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {safeApplyUrl && !expired && (
                <a
                  href={safeApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  {t(language, 'apply_original')}
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => void toggleSaveJob(job)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bookmark className={`h-4 w-4 ${saved ? 'fill-current text-teal-700' : ''}`} />
                {saved ? t(language, 'saved') : t(language, 'save_job')}
              </button>
              <button
                type="button"
                onClick={() => void trackJobApplication(job)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ClipboardPlus className="h-4 w-4" />
                {t(language, 'track_app')}
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400"
              >
                <Flag className="h-3.5 w-3.5" />
                {t(language, 'report_listing')}
              </button>
            </div>
          </div>

          <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <section>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {job.description}
              </p>
            </section>

            {job.responsibilities && (
              <section className="border-t border-slate-100 pt-5 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Responsibilities</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {job.responsibilities}
                </p>
              </section>
            )}

            {job.requirements && (
              <section className="border-t border-slate-100 pt-5 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Requirements</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {job.requirements}
                </p>
              </section>
            )}

            {job.benefits && (
              <section className="border-t border-slate-100 pt-5 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Benefits</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {job.benefits}
                </p>
              </section>
            )}

            {(job.skills?.length ?? 0) > 0 && (
              <section className="border-t border-slate-100 pt-5 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Listed Skills</h2>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  {job.skills!.join(' · ')}
                </p>
              </section>
            )}
          </div>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          {/* Summary Details */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold text-slate-900 dark:text-white">Opportunity Facts</h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Salary</dt>
                <dd className="text-right font-medium text-slate-900 tabular-nums dark:text-slate-100">
                  {salaryText || 'Not disclosed'}
                  {bdtEstimateText && (
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                      {bdtEstimateText} (ref. rate)
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Timing / Schedule</dt>
                <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                  {job.workTiming || `${humanizeLabel(job.jobType)} · ${humanizeLabel(job.workMode)}`}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Location</dt>
                <dd className="text-right font-medium">
                  {job.workMode === 'remote'
                    ? job.externalEligibility || 'Remote (BD-Eligible)'
                    : job.additionalLocation || `${job.locationDistrict}, ${job.locationDivision}`}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Experience</dt>
                <dd className="text-right font-medium">
                  {job.experienceLevel === 'no-experience'
                    ? 'Freshers welcome (0 yrs)'
                    : humanizeLabel(job.experienceLevel)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Education</dt>
                <dd className="text-right font-medium">{job.educationLevel || 'Not specified'}</dd>
              </div>
              {job.vacancies && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Vacancies</dt>
                  <dd className="text-right font-medium tabular-nums">{job.vacancies}</dd>
                </div>
              )}
              {job.ageLimit && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Age Limit</dt>
                  <dd className="text-right font-medium tabular-nums">{job.ageLimit}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Sector</dt>
                <dd className="text-right font-medium">{humanizeLabel(job.sector)}</dd>
              </div>
              {job.deadline && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Deadline</dt>
                  <dd className="text-right font-medium tabular-nums">{formatDateDhaka(job.deadline)}</dd>
                </div>
              )}
              {job.applicationMethod && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">How to Apply</dt>
                  <dd className="text-right font-medium">{job.applicationMethod}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Original Source</dt>
                <dd className="text-right font-medium">
                  {safeSourceUrl ? (
                    <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline dark:text-teal-400">
                      {job.sourceName}
                    </a>
                  ) : (
                    job.sourceName
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Explainable Matching Engine */}
          {match && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Explainable Skill Match
                </h2>
                <span className="font-mono text-lg font-bold text-teal-700 tabular-nums dark:text-teal-400">
                  {match.overallScore}%
                </span>
              </div>
              {!profile && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sign in and add skills in your <Link to="/profile" className="underline text-teal-700 dark:text-teal-400">profile</Link> for a personalized breakdown.
                </p>
              )}
              <dl className="space-y-2 text-xs tabular-nums">
                {[
                  { label: `Skills (${weights.skills}%)`, val: match.skillsScore },
                  { label: `Education (${weights.education}%)`, val: match.educationScore },
                  { label: `Experience (${weights.experience}%)`, val: match.experienceScore },
                  { label: `Location (${weights.location}%)`, val: match.locationScore },
                  { label: `Preference (${weights.preference}%)`, val: match.preferenceScore },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">{row.label}</span>
                      <span className="font-mono font-medium">{row.val}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded bg-teal-700 dark:bg-teal-500"
                        style={{ width: `${row.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </dl>
              {(match.matchingSkills.length > 0 || match.missingSkills.length > 0) && (
                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  {match.matchingSkills.length > 0 && (
                    <p>
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">Matched: </span>
                      {match.matchingSkills.join(', ')}
                    </p>
                  )}
                  {match.missingSkills.length > 0 && (
                    <p>
                      <span className="font-medium text-amber-700 dark:text-amber-400">Missing: </span>
                      {match.missingSkills.join(', ')}
                    </p>
                  )}
                </div>
              )}
              <details className="text-xs text-slate-500 dark:text-slate-400">
                <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                  Adjust matching weights
                </summary>
                <div className="mt-2 space-y-2">
                  {(['skills', 'education', 'experience', 'location', 'preference'] as const).map((k) => (
                    <label key={k} className="flex items-center justify-between gap-2">
                      <span className="capitalize">{k}</span>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        value={weights[k]}
                        onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                        className="w-28 accent-teal-700"
                      />
                    </label>
                  ))}
                </div>
              </details>
              <ul className="space-y-1 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {match.explanation.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Safety Reminder
            </div>
            <p className="mt-1.5 leading-relaxed">
              Never share OTPs or passwords, and be cautious of recruitment fees sent to personal accounts.
            </p>
          </div>
        </aside>
      </div>

      {reportOpen && (
        <ReportModal jobId={job.id} jobTitle={job.title} onClose={() => setReportOpen(false)} />
      )}
    </div>
  );
}
