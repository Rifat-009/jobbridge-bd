import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RefreshCw, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import {
  BANGLADESH_DIVISIONS,
  EDUCATION_LEVELS,
  getDistrictsByDivision,
} from '../data/bangladesh-locations/index.ts';
import { JobCard } from '../components/jobs/JobCard.tsx';
import { calculateJobMatch } from '../services/jobs/matching.ts';
import { isBangladeshEligibleJob, isInternshipOrFreshJob } from '../services/sources/remoteFeeds.ts';
import { isDeadlineExpired } from '../utils/format.ts';
import { t } from '../i18n/translations.ts';

type ExplorerMode = 'all' | 'internships' | 'remote';
type QuickScope = 'all' | 'inside-bd' | 'private' | 'govt-bank' | 'ngo-un' | 'intern-fresh' | 'remote';

interface SavedFilter {
  id: string;
  label: string;
  q: string;
  division: string;
  district: string;
  category: string;
  jobType: string;
  workMode: string;
}

const HISTORY_KEY = 'jobbridge_search_history_v1';
const SAVED_FILTERS_KEY = 'jobbridge_saved_filters_v1';
const PAGE_SIZE = 12;

export function JobsExplorerPage({ mode = 'all' }: { mode?: ExplorerMode }) {
  const {
    language,
    localJobs,
    remoteJobs,
    allJobs,
    categories,
    profile,
    loadingJobs,
    refreshingMore,
    lastBatchAdded,
    remoteErrors,
    remoteFetchedAt,
    remoteSnapshotSyncedAt,
    remoteSourceCounts,
    autoRefreshEnabled,
    setAutoRefreshEnabled,
    refreshJobs,
    showToast,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialScope: QuickScope =
    searchParams.get('scope') === 'inside-bd'
      ? 'inside-bd'
      : mode === 'internships'
      ? 'intern-fresh'
      : mode === 'remote'
      ? 'remote'
      : 'all';

  const [quickScope, setQuickScope] = useState<QuickScope>(initialScope);
  const [keyword, setKeyword] = useState(searchParams.get('q') ?? '');
  const [debouncedKeyword, setDebouncedKeyword] = useState(keyword);
  const [division, setDivision] = useState(searchParams.get('division') ?? '');
  const [district, setDistrict] = useState(searchParams.get('district') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [jobType, setJobType] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [workMode, setWorkMode] = useState(mode === 'remote' ? 'remote' : '');
  const [sector, setSector] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [paidStatus, setPaidStatus] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [disclosedSalaryOnly, setDisclosedSalaryOnly] = useState(false);
  const [includeExpired, setIncludeExpired] = useState(false);
  const [includeExternal, setIncludeExternal] = useState(true);
  const [sortBy, setSortBy] = useState<'recent' | 'deadline' | 'salary' | 'match'>('recent');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [history, setHistory] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') as string[];
    } catch {
      return [];
    }
  });
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_FILTERS_KEY) || '[]') as SavedFilter[];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(1);
      if (keyword.trim().length >= 2) {
        setHistory((prev) => {
          const next = [keyword.trim(), ...prev.filter((item) => item !== keyword.trim())].slice(0, 6);
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    const urlScope = searchParams.get('scope');
    if (urlScope === 'inside-bd') {
      setQuickScope('inside-bd');
      setWorkMode('');
    } else if (mode === 'internships') {
      setQuickScope('intern-fresh');
      setWorkMode('');
      setIncludeExternal(true);
    } else if (mode === 'remote') {
      setQuickScope('remote');
      setWorkMode('remote');
      setIncludeExternal(true);
    } else {
      setQuickScope('all');
    }
    setPage(1);
  }, [mode, searchParams]);

  const districts = useMemo(() => getDistrictsByDivision(division), [division]);
  const availableSources = useMemo(
    () => Object.entries(remoteSourceCounts).sort((a, b) => b[1] - a[1]),
    [remoteSourceCounts]
  );

  const sourcePool = useMemo(() => {
    if (mode === 'remote') {
      return [...localJobs.filter((j) => j.workMode === 'remote' || j.workMode === 'hybrid'), ...remoteJobs];
    }
    return includeExternal ? allJobs : localJobs;
  }, [mode, includeExternal, allJobs, localJobs, remoteJobs]);

  const filtered = useMemo(() => {
    const q = debouncedKeyword.trim().toLowerCase();
    const minSal = Number(minSalary) || 0;

    return sourcePool
      .filter((job) => {
        if (!includeExpired && isDeadlineExpired(job.deadline)) return false;
        if (quickScope === 'inside-bd' && job.isExternal) return false;
        if (quickScope === 'private' && (job.sector !== 'private' || job.isExternal)) return false;
        if (quickScope === 'govt-bank' && job.sector !== 'government' && job.categoryId !== 'banking-finance') return false;
        if (quickScope === 'ngo-un' && job.sector !== 'ngo' && job.categoryId !== 'ngo-development') return false;
        if (quickScope === 'intern-fresh' && !isInternshipOrFreshJob(job)) return false;
        if (quickScope === 'remote' && job.workMode !== 'remote' && job.workMode !== 'hybrid') return false;
        if (!isBangladeshEligibleJob(job)) return false;
        if (q) {
          const hay = `${job.title} ${job.companyName} ${job.description} ${job.requirements ?? ''} ${job.responsibilities ?? ''} ${job.workTiming ?? ''} ${job.additionalLocation ?? ''} ${(job.skills ?? []).join(' ')} ${job.sourceName} ${job.externalEligibility ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (division && job.locationDivision.toLowerCase() !== division.toLowerCase()) return false;
        if (district && !job.locationDistrict.toLowerCase().includes(district.toLowerCase())) return false;
        if (category && job.categoryId !== category) return false;
        if (jobType && job.jobType !== jobType) return false;
        if (experienceLevel && job.experienceLevel !== experienceLevel) return false;
        if (educationLevel && job.educationLevel && job.educationLevel !== educationLevel) return false;
        if (workMode && job.workMode !== workMode) return false;
        if (sector && job.sector !== sector) return false;
        if (sourceFilter && job.sourceName !== sourceFilter) return false;
        if (paidStatus && job.isPaid !== paidStatus) return false;
        if (disclosedSalaryOnly && !((job.salaryMin || 0) > 0 || (job.salaryMax || 0) > 0)) return false;
        if (minSal > 0 && (job.salaryMax || job.salaryMin || 0) < minSal) return false;
        return true;
      })
      .map((job) => ({
        job,
        matchScore: profile ? calculateJobMatch(job, profile).overallScore : undefined,
      }))
      .sort((a, b) => {
        if (sortBy === 'match') return (b.matchScore ?? 0) - (a.matchScore ?? 0);
        if (sortBy === 'salary') return (b.job.salaryMax || b.job.salaryMin || 0) - (a.job.salaryMax || a.job.salaryMin || 0);
        if (sortBy === 'deadline') return (a.job.deadline || '9999-12-31').localeCompare(b.job.deadline || '9999-12-31');
        const aLocal = a.job.isExternal ? 0 : 1;
        const bLocal = b.job.isExternal ? 0 : 1;
        if (aLocal !== bLocal) return bLocal - aLocal;
        return String(b.job.publishedDateLabel || '').localeCompare(String(a.job.publishedDateLabel || ''));
      });
  }, [
    sourcePool,
    debouncedKeyword,
    quickScope,
    division,
    district,
    category,
    jobType,
    experienceLevel,
    educationLevel,
    workMode,
    sector,
    sourceFilter,
    paidStatus,
    disclosedSalaryOnly,
    minSalary,
    includeExpired,
    profile,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setKeyword('');
    setDebouncedKeyword('');
    setDivision('');
    setDistrict('');
    setCategory('');
    setJobType('');
    setExperienceLevel('');
    setEducationLevel('');
    setWorkMode(mode === 'remote' ? 'remote' : '');
    setSector('');
    setSourceFilter('');
    setPaidStatus('');
    setDisclosedSalaryOnly(false);
    setMinSalary('');
    setIncludeExpired(false);
    setQuickScope(mode === 'internships' ? 'intern-fresh' : mode === 'remote' ? 'remote' : 'all');
    setPage(1);
    setSearchParams({});
  };

  const handleSaveFilter = () => {
    const label = [keyword || category || quickScope, district || division || 'BD'].filter(Boolean).join(' · ');
    const next: SavedFilter[] = [
      { id: `${Date.now()}`, label, q: keyword, division, district, category, jobType, workMode },
      ...savedFilters,
    ].slice(0, 5);
    setSavedFilters(next);
    try {
      localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    showToast('Filter saved locally.', 'success');
  };

  const heading =
    mode === 'internships'
      ? 'Bangladesh Internships & Fresh Graduate Roles'
      : mode === 'remote'
      ? 'Bangladesh-Eligible Remote Opportunities'
      : 'Active Jobs in Bangladesh';

  const subtitle =
    mode === 'internships'
      ? 'Verified Bangladesh internships, BRAC/Pathao graduate programs, and BD-eligible entry-level roles open to apply.'
      : mode === 'remote'
      ? 'Strictly filtered remote roles open to Bangladesh, South Asia, APAC, or worldwide applicants. Region-locked foreign-only jobs are excluded.'
      : 'Real active jobs inside Bangladesh (Govt, Banking, NGO, Tech, Telecom, Research) plus Bangladesh-eligible remote feeds — no fake data.';

  const filterForm = (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Division</label>
        <select
          value={division}
          onChange={(e) => {
            setDivision(e.target.value);
            setDistrict('');
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">All 8 Divisions & Remote</option>
          {BANGLADESH_DIVISIONS.map((d) => (
            <option key={d.name} value={d.name}>
              {language === 'bn' ? d.bn : d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">District (64 total)</label>
        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">All Districts</option>
          {districts.map((dist) => (
            <option key={dist.name} value={dist.name}>
              {language === 'bn' ? dist.bn : dist.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Category</label>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {language === 'bn' ? c.nameBn : c.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Job Source</label>
        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">All Sources</option>
          <option value="JobBridge BD Employer Center">Local Approved Employers</option>
          {availableSources.map(([srcName, count]) => (
            <option key={srcName} value={srcName}>
              {srcName} ({count})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Job Type</label>
        <select
          value={jobType}
          onChange={(e) => {
            setJobType(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">Any type</option>
          <option value="full-time">Full-time</option>
          <option value="part-time">Part-time</option>
          <option value="internship">Internship</option>
          <option value="graduate-trainee">Graduate trainee</option>
          <option value="contract">Contract</option>
          <option value="temporary">Temporary</option>
          <option value="freelance">Freelance</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Work Mode</label>
        <select
          value={workMode}
          onChange={(e) => {
            setWorkMode(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">Any arrangement</option>
          <option value="onsite">Onsite</option>
          <option value="hybrid">Hybrid</option>
          <option value="remote">Remote</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Experience Level</label>
        <select
          value={experienceLevel}
          onChange={(e) => {
            setExperienceLevel(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">Any level</option>
          <option value="no-experience">No experience</option>
          <option value="internship">Internship</option>
          <option value="entry-level">Entry-level</option>
          <option value="1-2-years">1–2 years</option>
          <option value="3-5-years">3–5 years</option>
          <option value="5-8-years">5–8 years</option>
          <option value="senior">Senior</option>
          <option value="executive">Executive</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Education</label>
        <select
          value={educationLevel}
          onChange={(e) => {
            setEducationLevel(e.target.value);
            setPage(1);
          }}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="">Any education</option>
          {EDUCATION_LEVELS.map((ed) => (
            <option key={ed} value={ed}>
              {ed}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Sector</label>
          <select
            value={sector}
            onChange={(e) => {
              setSector(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All</option>
            <option value="private">Private</option>
            <option value="government">Govt</option>
            <option value="ngo">NGO</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Paid Status</label>
          <select
            value={paidStatus}
            onChange={(e) => {
              setPaidStatus(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">Any</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="undisclosed">Undisclosed</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Min Disclosed Salary</label>
        <input
          type="number"
          min={0}
          step={5000}
          value={minSalary}
          onChange={(e) => {
            setMinSalary(e.target.value);
            setPage(1);
          }}
          placeholder="e.g. 30000"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
        />
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={disclosedSalaryOnly}
            onChange={(e) => {
              setDisclosedSalaryOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-teal-700"
          />
          Disclosed salary amount only
        </label>
        {mode !== 'remote' && (
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeExternal}
              onChange={(e) => {
                setIncludeExternal(e.target.checked);
                setPage(1);
              }}
              className="rounded accent-teal-700"
            />
            Include permitted public API feeds
          </label>
        )}
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={includeExpired}
            onChange={(e) => {
              setIncludeExpired(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-teal-700"
          />
          Show expired deadlines
        </label>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={handleSaveFilter}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Save filter
        </button>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{heading}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoRefreshEnabled}
              onChange={(e) => setAutoRefreshEnabled(e.target.checked)}
              className="rounded accent-teal-700"
            />
            Auto-refresh (15m)
          </label>
          <button
            type="button"
            disabled={refreshingMore}
            onClick={() => void refreshJobs(true, true)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingMore || loadingJobs ? 'animate-spin' : ''}`} />
            {refreshingMore ? 'Adding new jobs...' : 'Refresh & Add New Jobs'}
          </button>
        </div>
      </div>

      {/* Segmented Quick-Filter Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            ['all', 'All BD & Eligible'],
            ['inside-bd', 'Inside Bangladesh'],
            ['private', 'Private Jobs'],
            ['govt-bank', 'Govt & Banking'],
            ['ngo-un', 'NGO & UN'],
            ['intern-fresh', 'Internships & Fresh Grad'],
            ['remote', 'BD-Eligible Remote'],
          ] as [QuickScope, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setQuickScope(id);
              setPage(1);
            }}
            className={`px-3.5 py-2.5 text-xs font-semibold transition-colors border-b-2 whitespace-nowrap ${
              quickScope === id
                ? 'border-teal-700 text-teal-700 dark:border-teal-400 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {remoteErrors.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {remoteErrors.join(' · ')} — Local approved listings and cached feeds remain available.
        </div>
      )}

      {/* Search & Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search job title, skill, company, source, or eligibility..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          aria-label="Sort results"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="recent">Sort: Most Recent</option>
          <option value="deadline">Sort: Nearest Deadline</option>
          <option value="salary">Sort: Highest Disclosed Salary</option>
          <option value="match">Sort: Profile Match</option>
        </select>
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium lg:hidden dark:border-slate-700 dark:bg-slate-900"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </button>
      </div>

      {/* Recent history & saved filters */}
      {(history.length > 0 || savedFilters.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          {savedFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">Saved:</span>
              {savedFilters.map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => {
                    setKeyword(sf.q);
                    setDivision(sf.division);
                    setDistrict(sf.district);
                    setCategory(sf.category);
                    setJobType(sf.jobType);
                    setWorkMode(sf.workMode);
                    setPage(1);
                  }}
                  className="underline decoration-slate-300 underline-offset-2 hover:text-teal-700 dark:hover:text-teal-400"
                >
                  {sf.label}
                </button>
              ))}
            </div>
          )}
          {history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">Recent:</span>
              {history.slice(0, 4).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setKeyword(term)}
                  className="hover:text-teal-700 dark:hover:text-teal-400"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Filters Panel */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sticky top-20 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Filter className="h-4 w-4" />
              Filters
            </div>
            {filterForm}
          </div>
        </aside>

        {/* Results Column */}
        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              Showing {paginated.length} of {filtered.length} open opportunities
              {remoteFetchedAt
                ? ` · Live checked ${new Date(remoteFetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : ''}
              {remoteSnapshotSyncedAt
                ? ` · Snapshot ${new Date(remoteSnapshotSyncedAt).toLocaleDateString()}`
                : ''}
            </span>
            {availableSources.length > 0 && (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {availableSources.map(([name, count]) => `${name}: ${count}`).join(' · ')}
              </span>
            )}
          </div>

          {loadingJobs && paginated.length === 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                No matching listings found
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
                Try switching the quick filter tab or broadening your keyword and location filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                {t(language, 'reset_filters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {paginated.map(({ job, matchScore }) => (
                <JobCard key={job.id} job={job} matchScore={matchScore} />
              ))}
            </div>
          )}

          {/* Fetch more real vacant jobs action */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Want more open Bangladesh-eligible vacancies?
              </p>
              <p className="mt-0.5 tabular-nums">
                Each click scans the next live page & category batch from Remotive, Jobicy, Arbeitnow, and RemoteOK.
                {lastBatchAdded !== null && lastBatchAdded > 0 ? ` Last click added +${lastBatchAdded} new jobs.` : ''}
              </p>
            </div>
            <button
              type="button"
              disabled={refreshingMore}
              onClick={() => void refreshJobs(true, true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-teal-700/30 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 transition-colors whitespace-nowrap dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingMore ? 'animate-spin' : ''}`} />
              {refreshingMore ? 'Scanning next batch...' : 'Load More Live Jobs'}
            </button>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative ml-auto h-full w-80 max-w-[90vw] overflow-y-auto bg-white p-5 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="text-base font-semibold">Filters</h2>
              <button type="button" onClick={() => setMobileFilterOpen(false)} aria-label="Close filters">
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterForm}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-5 w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
