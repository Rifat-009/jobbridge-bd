import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useApp } from '../app/AppContext.tsx';
import {
  deleteJobListing,
  listJobsByOwner,
  listMyCompanies,
  saveCompanyProfile,
  submitJobListing,
} from '../repositories/firestoreRepo.ts';
import {
  companyProfileSchema,
  jobSubmissionSchema,
  type CompanyProfileFormData,
  type JobSubmissionFormData,
} from '../schemas/jobSchema.ts';
import {
  BANGLADESH_DIVISIONS,
  EDUCATION_LEVELS,
  getDistrictsByDivision,
} from '../data/bangladesh-locations/index.ts';
import type { Company, JobListing } from '../types/index.ts';
import { buildDuplicateKey, formatDateDhaka, humanizeLabel, slugify } from '../utils/format.ts';

export function EmployerCenterPage() {
  const { user, signIn, categories, localJobs, showToast } = useApp();
  const [tab, setTab] = useState<'submit' | 'listings' | 'company'>('submit');
  const [myCompanies, setMyCompanies] = useState<Company[]>([]);
  const [myJobs, setMyJobs] = useState<JobListing[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState('');

  const jobForm = useForm<JobSubmissionFormData>({
    resolver: zodResolver(jobSubmissionSchema) as never,
    defaultValues: {
      companyName: '',
      companyWebsite: '',
      title: '',
      description: '',
      responsibilities: '',
      requirements: '',
      benefits: '',
      categoryId: categories[0]?.id || 'it-software',
      sector: 'private',
      locationDivision: 'Dhaka',
      locationDistrict: 'Dhaka',
      salaryMin: 0,
      salaryMax: 0,
      salaryPeriod: 'monthly',
      isPaid: 'paid',
      jobType: 'full-time',
      workMode: 'onsite',
      experienceLevel: 'entry-level',
      educationLevel: "Bachelor's",
      skillsText: '',
      applicationUrl: '',
      applicationMethod: 'Apply via official URL',
      sourceName: 'JobBridge BD Employer Center',
      sourceUrl: '',
      deadline: '',
    },
  });

  const companyForm = useForm<CompanyProfileFormData>({
    resolver: zodResolver(companyProfileSchema) as never,
    defaultValues: {
      companyName: '',
      website: '',
      industry: 'IT and Software',
      description: '',
      businessEmail: user?.email ?? '',
      contactPhone: '+880 ',
      division: 'Dhaka',
      district: 'Dhaka',
      verificationInfo: '',
    },
  });

  const selectedJobDivision = jobForm.watch('locationDivision');
  const selectedCompanyDivision = companyForm.watch('division');

  useEffect(() => {
    if (!user) return;
    void Promise.all([
      listMyCompanies(user.uid).catch(() => []),
      listJobsByOwner(user.uid).catch(() => []),
    ]).then(([cmps, jobs]) => {
      setMyCompanies(cmps);
      setMyJobs(jobs);
      if (cmps[0]) {
        companyForm.reset({
          companyName: cmps[0].companyName,
          website: cmps[0].website ?? '',
          industry: cmps[0].industry,
          description: cmps[0].description ?? '',
          businessEmail: cmps[0].businessEmail,
          contactPhone: cmps[0].contactPhone ?? '',
          division: cmps[0].division,
          district: cmps[0].district,
          verificationInfo: cmps[0].verificationInfo ?? '',
        });
        jobForm.setValue('companyName', cmps[0].companyName);
        if (cmps[0].website) jobForm.setValue('companyWebsite', cmps[0].website);
      }
    });
  }, [user]);

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Employer Center
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Sign in to create your company profile and submit real job listings for moderator review.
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

  const onSaveCompany = async (values: CompanyProfileFormData) => {
    try {
      await saveCompanyProfile({
        id: myCompanies[0]?.id,
        ownerId: user.uid,
        ...values,
        verificationStatus: myCompanies[0]?.verificationStatus ?? 'unverified',
      });
      const updated = await listMyCompanies(user.uid);
      setMyCompanies(updated);
      showToast('Company profile saved.', 'success');
    } catch {
      showToast('Could not save company profile.', 'error');
    }
  };

  const onSubmitJob = async (values: JobSubmissionFormData) => {
    setDuplicateWarning('');
    const dupKey = buildDuplicateKey(values.title, values.companyName, values.locationDistrict);
    const existsDup = [...myJobs, ...localJobs].some((j) => j.duplicateKey === dupKey && j.status !== 'rejected');
    if (existsDup) {
      setDuplicateWarning('A matching listing for this company, title, and district already exists. Review your existing submissions before resubmitting.');
      return;
    }

    const skills = values.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 25);

    try {
      await submitJobListing({
        companyId: myCompanies[0]?.id ?? '',
        ownerId: user.uid,
        companyName: values.companyName,
        companyWebsite: values.companyWebsite,
        title: values.title,
        slug: slugify(values.title),
        description: values.description,
        responsibilities: values.responsibilities,
        requirements: values.requirements,
        benefits: values.benefits,
        categoryId: values.categoryId,
        sector: values.sector,
        locationDivision: values.locationDivision,
        locationDistrict: values.locationDistrict,
        salaryMin: Number(values.salaryMin) || 0,
        salaryMax: Number(values.salaryMax) || 0,
        salaryCurrency: 'BDT',
        salaryPeriod: values.salaryPeriod,
        isPaid: values.isPaid,
        jobType: values.jobType,
        workMode: values.workMode,
        experienceLevel: values.experienceLevel,
        educationLevel: values.educationLevel,
        skills,
        applicationUrl: values.applicationUrl,
        applicationMethod: values.applicationMethod,
        sourceName: values.sourceName,
        sourceUrl: values.sourceUrl || values.companyWebsite,
        deadline: values.deadline,
        duplicateKey: dupKey,
      });
      const updated = await listJobsByOwner(user.uid);
      setMyJobs(updated);
      jobForm.reset({
        ...jobForm.getValues(),
        title: '',
        description: '',
        responsibilities: '',
        requirements: '',
        benefits: '',
        skillsText: '',
        deadline: '',
      });
      setTab('listings');
      showToast('Submitted for moderator review. Listings are never auto-published.', 'success');
    } catch {
      showToast('Could not submit job listing.', 'error');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await deleteJobListing(jobId);
      setMyJobs((prev) => prev.filter((j) => j.id !== jobId));
      showToast('Submission deleted.', 'info');
    } catch {
      showToast('Only pending or rejected submissions can be deleted.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Employer Center
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Every submitted job enters <strong>pending review</strong> and is published only after moderator approval.
        </p>
      </div>

      <div className="flex rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {[
          { id: 'submit', label: 'Post a Job' },
          { id: 'listings', label: `My Listings (${myJobs.length})` },
          { id: 'company', label: 'Company Profile' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'submit' && (
        <form
          onSubmit={jobForm.handleSubmit(onSubmitJob)}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          {duplicateWarning && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
              {duplicateWarning}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Company Name *</label>
              <input {...jobForm.register('companyName')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              {jobForm.formState.errors.companyName && <p className="mt-1 text-xs text-red-600">{jobForm.formState.errors.companyName.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium">Job Title *</label>
              <input {...jobForm.register('title')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              {jobForm.formState.errors.title && <p className="mt-1 text-xs text-red-600">{jobForm.formState.errors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium">Category *</label>
              <select {...jobForm.register('categoryId')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Sector</label>
              <select {...jobForm.register('sector')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="private">Private</option>
                <option value="ngo">NGO / Development</option>
                <option value="government">Government (Official Circular)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Division</label>
              <select {...jobForm.register('locationDivision')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {BANGLADESH_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">District</label>
              <select {...jobForm.register('locationDistrict')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {getDistrictsByDivision(selectedJobDivision).map((dist) => <option key={dist.name} value={dist.name}>{dist.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Job Type</label>
              <select {...jobForm.register('jobType')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="graduate-trainee">Graduate trainee</option>
                <option value="contract">Contract</option>
                <option value="temporary">Temporary</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Work Mode</label>
              <select {...jobForm.register('workMode')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Experience Level</label>
              <select {...jobForm.register('experienceLevel')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="no-experience">No experience</option>
                <option value="internship">Internship</option>
                <option value="entry-level">Entry-level</option>
                <option value="1-2-years">1–2 years</option>
                <option value="3-5-years">3–5 years</option>
                <option value="5-8-years">5–8 years</option>
                <option value="senior">Senior</option>
                <option value="executive">Executive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Education Requirement</label>
              <select {...jobForm.register('educationLevel')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {EDUCATION_LEVELS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Salary Min (BDT)</label>
              <input type="number" min={0} {...jobForm.register('salaryMin')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Salary Max (BDT)</label>
              <input type="number" min={0} {...jobForm.register('salaryMax')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950" />
              {jobForm.formState.errors.salaryMax && <p className="mt-1 text-xs text-red-600">{jobForm.formState.errors.salaryMax.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium">Application Deadline</label>
              <input type="date" {...jobForm.register('deadline')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Official Application URL (https://...)</label>
              <input type="url" placeholder="https://company.com/careers/role" {...jobForm.register('applicationUrl')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              {jobForm.formState.errors.applicationUrl && <p className="mt-1 text-xs text-red-600">{jobForm.formState.errors.applicationUrl.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium">Skills (comma-separated)</label>
            <input placeholder="React, SQL, Communication, Excel" {...jobForm.register('skillsText')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </div>
          <div>
            <label className="block text-xs font-medium">Job Description *</label>
            <textarea rows={4} {...jobForm.register('description')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            {jobForm.formState.errors.description && <p className="mt-1 text-xs text-red-600">{jobForm.formState.errors.description.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Responsibilities</label>
              <textarea rows={3} {...jobForm.register('responsibilities')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Requirements</label>
              <textarea rows={3} {...jobForm.register('requirements')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={jobForm.formState.isSubmitting}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {jobForm.formState.isSubmitting ? 'Submitting...' : 'Submit for Moderation'}
            </button>
          </div>
        </form>
      )}

      {tab === 'listings' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {myJobs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">You have not submitted any job listings yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3">Moderator Note</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {myJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="px-4 py-3 font-medium">{j.title}</td>
                      <td className="px-4 py-3 text-xs">{j.locationDistrict}, {j.locationDivision}</td>
                      <td className="px-4 py-3 text-xs font-medium">{humanizeLabel(j.status)}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{j.deadline ? formatDateDhaka(j.deadline) : '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{j.moderationReason || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        {(j.status === 'pending' || j.status === 'rejected') && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteJob(j.id)}
                            className="text-slate-400 hover:text-red-600"
                            aria-label={`Delete ${j.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'company' && (
        <form
          onSubmit={companyForm.handleSubmit(onSaveCompany)}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs text-slate-500">
            Company email and phone remain private to you and moderators. Verification status: <strong>{humanizeLabel(myCompanies[0]?.verificationStatus ?? 'unverified')}</strong>
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Company Name *</label>
              <input {...companyForm.register('companyName')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Industry *</label>
              <input {...companyForm.register('industry')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Business Email *</label>
              <input type="email" {...companyForm.register('businessEmail')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Contact Phone (+880)</label>
              <input {...companyForm.register('contactPhone')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-xs font-medium">Website</label>
              <input type="url" placeholder="https://..." {...companyForm.register('website')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium">Division</label>
                <select {...companyForm.register('division')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                  {BANGLADESH_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium">District</label>
                <select {...companyForm.register('district')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                  {getDistrictsByDivision(selectedCompanyDivision).map((dist) => <option key={dist.name} value={dist.name}>{dist.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium">Company Description</label>
            <textarea rows={3} {...companyForm.register('description')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </div>
          <div>
            <label className="block text-xs font-medium">Supporting Verification Notes (optional)</label>
            <textarea rows={2} placeholder="Official domain, trade registration reference, or public recruitment page link..." {...companyForm.register('verificationInfo')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800">
              Save Company Profile
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
