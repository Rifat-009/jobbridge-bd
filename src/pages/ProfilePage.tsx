import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Trash2 } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import {
  BANGLADESH_DIVISIONS,
  EDUCATION_LEVELS,
  getDistrictsByDivision,
} from '../data/bangladesh-locations/index.ts';
import type { JobListing } from '../types/index.ts';

export function ProfilePage() {
  const { user, profile, signIn, signOutUser, refreshProfile, savedJobs, toggleSaveJob, applications, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [educationLevel, setEducationLevel] = useState("Bachelor's");
  const [experienceYears, setExperienceYears] = useState(0);
  const [expectedSalaryMin, setExpectedSalaryMin] = useState(0);
  const [skillsText, setSkillsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setDivision(profile.division || 'Dhaka');
    setDistrict(profile.district || 'Dhaka');
    setEducationLevel(profile.educationLevel || "Bachelor's");
    setExperienceYears(profile.experienceYears ?? 0);
    setExpectedSalaryMin(profile.expectedSalaryMin ?? 0);
    setSkillsText((profile.skills ?? []).join(', '));
  }, [profile]);

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold">Candidate Profile & Preferences</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Sign in to manage your Bangladesh location preferences, skills for explainable job matching, saved jobs, and personal data export.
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 40);
      await refreshProfile({
        fullName: fullName.trim().slice(0, 120),
        division,
        district,
        educationLevel,
        experienceYears: Number(experienceYears) || 0,
        expectedSalaryMin: Number(expectedSalaryMin) || 0,
        skills,
      });
      showToast('Profile updated. Job matching now uses your latest skills.', 'success');
    } catch {
      showToast('Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportMyData = () => {
    const payload = { exportedAt: new Date().toISOString(), profile, savedJobs, applications };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jobbridge-bd-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Profile & Saved Jobs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user.email} · Role: <span className="capitalize font-medium">{profile?.role || 'candidate'}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportMyData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium dark:border-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export My Data
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium dark:border-slate-700"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-base font-semibold">Career Preferences</h2>
          <p className="text-xs text-slate-500">
            Used solely for explainable job matching. We never collect NID, passport, banking credentials, or protected personal attributes.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Education Level</label>
              <select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {EDUCATION_LEVELS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Preferred Division</label>
              <select value={division} onChange={(e) => { setDivision(e.target.value); setDistrict(''); }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {BANGLADESH_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Preferred District</label>
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">Any District</option>
                {getDistrictsByDivision(division).map((dist) => <option key={dist.name} value={dist.name}>{dist.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Experience (years)</label>
              <input type="number" min={0} max={60} value={experienceYears} onChange={(e) => setExperienceYears(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Expected Min Salary (BDT/mo)</label>
              <input type="number" min={0} step={5000} value={expectedSalaryMin} onChange={(e) => setExpectedSalaryMin(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium">Your Skills (comma-separated)</label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, TypeScript, SQL, Excel, Figma, Communication"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold">Saved Jobs ({savedJobs.length})</h2>
          {savedJobs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved jobs yet. Browse the <Link to="/jobs" className="underline text-teal-700 dark:text-teal-400">Job Explorer</Link> to bookmark opportunities.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {savedJobs.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-2 py-2.5">
                  <div>
                    <Link to={`/jobs/${encodeURIComponent(s.jobId)}`} className="font-semibold text-slate-900 hover:text-teal-700 dark:text-slate-100 dark:hover:text-teal-400">
                      {s.jobTitle}
                    </Link>
                    <p className="text-slate-500">{s.companyName || s.sourceName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleSaveJob({ id: s.jobId, title: s.jobTitle } as JobListing)}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="Remove saved job"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
