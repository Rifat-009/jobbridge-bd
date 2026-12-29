import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { ADMIN_BOOTSTRAP_EMAIL, auth, googleProvider } from '../services/firebase/config.ts';
import {
  addSavedJob,
  createApplication,
  ensureUserProfile,
  listApprovedJobs,
  listApplications,
  listCategoriesRemote,
  listJobSources,
  listSavedJobs,
  removeSavedJob,
  updateUserProfile,
} from '../repositories/firestoreRepo.ts';
import { fetchPermittedRemoteJobs } from '../services/sources/remoteFeeds.ts';
import { fetchExchangeRates, type ExchangeRates } from '../services/sources/currencyService.ts';
import { DEFAULT_JOB_CATEGORIES, OFFICIAL_JOB_SOURCES } from '../data/job-categories/index.ts';
import { VERIFIED_BD_ACTIVE_JOBS } from '../data/bangladesh-jobs/index.ts';
import type {
  JobApplication,
  JobCategory,
  JobListing,
  JobSource,
  Language,
  SavedJob,
  UserProfile,
} from '../types/index.ts';
import { daysUntilDeadline } from '../utils/format.ts';

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: 'info' | 'warning';
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isOnline: boolean;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: (patch?: Partial<UserProfile>) => Promise<void>;
  localJobs: JobListing[];
  remoteJobs: JobListing[];
  allJobs: JobListing[];
  loadingJobs: boolean;
  refreshingMore: boolean;
  lastBatchAdded: number | null;
  remoteErrors: string[];
  remoteSourcesUsed: string[];
  remoteSourceCounts: Record<string, number>;
  remoteFetchedAt: string;
  remoteSnapshotSyncedAt: string;
  bangladeshEligibleCount: number;
  internshipCount: number;
  autoRefreshEnabled: boolean;
  setAutoRefreshEnabled: (enabled: boolean) => void;
  refreshJobs: (forceRemote?: boolean, fetchMore?: boolean) => Promise<void>;
  exchangeRates: ExchangeRates | null;
  categories: JobCategory[];
  sources: JobSource[];
  savedJobs: SavedJob[];
  toggleSaveJob: (job: JobListing) => Promise<void>;
  isJobSaved: (jobId: string) => boolean;
  applications: JobApplication[];
  trackJobApplication: (job: JobListing) => Promise<void>;
  refreshApplications: () => Promise<void>;
  notifications: AppNotification[];
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getFirebaseAuthErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code ?? '');
  }
  return '';
}

function isStandaloneOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const inIframe = (() => {
    try {
      return window.top !== window.self;
    } catch {
      return true;
    }
  })();
  return !inIframe && !host.endsWith('.run.app');
}

function describeAuthError(code: string): { message: string; type: 'error' | 'info' } {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { message: 'Sign-in window closed.', type: 'info' };
    case 'auth/unauthorized-domain':
      return {
        message: `Google sign-in is blocked for "${window.location.hostname}". Add this domain in Firebase Console → Authentication → Settings → Authorized domains.`,
        type: 'error',
      };
    case 'auth/operation-not-allowed':
      return {
        message: 'Google sign-in is not enabled in Firebase Authentication yet.',
        type: 'error',
      };
    case 'auth/popup-blocked':
    case 'auth/operation-not-supported-in-this-environment':
      return {
        message: 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.',
        type: 'error',
      };
    case 'auth/network-request-failed':
      return {
        message: 'Network error while signing in. Please check your connection and try again.',
        type: 'error',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        message: 'An account already exists with this email using a different sign-in method.',
        type: 'error',
      };
    case 'auth/user-disabled':
      return {
        message: 'This Google account has been disabled.',
        type: 'error',
      };
    default:
      return {
        message: code
          ? `Unable to sign in (${code}). Please try again.`
          : 'Unable to sign in. Please try again.',
        type: 'error',
      };
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('jobbridge_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('jobbridge_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore
    }
    return 'light';
  });

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [localJobs, setLocalJobs] = useState<JobListing[]>(VERIFIED_BD_ACTIVE_JOBS);
  const [remoteJobs, setRemoteJobs] = useState<JobListing[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [refreshingMore, setRefreshingMore] = useState(false);
  const [lastBatchAdded, setLastBatchAdded] = useState<number | null>(null);
  const [remoteErrors, setRemoteErrors] = useState<string[]>([]);
  const [remoteSourcesUsed, setRemoteSourcesUsed] = useState<string[]>([]);
  const [remoteSourceCounts, setRemoteSourceCounts] = useState<Record<string, number>>({});
  const [remoteFetchedAt, setRemoteFetchedAt] = useState('');
  const [remoteSnapshotSyncedAt, setRemoteSnapshotSyncedAt] = useState('');
  const [bangladeshEligibleCount, setBangladeshEligibleCount] = useState(0);
  const [internshipCount, setInternshipCount] = useState(0);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates | null>(null);
  const [autoRefreshEnabled, setAutoRefreshState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('jobbridge_auto_refresh');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  const setAutoRefreshEnabled = useCallback((enabled: boolean) => {
    setAutoRefreshState(enabled);
    try {
      localStorage.setItem('jobbridge_auto_refresh', enabled ? 'true' : 'false');
    } catch {
      // Ignore
    }
  }, []);

  const [categories, setCategories] = useState<JobCategory[]>(DEFAULT_JOB_CATEGORIES);
  const [sources, setSources] = useState<JobSource[]>(OFFICIAL_JOB_SOURCES);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const signingInRef = useRef(false);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    const duration = type === 'error' ? 7000 : 3600;
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
      toastTimerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('jobbridge_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      try {
        localStorage.setItem('jobbridge_lang', lang);
      } catch {
        // Ignore
      }
      if (user) {
        void updateUserProfile(user.uid, { preferredLanguage: lang }).catch(() => undefined);
      }
    },
    [user]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.email) {
        try {
          const loaded = await ensureUserProfile(
            nextUser.uid,
            nextUser.email,
            nextUser.displayName,
            nextUser.emailVerified
          );
          setProfile(loaded);
          if (loaded.preferredLanguage === 'bn' || loaded.preferredLanguage === 'en') {
            setLanguageState(loaded.preferredLanguage);
          }
          const [saved, apps] = await Promise.all([
            listSavedJobs(nextUser.uid).catch(() => []),
            listApplications(nextUser.uid).catch(() => []),
          ]);
          setSavedJobs(saved);
          setApplications(apps);
        } catch {
          showToast('Could not load your account profile.', 'error');
        }
      } else {
        setProfile(null);
        setSavedJobs([]);
        setApplications([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [showToast]);

  // Complete standalone browser redirect sign-in if returning from Google OAuth
  useEffect(() => {
    let active = true;
    void getRedirectResult(auth)
      .then((result) => {
        if (active && result?.user) {
          showToast('Signed in successfully.', 'success');
        }
      })
      .catch((err) => {
        if (!active) return;
        const code = getFirebaseAuthErrorCode(err);
        if (!code || code === 'auth/no-auth-event') return;
        console.error('Google redirect sign-in error:', code, err);
        const feedback = describeAuthError(code);
        showToast(feedback.message, feedback.type);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const refreshJobs = useCallback(async (forceRemote = false, fetchMore = false) => {
    if (fetchMore) setRefreshingMore(true);
    else setLoadingJobs(true);
    try {
      const [approved, remoteRes, remoteCats, remoteSrcs, fx] = await Promise.all([
        listApprovedJobs(60).catch(() => [] as JobListing[]),
        fetchPermittedRemoteJobs(forceRemote, fetchMore),
        listCategoriesRemote(),
        listJobSources(),
        fetchExchangeRates(forceRemote),
      ]);
      const mergedLocal = new Map<string, JobListing>();
      for (const j of approved) mergedLocal.set(j.id, j);
      for (const j of VERIFIED_BD_ACTIVE_JOBS) {
        if (!mergedLocal.has(j.id)) mergedLocal.set(j.id, j);
      }
      setLocalJobs(Array.from(mergedLocal.values()));
      setRemoteJobs(remoteRes.jobs);
      setRemoteErrors(remoteRes.errors);
      setRemoteSourcesUsed(remoteRes.sourcesUsed);
      setRemoteSourceCounts(remoteRes.sourceCounts);
      setRemoteFetchedAt(remoteRes.fetchedAt);
      setRemoteSnapshotSyncedAt(remoteRes.snapshotSyncedAt ?? '');
      setBangladeshEligibleCount(remoteRes.bangladeshEligibleCount);
      setInternshipCount(remoteRes.internshipCount);
      if (fx) setExchangeRates(fx);
      if (remoteCats.length > 0) setCategories(remoteCats);
      if (remoteSrcs.length > 0) {
        const merged = new Map<string, JobSource>();
        for (const s of OFFICIAL_JOB_SOURCES) merged.set(s.id, s);
        for (const s of remoteSrcs) merged.set(s.id, s);
        setSources(Array.from(merged.values()));
      }
      if (fetchMore) {
        setLastBatchAdded(remoteRes.addedCount);
        if (remoteRes.addedCount > 0) {
          showToast(
            `Added ${remoteRes.addedCount} new live Bangladesh-eligible job${remoteRes.addedCount === 1 ? '' : 's'} (batch #${remoteRes.batchNumber}).`,
            'success'
          );
        } else {
          showToast(
            `Batch #${remoteRes.batchNumber} checked — all items already loaded. Click again to scan the next API batch.`,
            'info'
          );
        }
      }
    } finally {
      setLoadingJobs(false);
      setRefreshingMore(false);
    }
  }, [showToast]);

  useEffect(() => {
    void refreshJobs(false);
  }, [refreshJobs]);

  // Automatic background refresh every 15 minutes when online & tab visible
  useEffect(() => {
    if (!autoRefreshEnabled || !isOnline) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshJobs(true);
      }
    }, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [autoRefreshEnabled, isOnline, refreshJobs]);

  const refreshProfile = useCallback(
    async (patch?: Partial<UserProfile>) => {
      if (!user || !user.email) return;
      if (patch) {
        await updateUserProfile(user.uid, patch);
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      } else {
        const loaded = await ensureUserProfile(
          user.uid,
          user.email,
          user.displayName,
          user.emailVerified
        );
        setProfile(loaded);
      }
    },
    [user]
  );

  const refreshApplications = useCallback(async () => {
    if (!user) return;
    const apps = await listApplications(user.uid).catch(() => []);
    setApplications(apps);
  }, [user]);

  const signIn = useCallback(async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.', 'success');
    } catch (err) {
      const code = getFirebaseAuthErrorCode(err);
      if (
        (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') &&
        isStandaloneOrigin()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectCode = getFirebaseAuthErrorCode(redirectErr);
          console.error('Google redirect sign-in fallback error:', redirectCode, redirectErr);
          const feedback = describeAuthError(redirectCode);
          showToast(feedback.message, feedback.type);
          return;
        }
      }
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        console.error('Google sign-in error:', code || err);
      }
      const feedback = describeAuthError(code);
      showToast(feedback.message, feedback.type);
    } finally {
      signingInRef.current = false;
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.', 'info');
  }, [showToast]);

  const isJobSaved = useCallback(
    (jobId: string) => savedJobs.some((s) => s.jobId === jobId),
    [savedJobs]
  );

  const toggleSaveJob = useCallback(
    async (job: JobListing) => {
      if (!user) {
        showToast('Please sign in to save jobs.', 'info');
        return;
      }
      const existing = savedJobs.find((s) => s.jobId === job.id);
      try {
        if (existing) {
          await removeSavedJob(existing.id);
          setSavedJobs((prev) => prev.filter((s) => s.id !== existing.id));
          showToast('Removed from saved jobs.', 'info');
        } else {
          const newId = await addSavedJob({
            userId: user.uid,
            jobId: job.id,
            jobTitle: job.title.slice(0, 200),
            companyName: job.companyName.slice(0, 160),
            location: `${job.locationDistrict}, ${job.locationDivision}`.slice(0, 120),
            sourceName: job.sourceName.slice(0, 120),
            applicationUrl: job.applicationUrl ?? '',
            deadline: job.deadline ?? '',
          });
          setSavedJobs((prev) => [
            {
              id: newId,
              userId: user.uid,
              jobId: job.id,
              jobTitle: job.title,
              companyName: job.companyName,
              location: `${job.locationDistrict}, ${job.locationDivision}`,
              sourceName: job.sourceName,
              applicationUrl: job.applicationUrl,
              deadline: job.deadline,
            },
            ...prev,
          ]);
          showToast('Job saved to your dashboard.', 'success');
        }
      } catch {
        showToast('Could not update saved jobs.', 'error');
      }
    },
    [user, savedJobs, showToast]
  );

  const trackJobApplication = useCallback(
    async (job: JobListing) => {
      if (!user) {
        showToast('Please sign in to track applications.', 'info');
        return;
      }
      if (applications.some((a) => a.jobId === job.id)) {
        showToast('Already in your application tracker.', 'info');
        return;
      }
      try {
        const id = await createApplication({
          userId: user.uid,
          jobId: job.id,
          jobTitle: job.title.slice(0, 200),
          companyName: job.companyName.slice(0, 160),
          status: 'interested',
          appliedAt: '',
          interviewAt: '',
          followUpAt: '',
          applicationUrl: job.applicationUrl ?? '',
          sourceName: job.sourceName.slice(0, 120),
          location: `${job.locationDistrict}, ${job.locationDivision}`.slice(0, 120),
          privateNotes: '',
        });
        setApplications((prev) => [
          {
            id,
            userId: user.uid,
            jobId: job.id,
            jobTitle: job.title,
            companyName: job.companyName,
            status: 'interested',
            applicationUrl: job.applicationUrl,
            sourceName: job.sourceName,
            location: `${job.locationDistrict}, ${job.locationDivision}`,
            privateNotes: '',
          },
          ...prev,
        ]);
        showToast('Added to Application Tracker.', 'success');
      } catch {
        showToast('Could not add application.', 'error');
      }
    },
    [user, applications, showToast]
  );

  const isAdmin = useMemo(() => {
    if (!user) return false;
    return (
      (user.emailVerified && user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) ||
      profile?.role === 'admin'
    );
  }, [user, profile]);

  const allJobs = useMemo(() => [...localJobs, ...remoteJobs], [localJobs, remoteJobs]);

  const notifications = useMemo<AppNotification[]>(() => {
    const items: AppNotification[] = [];
    for (const s of savedJobs) {
      const days = daysUntilDeadline(s.deadline);
      if (days !== null && days >= 0 && days <= 7) {
        items.push({
          id: `dl_${s.id}`,
          title: `Deadline in ${days === 0 ? 'today' : `${days}d`}: ${s.jobTitle}`,
          detail: s.companyName || s.sourceName || 'Saved opportunity',
          href: `/jobs/${s.jobId}`,
          severity: days <= 2 ? 'warning' : 'info',
        });
      }
    }
    for (const a of applications) {
      if (a.interviewAt) {
        const days = daysUntilDeadline(a.interviewAt);
        if (days !== null && days >= 0 && days <= 10) {
          items.push({
            id: `int_${a.id}`,
            title: `Upcoming interview: ${a.jobTitle}`,
            detail: `${a.companyName || ''} · ${a.interviewAt}`,
            href: '/applications',
            severity: 'warning',
          });
        }
      }
      if (a.followUpAt) {
        const days = daysUntilDeadline(a.followUpAt);
        if (days !== null && days >= 0 && days <= 5) {
          items.push({
            id: `fu_${a.id}`,
            title: `Follow-up reminder: ${a.jobTitle}`,
            detail: `Scheduled for ${a.followUpAt}`,
            href: '/applications',
            severity: 'info',
          });
        }
      }
    }
    return items.slice(0, 8);
  }, [savedJobs, applications]);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        language,
        setLanguage,
        theme,
        toggleTheme,
        isOnline,
        signIn,
        signOutUser,
        refreshProfile,
        localJobs,
        remoteJobs,
        allJobs,
        loadingJobs,
        refreshingMore,
        lastBatchAdded,
        remoteErrors,
        remoteSourcesUsed,
        remoteSourceCounts,
        remoteFetchedAt,
        remoteSnapshotSyncedAt,
        bangladeshEligibleCount,
        internshipCount,
        autoRefreshEnabled,
        setAutoRefreshEnabled,
        refreshJobs,
        exchangeRates,
        categories,
        sources,
        savedJobs,
        toggleSaveJob,
        isJobSaved,
        applications,
        trackJobApplication,
        refreshApplications,
        notifications,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
