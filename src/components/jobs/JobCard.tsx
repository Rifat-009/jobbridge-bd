import { Bookmark, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { JobListing } from '../../types/index.ts';
import {
  formatDateDhaka,
  formatSalaryRange,
  humanizeLabel,
  isDeadlineExpired,
  sanitizeExternalUrl,
} from '../../utils/format.ts';
import { useApp } from '../../app/AppContext.tsx';
import { t } from '../../i18n/translations.ts';

interface JobCardProps {
  job: JobListing;
  matchScore?: number;
}

export function JobCard({ job, matchScore }: JobCardProps) {
  const { language, isJobSaved, toggleSaveJob } = useApp();
  const saved = isJobSaved(job.id);
  const expired = isDeadlineExpired(job.deadline);
  const salaryText = formatSalaryRange(
    job.salaryMin,
    job.salaryMax,
    job.salaryCurrency || 'BDT',
    job.salaryPeriod || 'monthly',
    job.salaryDisplayText
  );
  const externalUrl = sanitizeExternalUrl(job.applicationUrl);

  return (
    <article className="group flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-600/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/50">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {job.companyName}
              <span aria-hidden="true" className="mx-1.5">·</span>
              {job.sourceName}
              {job.isExternal ? (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="text-teal-700 dark:text-teal-400">External Feed</span>
                </>
              ) : null}
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
              <Link
                to={`/jobs/${encodeURIComponent(job.id)}`}
                className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
              >
                {job.title}
              </Link>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void toggleSaveJob(job)}
            aria-label={saved ? t(language, 'saved') : t(language, 'save_job')}
            className={`shrink-0 rounded-lg p-2 transition-colors ${
              saved
                ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Clean unboxed metadata row — zero-pill discipline */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span>
            {job.workMode === 'remote'
              ? job.externalEligibility || 'Remote'
              : job.additionalLocation || `${job.locationDistrict}, ${job.locationDivision}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{humanizeLabel(job.jobType)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {job.experienceLevel === 'no-experience' ? 'Freshers welcome' : humanizeLabel(job.experienceLevel)}
          </span>
          {job.educationLevel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{job.educationLevel}</span>
            </>
          )}
          {job.sector === 'government' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-amber-700 dark:text-amber-400">Government</span>
            </>
          )}
          {job.sector === 'private' && !job.isExternal && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-sky-700 dark:text-sky-400">Private</span>
            </>
          )}
          {expired && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-red-600 dark:text-red-400">{t(language, 'expired_label')}</span>
            </>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span
            className={`font-medium ${
              (job.salaryMin || 0) > 0 || (job.salaryMax || 0) > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-800 dark:text-slate-200'
            }`}
          >
            {salaryText || t(language, 'salary_undisclosed')}
          </span>
          {job.workTiming && <span>Timing: {job.workTiming}</span>}
          {job.vacancies && <span>Vacancies: {job.vacancies}</span>}
          {job.deadline && (
            <span>
              {t(language, 'deadline_label')}: {formatDateDhaka(job.deadline)}
            </span>
          )}
          {!job.deadline && job.publishedDateLabel && (
            <span>Posted {formatDateDhaka(job.publishedDateLabel)}</span>
          )}
          {typeof matchScore === 'number' && (
            <span className="font-mono text-teal-700 dark:text-teal-400">
              {matchScore}% match
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
        <span className="truncate text-xs text-slate-500 dark:text-slate-400">
          {job.ageLimit ? `Age: ${job.ageLimit}` : `Status: ${humanizeLabel(job.verificationStatus)}`}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-400 whitespace-nowrap"
            >
              Source
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <Link
            to={`/jobs/${encodeURIComponent(job.id)}`}
            className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 whitespace-nowrap"
          >
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
