import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../services/firebase/config.ts';
import type {
  Company,
  JobApplication,
  JobCategory,
  JobListing,
  JobSource,
  LearningProgress,
  ListingReport,
  ModerationLog,
  ResumeRecord,
  SavedJob,
  UserProfile,
} from '../types/index.ts';
import { makeSafeDocId } from '../utils/format.ts';

// ---- Profiles ----
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string | null,
  emailVerified: boolean
): Promise<UserProfile> {
  const existing = await getUserProfile(uid);
  if (existing) return existing;
  const isBootstrappedAdmin = emailVerified && email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
  const profile: UserProfile = {
    uid,
    email,
    fullName: (displayName || email.split('@')[0] || 'JobBridge User').slice(0, 120),
    role: isBootstrappedAdmin ? 'admin' : 'candidate',
    preferredLanguage: 'en',
    division: 'Dhaka',
    district: 'Dhaka',
    educationLevel: "Bachelor's",
    experienceYears: 0,
    preferredJobTypes: ['full-time', 'internship'],
    preferredWorkModes: ['onsite', 'hybrid', 'remote'],
    expectedSalaryMin: 0,
    skills: [],
    savedResourceIds: [],
    completedResourceIds: [],
  };
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'fullName'
      | 'preferredLanguage'
      | 'division'
      | 'district'
      | 'educationLevel'
      | 'experienceYears'
      | 'preferredJobTypes'
      | 'preferredWorkModes'
      | 'expectedSalaryMin'
      | 'skills'
      | 'savedResourceIds'
      | 'completedResourceIds'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Jobs ----
export async function listApprovedJobs(maxCount = 50): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobListing, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listJobsByOwner(ownerId: string, maxCount = 50): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobListing, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllJobsForAdmin(maxCount = 100): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobListing, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getJobById(jobId: string): Promise<JobListing | null> {
  const path = `jobs/${jobId}`;
  try {
    const snap = await getDoc(doc(db, 'jobs', jobId));
    return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<JobListing, 'id'>) } : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function submitJobListing(
  data: Omit<JobListing, 'id' | 'status' | 'verificationStatus' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeDocId('job');
  const path = `jobs/${id}`;
  const cleanPayload: Record<string, unknown> = {
    ...data,
    status: 'pending',
    verificationStatus: 'unverified',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'jobs', id), cleanPayload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateEmployerJob(
  jobId: string,
  patch: Partial<Omit<JobListing, 'id' | 'ownerId' | 'createdAt'>>
): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      ...patch,
      status: 'pending',
      verificationStatus: 'unverified',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function moderateJob(
  jobId: string,
  status: JobListing['status'],
  verificationStatus: JobListing['verificationStatus'],
  moderationReason: string,
  adminId: string,
  adminEmail: string
): Promise<void> {
  const jobPath = `jobs/${jobId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      status,
      verificationStatus,
      moderationReason: moderationReason.slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (status === 'approved') {
      updatePayload.publishedAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'jobs', jobId), updatePayload);
    const logId = makeSafeDocId('mod');
    await setDoc(doc(db, 'moderation_logs', logId), {
      adminId,
      adminEmail,
      jobId,
      action: `${status}:${verificationStatus}`,
      reason: moderationReason.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, jobPath);
  }
}

export async function deleteJobListing(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'jobs', jobId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Companies ----
export async function listMyCompanies(ownerId: string): Promise<Company[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Company, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listAllCompaniesAdmin(): Promise<Company[]> {
  const path = 'companies';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Company, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCompanyProfile(company: Omit<Company, 'createdAt' | 'updatedAt'>): Promise<string> {
  const id = company.id || makeSafeDocId('cmp');
  const path = `companies/${id}`;
  try {
    if (company.id) {
      const { id: _ignore, verificationStatus: _vs, ownerId: _ow, ...rest } = company;
      await updateDoc(doc(db, 'companies', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _ignore, ...rest } = company;
      await setDoc(doc(db, 'companies', id), {
        ...rest,
        verificationStatus: 'unverified',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateCompanyVerification(
  companyId: string,
  verificationStatus: Company['verificationStatus']
): Promise<void> {
  const path = `companies/${companyId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Saved Jobs ----
export async function listSavedJobs(userId: string): Promise<SavedJob[]> {
  const path = 'saved_jobs';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedJob, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addSavedJob(item: Omit<SavedJob, 'id' | 'createdAt'>): Promise<string> {
  const id = makeSafeDocId('save');
  const path = `saved_jobs/${id}`;
  try {
    await setDoc(doc(db, 'saved_jobs', id), {
      ...item,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeSavedJob(savedId: string): Promise<void> {
  const path = `saved_jobs/${savedId}`;
  try {
    await deleteDoc(doc(db, 'saved_jobs', savedId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Applications ----
export async function listApplications(userId: string): Promise<JobApplication[]> {
  const path = 'applications';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobApplication, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createApplication(
  item: Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeDocId('app');
  const path = `applications/${id}`;
  try {
    await setDoc(doc(db, 'applications', id), {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateApplication(
  appId: string,
  patch: Partial<Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `applications/${appId}`;
  try {
    await updateDoc(doc(db, 'applications', appId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteApplication(appId: string): Promise<void> {
  const path = `applications/${appId}`;
  try {
    await deleteDoc(doc(db, 'applications', appId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Resumes ----
export async function listResumes(userId: string): Promise<ResumeRecord[]> {
  const path = 'resumes';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResumeRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveResume(
  resume: Omit<ResumeRecord, 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = resume.id || makeSafeDocId('cv');
  const path = `resumes/${id}`;
  try {
    if (resume.id) {
      await updateDoc(doc(db, 'resumes', id), {
        title: resume.title.slice(0, 140),
        template: resume.template,
        structuredData: resume.structuredData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'resumes', id), {
        userId: resume.userId,
        title: resume.title.slice(0, 140),
        template: resume.template,
        structuredData: resume.structuredData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteResume(resumeId: string): Promise<void> {
  const path = `resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'resumes', resumeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- Reports ----
export async function createReport(
  item: Omit<ListingReport, 'id' | 'status' | 'resolutionNote' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeDocId('rep');
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      ...item,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listReportsAdmin(): Promise<ListingReport[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ListingReport, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function resolveReportAdmin(
  reportId: string,
  status: ListingReport['status'],
  resolutionNote: string
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      resolutionNote: resolutionNote.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Moderation Logs ----
export async function listModerationLogsAdmin(): Promise<ModerationLog[]> {
  const path = 'moderation_logs';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModerationLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ---- Official Job Sources ----
export async function listJobSources(): Promise<JobSource[]> {
  const path = 'job_sources';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobSource, 'id'>) }));
  } catch {
    return [];
  }
}

export async function saveJobSourceAdmin(source: Omit<JobSource, 'updatedAt'>): Promise<void> {
  const id = source.id || makeSafeDocId('src');
  const path = `job_sources/${id}`;
  try {
    await setDoc(doc(db, 'job_sources', id), {
      sourceName: source.sourceName,
      sourceUrl: source.sourceUrl,
      sourceType: source.sourceType,
      attributionText: source.attributionText,
      termsNotes: source.termsNotes ?? '',
      lastCheckedAt: source.lastCheckedAt ?? new Date().toISOString().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Categories ----
export async function listCategoriesRemote(): Promise<JobCategory[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobCategory, 'id'>) }));
  } catch {
    return [];
  }
}

export async function saveCategoryAdmin(cat: JobCategory): Promise<void> {
  const id = cat.id || makeSafeDocId('cat');
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      slug: cat.slug,
      nameEn: cat.nameEn,
      nameBn: cat.nameBn,
      keywords: cat.keywords.slice(0, 25),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Learning Progress ----
export async function listLearningProgress(userId: string): Promise<LearningProgress[]> {
  const path = 'learning_progress';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LearningProgress, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertLearningProgress(
  item: Omit<LearningProgress, 'id' | 'updatedAt'>
): Promise<void> {
  const id = `${item.userId}_${item.itemType}_${item.itemId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `learning_progress/${id}`;
  try {
    await setDoc(doc(db, 'learning_progress', id), {
      ...item,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
