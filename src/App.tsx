import { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './app/AppContext.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { AppLayout } from './components/layout/AppLayout.tsx';
import { HomePage } from './pages/HomePage.tsx';

const JobsExplorerPage = lazy(() =>
  import('./pages/JobsExplorerPage.tsx').then((m) => ({ default: m.JobsExplorerPage }))
);
const JobDetailPage = lazy(() =>
  import('./pages/JobDetailPage.tsx').then((m) => ({ default: m.JobDetailPage }))
);
const GovernmentJobsPage = lazy(() =>
  import('./pages/GovernmentJobsPage.tsx').then((m) => ({ default: m.GovernmentJobsPage }))
);
const CareerPathsPage = lazy(() =>
  import('./pages/CareerPathsPage.tsx').then((m) => ({ default: m.CareerPathsPage }))
);
const ResumeBuilderPage = lazy(() =>
  import('./pages/ResumeBuilderPage.tsx').then((m) => ({ default: m.ResumeBuilderPage }))
);
const ResumeAnalyzerPage = lazy(() =>
  import('./pages/ResumeAnalyzerPage.tsx').then((m) => ({ default: m.ResumeAnalyzerPage }))
);
const ApplicationsPage = lazy(() =>
  import('./pages/ApplicationsPage.tsx').then((m) => ({ default: m.ApplicationsPage }))
);
const InsightsPage = lazy(() =>
  import('./pages/InsightsPage.tsx').then((m) => ({ default: m.InsightsPage }))
);
const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage.tsx').then((m) => ({ default: m.ResourcesPage }))
);
const EmployerCenterPage = lazy(() =>
  import('./pages/EmployerCenterPage.tsx').then((m) => ({ default: m.EmployerCenterPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage.tsx').then((m) => ({ default: m.AdminPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage.tsx').then((m) => ({ default: m.ProfilePage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage }))
);

function PageLoader() {
  return (
    <div className="space-y-4 py-6">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <HashRouter>
          <AppLayout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/jobs" element={<JobsExplorerPage mode="all" />} />
                <Route path="/jobs/:id" element={<JobDetailPage />} />
                <Route path="/internships" element={<JobsExplorerPage mode="internships" />} />
                <Route path="/government" element={<GovernmentJobsPage />} />
                <Route path="/remote" element={<JobsExplorerPage mode="remote" />} />
                <Route path="/careers" element={<CareerPathsPage />} />
                <Route path="/resume" element={<ResumeBuilderPage />} />
                <Route path="/resume-analyzer" element={<ResumeAnalyzerPage />} />
                <Route path="/applications" element={<ApplicationsPage />} />
                <Route path="/insights" element={<InsightsPage />} />
                <Route path="/resources" element={<ResourcesPage />} />
                <Route path="/employer" element={<EmployerCenterPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppLayout>
        </HashRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
