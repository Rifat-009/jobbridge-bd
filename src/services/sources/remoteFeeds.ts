import type { ExperienceLevel, JobListing, JobType } from '../../types/index.ts';
import { sanitizeExternalUrl, stripHtmlToText } from '../../utils/format.ts';

export interface FeedResult {
  jobs: JobListing[];
  errors: string[];
  fetchedAt: string;
  snapshotSyncedAt?: string;
  sourcesUsed: string[];
  sourceCounts: Record<string, number>;
  bangladeshEligibleCount: number;
  internshipCount: number;
  addedCount: number;
  batchNumber: number;
}

interface SnapshotPayload {
  syncedAt?: string;
  totalJobs?: number;
  bangladeshEligibleCount?: number;
  internshipCount?: number;
  sourceCounts?: Record<string, number>;
  errors?: string[];
  jobs?: JobListing[];
}

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

interface JobicyJob {
  id: number;
  url: string;
  jobSlug?: string;
  jobTitle: string;
  companyName: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: number | string;
  annualSalaryMax?: number | string;
  salaryCurrency?: string;
}

interface RemoteOKJob {
  id?: string | number;
  slug?: string;
  position?: string;
  company?: string;
  description?: string;
  location?: string;
  tags?: string[];
  date?: string;
  salary_min?: number;
  salary_max?: number;
  apply_url?: string;
  url?: string;
}

interface ArbeitnowJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
}

const POOL_KEY = 'jobbridge_bd_live_pool_v1';
const CURSOR_KEY = 'jobbridge_bd_fetch_cursor_v1';
const CACHE_KEY = 'jobbridge_bd_remote_feed_v4';
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_STORED_JOBS = 650;

const REMOTIVE_QUERIES = [
  'search=bangladesh',
  'search=asia',
  'search=intern',
  'search=junior',
  'search=worldwide',
  'category=software-dev&limit=40',
  'category=customer-support&limit=40',
  'category=marketing&limit=40',
  'category=design&limit=40',
  'category=data&limit=40',
  'category=business&limit=40',
  'category=finance-legal&limit=40',
  'category=hr&limit=40',
  'category=qa&limit=40',
  'category=sales&limit=40',
  'category=writing&limit=40',
];

const JOBICY_QUERIES = [
  'count=50&geo=apac',
  'count=50&geo=anywhere',
  'count=50&geo=anywhere&industry=dev',
  'count=50&geo=anywhere&industry=marketing',
  'count=50&geo=anywhere&industry=design-multimedia',
  'count=50&geo=anywhere&industry=supporting',
  'count=50&geo=anywhere&industry=data-science',
  'count=50&geo=anywhere&industry=copywriting',
  'count=50&geo=anywhere&industry=management',
  'count=50&geo=anywhere&industry=seller',
];

function dedupeKey(company = '', title = ''): string {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').trim();
  return `${norm(company)}::${norm(title)}`;
}

function mapJobType(title = '', raw?: string): JobType {
  const lower = `${title} ${raw ?? ''}`.toLowerCase();
  if (/\bintern(ship)?\b/.test(lower)) return 'internship';
  if (/graduate trainee|management trainee|\btrainee\b/.test(lower)) return 'graduate-trainee';
  if (lower.includes('part')) return 'part-time';
  if (lower.includes('contract')) return 'contract';
  if (lower.includes('freelance')) return 'freelance';
  if (lower.includes('temp')) return 'temporary';
  return 'full-time';
}

function mapCategory(rawCategory?: string, tags?: string[]): string {
  const text = `${rawCategory ?? ''} ${(tags ?? []).join(' ')}`.toLowerCase();
  if (/software|dev|engineer|full.?stack|frontend|backend|data|qa|devops|product|cyber|cloud|python|react|node|mobile|ai|ml/.test(text)) return 'it-software';
  if (/design|ui|ux|graphic|figma|creative|video|motion/.test(text)) return 'design-creative';
  if (/market|seo|sales|growth|business development/.test(text)) return 'sales-marketing';
  if (/support|customer|service|client success|helpdesk/.test(text)) return 'customer-support';
  if (/finance|account|bank|audit|tax|payroll/.test(text)) return 'banking-finance';
  if (/hr|recruit|people|admin|operations|project manager|talent/.test(text)) return 'business-admin';
  if (/write|content|media|editor|journal|copy/.test(text)) return 'media-comm';
  if (/legal|counsel|compliance|law/.test(text)) return 'legal';
  if (/teach|educat|tutor|instructor/.test(text)) return 'education';
  if (/health|medical|clinic|nurse|pharma/.test(text)) return 'healthcare';
  if (/research|scientist|analyst/.test(text)) return 'research';
  if (/logistics|supply|procurement/.test(text)) return 'logistics-supply';
  return 'other';
}

function inferExperienceLevel(title: string, rawLevel = ''): ExperienceLevel {
  const lower = `${title} ${rawLevel}`.toLowerCase();
  if (/\bintern(ship)?\b/.test(lower)) return 'internship';
  if (/no experience|fresher|fresh graduate|entry.?level|junior|graduate|trainee|associate/.test(lower)) return 'entry-level';
  if (/head|director|vp|chief|principal|staff|executive/.test(lower)) return 'executive';
  if (/senior|lead|sr\./.test(lower)) return 'senior';
  if (/mid|intermediate|3-5/.test(lower)) return '3-5-years';
  return '1-2-years';
}

function classifyEligibility(location?: string): string {
  const loc = (location ?? '').trim();
  if (!loc) return 'Worldwide (verify eligibility)';
  const lower = loc.toLowerCase();
  if (lower.includes('bangladesh') || lower.includes('dhaka')) return 'Bangladesh eligible';
  if (/worldwide|anywhere|global|all locations|work from anywhere/.test(lower)) {
    return 'Worldwide (Bangladesh eligible — verify)';
  }
  if (/apac|asia|south asia|southeast asia|utc\+6/.test(lower)) {
    return 'APAC / Asia eligible (verify)';
  }
  return `${loc.slice(0, 56)} (verify eligibility)`;
}

export function isBangladeshEligibleJob(job: JobListing): boolean {
  if (!job.isExternal) return true;
  const hay = `${job.externalEligibility ?? ''} ${job.locationDistrict ?? ''} ${job.locationDivision ?? ''}`.toLowerCase();
  return /bangladesh|dhaka|worldwide|anywhere|global|all locations|apac|south asia|asia/.test(hay);
}

export function isInternshipOrFreshJob(job: JobListing): boolean {
  return (
    job.jobType === 'internship' ||
    job.jobType === 'graduate-trainee' ||
    job.experienceLevel === 'no-experience' ||
    job.experienceLevel === 'internship' ||
    job.experienceLevel === 'entry-level'
  );
}

function summarizeJobs(jobs: JobListing[]): {
  sourceCounts: Record<string, number>;
  bangladeshEligibleCount: number;
  internshipCount: number;
} {
  const sourceCounts: Record<string, number> = {};
  let bangladeshEligibleCount = 0;
  let internshipCount = 0;

  for (const job of jobs) {
    sourceCounts[job.sourceName] = (sourceCounts[job.sourceName] ?? 0) + 1;
    if (isBangladeshEligibleJob(job)) bangladeshEligibleCount += 1;
    if (isInternshipOrFreshJob(job)) internshipCount += 1;
  }

  return { sourceCounts, bangladeshEligibleCount, internshipCount };
}

function sortJobs(jobs: JobListing[]): JobListing[] {
  return [...jobs].sort((a, b) => {
    const aExact = /bangladesh|dhaka/i.test(`${a.externalEligibility || ''} ${a.locationDistrict || ''}`) ? 1 : 0;
    const bExact = /bangladesh|dhaka/i.test(`${b.externalEligibility || ''} ${b.locationDistrict || ''}`) ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    return String(b.publishedDateLabel || '').localeCompare(String(a.publishedDateLabel || ''));
  });
}

function loadStoredPool(): JobListing[] {
  try {
    const raw = localStorage.getItem(POOL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as JobListing[];
    return Array.isArray(parsed) ? parsed.filter((j) => j.title && j.applicationUrl && isBangladeshEligibleJob(j)) : [];
  } catch {
    return [];
  }
}

function saveStoredPool(jobs: JobListing[]): void {
  try {
    const compact = jobs.slice(0, MAX_STORED_JOBS).map((j) => ({
      ...j,
      description: (j.description || '').slice(0, 1200),
    }));
    localStorage.setItem(POOL_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readCursor(): number {
  try {
    const n = Number(localStorage.getItem(CURSOR_KEY) || '0');
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function writeCursor(next: number): void {
  try {
    localStorage.setItem(CURSOR_KEY, String(next));
  } catch {
    // Ignore
  }
}

async function fetchStaticSnapshot(): Promise<SnapshotPayload | null> {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = `${normalizedBase}data/live-feeds.json`;
  try {
    const res = await fetch(url, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as SnapshotPayload;
    if (!Array.isArray(data.jobs)) return null;
    return data;
  } catch {
    return null;
  }
}

async function fetchLiveCorsBatch(batchIndex: number): Promise<{
  jobs: JobListing[];
  errors: string[];
  sourcesUsed: string[];
}> {
  const errors: string[] = [];
  const sourcesUsed: string[] = [];

  // Rotate queries & pagination on each refresh click so every click reaches fresh real vacancies
  const remQueryA = REMOTIVE_QUERIES[(batchIndex * 2) % REMOTIVE_QUERIES.length];
  const remQueryB = REMOTIVE_QUERIES[(batchIndex * 2 + 1) % REMOTIVE_QUERIES.length];
  const jobicyQueryA = JOBICY_QUERIES[(batchIndex * 2) % JOBICY_QUERIES.length];
  const jobicyQueryB = JOBICY_QUERIES[(batchIndex * 2 + 1) % JOBICY_QUERIES.length];
  const arbeitnowPageA = (batchIndex % 10) + 1;
  const arbeitnowPageB = ((batchIndex + 1) % 10) + 1;

  const fetchRemotive = (query: string) =>
    fetch(`https://remotive.com/api/remote-jobs?${query}`, { signal: AbortSignal.timeout(8500) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { jobs?: RemotiveJob[] };
        sourcesUsed.push('Remotive Public API');
        return (data.jobs ?? []).map((item): JobListing => ({
          id: `remotive_${item.id}`,
          ownerId: 'external_remotive',
          companyName: item.company_name || 'External Employer',
          title: item.title,
          slug: `remotive-${item.id}`,
          description: stripHtmlToText(item.description ?? '').slice(0, 3000) || 'Open the original Remotive listing for full details.',
          categoryId: mapCategory(item.category, item.tags),
          sector: 'private',
          locationDivision: 'Remote',
          locationDistrict: item.candidate_required_location || 'Worldwide',
          jobType: mapJobType(item.title, item.job_type),
          workMode: 'remote',
          experienceLevel: inferExperienceLevel(item.title),
          skills: (item.tags ?? []).slice(0, 12),
          applicationUrl: sanitizeExternalUrl(item.url),
          sourceName: 'Remotive',
          sourceUrl: 'https://remotive.com',
          status: 'approved',
          verificationStatus: 'source-confirmed',
          isExternal: true,
          externalEligibility: classifyEligibility(item.candidate_required_location),
          publishedDateLabel: item.publication_date?.slice(0, 10) ?? '',
          salaryDisplayText: item.salary?.trim() || undefined,
          createdAt: item.publication_date ?? new Date().toISOString(),
          updatedAt: item.publication_date ?? new Date().toISOString(),
        }));
      })
      .catch((err) => {
        errors.push(`Remotive: ${err instanceof Error ? err.message : 'Unavailable'}`);
        return [] as JobListing[];
      });

  const fetchJobicy = (query: string) =>
    fetch(`https://jobicy.com/api/v2/remote-jobs?${query}`, { signal: AbortSignal.timeout(8500) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { jobs?: JobicyJob[] };
        sourcesUsed.push('Jobicy Public API');
        return (data.jobs ?? []).map((item): JobListing => {
          const min = Number(item.annualSalaryMin) || 0;
          const max = Number(item.annualSalaryMax) || 0;
          const hasSal = min > 0 || max > 0;
          const pubIso = item.pubDate ? new Date(item.pubDate).toISOString().slice(0, 10) : '';
          return {
            id: `jobicy_${item.id}`,
            ownerId: 'external_jobicy',
            companyName: item.companyName || 'External Employer',
            title: stripHtmlToText(item.jobTitle).slice(0, 180),
            slug: String(item.jobSlug || item.id).slice(0, 100),
            description: stripHtmlToText(item.jobDescription || item.jobExcerpt || '').slice(0, 3000) || 'Open the original Jobicy listing for full details.',
            categoryId: mapCategory((item.jobIndustry || []).join(' '), [item.jobTitle]),
            sector: 'private',
            locationDivision: 'Remote',
            locationDistrict: (item.jobGeo || 'APAC').slice(0, 64),
            salaryMin: min,
            salaryMax: max,
            salaryCurrency: item.salaryCurrency || 'USD',
            salaryPeriod: 'yearly',
            isPaid: hasSal ? 'paid' : 'undisclosed',
            jobType: mapJobType(item.jobTitle, (item.jobType || []).join(' ')),
            workMode: 'remote',
            experienceLevel: inferExperienceLevel(item.jobTitle, item.jobLevel),
            skills: (item.jobIndustry || []).map((s) => stripHtmlToText(s)).slice(0, 8),
            applicationUrl: sanitizeExternalUrl(item.url),
            sourceName: 'Jobicy',
            sourceUrl: 'https://jobicy.com',
            status: 'approved',
            verificationStatus: 'source-confirmed',
            isExternal: true,
            externalEligibility: classifyEligibility(item.jobGeo),
            publishedDateLabel: pubIso,
            salaryDisplayText: hasSal
              ? `${item.salaryCurrency || 'USD'} ${(min || max).toLocaleString()} – ${(max || min).toLocaleString()}/yr`
              : undefined,
            createdAt: pubIso || new Date().toISOString(),
            updatedAt: pubIso || new Date().toISOString(),
          };
        });
      })
      .catch((err) => {
        errors.push(`Jobicy: ${err instanceof Error ? err.message : 'Unavailable'}`);
        return [] as JobListing[];
      });

  const fetchArbeitnow = (page: number) =>
    fetch(`https://www.arbeitnow.com/api/job-board-api?page=${page}`, { signal: AbortSignal.timeout(8500) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { data?: ArbeitnowJob[] };
        sourcesUsed.push('Arbeitnow Public API');
        return (data.data ?? [])
          .filter((item) => item.remote || /intern|trainee|graduate|junior/i.test(item.title || ''))
          .map((item): JobListing => {
            const pubDate = item.created_at ? new Date(item.created_at * 1000).toISOString().slice(0, 10) : '';
            return {
              id: `arbeitnow_${item.slug.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 70)}`,
              ownerId: 'external_arbeitnow',
              companyName: item.company_name || 'External Employer',
              title: item.title,
              slug: item.slug.slice(0, 100),
              description: stripHtmlToText(item.description ?? '').slice(0, 3000) || 'Open the original Arbeitnow listing for full details.',
              categoryId: mapCategory(item.title, item.tags),
              sector: 'private',
              locationDivision: 'Remote',
              locationDistrict: item.location || 'International',
              salaryCurrency: 'EUR',
              salaryPeriod: 'yearly',
              isPaid: 'undisclosed',
              jobType: mapJobType(item.title, (item.job_types ?? []).join(' ')),
              workMode: item.remote ? 'remote' : 'onsite',
              experienceLevel: inferExperienceLevel(item.title),
              skills: (item.tags ?? []).slice(0, 10),
              applicationUrl: sanitizeExternalUrl(item.url),
              sourceName: 'Arbeitnow',
              sourceUrl: 'https://www.arbeitnow.com',
              status: 'approved',
              verificationStatus: 'source-confirmed',
              isExternal: true,
              externalEligibility: classifyEligibility(item.location),
              publishedDateLabel: pubDate,
              createdAt: pubDate || new Date().toISOString(),
              updatedAt: pubDate || new Date().toISOString(),
            };
          });
      })
      .catch((err) => {
        errors.push(`Arbeitnow: ${err instanceof Error ? err.message : 'Unavailable'}`);
        return [] as JobListing[];
      });

  const remoteokPromise = fetch('https://remoteok.com/api', { signal: AbortSignal.timeout(8500) })
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as RemoteOKJob[];
      const list = Array.isArray(data) ? data.slice(1) : [];
      sourcesUsed.push('RemoteOK Public API');
      return list
        .filter((item) => Boolean(item.position && (item.apply_url || item.url)))
        .map((item): JobListing => {
          const min = Number(item.salary_min) || 0;
          const max = Number(item.salary_max) || 0;
          const hasSal = min > 0 || max > 0;
          const pubIso = item.date ? String(item.date).slice(0, 10) : '';
          return {
            id: `remoteok_${item.id}`,
            ownerId: 'external_remoteok',
            companyName: item.company || 'External Employer',
            title: String(item.position).trim().slice(0, 180),
            slug: String(item.slug || item.id).slice(0, 100),
            description: stripHtmlToText(item.description ?? '').slice(0, 3000) || 'Open the original RemoteOK listing for complete details.',
            categoryId: mapCategory(item.position, item.tags),
            sector: 'private',
            locationDivision: 'Remote',
            locationDistrict: (item.location || 'Worldwide').slice(0, 64),
            salaryMin: min,
            salaryMax: max,
            salaryCurrency: 'USD',
            salaryPeriod: 'yearly',
            isPaid: hasSal ? 'paid' : 'undisclosed',
            jobType: mapJobType(item.position),
            workMode: 'remote',
            experienceLevel: inferExperienceLevel(item.position || ''),
            skills: (item.tags ?? []).slice(0, 10),
            applicationUrl: sanitizeExternalUrl(item.apply_url || item.url),
            sourceName: 'RemoteOK',
            sourceUrl: 'https://remoteok.com',
            status: 'approved',
            verificationStatus: 'source-confirmed',
            isExternal: true,
            externalEligibility: classifyEligibility(item.location),
            publishedDateLabel: pubIso,
            salaryDisplayText: hasSal
              ? `USD ${(min || max).toLocaleString()} – ${(max || min).toLocaleString()}/yr`
              : undefined,
            createdAt: pubIso || new Date().toISOString(),
            updatedAt: pubIso || new Date().toISOString(),
          };
        });
    })
    .catch((err) => {
      errors.push(`RemoteOK: ${err instanceof Error ? err.message : 'Unavailable'}`);
      return [] as JobListing[];
    });

  const batches = await Promise.all([
    fetchRemotive(remQueryA),
    fetchRemotive(remQueryB),
    fetchJobicy(jobicyQueryA),
    fetchJobicy(jobicyQueryB),
    fetchArbeitnow(arbeitnowPageA),
    fetchArbeitnow(arbeitnowPageB),
    remoteokPromise,
  ]);

  return {
    jobs: batches.flat(),
    errors,
    sourcesUsed: Array.from(new Set(sourcesUsed)),
  };
}

export async function fetchPermittedRemoteJobs(
  forceRefresh = false,
  fetchMore = false
): Promise<FeedResult> {
  const storedPool = loadStoredPool();
  const currentCursor = readCursor();

  if (!forceRefresh && !fetchMore) {
    try {
      const cachedRaw = sessionStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as FeedResult & { ts: number };
        if (Date.now() - cached.ts < CACHE_TTL_MS && Array.isArray(cached.jobs) && cached.jobs.length > 0) {
          return {
            ...cached,
            addedCount: 0,
          };
        }
      }
    } catch {
      // Ignore cache error
    }
  }

  const batchIndex = fetchMore ? currentCursor + 1 : currentCursor;
  if (fetchMore) writeCursor(batchIndex);

  const [snapshot, live] = await Promise.all([
    fetchStaticSnapshot(),
    fetchLiveCorsBatch(batchIndex),
  ]);

  // Seed seenKeys from previously known accumulated pool to calculate exact newly discovered jobs
  const existingKeys = new Set(storedPool.map((j) => dedupeKey(j.companyName, j.title)));
  const seen = new Set<string>();
  const merged: JobListing[] = [];
  let addedCount = 0;

  // Order: fresh live batch -> previously accumulated pool -> static snapshot
  for (const job of [...live.jobs, ...storedPool, ...(snapshot?.jobs ?? [])]) {
    if (!job.title || !job.applicationUrl) continue;
    if (!isBangladeshEligibleJob(job)) continue;
    const key = dedupeKey(job.companyName, job.title);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!existingKeys.has(key)) addedCount += 1;
    merged.push(job);
  }

  const sorted = sortJobs(merged).slice(0, MAX_STORED_JOBS);
  const summary = summarizeJobs(sorted);
  const sourcesUsed = Array.from(
    new Set([
      ...(snapshot?.jobs?.length ? ['Himalayas', 'We Work Remotely RSS', 'Auto-Synced Snapshot'] : []),
      ...live.sourcesUsed,
    ])
  );

  if (sorted.length > 0) {
    saveStoredPool(sorted);
  }

  const errors = sorted.length > 0 ? [] : live.errors;

  const result: FeedResult = {
    jobs: sorted,
    errors,
    fetchedAt: new Date().toISOString(),
    snapshotSyncedAt: snapshot?.syncedAt,
    sourcesUsed,
    sourceCounts: summary.sourceCounts,
    bangladeshEligibleCount: summary.bangladeshEligibleCount,
    internshipCount: summary.internshipCount,
    addedCount,
    batchNumber: batchIndex + 1,
  };

  if (sorted.length > 0) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...result, ts: Date.now() }));
    } catch {
      // Ignore storage quota
    }
  }

  return result;
}
