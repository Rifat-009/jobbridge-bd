import { useEffect, useState } from 'react';
import { useApp } from '../app/AppContext.tsx';
import {
  listAllCompaniesAdmin,
  listAllJobsForAdmin,
  listModerationLogsAdmin,
  listReportsAdmin,
  moderateJob,
  resolveReportAdmin,
  updateCompanyVerification,
} from '../repositories/firestoreRepo.ts';
import type { Company, JobListing, ListingReport, ModerationLog } from '../types/index.ts';
import { formatDateDhaka, humanizeLabel, isDeadlineExpired } from '../utils/format.ts';

export function AdminPage() {
  const { user, isAdmin, refreshJobs, showToast } = useApp();
  const [tab, setTab] = useState<'pending' | 'all' | 'reports' | 'employers' | 'logs'>('pending');
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [reasonDraft, setReasonDraft] = useState<Record<string, string>>({});

  const loadAll = async () => {
    if (!isAdmin) return;
    const [j, r, c, l] = await Promise.all([
      listAllJobsForAdmin(100).catch(() => []),
      listReportsAdmin().catch(() => []),
      listAllCompaniesAdmin().catch(() => []),
      listModerationLogsAdmin().catch(() => []),
    ]);
    setJobs(j);
    setReports(r);
    setCompanies(c);
    setLogs(l);
  };

  useEffect(() => {
    void loadAll();
  }, [isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-xl font-bold">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This moderation workspace is strictly enforced by database security rules for verified administrators only.
        </p>
      </div>
    );
  }

  const handleModerate = async (
    jobId: string,
    status: JobListing['status'],
    verificationStatus: JobListing['verificationStatus']
  ) => {
    const reason = reasonDraft[jobId] || `${status} by moderator`;
    try {
      await moderateJob(jobId, status, verificationStatus, reason, user.uid, user.email || '');
      await loadAll();
      await refreshJobs(false);
      showToast(`Listing updated to ${status}.`, 'success');
    } catch {
      showToast('Moderation action failed.', 'error');
    }
  };

  const pendingJobs = jobs.filter((j) => j.status === 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Admin Moderation Console
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          {pendingJobs.length} pending · {jobs.filter((j) => j.status === 'approved').length} approved · {reports.filter((r) => r.status === 'open').length} open reports
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {[
          { id: 'pending', label: `Pending (${pendingJobs.length})` },
          { id: 'all', label: `All Jobs (${jobs.length})` },
          { id: 'reports', label: `Reports (${reports.length})` },
          { id: 'employers', label: `Employers (${companies.length})` },
          { id: 'logs', label: `Audit Logs (${logs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              tab === item.id ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === 'pending' || tab === 'all') && (
        <div className="space-y-4">
          {(tab === 'pending' ? pendingJobs : jobs).length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No listings in this queue.
            </div>
          ) : (
            (tab === 'pending' ? pendingJobs : jobs).map((j) => (
              <div
                key={j.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      {j.companyName} · {j.locationDistrict}, {j.locationDivision} · {humanizeLabel(j.status)} · {humanizeLabel(j.verificationStatus)}
                      {isDeadlineExpired(j.deadline) ? ' · Deadline Passed' : ''}
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">{j.title}</h2>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {j.deadline ? `Deadline ${formatDateDhaka(j.deadline)}` : 'No deadline'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2 dark:text-slate-300">{j.description}</p>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    placeholder="Moderation note / reason"
                    value={reasonDraft[j.id] ?? ''}
                    onChange={(e) => setReasonDraft((prev) => ({ ...prev, [j.id]: e.target.value }))}
                    className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => void handleModerate(j.id, 'approved', 'employer-reviewed')}
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerate(j.id, 'rejected', 'rejected')}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerate(j.id, 'expired', j.verificationStatus)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                  >
                    Mark Expired
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No reports submitted yet.
            </div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {r.jobTitle || r.jobId} · {humanizeLabel(r.reason)} · Status: {humanizeLabel(r.status)}
                </p>
                <p className="text-slate-600 dark:text-slate-300">{r.description || 'No additional details.'}</p>
                <div className="flex gap-2 pt-1">
                  {(['reviewed', 'resolved', 'dismissed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await resolveReportAdmin(r.id, st, `Marked ${st} by admin`);
                        await loadAll();
                        showToast(`Report marked ${st}.`, 'success');
                      }}
                      className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      Mark {humanizeLabel(st)}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'employers' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {companies.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.companyName}</td>
                    <td className="px-4 py-3">{c.district}, {c.division}</td>
                    <td className="px-4 py-3">{c.businessEmail}</td>
                    <td className="px-4 py-3">
                      <select
                        value={c.verificationStatus}
                        onChange={async (e) => {
                          if (!c.id) return;
                          await updateCompanyVerification(c.id, e.target.value as Company['verificationStatus']);
                          await loadAll();
                          showToast('Company status updated.', 'success');
                        }}
                        className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="unverified">Unverified</option>
                        <option value="employer-reviewed">Employer-reviewed</option>
                        <option value="source-confirmed">Source-confirmed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {logs.length === 0 ? (
            <p className="text-xs text-slate-500">No moderation history yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {logs.map((l) => (
                <li key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                  <span>
                    <strong>{l.action}</strong> on <code className="font-mono">{l.jobId}</code> by {l.adminEmail}
                    {l.reason ? ` — ${l.reason}` : ''}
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
