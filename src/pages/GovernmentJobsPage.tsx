import { useMemo, useState } from 'react';
import { ExternalLink, Info, Search } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import {
  EMPLOYER_SECTORS,
  VERIFIED_BD_EMPLOYER_PORTALS,
  type EmployerSector,
} from '../data/bangladesh-locations/employers.ts';
import { formatDateDhaka, sanitizeExternalUrl } from '../utils/format.ts';
import { JobCard } from '../components/jobs/JobCard.tsx';

export function GovernmentJobsPage() {
  const { sources, localJobs } = useApp();
  const govtSources = sources.filter((s) => s.sourceType === 'official-portal');
  const curatedGovtNotices = localJobs.filter((j) => j.sector === 'government');

  const [sectorFilter, setSectorFilter] = useState<'All' | EmployerSector>('All');
  const [employerSearch, setEmployerSearch] = useState('');

  const filteredEmployers = useMemo(() => {
    const q = employerSearch.trim().toLowerCase();
    return VERIFIED_BD_EMPLOYER_PORTALS.filter((emp) => {
      if (sectorFilter !== 'All' && emp.sector !== sectorFilter) return false;
      if (q) {
        const hay = `${emp.name} ${emp.sector} ${emp.focus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sectorFilter, employerSearch]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Government & Top Bangladesh Employer Portals
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Direct authoritative links to official Bangladesh government recruitment portals and major private, banking, telecom, tech, and NGO career pages. JobBridge BD never scrapes portals and never fabricates circulars.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
        <p>
          Always confirm eligibility, fees, quota rules, and application deadlines directly on the issuing ministry, commission, or employer’s official portal.
        </p>
      </div>

      {/* Official Government Recruitment Portal Registry */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Official Government Recruitment Portal Registry
        </h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Organization / Portal</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3 whitespace-nowrap">Last Checked</th>
                  <th className="px-4 py-3 text-right">Official Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {govtSources.map((src) => {
                  const safeUrl = sanitizeExternalUrl(src.sourceUrl);
                  return (
                    <tr key={src.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                        {src.sourceName}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                        {src.attributionText}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {src.lastCheckedAt ? formatDateDhaka(src.lastCheckedAt) : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                          >
                            Open portal
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Verified Top Bangladesh Employer Career Portals */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Verified Bangladesh Employer Career Portals
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Official career pages for top banks, NGOs, UN agencies, telecom, fintech, software firms, and FMCG/pharma employers.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={employerSearch}
              onChange={(e) => setEmployerSearch(e.target.value)}
              placeholder="Filter employer or focus..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800">
          {(['All', ...EMPLOYER_SECTORS] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSectorFilter(sec)}
              className={`px-3 py-2 text-xs font-semibold transition-colors border-b-2 whitespace-nowrap ${
                sectorFilter === sec
                  ? 'border-teal-700 text-teal-700 dark:border-teal-400 dark:text-teal-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Employer</th>
                  <th className="px-4 py-3 whitespace-nowrap">Sector</th>
                  <th className="px-4 py-3">Typical Openings & Graduate Programs</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Career Page</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEmployers.map((emp) => {
                  const safeUrl = sanitizeExternalUrl(emp.url);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {emp.name}
                        <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          {emp.headquarters}
                          {emp.freshGradFriendly ? ' · Fresh grad / MTO tracks' : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {emp.sector}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                        {emp.focus}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                          >
                            Visit careers
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-500">
                      No employers match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Admin-Curated Government Notices
        </h2>
        {curatedGovtNotices.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No manually verified government notices have been entered yet. Administrators can publish verified official circulars with source links through the moderation console.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {curatedGovtNotices.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
