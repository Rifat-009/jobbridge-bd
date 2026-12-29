export interface ExchangeRates {
  base: string;
  rates: Record<string, number>;
  updatedAt: string;
  source: string;
  isLive: boolean;
}

const FX_CACHE_KEY = 'jobbridge_bd_fx_rates_v1';
const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';

export async function fetchExchangeRates(force = false): Promise<ExchangeRates | null> {
  if (!force) {
    try {
      const raw = sessionStorage.getItem(FX_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as ExchangeRates & { ts: number };
        if (Date.now() - cached.ts < FX_CACHE_TTL_MS && cached.rates?.BDT) {
          return {
            base: cached.base,
            rates: cached.rates,
            updatedAt: cached.updatedAt,
            source: cached.source,
            isLive: true,
          };
        }
      }
    } catch {
      // Ignore storage error
    }
  }

  try {
    const res = await fetch(FX_API_URL, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      result?: string;
      base_code?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (data.result !== 'success' || !data.rates || !data.rates.BDT) return null;

    const payload: ExchangeRates = {
      base: data.base_code || 'USD',
      rates: data.rates,
      updatedAt: data.time_last_update_utc || new Date().toUTCString(),
      source: 'ExchangeRate-API (open.er-api.com)',
      isLive: true,
    };

    try {
      sessionStorage.setItem(FX_CACHE_KEY, JSON.stringify({ ...payload, ts: Date.now() }));
    } catch {
      // Ignore storage quota error
    }

    return payload;
  } catch {
    return null;
  }
}

export function convertCurrencyToBDT(
  amount: number,
  currency: string,
  rates: ExchangeRates | null
): number | null {
  if (!rates || !Number.isFinite(amount) || amount <= 0) return null;
  const code = currency.trim().toUpperCase();
  if (code === 'BDT') return Math.round(amount);

  const bdtPerUsd = rates.rates.BDT;
  if (!bdtPerUsd || bdtPerUsd <= 0) return null;

  if (code === 'USD') {
    return Math.round(amount * bdtPerUsd);
  }

  const unitPerUsd = rates.rates[code];
  if (!unitPerUsd || unitPerUsd <= 0) return null;

  const usdValue = amount / unitPerUsd;
  return Math.round(usdValue * bdtPerUsd);
}

export function convertBetweenCurrencies(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: ExchangeRates | null
): number | null {
  if (!rates || !Number.isFinite(amount) || amount < 0) return null;
  const from = fromCurrency.trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (from === to) return amount;

  const fromRate = from === 'USD' ? 1 : rates.rates[from];
  const toRate = to === 'USD' ? 1 : rates.rates[to];
  if (!fromRate || !toRate) return null;

  return (amount / fromRate) * toRate;
}
