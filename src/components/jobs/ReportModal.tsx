import React, { useState } from 'react';
import { X } from 'lucide-react';
import { createReport } from '../../repositories/firestoreRepo.ts';
import type { ReportReason } from '../../types/index.ts';
import { useApp } from '../../app/AppContext.tsx';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'fake-employer', label: 'Fake employer' },
  { value: 'suspicious-fee', label: 'Suspicious application fee' },
  { value: 'false-salary', label: 'False salary information' },
  { value: 'expired', label: 'Expired opportunity' },
  { value: 'misleading', label: 'Misleading description' },
  { value: 'suspicious-link', label: 'Suspicious external link' },
  { value: 'duplicate', label: 'Duplicate listing' },
  { value: 'other', label: 'Other' },
];

export function ReportModal({
  jobId,
  jobTitle,
  onClose,
}: {
  jobId: string;
  jobTitle: string;
  onClose: () => void;
}) {
  const { user, signIn, showToast } = useApp();
  const [reason, setReason] = useState<ReportReason>('suspicious-fee');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    setSubmitting(true);
    try {
      await createReport({
        reporterId: user.uid,
        jobId: jobId.slice(0, 128),
        jobTitle: jobTitle.slice(0, 200),
        reason,
        description: description.trim().slice(0, 1500),
      });
      showToast('Report submitted for moderator review.', 'success');
      onClose();
    } catch {
      showToast('Could not submit report. Please ensure you are signed in.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Report Listing
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {jobTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Details (optional, factual observations only)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={1500}
              placeholder="Explain why this listing should be reviewed..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reports are reviewed privately by moderators. Do not include OTPs, passwords, or banking details.
          </p>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : user ? 'Submit Report' : 'Sign In & Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
