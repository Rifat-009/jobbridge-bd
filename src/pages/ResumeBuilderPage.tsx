import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useApp } from '../app/AppContext.tsx';
import { deleteResume, listResumes, saveResume } from '../repositories/firestoreRepo.ts';
import type { ResumeData, ResumeRecord, ResumeSectionItem, ResumeTemplate } from '../types/index.ts';

const DRAFT_KEY = 'jobbridge_resume_draft_v1';

const DEFAULT_ORDER = ['summary', 'education', 'experience', 'internships', 'projects', 'skills', 'certifications', 'languages', 'achievements', 'references'];

const EMPTY_DATA: ResumeData = {
  personal: {
    fullName: '',
    headline: '',
    email: '',
    phone: '+880 ',
    location: 'Dhaka, Bangladesh',
    website: '',
    linkedin: '',
    github: '',
  },
  summary: '',
  education: [],
  experience: [],
  internships: [],
  projects: [],
  skills: [],
  certifications: [],
  languages: ['Bangla (Native)', 'English (Professional)'],
  achievements: [],
  references: [],
  sectionOrder: DEFAULT_ORDER,
};

const TEMPLATES: { id: ResumeTemplate; label: string; desc: string }[] = [
  { id: 'modern', label: 'Modern', desc: 'Clean teal rule and structured headings' },
  { id: 'minimal', label: 'Minimal', desc: 'Airy monochrome typography' },
  { id: 'classic', label: 'Classic', desc: 'Traditional formal recruitment layout' },
  { id: 'fresh-graduate', label: 'Fresh Graduate', desc: 'Education and projects forward' },
  { id: 'technical', label: 'Technical', desc: 'Compact skills & project highlights' },
];

type ArraySectionKey = 'education' | 'experience' | 'internships' | 'projects' | 'certifications' | 'references';

export function ResumeBuilderPage() {
  const { user, profile, showToast } = useApp();
  const [title, setTitle] = useState('My Resume');
  const [template, setTemplate] = useState<ResumeTemplate>('modern');
  const [data, setData] = useState<ResumeData>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return { ...EMPTY_DATA, ...(JSON.parse(saved) as Partial<ResumeData>) };
    } catch {
      // Ignore
    }
    return EMPTY_DATA;
  });
  const [skillsInput, setSkillsInput] = useState(data.skills.join(', '));
  const [langInput, setLangInput] = useState(data.languages.join(', '));
  const [achInput, setAchInput] = useState(data.achievements.join('\n'));
  const [savedResumes, setSavedResumes] = useState<ResumeRecord[]>([]);
  const [activeId, setActiveId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile && !data.personal.fullName) {
      setData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          fullName: profile.fullName || '',
          email: profile.email || '',
          location: profile.district ? `${profile.district}, Bangladesh` : prev.personal.location,
        },
        skills: prev.skills.length > 0 ? prev.skills : (profile.skills ?? []),
      }));
      if (skillsInput === '' && (profile.skills?.length ?? 0) > 0) {
        setSkillsInput((profile.skills ?? []).join(', '));
      }
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch {
      // Ignore
    }
  }, [data]);

  useEffect(() => {
    if (!user) return;
    void listResumes(user.uid).then(setSavedResumes).catch(() => undefined);
  }, [user]);

  const addItem = (key: ArraySectionKey) => {
    const newItem: ResumeSectionItem = {
      id: `${key}_${Date.now()}`,
      heading: '',
      subheading: '',
      period: '',
      location: '',
      details: '',
    };
    setData((prev) => ({ ...prev, [key]: [...prev[key], newItem] }));
  };

  const updateItem = (key: ArraySectionKey, id: string, patch: Partial<ResumeSectionItem>) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeItem = (key: ArraySectionKey, id: string) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].filter((item) => item.id !== id),
    }));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= data.sectionOrder.length) return;
    const next = [...data.sectionOrder];
    [next[index], next[target]] = [next[target], next[index]];
    setData((prev) => ({ ...prev, sectionOrder: next }));
  };

  const handleSaveToCloud = async () => {
    if (!user) {
      showToast('Draft saved locally. Sign in to sync resumes to your account.', 'info');
      return;
    }
    setSaving(true);
    try {
      const id = await saveResume({
        id: activeId,
        userId: user.uid,
        title: title.trim() || 'Untitled Resume',
        template,
        structuredData: data,
      });
      setActiveId(id);
      const updated = await listResumes(user.uid);
      setSavedResumes(updated);
      showToast('Resume saved to your account.', 'success');
    } catch {
      showToast('Could not save resume to cloud.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResume = async (id: string) => {
    if (!user) return;
    try {
      await deleteResume(id);
      setSavedResumes((prev) => prev.filter((r) => r.id !== id));
      if (activeId === id) setActiveId('');
      showToast('Resume deleted.', 'info');
    } catch {
      showToast('Could not delete resume.', 'error');
    }
  };

  const handleDownloadPdf = () => {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 44;
    const maxWidth = 507;
    let y = 52;

    const ensureSpace = (needed: number) => {
      if (y + needed > 790) {
        pdf.addPage();
        y = 50;
      }
    };

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(template === 'modern' || template === 'technical' ? 15 : 15, template === 'modern' ? 118 : 23, template === 'modern' ? 110 : 42);
    pdf.text(data.personal.fullName || 'Your Name', margin, y);
    y += 18;

    if (data.personal.headline) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.setTextColor(71, 85, 105);
      pdf.text(data.personal.headline, margin, y);
      y += 15;
    }

    const contactLine = [data.personal.email, data.personal.phone, data.personal.location, data.personal.linkedin, data.personal.github]
      .filter(Boolean)
      .join('  |  ');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    const contactLines = pdf.splitTextToSize(contactLine, maxWidth) as string[];
    pdf.text(contactLines, margin, y);
    y += contactLines.length * 12 + 10;

    pdf.setDrawColor(template === 'modern' ? 15 : 203, template === 'modern' ? 118 : 213, template === 'modern' ? 110 : 225);
    pdf.line(margin, y, margin + maxWidth, y);
    y += 16;

    const addSectionHeading = (label: string) => {
      ensureSpace(32);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(15, 23, 42);
      pdf.text(label.toUpperCase(), margin, y);
      y += 14;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(51, 65, 85);
    };

    for (const key of data.sectionOrder) {
      if (key === 'summary' && data.summary.trim()) {
        addSectionHeading('Summary');
        const lines = pdf.splitTextToSize(data.summary.trim(), maxWidth) as string[];
        ensureSpace(lines.length * 13);
        pdf.text(lines, margin, y);
        y += lines.length * 13 + 12;
      } else if (key === 'skills' && data.skills.length > 0) {
        addSectionHeading('Skills');
        const lines = pdf.splitTextToSize(data.skills.join(', '), maxWidth) as string[];
        pdf.text(lines, margin, y);
        y += lines.length * 13 + 12;
      } else if (key === 'languages' && data.languages.length > 0) {
        addSectionHeading('Languages');
        pdf.text(data.languages.join(' · '), margin, y);
        y += 22;
      } else if (key === 'achievements' && data.achievements.length > 0) {
        addSectionHeading('Achievements');
        for (const a of data.achievements) {
          const lines = pdf.splitTextToSize(`• ${a}`, maxWidth) as string[];
          ensureSpace(lines.length * 13);
          pdf.text(lines, margin, y);
          y += lines.length * 13 + 4;
        }
        y += 8;
      } else if (['education', 'experience', 'internships', 'projects', 'certifications', 'references'].includes(key)) {
        const items = data[key as ArraySectionKey];
        if (!items || items.length === 0) continue;
        addSectionHeading(key);
        for (const item of items) {
          ensureSpace(40);
          pdf.setFont('helvetica', 'bold');
          pdf.text(item.heading || 'Untitled', margin, y);
          if (item.period) {
            pdf.setFont('helvetica', 'normal');
            pdf.text(item.period, margin + maxWidth, y, { align: 'right' });
          }
          y += 13;
          if (item.subheading || item.location) {
            pdf.setFont('helvetica', 'italic');
            pdf.text([item.subheading, item.location].filter(Boolean).join(' · '), margin, y);
            y += 12;
          }
          if (item.details) {
            pdf.setFont('helvetica', 'normal');
            const lines = pdf.splitTextToSize(item.details, maxWidth) as string[];
            ensureSpace(lines.length * 12);
            pdf.text(lines, margin, y);
            y += lines.length * 12 + 4;
          }
          y += 6;
        }
      }
    }

    pdf.save(`${(title || 'jobbridge-resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
    showToast('PDF downloaded.', 'success');
  };

  const renderSectionPreview = (key: string) => {
    if (key === 'summary' && data.summary.trim()) {
      return (
        <div key={key} className="space-y-1">
          <h3 className={`text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-teal-700' : 'text-slate-900'}`}>
            Summary
          </h3>
          <p className="text-xs leading-relaxed text-slate-700">{data.summary}</p>
        </div>
      );
    }
    if (key === 'skills' && data.skills.length > 0) {
      return (
        <div key={key} className="space-y-1">
          <h3 className={`text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-teal-700' : 'text-slate-900'}`}>
            Skills
          </h3>
          <p className="text-xs text-slate-700">{data.skills.join(' · ')}</p>
        </div>
      );
    }
    if (key === 'languages' && data.languages.length > 0) {
      return (
        <div key={key} className="space-y-1">
          <h3 className={`text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-teal-700' : 'text-slate-900'}`}>
            Languages
          </h3>
          <p className="text-xs text-slate-700">{data.languages.join(' · ')}</p>
        </div>
      );
    }
    if (key === 'achievements' && data.achievements.length > 0) {
      return (
        <div key={key} className="space-y-1">
          <h3 className={`text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-teal-700' : 'text-slate-900'}`}>
            Achievements
          </h3>
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700">
            {data.achievements.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      );
    }
    if (['education', 'experience', 'internships', 'projects', 'certifications', 'references'].includes(key)) {
      const items = data[key as ArraySectionKey];
      if (!items.length) return null;
      return (
        <div key={key} className="space-y-2">
          <h3 className={`text-xs font-bold tracking-wider uppercase ${template === 'modern' ? 'text-teal-700' : 'text-slate-900'}`}>
            {key}
          </h3>
          {items.map((item) => (
            <div key={item.id} className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900">{item.heading || 'Untitled'}</span>
                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{item.period}</span>
              </div>
              {(item.subheading || item.location) && (
                <p className="text-[11px] italic text-slate-600">
                  {[item.subheading, item.location].filter(Boolean).join(' · ')}
                </p>
              )}
              {item.details && (
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{item.details}</p>
              )}
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const sectionLabels: Record<ArraySectionKey, { title: string; hPlaceholder: string; sPlaceholder: string }> = {
    education: { title: 'Education', hPlaceholder: 'Degree / Exam (e.g. B.Sc. in CSE)', sPlaceholder: 'University / Institution' },
    experience: { title: 'Work Experience', hPlaceholder: 'Role Title', sPlaceholder: 'Company Name' },
    internships: { title: 'Internships', hPlaceholder: 'Intern Role', sPlaceholder: 'Organization' },
    projects: { title: 'Projects', hPlaceholder: 'Project Name', sPlaceholder: 'Tools / Role' },
    certifications: { title: 'Certifications', hPlaceholder: 'Certificate Title', sPlaceholder: 'Issuing Organization' },
    references: { title: 'References (Optional)', hPlaceholder: 'Reference Name', sPlaceholder: 'Title & Organization' },
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">CV Builder</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Build, reorder, preview, save, and export clean PDF resumes. Drafts save automatically in your browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleSaveToCloud()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : user ? 'Save to Account' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Saved Cloud Resumes Strip */}
      {savedResumes.length > 0 && (
        <div className="no-print flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Saved Resumes:</span>
          {savedResumes.map((res) => (
            <span key={res.id} className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveId(res.id);
                  setTitle(res.title);
                  setTemplate(res.template);
                  setData(res.structuredData);
                  setSkillsInput((res.structuredData.skills ?? []).join(', '));
                  setLangInput((res.structuredData.languages ?? []).join(', '));
                  setAchInput((res.structuredData.achievements ?? []).join('\n'));
                }}
                className={`underline underline-offset-2 ${activeId === res.id ? 'font-semibold text-teal-700 dark:text-teal-400' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {res.title}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteResume(res.id)}
                aria-label={`Delete ${res.title}`}
                className="text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editor Column */}
        <div className="no-print space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Resume Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Template</label>
                <select
                  value={template}
                  onChange={(e) => {
                    const nextTpl = e.target.value as ResumeTemplate;
                    setTemplate(nextTpl);
                    if (nextTpl === 'fresh-graduate') {
                      setData((prev) => ({
                        ...prev,
                        sectionOrder: ['summary', 'education', 'projects', 'internships', 'skills', 'certifications', 'achievements', 'experience', 'languages', 'references'],
                      }));
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label} — {tpl.desc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <h2 className="text-sm font-semibold">Personal Details</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([
                  ['fullName', 'Full Name'],
                  ['headline', 'Target Role / Headline'],
                  ['email', 'Email'],
                  ['phone', 'Phone (+880)'],
                  ['location', 'Location'],
                  ['website', 'Portfolio / Website'],
                  ['linkedin', 'LinkedIn URL'],
                  ['github', 'GitHub URL'],
                ] as const).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-[11px] font-medium text-slate-500">{label}</label>
                    <input
                      value={data.personal[field]}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, [field]: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="block text-sm font-semibold">Professional Summary</label>
              <textarea
                rows={3}
                value={data.summary}
                onChange={(e) => setData((prev) => ({ ...prev, summary: e.target.value }))}
                placeholder="Brief 2–3 sentence summary of your focus, strengths, and goals..."
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold">Skills (comma-separated)</label>
                <input
                  value={skillsInput}
                  onChange={(e) => {
                    setSkillsInput(e.target.value);
                    setData((prev) => ({
                      ...prev,
                      skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 40),
                    }));
                  }}
                  placeholder="React, TypeScript, SQL, Excel"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Languages (comma-separated)</label>
                <input
                  value={langInput}
                  onChange={(e) => {
                    setLangInput(e.target.value);
                    setData((prev) => ({
                      ...prev,
                      languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    }));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">Achievements (one per line)</label>
              <textarea
                rows={2}
                value={achInput}
                onChange={(e) => {
                  setAchInput(e.target.value);
                  setData((prev) => ({
                    ...prev,
                    achievements: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Repeatable Sections */}
          {(Object.keys(sectionLabels) as ArraySectionKey[]).map((key) => {
            const meta = sectionLabels[key];
            const items = data[key];
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{meta.title}</h2>
                  <button
                    type="button"
                    onClick={() => addItem(key)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
                {items.map((item) => (
                  <div key={item.id} className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        placeholder={meta.hPlaceholder}
                        value={item.heading}
                        onChange={(e) => updateItem(key, item.id, { heading: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                      <input
                        placeholder={meta.sPlaceholder}
                        value={item.subheading ?? ''}
                        onChange={(e) => updateItem(key, item.id, { subheading: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                      <input
                        placeholder="Period (e.g. 2021 – 2025)"
                        value={item.period ?? ''}
                        onChange={(e) => updateItem(key, item.id, { period: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                      <input
                        placeholder="Location"
                        value={item.location ?? ''}
                        onChange={(e) => updateItem(key, item.id, { location: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Highlights, responsibilities, or results..."
                      value={item.details ?? ''}
                      onChange={(e) => updateItem(key, item.id, { details: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(key, item.id)}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            );
          })}

          {/* Reorder Sections */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold">Reorder Sections</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.sectionOrder.map((sec, idx) => (
                <div key={sec} className="flex items-center justify-between py-1.5 text-xs">
                  <span className="capitalize font-medium">{sec}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                      aria-label={`Move ${sec} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.sectionOrder.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                      aria-label={`Move ${sec} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live A4 Preview */}
        <div className="lg:col-span-6">
          <div
            className={`print-only-area sticky top-20 rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-xs space-y-5 ${
              template === 'classic' ? 'font-serif' : template === 'technical' ? 'font-mono text-xs' : 'font-sans'
            }`}
          >
            <header
              className={`border-b pb-4 ${
                template === 'modern' ? 'border-teal-700' : 'border-slate-300'
              } ${template === 'classic' ? 'text-center' : ''}`}
            >
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {data.personal.fullName || 'Your Name'}
              </h2>
              {data.personal.headline && (
                <p className="mt-0.5 text-sm text-slate-600">{data.personal.headline}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                {[
                  data.personal.email,
                  data.personal.phone,
                  data.personal.location,
                  data.personal.linkedin,
                  data.personal.github,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </header>

            <div className="space-y-4">
              {data.sectionOrder.map((key) => renderSectionPreview(key))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
