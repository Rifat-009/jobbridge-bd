export type UserRole = 'candidate' | 'employer' | 'admin';
export type Language = 'en' | 'bn';
export type Sector = 'private' | 'government' | 'ngo';
export type JobType =
  | 'full-time'
  | 'part-time'
  | 'internship'
  | 'contract'
  | 'temporary'
  | 'freelance'
  | 'graduate-trainee';
export type WorkMode = 'onsite' | 'hybrid' | 'remote';
export type ExperienceLevel =
  | 'no-experience'
  | 'internship'
  | 'entry-level'
  | '1-2-years'
  | '3-5-years'
  | '5-8-years'
  | 'senior'
  | 'executive';
export type SalaryPeriod = 'monthly' | 'yearly' | 'project' | 'hourly';
export type PaidStatus = 'paid' | 'unpaid' | 'undisclosed';
export type JobStatus = 'pending' | 'approved' | 'rejected' | 'expired';
export type VerificationStatus =
  | 'unverified'
  | 'source-confirmed'
  | 'employer-reviewed'
  | 'reported'
  | 'rejected';
export type ApplicationStatus =
  | 'interested'
  | 'preparing'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';
export type ReportReason =
  | 'fake-employer'
  | 'suspicious-fee'
  | 'false-salary'
  | 'expired'
  | 'misleading'
  | 'suspicious-link'
  | 'duplicate'
  | 'other';
export type ReportStatus = 'open' | 'reviewed' | 'resolved' | 'dismissed';
export type ResumeTemplate =
  | 'modern'
  | 'minimal'
  | 'classic'
  | 'fresh-graduate'
  | 'technical';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  preferredLanguage: Language;
  division?: string;
  district?: string;
  educationLevel?: string;
  experienceYears?: number;
  preferredJobTypes?: string[];
  preferredWorkModes?: string[];
  expectedSalaryMin?: number;
  skills?: string[];
  savedResourceIds?: string[];
  completedResourceIds?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Company {
  id?: string;
  ownerId: string;
  companyName: string;
  website?: string;
  industry: string;
  description?: string;
  businessEmail: string;
  contactPhone?: string;
  division: string;
  district: string;
  verificationInfo?: string;
  verificationStatus: 'unverified' | 'employer-reviewed' | 'source-confirmed' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobListing {
  id: string;
  companyId?: string;
  ownerId: string;
  companyName: string;
  companyWebsite?: string;
  title: string;
  slug: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  benefits?: string;
  categoryId: string;
  sector: Sector;
  locationDivision: string;
  locationDistrict: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: SalaryPeriod;
  isPaid?: PaidStatus;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  educationLevel?: string;
  skills?: string[];
  applicationUrl?: string;
  applicationMethod?: string;
  sourceName: string;
  sourceUrl?: string;
  deadline?: string;
  status: JobStatus;
  verificationStatus: VerificationStatus;
  moderationReason?: string;
  duplicateKey?: string;
  publishedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  /** True only for live items fetched from permitted external public APIs */
  isExternal?: boolean;
  externalEligibility?: string;
  externalTimezone?: string;
  publishedDateLabel?: string;
  salaryDisplayText?: string;
  workTiming?: string;
  vacancies?: string;
  ageLimit?: string;
  additionalLocation?: string;
}

export interface JobSource {
  id: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: 'official-portal' | 'api-feed' | 'employer-submission' | 'curated-link';
  attributionText: string;
  termsNotes?: string;
  lastCheckedAt?: string;
  updatedAt?: unknown;
}

export interface JobCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  keywords: string[];
}

export interface SavedJob {
  id: string;
  userId: string;
  jobId: string;
  jobTitle: string;
  companyName?: string;
  location?: string;
  sourceName?: string;
  applicationUrl?: string;
  deadline?: string;
  createdAt?: unknown;
}

export interface JobApplication {
  id: string;
  userId: string;
  jobId?: string;
  jobTitle: string;
  companyName?: string;
  status: ApplicationStatus;
  appliedAt?: string;
  interviewAt?: string;
  followUpAt?: string;
  applicationUrl?: string;
  sourceName?: string;
  location?: string;
  privateNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResumeSectionItem {
  id: string;
  heading: string;
  subheading?: string;
  period?: string;
  location?: string;
  details?: string;
}

export interface ResumeData {
  personal: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    github: string;
  };
  summary: string;
  education: ResumeSectionItem[];
  experience: ResumeSectionItem[];
  internships: ResumeSectionItem[];
  projects: ResumeSectionItem[];
  skills: string[];
  certifications: ResumeSectionItem[];
  languages: string[];
  achievements: string[];
  references: ResumeSectionItem[];
  sectionOrder: string[];
}

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  template: ResumeTemplate;
  structuredData: ResumeData;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListingReport {
  id: string;
  reporterId: string;
  jobId: string;
  jobTitle?: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ModerationLog {
  id: string;
  adminId: string;
  adminEmail: string;
  jobId: string;
  action: string;
  reason?: string;
  createdAt?: unknown;
}

export interface CareerPath {
  id: string;
  title: string;
  titleBn: string;
  category: string;
  overview: string;
  beginnerSkills: string[];
  intermediateSkills: string[];
  advancedSkills: string[];
  suggestedProjects: string[];
  portfolioTips: string[];
  resourceIds: string[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  url: string;
  topic: string;
  skills: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  costNote: string;
  description: string;
}

export interface LearningProgress {
  id: string;
  userId: string;
  itemId: string;
  itemType: 'resource' | 'roadmap';
  saved?: boolean;
  completed?: boolean;
  completedSkills?: string[];
  note?: string;
  updatedAt?: unknown;
}
