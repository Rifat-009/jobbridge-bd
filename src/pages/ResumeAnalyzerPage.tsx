import React, { useState } from 'react';
import { FileUp, Lock, Trash2 } from 'lucide-react';
import { analyzeResumeText, extractTextFromFile, type ResumeAnalysisResult } from '../services/resume/analyzer.ts';
import { useApp } from '../app/AppContext.tsx';

export function ResumeAnalyzerPage() {
  const { allJobs, showToast } = useApp();
  const [resumeText, setResumeText] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [fileName, setFileName] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [result, setResult] = useState<ResumeAnalysisResult | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setFileName(file.name);
    try {
      const text = await extractTextFromFile(file);
      setResumeText(text);
      setResult(analyzeResumeText(text, jobDesc));
      showToast('File parsed locally in your browser.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not parse file.', 'error');
    } finally {
      setExtracting(false);
    }
  };

  const handleAnalyze = () => {
    if (!resumeText.trim()) {
      showToast('Paste resume text or upload a PDF/DOCX/TXT file first.', 'info');
      return;
    }
    setResult(analyzeResumeText(resumeText, jobDesc));
  };

  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    const job = allJobs.find((j) => j.id === jobId);
    if (job) {
      setJobDesc(`${job.title}\n${job.description}\n${job.requirements ?? ''}\n${(job.skills ?? []).join(', ')}`);
    }
  };

  const handleClear = () => {
    setResumeText('');
    setJobDesc('');
    setSelectedJobId('');
    setFileName('');
    setResult(null);
    showToast('Local resume text cleared.', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Local-First Resume Analyzer
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Extract text from PDF, DOCX, or TXT files directly in your browser and compare against a job description using transparent keyword matching.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
        <p>
          <strong>Privacy guarantee:</strong> Your CV is processed 100% locally in this browser tab via PDF.js and Mammoth.js. Files are never uploaded to any external AI or server. Rule-based feedback does not guarantee ATS ranking or interview selection.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-teal-600 dark:border-slate-700 dark:bg-slate-950">
              <FileUp className="h-6 w-6 text-slate-400" />
              <span className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                {extracting ? 'Extracting locally...' : fileName || 'Upload PDF, DOCX, or TXT'}
              </span>
              <span className="mt-1 text-xs text-slate-500">Processed strictly in memory on your device</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Resume Text
              </label>
              <textarea
                rows={8}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your CV text here or upload a file above..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            {allJobs.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Compare with an active listing (optional)
                </label>
                <select
                  value={selectedJobId}
                  onChange={(e) => handleSelectJob(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">Select a job listing...</option>
                  {allJobs.slice(0, 30).map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} — {j.companyName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Target Job Description (optional)
              </label>
              <textarea
                rows={5}
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Paste a target job description to identify matching and missing keywords..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAnalyze}
                className="flex-1 rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Analyze Locally
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" />
                Delete Data
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          {!result ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Upload a resume or paste text on the left and click <strong>Analyze Locally</strong> to view transparent section coverage, keyword overlap, and improvement suggestions.
            </div>
          ) : (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-semibold">Analysis Summary</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {result.wordCount} words · {result.charCount} characters
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">
                    {result.sectionCoveragePercent}%
                  </p>
                  <p className="text-[11px] text-slate-500">Section coverage</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="font-semibold">{result.contactDetails.hasEmail ? 'Detected' : 'Missing'}</p>
                </div>
                <div>
                  <p className="text-slate-500">Phone</p>
                  <p className="font-semibold">{result.contactDetails.hasPhone ? 'Detected' : 'Missing'}</p>
                </div>
                <div>
                  <p className="text-slate-500">Profile / Link</p>
                  <p className="font-semibold">{result.contactDetails.hasLink ? 'Detected' : 'Missing'}</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 text-xs space-y-2 dark:border-slate-800">
                <p>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Sections found: </span>
                  {result.sectionsFound.length ? result.sectionsFound.join(', ') : 'None detected'}
                </p>
                {result.sectionsMissing.length > 0 && (
                  <p>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">Missing sections: </span>
                    {result.sectionsMissing.join(', ')}
                  </p>
                )}
                <p>
                  <span className="font-semibold">Action verbs ({result.actionVerbsFound.length}): </span>
                  {result.actionVerbsFound.length ? result.actionVerbsFound.join(', ') : 'None detected'}
                </p>
              </div>

              {(result.matchingKeywords.length > 0 || result.missingKeywords.length > 0) && (
                <div className="border-t border-slate-100 pt-4 text-xs space-y-2 dark:border-slate-800">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    Job Description Keyword Comparison
                  </h3>
                  <p>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Matching ({result.matchingKeywords.length}): </span>
                    {result.matchingKeywords.length ? result.matchingKeywords.join(', ') : 'None'}
                  </p>
                  <p>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">Missing ({result.missingKeywords.length}): </span>
                    {result.missingKeywords.length ? result.missingKeywords.join(', ') : 'None'}
                  </p>
                </div>
              )}

              {result.repeatedPhrases.length > 0 && (
                <div className="border-t border-slate-100 pt-4 text-xs space-y-1 dark:border-slate-800">
                  <h3 className="font-semibold">Repeated Phrases</h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    {result.repeatedPhrases.map((r) => `${r.phrase} (${r.count}x)`).join(' · ')}
                  </p>
                </div>
              )}

              {result.formattingWarnings.length > 0 && (
                <div className="border-t border-slate-100 pt-4 text-xs space-y-1 dark:border-slate-800">
                  <h3 className="font-semibold text-amber-700 dark:text-amber-400">Formatting Warnings</h3>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {result.formattingWarnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-slate-100 pt-4 text-xs space-y-1 dark:border-slate-800">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">Suggestions</h3>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                  {result.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
