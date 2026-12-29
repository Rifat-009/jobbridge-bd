import type { JobListing, UserProfile } from '../../types/index.ts';

export interface MatchWeights {
  skills: number;
  education: number;
  experience: number;
  location: number;
  preference: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  skills: 40,
  education: 20,
  experience: 20,
  location: 10,
  preference: 10,
};

export interface MatchBreakdown {
  overallScore: number;
  skillsScore: number;
  educationScore: number;
  experienceScore: number;
  locationScore: number;
  preferenceScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  explanation: string[];
}

const EDUCATION_RANK: Record<string, number> = {
  Other: 0,
  SSC: 1,
  HSC: 2,
  Diploma: 3,
  "Bachelor's": 4,
  Honours: 4,
  "Master's": 5,
  MPhil: 6,
  PhD: 7,
};

const EXPERIENCE_MIN_YEARS: Record<string, number> = {
  'no-experience': 0,
  internship: 0,
  'entry-level': 0,
  '1-2-years': 1,
  '3-5-years': 3,
  '5-8-years': 5,
  senior: 6,
  executive: 10,
};

/**
 * Explainable, non-discriminatory job compatibility calculation.
 * Never uses protected personal attributes (gender, religion, ethnicity, age).
 */
export function calculateJobMatch(
  job: JobListing,
  profile: Partial<UserProfile>,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): MatchBreakdown {
  const totalWeight =
    weights.skills + weights.education + weights.experience + weights.location + weights.preference || 100;

  const candidateSkills = (profile.skills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const jobSkills = (job.skills ?? []).map((s) => s.trim()).filter(Boolean);

  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  if (jobSkills.length === 0) {
    // Neutral match when employer omitted skills list
  } else {
    for (const js of jobSkills) {
      const lower = js.toLowerCase();
      if (candidateSkills.some((cs) => cs === lower || cs.includes(lower) || lower.includes(cs))) {
        matchingSkills.push(js);
      } else {
        missingSkills.push(js);
      }
    }
  }

  const skillsScore =
    jobSkills.length === 0
      ? candidateSkills.length > 0
        ? 70
        : 50
      : Math.round((matchingSkills.length / jobSkills.length) * 100);

  // Education dimension
  const candEduRank = EDUCATION_RANK[profile.educationLevel ?? ''] ?? -1;
  const reqEduRank = EDUCATION_RANK[job.educationLevel ?? ''] ?? -1;
  let educationScore = 75;
  if (reqEduRank >= 0 && candEduRank >= 0) {
    educationScore = candEduRank >= reqEduRank ? 100 : Math.max(30, 100 - (reqEduRank - candEduRank) * 25);
  } else if (reqEduRank < 0) {
    educationScore = 85;
  } else {
    educationScore = 50;
  }

  // Experience dimension
  const candExp = typeof profile.experienceYears === 'number' ? profile.experienceYears : 0;
  const reqExp = EXPERIENCE_MIN_YEARS[job.experienceLevel] ?? 0;
  let experienceScore = 100;
  if (candExp < reqExp) {
    experienceScore = Math.max(25, Math.round((candExp / reqExp) * 85));
  }

  // Location dimension
  let locationScore = 60;
  if (job.workMode === 'remote') {
    locationScore = 100;
  } else if (profile.district && job.locationDistrict.toLowerCase() === profile.district.toLowerCase()) {
    locationScore = 100;
  } else if (profile.division && job.locationDivision.toLowerCase() === profile.division.toLowerCase()) {
    locationScore = 80;
  } else if (!profile.division && !profile.district) {
    locationScore = 60;
  } else {
    locationScore = 35;
  }

  // Job preference dimension
  const prefTypes = profile.preferredJobTypes ?? [];
  const prefModes = profile.preferredWorkModes ?? [];
  let preferenceScore = 70;
  let checks = 0;
  let hits = 0;
  if (prefTypes.length > 0) {
    checks += 1;
    if (prefTypes.includes(job.jobType)) hits += 1;
  }
  if (prefModes.length > 0) {
    checks += 1;
    if (prefModes.includes(job.workMode)) hits += 1;
  }
  if (profile.expectedSalaryMin && job.salaryMax && job.salaryMax > 0) {
    checks += 1;
    if (job.salaryMax >= profile.expectedSalaryMin) hits += 1;
  }
  if (checks > 0) preferenceScore = Math.round((hits / checks) * 100);

  const overallScore = Math.round(
    (skillsScore * weights.skills +
      educationScore * weights.education +
      experienceScore * weights.experience +
      locationScore * weights.location +
      preferenceScore * weights.preference) /
      totalWeight
  );

  const explanation: string[] = [];
  if (jobSkills.length === 0) {
    explanation.push('Employer did not specify structured skill tags; skill score is neutral.');
  } else {
    explanation.push(`Matched ${matchingSkills.length} of ${jobSkills.length} listed skills.`);
  }
  if (job.workMode === 'remote') {
    explanation.push('Remote listing scores 100% on location (verify country eligibility on the source page).');
  } else if (profile.district) {
    explanation.push(`Location compared against your preferred district (${profile.district}).`);
  }
  if (candExp >= reqExp) {
    explanation.push(`Your experience (${candExp} yrs) meets the minimum band (${reqExp}+ yrs).`);
  } else {
    explanation.push(`Role prefers ${reqExp}+ yrs experience vs. ${candExp} yrs on your profile.`);
  }
  explanation.push('Score is an informational guide only and never excludes you from applying.');

  return {
    overallScore,
    skillsScore,
    educationScore,
    experienceScore,
    locationScore,
    preferenceScore,
    matchingSkills,
    missingSkills,
    explanation,
  };
}
