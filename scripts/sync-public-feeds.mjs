/**
 * JobBridge BD — Free Public Job & Internship Feed Aggregator
 *
 * Pulls ONLY from permitted, keyless, official public APIs and public RSS feeds:
 * 1. Himalayas Public API (https://himalayas.app/jobs/api) — includes Bangladesh-eligible & internship searches
 * 2. Jobicy Public API (https://jobicy.com/api/v2/remote-jobs) — APAC & worldwide remote roles
 * 3. Remotive Public API (https://remotive.com/api/remote-jobs) — remote roles & internships
 * 4. RemoteOK Public API (https://remoteok.com/api) — global remote listings (attributed back to RemoteOK)
 * 5. Arbeitnow Public API (https://www.arbeitnow.com/api/job-board-api) — ATS-sourced remote, graduate & internship roles
 * 6. WeWorkRemotely Official Public RSS (https://weworkremotely.com/remote-jobs.rss)
 *
 * STRICT POLICY: Zero scraping of Bdjobs, LinkedIn, Indeed, or government portals.
 * Every record preserves original source attribution and links directly to the original application page.
 */

import fs from 'node:fs';
import path from 'node:path';

const UA = 'JobBridgeBD/1.0 (+https://github.com/jobbridge-bd)';
const OUT_FILE = path.resolve(process.cwd(), 'public/data/live-feeds.json');

function safeUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function stripHtml(html = '') {
  return String(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function mapCategory(raw = '', tags = []) {
  const text = `${raw} ${tags.join(' ')}`.toLowerCase();
  if (/software|dev|engineer|full.?stack|frontend|backend|data|qa|devops|cloud|cyber|python|react|node|mobile|ai|ml|product/.test(text)) return 'it-software';
  if (/design|ui|ux|graphic|figma|creative|video|motion/.test(text)) return 'design-creative';
  if (/market|seo|sales|growth|business development|social/.test(text)) return 'sales-marketing';
  if (/support|customer|client success|helpdesk/.test(text)) return 'customer-support';
  if (/finance|account|bank|audit|tax|payroll/.test(text)) return 'banking-finance';
  if (/hr|recruit|people|admin|operations|project manager|talent/.test(text)) return 'business-admin';
  if (/write|content|media|editor|journal|copy/.test(text)) return 'media-comm';
  if (/legal|counsel|compliance|law/.test(text)) return 'legal';
  if (/teach|educat|tutor|instructor|curriculum/.test(text)) return 'education';
  if (/health|medical|clinic|nurse|pharma/.test(text)) return 'healthcare';
  if (/research|scientist|analyst/.test(text)) return 'research';
  if (/logistics|supply|procurement|operations/.test(text)) return 'logistics-supply';
  return 'other';
}

function inferJobType(title = '', rawType = '') {
  const t = `${title} ${rawType}`.toLowerCase();
  if (/\bintern(ship)?\b/.test(t)) return 'internship';
  if (/graduate trainee|management trainee|\btrainee\b/.test(t)) return 'graduate-trainee';
  if (/part.?time/.test(t)) return 'part-time';
  if (/freelance/.test(t)) return 'freelance';
  if (/contract/.test(t)) return 'contract';
  if (/temp(orary)?/.test(t)) return 'temporary';
  return 'full-time';
}

function inferExperience(title = '', rawLevel = '') {
  const t = `${title} ${rawLevel}`.toLowerCase();
  if (/\bintern(ship)?\b/.test(t)) return 'internship';
  if (/no experience|fresher|fresh graduate|entry.?level|junior|graduate|trainee|associate/.test(t)) return 'entry-level';
  if (/principal|staff|director|vp|chief|head of|executive/.test(t)) return 'executive';
  if (/senior|lead|sr\./.test(t)) return 'senior';
  if (/mid|intermediate|3-5/.test(t)) return '3-5-years';
  return '1-2-years';
}

function classifyEligibility(rawLoc = '', desc = '', isExplicitBD = false) {
  const hay = `${rawLoc} ${desc.slice(0, 400)}`.toLowerCase();
  if (isExplicitBD || hay.includes('bangladesh') || hay.includes('dhaka')) {
    return { label: 'Bangladesh eligible', isBD: true };
  }
  if (/worldwide|anywhere|global|all locations|remote - global|work from anywhere/.test(hay)) {
    return { label: 'Worldwide (Bangladesh eligible — verify)', isBD: true };
  }
  if (/apac|asia|south asia|southeast asia|utc\+6/.test(hay)) {
    return { label: 'APAC / Asia eligible (verify)', isBD: true };
  }
  return { label: rawLoc ? `${rawLoc.slice(0, 60)} (verify eligibility)` : 'International (verify eligibility)', isBD: false };
}

function dedupeKey(company = '', title = '') {
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '').trim();
  return `${norm(company)}::${norm(title)}`;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return await res.json();
}

async function fetchHimalayas(url, explicitBD = false) {
  const data = await fetchJson(url);
  const list = data.jobs ?? [];
  return list
    .map((item) => {
      const applyUrl = safeUrl(item.applicationLink || item.guid);
      if (!applyUrl || !item.title) return null;
      const locList = Array.isArray(item.locationRestrictions) && item.locationRestrictions.length
        ? item.locationRestrictions.join(', ')
        : 'Worldwide';
      const desc = stripHtml(item.description || item.excerpt || '').slice(0, 3500);
      const elig = classifyEligibility(locList, '', explicitBD || /bangladesh/i.test(locList));
      const salaryText =
        item.minSalary || item.maxSalary
          ? `${item.currency || 'USD'} ${Math.round(item.minSalary || 0).toLocaleString()} – ${Math.round(item.maxSalary || item.minSalary || 0).toLocaleString()}/yr`
          : undefined;
      const pubIso = item.pubDate
        ? new Date(typeof item.pubDate === 'number' ? item.pubDate * 1000 : item.pubDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      return {
        id: `himalayas_${String(item.guid || item.title).replace(/[^a-zA-Z0-9_-]/g, '_').slice(-60)}`,
        ownerId: 'external_himalayas',
        companyName: item.companyName || 'External Employer',
        title: String(item.title).trim().slice(0, 180),
        slug: String(item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 100),
        description: desc || 'Open the original Himalayas listing for complete details.',
        categoryId: mapCategory((item.categories || []).join(' '), item.parentCategories || []),
        sector: 'private',
        locationDivision: elig.isBD && /bangladesh/i.test(locList) ? 'Dhaka' : 'Remote',
        locationDistrict: locList.slice(0, 64),
        salaryMin: typeof item.minSalary === 'number' ? Math.round(item.minSalary) : 0,
        salaryMax: typeof item.maxSalary === 'number' ? Math.round(item.maxSalary) : 0,
        salaryCurrency: item.currency || 'USD',
        salaryPeriod: 'yearly',
        isPaid: salaryText ? 'paid' : 'undisclosed',
        jobType: inferJobType(item.title, item.employmentType),
        workMode: 'remote',
        experienceLevel: inferExperience(item.title, (item.seniority || []).join(' ')),
        skills: [...(item.categories || []), ...(item.parentCategories || [])].slice(0, 10),
        applicationUrl: applyUrl,
        sourceName: 'Himalayas',
        sourceUrl: 'https://himalayas.app',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        salaryDisplayText: salaryText,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function fetchJobicy(url) {
  const data = await fetchJson(url);
  const list = data.jobs ?? [];
  return list
    .map((item) => {
      const applyUrl = safeUrl(item.url);
      if (!applyUrl || !item.jobTitle) return null;
      const loc = item.jobGeo || 'Worldwide';
      const desc = stripHtml(item.jobDescription || item.jobExcerpt || '').slice(0, 3500);
      const elig = classifyEligibility(loc, '');
      const hasSal = item.annualSalaryMin || item.annualSalaryMax;
      const salaryText = hasSal
        ? `${item.salaryCurrency || 'USD'} ${Number(item.annualSalaryMin || item.annualSalaryMax).toLocaleString()} – ${Number(item.annualSalaryMax || item.annualSalaryMin).toLocaleString()}/yr`
        : undefined;
      const pubIso = item.pubDate ? new Date(item.pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);

      return {
        id: `jobicy_${item.id}`,
        ownerId: 'external_jobicy',
        companyName: item.companyName || 'External Employer',
        title: stripHtml(item.jobTitle).slice(0, 180),
        slug: String(item.jobSlug || item.id).slice(0, 100),
        description: desc || 'Open the original Jobicy listing for full details.',
        categoryId: mapCategory((item.jobIndustry || []).join(' '), [item.jobTitle]),
        sector: 'private',
        locationDivision: 'Remote',
        locationDistrict: String(loc).slice(0, 64),
        salaryMin: Number(item.annualSalaryMin) || 0,
        salaryMax: Number(item.annualSalaryMax) || 0,
        salaryCurrency: item.salaryCurrency || 'USD',
        salaryPeriod: 'yearly',
        isPaid: hasSal ? 'paid' : 'undisclosed',
        jobType: inferJobType(item.jobTitle, (item.jobType || []).join(' ')),
        workMode: 'remote',
        experienceLevel: inferExperience(item.jobTitle, item.jobLevel),
        skills: (item.jobIndustry || []).map((s) => stripHtml(s)).slice(0, 8),
        applicationUrl: applyUrl,
        sourceName: 'Jobicy',
        sourceUrl: 'https://jobicy.com',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        salaryDisplayText: salaryText,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function fetchRemotive(url) {
  const data = await fetchJson(url);
  const list = data.jobs ?? [];
  return list
    .map((item) => {
      const applyUrl = safeUrl(item.url);
      if (!applyUrl || !item.title) return null;
      const loc = item.candidate_required_location || 'Worldwide';
      const desc = stripHtml(item.description || '').slice(0, 3500);
      const elig = classifyEligibility(loc, '');
      const pubIso = item.publication_date ? String(item.publication_date).slice(0, 10) : new Date().toISOString().slice(0, 10);

      return {
        id: `remotive_${item.id}`,
        ownerId: 'external_remotive',
        companyName: item.company_name || 'External Employer',
        title: String(item.title).trim().slice(0, 180),
        slug: `remotive-${item.id}`,
        description: desc || 'Open the original Remotive listing for full details.',
        categoryId: mapCategory(item.category, item.tags || []),
        sector: 'private',
        locationDivision: 'Remote',
        locationDistrict: String(loc).slice(0, 64),
        salaryCurrency: 'USD',
        salaryPeriod: 'yearly',
        isPaid: item.salary ? 'paid' : 'undisclosed',
        jobType: inferJobType(item.title, item.job_type),
        workMode: 'remote',
        experienceLevel: inferExperience(item.title, ''),
        skills: (item.tags || []).slice(0, 12),
        applicationUrl: applyUrl,
        sourceName: 'Remotive',
        sourceUrl: 'https://remotive.com',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        salaryDisplayText: item.salary?.trim() || undefined,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function fetchRemoteOK() {
  const data = await fetchJson('https://remoteok.com/api');
  const list = Array.isArray(data) ? data.slice(1) : [];
  return list
    .map((item) => {
      const applyUrl = safeUrl(item.apply_url || item.url);
      if (!applyUrl || !item.position) return null;
      const loc = item.location || 'Worldwide';
      const desc = stripHtml(item.description || '').slice(0, 3500);
      const elig = classifyEligibility(loc, '');
      const hasSal = item.salary_min > 0 || item.salary_max > 0;
      const salaryText = hasSal
        ? `USD ${Number(item.salary_min || item.salary_max).toLocaleString()} – ${Number(item.salary_max || item.salary_min).toLocaleString()}/yr`
        : undefined;
      const pubIso = item.date ? String(item.date).slice(0, 10) : new Date().toISOString().slice(0, 10);

      return {
        id: `remoteok_${item.id}`,
        ownerId: 'external_remoteok',
        companyName: item.company || 'External Employer',
        title: String(item.position).trim().slice(0, 180),
        slug: String(item.slug || item.id).slice(0, 100),
        description: desc || 'Open the original RemoteOK listing for complete details.',
        categoryId: mapCategory(item.position, item.tags || []),
        sector: 'private',
        locationDivision: 'Remote',
        locationDistrict: String(loc).slice(0, 64),
        salaryMin: Number(item.salary_min) || 0,
        salaryMax: Number(item.salary_max) || 0,
        salaryCurrency: 'USD',
        salaryPeriod: 'yearly',
        isPaid: hasSal ? 'paid' : 'undisclosed',
        jobType: inferJobType(item.position, ''),
        workMode: 'remote',
        experienceLevel: inferExperience(item.position, ''),
        skills: (item.tags || []).slice(0, 10),
        applicationUrl: applyUrl,
        sourceName: 'RemoteOK',
        sourceUrl: 'https://remoteok.com',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        salaryDisplayText: salaryText,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function fetchArbeitnow(page = 1) {
  const data = await fetchJson(`https://www.arbeitnow.com/api/job-board-api?page=${page}`);
  const list = (data.data ?? []).filter(
    (item) => item.remote || /intern|trainee|graduate|junior|working student/i.test(item.title || '')
  );
  return list
    .map((item) => {
      const applyUrl = safeUrl(item.url);
      if (!applyUrl || !item.title) return null;
      const loc = item.location || (item.remote ? 'Remote' : 'International');
      const desc = stripHtml(item.description || '').slice(0, 3500);
      const elig = classifyEligibility(loc, '');
      const pubIso = item.created_at
        ? new Date(item.created_at * 1000).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      return {
        id: `arbeitnow_${String(item.slug || item.title).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 70)}`,
        ownerId: 'external_arbeitnow',
        companyName: item.company_name || 'External Employer',
        title: String(item.title).trim().slice(0, 180),
        slug: String(item.slug || item.title).slice(0, 100),
        description: desc || 'Open the original Arbeitnow listing for full details.',
        categoryId: mapCategory(item.title, item.tags || []),
        sector: 'private',
        locationDivision: 'Remote',
        locationDistrict: String(loc).slice(0, 64),
        salaryCurrency: 'EUR',
        salaryPeriod: 'yearly',
        isPaid: 'undisclosed',
        jobType: inferJobType(item.title, (item.job_types || []).join(' ')),
        workMode: item.remote ? 'remote' : 'onsite',
        experienceLevel: inferExperience(item.title, ''),
        skills: (item.tags || []).slice(0, 10),
        applicationUrl: applyUrl,
        sourceName: 'Arbeitnow',
        sourceUrl: 'https://www.arbeitnow.com',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function fetchWeWorkRemotelyRss() {
  const res = await fetch('https://weworkremotely.com/remote-jobs.rss', {
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': UA },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from WWR RSS`);
  const xml = await res.text();
  const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const getTag = (block, tag) => {
    const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? stripHtml(m[1]) : '';
  };

  return itemBlocks
    .slice(0, 100)
    .map((block, idx) => {
      const rawTitle = getTag(block, 'title');
      const link = safeUrl(getTag(block, 'link'));
      if (!rawTitle || !link) return null;
      const parts = rawTitle.split(':');
      const companyName = parts.length > 1 ? parts[0].trim() : 'Remote Employer';
      const title = parts.length > 1 ? parts.slice(1).join(':').trim() : rawTitle;
      const region = getTag(block, 'region') || 'Worldwide';
      const category = getTag(block, 'category');
      const pubDateRaw = getTag(block, 'pubDate');
      const pubIso = pubDateRaw && !Number.isNaN(new Date(pubDateRaw).getTime())
        ? new Date(pubDateRaw).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      const elig = classifyEligibility(region, '');

      return {
        id: `wwr_${idx}_${title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)}`,
        ownerId: 'external_wwr',
        companyName: companyName.slice(0, 160),
        title: title.slice(0, 180),
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 100),
        description: getTag(block, 'description').slice(0, 3500) || 'Open the original We Work Remotely listing for details.',
        categoryId: mapCategory(category, [title]),
        sector: 'private',
        locationDivision: 'Remote',
        locationDistrict: region.slice(0, 64),
        isPaid: 'undisclosed',
        jobType: inferJobType(title, getTag(block, 'type')),
        workMode: 'remote',
        experienceLevel: inferExperience(title, ''),
        skills: category ? [category] : [],
        applicationUrl: link,
        sourceName: 'We Work Remotely',
        sourceUrl: 'https://weworkremotely.com',
        status: 'approved',
        verificationStatus: 'source-confirmed',
        isExternal: true,
        externalEligibility: elig.label,
        publishedDateLabel: pubIso,
        createdAt: pubIso,
        updatedAt: pubIso,
      };
    })
    .filter(Boolean);
}

async function main() {
  const jobs = [];
  const sourceCounts = {};
  const errors = [];

  const tasks = [
    ['Himalayas (Bangladesh)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=bangladesh', true)],
    ['Himalayas (Asia)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=asia')],
    ['Himalayas (Internships)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=intern')],
    ['Himalayas (Junior/Entry)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=junior')],
    ['Himalayas (Software)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=developer')],
    ['Himalayas (Marketing)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=marketing')],
    ['Himalayas (Design)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=designer')],
    ['Himalayas (Support)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=support')],
    ['Himalayas (Finance)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=finance')],
    ['Himalayas (Data)', () => fetchHimalayas('https://himalayas.app/jobs/api/search?q=data')],
    ['Himalayas (Latest 1)', () => fetchHimalayas('https://himalayas.app/jobs/api?limit=50&offset=0')],
    ['Himalayas (Latest 2)', () => fetchHimalayas('https://himalayas.app/jobs/api?limit=50&offset=50')],
    ['Jobicy (APAC)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=apac')],
    ['Jobicy (Worldwide)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=anywhere')],
    ['Jobicy (Dev Anywhere)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=anywhere&industry=dev')],
    ['Jobicy (Marketing Anywhere)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=anywhere&industry=marketing')],
    ['Jobicy (Design Anywhere)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=anywhere&industry=design-multimedia')],
    ['Jobicy (Support Anywhere)', () => fetchJobicy('https://jobicy.com/api/v2/remote-jobs?count=50&geo=anywhere&industry=supporting')],
    ['Remotive (Bangladesh)', () => fetchRemotive('https://remotive.com/api/remote-jobs?search=bangladesh')],
    ['Remotive (Asia)', () => fetchRemotive('https://remotive.com/api/remote-jobs?search=asia')],
    ['Remotive (Worldwide)', () => fetchRemotive('https://remotive.com/api/remote-jobs?search=worldwide')],
    ['Remotive (Intern)', () => fetchRemotive('https://remotive.com/api/remote-jobs?search=intern')],
    ['Remotive (Software)', () => fetchRemotive('https://remotive.com/api/remote-jobs?category=software-dev&limit=40')],
    ['Remotive (Customer Support)', () => fetchRemotive('https://remotive.com/api/remote-jobs?category=customer-support&limit=40')],
    ['Remotive (Marketing)', () => fetchRemotive('https://remotive.com/api/remote-jobs?category=marketing&limit=40')],
    ['Remotive (Design)', () => fetchRemotive('https://remotive.com/api/remote-jobs?category=design&limit=40')],
    ['RemoteOK (Full)', () => fetchRemoteOK()],
    ['Arbeitnow (p1)', () => fetchArbeitnow(1)],
    ['Arbeitnow (p2)', () => fetchArbeitnow(2)],
    ['Arbeitnow (p3)', () => fetchArbeitnow(3)],
    ['We Work Remotely (100)', () => fetchWeWorkRemotelyRss()],
  ];

  const results = await Promise.allSettled(tasks.map(([, fn]) => fn()));
  const seen = new Set();

  results.forEach((res, i) => {
    const label = tasks[i][0];
    if (res.status === 'fulfilled') {
      let added = 0;
      for (const job of res.value) {
        const key = dedupeKey(job.companyName, job.title);
        if (seen.has(key)) continue;
        seen.add(key);
        jobs.push(job);
        added += 1;
      }
      sourceCounts[label] = added;
    } else {
      errors.push(`${label}: ${res.reason?.message || 'Failed'}`);
      sourceCounts[label] = 0;
    }
  });

  // STRICT BANGLADESH-ONLY FILTER: keep only jobs explicitly open to Bangladesh, South Asia, APAC, or Worldwide.
  const bdEligibleOnly = jobs.filter((j) =>
    /bangladesh|dhaka|worldwide|anywhere|global|all locations|apac|south asia|asia/i.test(
      `${j.externalEligibility || ''} ${j.locationDistrict || ''}`
    )
  );

  // Sort most recent first, prioritizing explicit Bangladesh roles when dates match
  bdEligibleOnly.sort((a, b) => {
    const aExact = /bangladesh|dhaka/i.test(`${a.externalEligibility || ''} ${a.locationDistrict || ''}`) ? 1 : 0;
    const bExact = /bangladesh|dhaka/i.test(`${b.externalEligibility || ''} ${b.locationDistrict || ''}`) ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    return String(b.publishedDateLabel || '').localeCompare(String(a.publishedDateLabel || ''));
  });

  const payload = {
    syncedAt: new Date().toISOString(),
    totalJobs: bdEligibleOnly.length,
    bangladeshEligibleCount: bdEligibleOnly.length,
    internshipCount: bdEligibleOnly.filter((j) => j.jobType === 'internship' || j.jobType === 'graduate-trainee' || j.experienceLevel === 'entry-level' || j.experienceLevel === 'internship').length,
    sourceCounts,
    errors,
    jobs: bdEligibleOnly,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2));
  console.log(`Synced ${payload.totalJobs} Bangladesh-eligible live jobs (${payload.internshipCount} internships/entry-level) -> ${OUT_FILE}`);
  console.log('Raw source breakdown (before BD-only filter):', sourceCounts);
  if (errors.length) console.warn('Non-fatal source errors:', errors);
}

void main();
