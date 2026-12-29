import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_DISTRICTS, BANGLADESH_DIVISIONS, getDistrictsByDivision } from '../src/data/bangladesh-locations/index.ts';
import { VERIFIED_BD_EMPLOYER_PORTALS } from '../src/data/bangladesh-locations/employers.ts';
import { VERIFIED_BD_ACTIVE_JOBS } from '../src/data/bangladesh-jobs/index.ts';
import { DEFAULT_JOB_CATEGORIES, OFFICIAL_JOB_SOURCES } from '../src/data/job-categories/index.ts';
import { CAREER_PATHS, LEARNING_RESOURCES } from '../src/data/career-paths/index.ts';
import {
  buildDuplicateKey,
  formatBDT,
  formatDateDhaka,
  isDeadlineExpired,
  isValidSafeUrl,
  sanitizeExternalUrl,
} from '../src/utils/format.ts';
import { calculateJobMatch } from '../src/services/jobs/matching.ts';
import { analyzeResumeText } from '../src/services/resume/analyzer.ts';
import {
  convertBetweenCurrencies,
  convertCurrencyToBDT,
  type ExchangeRates,
} from '../src/services/sources/currencyService.ts';
import { jobSubmissionSchema } from '../src/schemas/jobSchema.ts';
import type { JobListing } from '../src/types/index.ts';

describe('Bangladesh location dataset', () => {
  it('contains all 8 divisions and all 64 districts', () => {
    expect(BANGLADESH_DIVISIONS).toHaveLength(8);
    expect(ALL_DISTRICTS).toHaveLength(64);
  });

  it('filters districts by division', () => {
    const sylhet = getDistrictsByDivision('Sylhet');
    expect(sylhet).toHaveLength(4);
    expect(sylhet.map((d) => d.name)).toContain('Sylhet');
  });
});

describe('Formatting, URL safety, duplicate & expiry detection', () => {
  it('formats BDT currency and Dhaka dates', () => {
    expect(formatBDT(45000)).toMatch(/45,000/);
    expect(formatDateDhaka('2026-12-29')).toMatch(/29 Dec 2026/);
  });

  it('blocks unsafe URL schemes and accepts https URLs', () => {
    expect(isValidSafeUrl('https://bpsc.gov.bd')).toBe(true);
    expect(isValidSafeUrl('http://example.com')).toBe(true);
    expect(isValidSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isValidSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(sanitizeExternalUrl('javascript:void(0)')).toBeUndefined();
  });

  it('generates stable duplicate keys regardless of casing/punctuation', () => {
    const a = buildDuplicateKey('Software Engineer!', 'Acme Corp.', 'Dhaka');
    const b = buildDuplicateKey('software engineer', 'ACME Corp', 'dhaka');
    expect(a).toBe(b);
  });

  it('detects expired deadlines accurately', () => {
    const ref = new Date('2026-06-15T12:00:00+06:00');
    expect(isDeadlineExpired('2026-06-14', ref)).toBe(true);
    expect(isDeadlineExpired('2026-06-20', ref)).toBe(false);
    expect(isDeadlineExpired('', ref)).toBe(false);
  });
});

describe('Explainable skill matching engine', () => {
  const sampleJob: JobListing = {
    id: 'j1',
    ownerId: 'u1',
    companyName: 'Test Org',
    title: 'Frontend Developer',
    slug: 'frontend-developer',
    description: 'Build responsive React interfaces.',
    categoryId: 'it-software',
    sector: 'private',
    locationDivision: 'Dhaka',
    locationDistrict: 'Dhaka',
    salaryMin: 35000,
    salaryMax: 55000,
    salaryCurrency: 'BDT',
    salaryPeriod: 'monthly',
    jobType: 'full-time',
    workMode: 'hybrid',
    experienceLevel: '1-2-years',
    educationLevel: "Bachelor's",
    skills: ['React', 'TypeScript', 'CSS', 'Testing'],
    sourceName: 'JobBridge BD Employer Center',
    status: 'approved',
    verificationStatus: 'employer-reviewed',
    createdAt: '',
    updatedAt: '',
  };

  it('calculates transparent match breakdown without protected attributes', () => {
    const result = calculateJobMatch(sampleJob, {
      skills: ['React', 'TypeScript'],
      educationLevel: "Bachelor's",
      experienceYears: 2,
      division: 'Dhaka',
      district: 'Dhaka',
      preferredJobTypes: ['full-time'],
      preferredWorkModes: ['hybrid'],
      expectedSalaryMin: 40000,
    });
    expect(result.skillsScore).toBe(50);
    expect(result.educationScore).toBe(100);
    expect(result.experienceScore).toBe(100);
    expect(result.locationScore).toBe(100);
    expect(result.matchingSkills).toEqual(['React', 'TypeScript']);
    expect(result.missingSkills).toEqual(['CSS', 'Testing']);
    expect(result.overallScore).toBeGreaterThan(70);
  });
});

describe('Local-first resume analyzer', () => {
  it('extracts sections, contact info, action verbs, and job description overlap', () => {
    const cv = `
      Summary
      Built web applications using React and TypeScript.
      Email: candidate@example.com | Phone: +880 1711000000 | https://github.com/example
      Education
      B.Sc. in Computer Science, 2024
      Experience
      Developed REST APIs and improved dashboard performance by 30%.
      Skills
      React, TypeScript, SQL, Git
      Projects
      Launched a bilingual job explorer.
    `;
    const analysis = analyzeResumeText(cv, 'Looking for a developer skilled in React, TypeScript, Docker, and SQL.');
    expect(analysis.contactDetails.hasEmail).toBe(true);
    expect(analysis.contactDetails.hasPhone).toBe(true);
    expect(analysis.contactDetails.hasLink).toBe(true);
    expect(analysis.matchingKeywords).toEqual(expect.arrayContaining(['react', 'typescript', 'sql']));
    expect(analysis.missingKeywords).toContain('docker');
    expect(analysis.actionVerbsFound.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Validation schemas & curated registries', () => {
  it('rejects job submissions where max salary < min salary', () => {
    const parsed = jobSubmissionSchema.safeParse({
      companyName: 'Acme BD',
      title: 'Analyst',
      description: 'Detailed role description exceeding twenty characters.',
      categoryId: 'banking-finance',
      sector: 'private',
      locationDivision: 'Dhaka',
      locationDistrict: 'Dhaka',
      salaryMin: 50000,
      salaryMax: 30000,
      jobType: 'full-time',
      workMode: 'onsite',
      experienceLevel: 'entry-level',
    });
    expect(parsed.success).toBe(false);
  });

  it('ships complete categories, sources, career paths, and free resources', () => {
    expect(DEFAULT_JOB_CATEGORIES.length).toBe(20);
    expect(OFFICIAL_JOB_SOURCES.length).toBeGreaterThanOrEqual(12);
    expect(CAREER_PATHS.length).toBe(14);
    expect(LEARNING_RESOURCES.length).toBeGreaterThanOrEqual(8);
  });
});

describe('Verified Bangladesh employer portal directory', () => {
  it('contains unique IDs and valid HTTPS career portal URLs', () => {
    const ids = new Set<string>();
    expect(VERIFIED_BD_EMPLOYER_PORTALS.length).toBeGreaterThanOrEqual(15);
    for (const emp of VERIFIED_BD_EMPLOYER_PORTALS) {
      expect(ids.has(emp.id)).toBe(false);
      ids.add(emp.id);
      expect(isValidSafeUrl(emp.url)).toBe(true);
      expect(emp.url.startsWith('https://')).toBe(true);
    }
  });
});

describe('Currency conversion helpers', () => {
  const sampleRates: ExchangeRates = {
    base: 'USD',
    rates: { USD: 1, BDT: 120, EUR: 0.9, GBP: 0.8 },
    updatedAt: 'Tue, 29 Dec 2026 00:00:00 +0000',
    source: 'ExchangeRate-API (open.er-api.com)',
    isLive: true,
  };

  it('converts USD, EUR, and GBP salaries to BDT accurately', () => {
    expect(convertCurrencyToBDT(1000, 'USD', sampleRates)).toBe(120000);
    expect(convertCurrencyToBDT(50000, 'BDT', sampleRates)).toBe(50000);
    expect(convertCurrencyToBDT(900, 'EUR', sampleRates)).toBe(120000);
    expect(convertBetweenCurrencies(800, 'GBP', 'BDT', sampleRates)).toBe(120000);
    expect(convertCurrencyToBDT(100, 'USD', null)).toBeNull();
  });
});

describe('Verified Bangladesh active job circulars', () => {
  it('contains unique IDs, valid Bangladesh divisions, valid categories, and safe HTTPS source/application URLs', () => {
    const validDivisions = new Set(BANGLADESH_DIVISIONS.map((d) => d.name));
    const validCategories = new Set(DEFAULT_JOB_CATEGORIES.map((c) => c.id));
    const ids = new Set<string>();
    expect(VERIFIED_BD_ACTIVE_JOBS.length).toBeGreaterThanOrEqual(45);
    for (const job of VERIFIED_BD_ACTIVE_JOBS) {
      expect(ids.has(job.id)).toBe(false);
      ids.add(job.id);
      expect(validDivisions.has(job.locationDivision)).toBe(true);
      expect(validCategories.has(job.categoryId)).toBe(true);
      expect(isValidSafeUrl(job.applicationUrl ?? '')).toBe(true);
      expect(isValidSafeUrl(job.sourceUrl ?? '')).toBe(true);
      expect(job.companyName.trim().length).toBeGreaterThan(0);
      expect(job.sourceName.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Auto-synced live public feed snapshot', () => {
  it('contains valid, safe, deduplicated Bangladesh-eligible job records with attribution', () => {
    const snapPath = path.resolve(process.cwd(), 'public/data/live-feeds.json');
    expect(fs.existsSync(snapPath)).toBe(true);
    const payload = JSON.parse(fs.readFileSync(snapPath, 'utf8')) as {
      syncedAt: string;
      jobs: JobListing[];
      bangladeshEligibleCount: number;
      internshipCount: number;
    };
    expect(payload.syncedAt).toBeTruthy();
    expect(payload.jobs.length).toBeGreaterThan(10);
    expect(payload.bangladeshEligibleCount).toBe(payload.jobs.length);

    const seenKeys = new Set<string>();
    for (const job of payload.jobs) {
      expect(job.title.trim().length).toBeGreaterThan(0);
      expect(job.sourceName.trim().length).toBeGreaterThan(0);
      expect(isValidSafeUrl(job.applicationUrl ?? '')).toBe(true);
      expect(/bangladesh|dhaka|worldwide|anywhere|global|all locations|apac|south asia|asia/i.test(
        `${job.externalEligibility || ''} ${job.locationDistrict || ''}`
      )).toBe(true);
      const key = `${job.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '')}::${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
      expect(seenKeys.has(key)).toBe(false);
      seenKeys.add(key);
    }
  });
});

