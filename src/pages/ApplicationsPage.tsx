import React, { useMemo, useState } from 'react';
import { Calendar, Download, Kanban, List, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import {
  createApplication,
  deleteApplication,
  updateApplication,
} from '../repositories/firestoreRepo.ts';
import type { ApplicationStatus, JobApplication } from '../types/index.ts';
import { formatDateDhaka, humanizeLabel, isValidSafeUrl } from '../utils/format.ts';

const STATUSES: ApplicationStatus[] = [
  'interested',
  'preparing',
  'applied',
  'assessment',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
];

export function ApplicationsPage() {
  const { user, signIn, applications, refreshApplications, showToast } = useApp();
  const [view, setView] = useState<'list' | 'kanban' | 'calendar'>('list');
  const [showAdd, setShowAdd] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('applied');
  const [appliedAt, setAppliedAt] = useState('');
  const [interviewAt, setInterviewAt] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of STATUSES) map[s] = 0;
    for (const a of applications) map[a.status] = (map[a.status] ?? 0) + 1;
    return map;
  }, [applications]);

  const calendarEvents = useMemo(() => {
    const events: { date: string; label: string; kind: string; app: JobApplication }[] = [];
    for (const a of applications) {
      if (a.appliedAt) events.push({ date: a.appliedAt, label: a.jobTitle, kind: 'Applied', app: a });
      if (a.interviewAt) events.push({ date: a.interviewAt, label: a.jobTitle, kind: 'Interview', app: a });
      if (a.followUpAt) events.push({ date: a.followUpAt, label: a.jobTitle, kind: 'Follow-up', app: a });
    }
    return events.sort((x, y) => x.date.localeCompare(y.date));
  }, [applications]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!jobTitle.trim()) return;
    if (applicationUrl.trim() && !isValidSafeUrl(applicationUrl)) {
      showToast('Application URL must start with http:// or https://', 'error');
      return;
    }
    try {
      await createApplication({
        userId: user.uid,
        jobTitle: jobTitle.trim().slice(0, 200),
        companyName: companyName.trim().slice(0, 160),
        status,
        appliedAt,
        interviewAt,
        followUpAt,
        applicationUrl: applicationUrl.trim(),
        privateNotes: privateNotes.trim().slice(0, 2000),
      });
      await refreshApplications();
      setJobTitle('');
      setCompanyName('');
      setAppliedAt('');
      setInterviewAt('');
      setFollowUpAt('');
      setApplicationUrl('');
      setPrivateNotes('');
      setShowAdd(false);
      showToast('Application recorded.', 'success');
    } catch {
      showToast('Could not save application.', 'error');
    }
  };

  const handleStatusChange = async (appId: string, nextStatus: ApplicationStatus) => {
    try {
      await updateApplication(appId, { status: nextStatus });
      await refreshApplications();
    } catch {
      showToast('Could not update status.', 'error');
    }
  };

  const handleDelete = async (appId: string) => {
    try {
      await deleteApplication(appId);
      await refreshApplications();
      showToast('Application removed.', 'info');
    } catch {
      showToast('Could not remove application.', 'error');
    }
  };

  const handleExportCsv = () => {
    const header = ['Job Title', 'Company', 'Status', 'Applied Date', 'Interview Date', 'Follow-up Date', 'URL', 'Notes'];
    const rows = applications.map((a) =>
      [a.jobTitle, a.companyName ?? '', a.status, a.appliedAt ?? '', a.interviewAt ?? '', a.followUpAt ?? '', a.applicationUrl ?? '', (a.privateNotes ?? '').replace(/\n/g, ' ')]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jobbridge-applications.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Application Tracker
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Sign in to privately track applications, interviews, follow-up dates, and notes across List, Kanban, and Calendar views.
        </p>
        <button
          type="button"
          onClick={() => void signIn()}
          className="mt-5 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {applications.length} total · {counts.applied ?? 0} applied · {counts.interview ?? 0} interviews · {counts.offer ?? 0} offers
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {[
              { id: 'list', label: 'List', icon: List },
              { id: 'kanban', label: 'Kanban', icon: Kanban },
              { id: 'calendar', label: 'Calendar', icon: Calendar },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id as typeof view)}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                  view === id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          {applications.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Application
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <input
            required
            placeholder="Job title *"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            placeholder="Company / Organization"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanizeLabel(s)}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={appliedAt}
            onChange={(e) => setAppliedAt(e.target.value)}
            aria-label="Applied date"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="date"
            value={interviewAt}
            onChange={(e) => setInterviewAt(e.target.value)}
            aria-label="Interview date"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="date"
            value={followUpAt}
            onChange={(e) => setFollowUpAt(e.target.value)}
            aria-label="Follow-up date"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="url"
            placeholder="Original job URL (https://...)"
            value={applicationUrl}
            onChange={(e) => setApplicationUrl(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 lg:col-span-3 dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={2}
            placeholder="Private notes (never shared with employers)"
            value={privateNotes}
            onChange={(e) => setPrivateNotes(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 lg:col-span-3 dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Save Application
            </button>
          </div>
        </form>
      )}

      {applications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No applications tracked yet. Add one manually above or click <strong>Track Application</strong> on any job listing.
        </div>
      ) : view === 'list' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Role & Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Interview</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {applications.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{a.jobTitle}</p>
                      <p className="text-xs text-slate-500">{a.companyName || a.sourceName || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={a.status}
                        onChange={(e) => void handleStatusChange(a.id, e.target.value as ApplicationStatus)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {humanizeLabel(s)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">{a.appliedAt ? formatDateDhaka(a.appliedAt) : '—'}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{a.interviewAt ? formatDateDhaka(a.interviewAt) : '—'}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{a.followUpAt ? formatDateDhaka(a.followUpAt) : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(a.id)}
                        aria-label={`Delete ${a.jobTitle}`}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : view === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((col) => {
            const colItems = applications.filter((a) => a.status === col);
            return (
              <div
                key={col}
                className="w-64 shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>{humanizeLabel(col)}</span>
                  <span className="font-mono text-slate-500 tabular-nums">{colItems.length}</span>
                </div>
                {colItems.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-slate-200 bg-white p-3 space-y-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{a.jobTitle}</p>
                    <p className="text-slate-500">{a.companyName || '—'}</p>
                    <select
                      value={a.status}
                      onChange={(e) => void handleStatusChange(a.id, e.target.value as ApplicationStatus)}
                      className="w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {humanizeLabel(s)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold">Timeline & Upcoming Dates</h2>
          {calendarEvents.length === 0 ? (
            <p className="text-xs text-slate-500">Add applied, interview, or follow-up dates to see them on your timeline.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {calendarEvents.map((ev, idx) => (
                <li key={`${ev.app.id}_${ev.kind}_${idx}`} className="flex items-center justify-between gap-4 py-2.5">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{ev.label}</p>
                    <p className="text-xs text-slate-500">{ev.kind} · {ev.app.companyName || '—'}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                    {formatDateDhaka(ev.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
