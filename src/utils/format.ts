const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatBDT(amount?: number | null): string {
  if (amount == null || Number.isNaN(amount) || amount <= 0) return '';
  try {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `BDT ${Math.round(amount).toLocaleString('en-US')}`;
  }
}

export function formatSalaryRange(
  min?: number,
  max?: number,
  currency = 'BDT',
  period = 'monthly',
  fallbackText?: string
): string {
  if (fallbackText && fallbackText.trim()) return fallbackText.trim();
  const hasMin = typeof min === 'number' && min > 0;
  const hasMax = typeof max === 'number' && max > 0;
  if (!hasMin && !hasMax) return '';
  const fmt = (n: number) =>
    currency === 'BDT' ? formatBDT(n) : `${currency} ${Math.round(n).toLocaleString('en-US')}`;
  const periodLabel =
    period === 'monthly' ? '/mo' : period === 'yearly' ? '/yr' : period === 'hourly' ? '/hr' : '';
  if (hasMin && hasMax && min !== max) return `${fmt(min!)} – ${fmt(max!)}${periodLabel}`;
  return `${fmt(hasMin ? min! : max!)}${periodLabel}`;
}

export function formatDateDhaka(input?: string | Date | { toDate?: () => Date } | null): string {
  if (!input) return '';
  let date: Date;
  if (typeof input === 'object') {
    if ('toDate' in input && typeof input.toDate === 'function') {
      date = input.toDate();
    } else if (input instanceof Date) {
      date = input;
    } else {
      return '';
    }
  } else {
    date = new Date(input);
  }
  if (Number.isNaN(date.getTime())) return String(input);
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Dhaka',
    }).formatToParts(date);
    const day = parts.find((p) => p.type === 'day')?.value ?? String(date.getDate()).padStart(2, '0');
    const month = parts.find((p) => p.type === 'month')?.value ?? MONTHS[date.getMonth()];
    const year = parts.find((p) => p.type === 'year')?.value ?? String(date.getFullYear());
    return `${day} ${month} ${year}`;
  } catch {
    return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }
}

export function isValidSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  return isValidSafeUrl(url) ? url.trim() : undefined;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120) || 'job-listing';
}

export function buildDuplicateKey(title: string, companyName: string, district: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').trim();
  return `${norm(companyName)}::${norm(title)}::${norm(district)}`.slice(0, 240);
}

export function isDeadlineExpired(deadline?: string | null, referenceDate = new Date()): boolean {
  if (!deadline || !deadline.trim()) return false;
  const parsed = new Date(`${deadline.trim()}T23:59:59+06:00`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date(deadline);
    if (Number.isNaN(fallback.getTime())) return false;
    return fallback.getTime() < referenceDate.getTime();
  }
  return parsed.getTime() < referenceDate.getTime();
}

export function daysUntilDeadline(deadline?: string | null, referenceDate = new Date()): number | null {
  if (!deadline || !deadline.trim()) return null;
  const parsed = new Date(`${deadline.trim()}T23:59:59+06:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.ceil((parsed.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
}

export function humanizeLabel(value?: string): string {
  if (!value) return '';
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  const cleaned = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned;
}

export function makeSafeDocId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}
