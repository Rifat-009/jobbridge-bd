import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  Compass,
  FileSearch,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Info,
  Landmark,
  LineChart,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User,
  WifiOff,
  X,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../../app/AppContext.tsx';
import { t } from '../../i18n/translations.ts';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    user,
    isAdmin,
    language,
    setLanguage,
    theme,
    toggleTheme,
    isOnline,
    signIn,
    signOutUser,
    notifications,
    toast,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const workspaceLinks = [
    { to: '/', label: t(language, 'nav_home'), icon: Home },
    { to: '/jobs', label: t(language, 'nav_jobs'), icon: Briefcase },
    { to: '/internships', label: t(language, 'nav_internships'), icon: GraduationCap },
    { to: '/government', label: t(language, 'nav_government'), icon: Landmark },
    { to: '/remote', label: t(language, 'nav_remote'), icon: Globe },
    { to: '/careers', label: t(language, 'nav_careers'), icon: Compass },
    { to: '/resume', label: t(language, 'nav_resume'), icon: FileText },
    { to: '/resume-analyzer', label: t(language, 'nav_analyzer'), icon: FileSearch },
    { to: '/applications', label: t(language, 'nav_applications'), icon: ClipboardList },
    { to: '/insights', label: t(language, 'nav_insights'), icon: LineChart },
    { to: '/resources', label: t(language, 'nav_resources'), icon: BookOpen },
    { to: '/employer', label: t(language, 'nav_employer'), icon: Building2 },
    ...(isAdmin ? [{ to: '/admin', label: t(language, 'nav_admin'), icon: ShieldCheck }] : []),
    { to: '/profile', label: t(language, 'nav_profile'), icon: User },
    { to: '/about', label: t(language, 'nav_about'), icon: Info },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm md:px-6 dark:border-slate-800 dark:bg-slate-950/95">
        {/* Zone 1: Single wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            JobBridge BD
          </Link>
        </div>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {[
            { to: '/jobs', label: t(language, 'nav_jobs') },
            { to: '/internships', label: t(language, 'nav_internships') },
            { to: '/government', label: t(language, 'nav_government') },
            { to: '/remote', label: t(language, 'nav_remote') },
            { to: '/insights', label: t(language, 'nav_insights') },
          ].map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                  isActive
                    ? 'border-teal-700 text-teal-700 dark:border-teal-400 dark:text-teal-400'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <Link
              to="/profile"
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              {user.displayName ? user.displayName.split(' ')[0] : 'Account'}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'nav_sign_in')}
            </button>
          )}
        </div>
      </header>

      {!isOnline && (
        <div className="no-print flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/60 dark:text-amber-200">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{t(language, 'offline_notice')}</span>
        </div>
      )}

      <div className="flex w-full">
        {/* Desktop Workspace Sidebar */}
        <aside className="no-print hidden lg:flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white min-h-[calc(100vh-4rem)] sticky top-16 self-start max-h-[calc(100vh-4rem)] overflow-y-auto p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <nav className="space-y-1">
            {workspaceLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Preferences inside sidebar — keeps top header minimal */}
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    language === 'en'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    language === 'bn'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <div className="flex items-center gap-1">
                {user && (
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label="Reminders"
                    className="relative rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <Bell className="h-4 w-4" />
                    {notifications.length > 0 && (
                      <span className="ml-0.5 font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-400">
                        {notifications.length}
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {notifOpen && user && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs space-y-2 dark:border-slate-700 dark:bg-slate-950">
                <p className="font-semibold text-slate-700 dark:text-slate-200">Reminders</p>
                {notifications.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400">No upcoming deadlines or interviews.</p>
                ) : (
                  notifications.map((n) => (
                    <Link
                      key={n.id}
                      to={n.href}
                      onClick={() => setNotifOpen(false)}
                      className="block rounded p-1.5 hover:bg-white dark:hover:bg-slate-900"
                    >
                      <p className="font-medium text-slate-800 dark:text-slate-200">{n.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{n.detail}</p>
                    </Link>
                  ))
                )}
              </div>
            )}

            {user && (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t(language, 'nav_sign_out')}
              </button>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-slate-950/50" onClick={closeSidebar} />
            <div className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 dark:bg-slate-900 overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  JobBridge BD
                </span>
                <button
                  type="button"
                  onClick={closeSidebar}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-3 space-y-1 flex-1">
                {workspaceLinks.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      language === 'en' ? 'bg-white text-slate-900 dark:bg-slate-950 dark:text-white' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('bn')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      language === 'bn' ? 'bg-white text-slate-900 dark:bg-slate-950 dark:text-white' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {theme === 'dark' ? 'Light' : 'Dark'}
                </button>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    void signOutUser();
                    closeSidebar();
                  }}
                  className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  {t(language, 'nav_sign_out')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className={`flex-1 ${isHome ? '' : 'mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8'}`}>
            {children}
          </main>

          <footer className="no-print mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
            <div className="mx-auto max-w-6xl px-4 py-12 md:px-8">
              <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
                {/* Brand Column */}
                <div className="lg:col-span-4 space-y-4">
                  <Link
                    to="/"
                    className="font-display inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">
                      JB
                    </span>
                    JobBridge BD
                  </Link>
                  <p className="max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {language === 'bn'
                      ? 'বাংলাদেশের চাকরিপ্রার্থী, শিক্ষার্থী ও ফ্রেশ গ্র্যাজুয়েটদের জন্য যাচাইকৃত চাকরি, ইন্টার্নশিপ, সরকারি পোর্টাল এবং ক্যারিয়ার টুল।'
                      : 'Built exclusively for Bangladesh job seekers, students, and fresh graduates — real active openings, official portals, and free career tools.'}
                  </p>
                  <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                    {t(language, 'tagline')}
                  </p>
                </div>

                {/* Column 1: Opportunities */}
                <div className="lg:col-span-2 space-y-3">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Opportunities
                  </h3>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                    <li><Link to="/jobs" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">All BD Jobs</Link></li>
                    <li><Link to="/internships" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Internships & Freshers</Link></li>
                    <li><Link to="/government" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Govt & Bank Circulars</Link></li>
                    <li><Link to="/remote" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">BD-Eligible Remote</Link></li>
                    <li><Link to="/employer" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Post a Vacancy</Link></li>
                  </ul>
                </div>

                {/* Column 2: Career Tools */}
                <div className="lg:col-span-2 space-y-3">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Career Tools
                  </h3>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                    <li><Link to="/resume" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">CV Builder</Link></li>
                    <li><Link to="/resume-analyzer" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Local CV Analyzer</Link></li>
                    <li><Link to="/applications" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Application Tracker</Link></li>
                    <li><Link to="/careers" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Career Roadmaps</Link></li>
                    <li><Link to="/resources" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Free Learning</Link></li>
                  </ul>
                </div>

                {/* Column 3: Bangladesh Sectors */}
                <div className="lg:col-span-2 space-y-3">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    BD Sectors
                  </h3>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                    <li><Link to="/jobs?category=it-software" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">IT & Software</Link></li>
                    <li><Link to="/jobs?category=banking-finance" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Banking & Finance</Link></li>
                    <li><Link to="/jobs?category=ngo-development" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">NGO & Development</Link></li>
                    <li><Link to="/jobs?category=government" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Government & BCS</Link></li>
                    <li><Link to="/jobs?category=healthcare" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Healthcare & Research</Link></li>
                  </ul>
                </div>

                {/* Column 4: Trust & Platform */}
                <div className="lg:col-span-2 space-y-3">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Trust & Data
                  </h3>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                    <li><Link to="/insights" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Market Insights</Link></li>
                    <li><Link to="/about" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">About & Integrity</Link></li>
                    <li><Link to="/about" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Safety Guidelines</Link></li>
                    <li><Link to="/profile" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Profile & Settings</Link></li>
                    <li><a href="https://alljobs.teletalk.com.bd/" target="_blank" rel="noopener noreferrer" className="hover:text-teal-700 transition-colors dark:hover:text-teal-400">Teletalk All Jobs</a></li>
                  </ul>
                </div>
              </div>

              {/* Quiet verification & safety notice */}
              <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-slate-200">Verification Notice: </span>
                Every listing links directly to its issuing official portal or approved employer source. JobBridge BD never scrapes restricted portals, never fabricates vacancies, and advises candidates never to share OTPs or pay recruitment fees to personal accounts.
              </div>

              {/* Bottom bar */}
              <div className="mt-8 flex flex-col gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-medium text-slate-700 dark:text-slate-300">© 2026 JobBridge BD</span>
                  <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
                  <span className="tabular-nums">Currency: BDT · Timezone: Asia/Dhaka</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        language === 'en'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('bn')}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        language === 'bn'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      বাংলা
                    </button>
                  </div>
                  <span>OpenStreetMap · ExchangeRate-API · Public Job Feeds</span>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Transient Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 left-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-sm font-medium shadow-sm sm:left-auto sm:max-w-md ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
              : toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200'
              : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
