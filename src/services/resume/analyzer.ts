export interface ResumeAnalysisResult {
  wordCount: number;
  charCount: number;
  sectionsFound: string[];
  sectionsMissing: string[];
  contactDetails: {
    hasEmail: boolean;
    hasPhone: boolean;
    hasLink: boolean;
  };
  actionVerbsFound: string[];
  repeatedPhrases: { phrase: string; count: number }[];
  formattingWarnings: string[];
  matchingKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  sectionCoveragePercent: number;
}

const SECTION_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'Summary / Objective', regex: /\b(summary|objective|profile|about me)\b/i },
  { name: 'Education', regex: /\b(education|academic|university|college|bachelor|honours|masters|ssc|hsc|diploma)\b/i },
  { name: 'Experience / Internship', regex: /\b(experience|employment|internship|work history|career history)\b/i },
  { name: 'Skills', regex: /\b(skills|technical skills|competencies|technologies|tools)\b/i },
  { name: 'Projects', regex: /\b(projects|portfolio|selected work)\b/i },
  { name: 'Certifications', regex: /\b(certifications|certificates|licenses|training|courses)\b/i },
];

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'led', 'managed', 'implemented', 'analyzed',
  'improved', 'created', 'reduced', 'increased', 'launched', 'automated',
  'optimized', 'coordinated', 'delivered', 'researched', 'prepared', 'audited',
  'collaborated', 'streamlined', 'deployed', 'tested', 'maintained', 'trained',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your',
  'our', 'are', 'was', 'were', 'has', 'had', 'been', 'into', 'over', 'such',
  'than', 'then', 'when', 'where', 'which', 'while', 'about', 'would', 'should',
  'could', 'their', 'there', 'they', 'them', 'also', 'more', 'most', 'some',
  'able', 'must', 'role', 'team', 'work', 'working', 'years', 'year', 'using',
]);

const KNOWN_SKILLS = [
  'javascript', 'typescript', 'react', 'node.js', 'nodejs', 'python', 'java', 'sql',
  'postgresql', 'mongodb', 'html', 'css', 'tailwind', 'git', 'docker', 'aws', 'azure',
  'excel', 'power bi', 'tableau', 'pandas', 'figma', 'illustrator', 'photoshop',
  'seo', 'google analytics', 'digital marketing', 'accounting', 'tally', 'vat',
  'project management', 'agile', 'scrum', 'communication', 'leadership', 'linux',
  'networking', 'cybersecurity', 'testing', 'rest api', 'fastapi', 'django', 'php',
  'laravel', 'flutter', 'c++', 'c#', 'wordpress', 'shopify', 'research', 'data analysis',
];

export function analyzeResumeText(resumeText: string, jobDescription = ''): ResumeAnalysisResult {
  const clean = resumeText.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(clean);
  const hasPhone = /(\+?880|01)[-\s]?\d{3,4}[-\s]?\d{4,6}|\+?\d[\d\s\-()]{8,}\d/.test(clean);
  const hasLink = /(https?:\/\/|linkedin\.com|github\.com|behance\.net|portfolio)/i.test(clean);

  const sectionsFound: string[] = [];
  const sectionsMissing: string[] = [];
  for (const s of SECTION_PATTERNS) {
    if (s.regex.test(clean)) sectionsFound.push(s.name);
    else sectionsMissing.push(s.name);
  }

  const actionVerbsFound = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, 'i').test(clean)
  );

  // Detect repeated 2-word phrases
  const tokens = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  const bigramCounts = new Map<string, number>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const phrase = `${tokens[i]} ${tokens[i + 1]}`;
    bigramCounts.set(phrase, (bigramCounts.get(phrase) ?? 0) + 1);
  }
  const repeatedPhrases = Array.from(bigramCounts.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([phrase, count]) => ({ phrase, count }));

  const formattingWarnings: string[] = [];
  if (words.length < 120) formattingWarnings.push('Resume text looks brief (under 120 words). Consider adding project or experience details.');
  if (words.length > 1100) formattingWarnings.push('Resume text exceeds 1,100 words. For most roles, concise 1–2 page CVs are easier to scan.');
  if (!hasEmail) formattingWarnings.push('No email address detected.');
  if (!hasPhone) formattingWarnings.push('No phone number detected.');
  if (!/\d+%|\b\d+\+\b|\bBDT\b|\b\d{4}\b/i.test(clean)) {
    formattingWarnings.push('Few dates or measurable figures detected. Add timelines and concrete outcomes where honest.');
  }

  // Job description keyword comparison
  const matchingKeywords: string[] = [];
  const missingKeywords: string[] = [];
  if (jobDescription.trim()) {
    const jdLower = jobDescription.toLowerCase();
    const targetSkills = new Set<string>();
    for (const sk of KNOWN_SKILLS) {
      if (jdLower.includes(sk)) targetSkills.add(sk);
    }
    // Also extract salient JD words appearing 2+ times
    const jdTokens = jdLower.replace(/[^a-z0-9+#.\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
    const jdFreq = new Map<string, number>();
    for (const w of jdTokens) jdFreq.set(w, (jdFreq.get(w) ?? 0) + 1);
    for (const [word, count] of Array.from(jdFreq.entries()).sort((a, b) => b[1] - a[1])) {
      if (targetSkills.size >= 18) break;
      if (count >= 2) targetSkills.add(word);
    }

    for (const kw of targetSkills) {
      if (lower.includes(kw)) matchingKeywords.push(kw);
      else missingKeywords.push(kw);
    }
  }

  const suggestions: string[] = [];
  if (sectionsMissing.length > 0) {
    suggestions.push(`Consider adding missing sections: ${sectionsMissing.slice(0, 3).join(', ')}.`);
  }
  if (actionVerbsFound.length < 4) {
    suggestions.push('Start experience or project bullets with clear action verbs (e.g., Built, Analyzed, Coordinated, Delivered).');
  }
  if (missingKeywords.length > 0) {
    suggestions.push(`Review missing terms from the target job description (${missingKeywords.slice(0, 5).join(', ')}) and include them only if accurate for your background.`);
  }
  if (!hasLink) {
    suggestions.push('Add a LinkedIn, GitHub, or portfolio link if relevant to your field.');
  }
  suggestions.push('Reminder: This rule-based check runs locally in your browser and does not guarantee ATS ranking or interview selection.');

  const sectionCoveragePercent = Math.round((sectionsFound.length / SECTION_PATTERNS.length) * 100);

  return {
    wordCount: words.length,
    charCount: clean.length,
    sectionsFound,
    sectionsMissing,
    contactDetails: { hasEmail, hasPhone, hasLink },
    actionVerbsFound,
    repeatedPhrases,
    formattingWarnings,
    matchingKeywords,
    missingKeywords,
    suggestions,
    sectionCoveragePercent,
  };
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt')) {
    return await file.text();
  }
  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value || '';
  }
  if (name.endsWith('.pdf')) {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');
      pages.push(pageText);
    }
    return pages.join('\n\n');
  }
  throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
}
