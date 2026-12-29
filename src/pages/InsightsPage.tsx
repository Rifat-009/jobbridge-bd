import { useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../app/AppContext.tsx';
import { BANGLADESH_DIVISIONS } from '../data/bangladesh-locations/index.ts';
import { CATEGORY_MAP } from '../data/job-categories/index.ts';
import { formatBDT, humanizeLabel } from '../utils/format.ts';
import { convertBetweenCurrencies } from '../services/sources/currencyService.ts';

function EChartCard({
  title,
  meta,
  option,
  isDark,
}: {
  title: string;
  meta: string;
  option: echarts.EChartsOption;
  isDark: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current, isDark ? 'dark' : undefined);
    chart.setOption({
      backgroundColor: 'transparent',
      ...option,
    });
    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [option, isDark]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{meta}</p>
      <div ref={ref} className="mt-3 h-64 w-full" />
    </div>
  );
}

export function InsightsPage() {
  const { allJobs, localJobs, remoteJobs, remoteSourceCounts, exchangeRates, theme } = useApp();
  const [scope, setScope] = useState<'all' | 'local' | 'remote'>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [fxAmount, setFxAmount] = useState('1000');
  const [fxFrom, setFxFrom] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const mapRef = useRef<HTMLDivElement>(null);

  const dataset = useMemo(() => {
    const base = scope === 'local' ? localJobs : scope === 'remote' ? remoteJobs : allJobs;
    return base.filter((j) => {
      if (categoryFilter && j.categoryId !== categoryFilter) return false;
      if (experienceFilter && j.experienceLevel !== experienceFilter) return false;
      return true;
    });
  }, [scope, localJobs, remoteJobs, allJobs, categoryFilter, experienceFilter]);

  const disclosedLocalSalaries = useMemo(
    () => dataset.filter((j) => !j.isExternal && ((j.salaryMin ?? 0) > 0 || (j.salaryMax ?? 0) > 0)),
    [dataset]
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of dataset) {
      const label = CATEGORY_MAP.get(j.categoryId)?.nameEn || j.categoryId;
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [dataset]);

  const byDivision = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of dataset) {
      const div = j.locationDivision || 'Unspecified';
      map.set(div, (map.get(div) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const byExperience = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of dataset) {
      const label = humanizeLabel(j.experienceLevel);
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const byJobType = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of dataset) {
      const label = humanizeLabel(j.jobType);
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [dataset]);

  const topSkills = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of dataset) {
      for (const sk of j.skills ?? []) {
        const clean = sk.trim();
        if (!clean) continue;
        map.set(clean, (map.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [dataset]);

  const salaryRangeStats = useMemo(() => {
    if (disclosedLocalSalaries.length === 0) return null;
    const mins = disclosedLocalSalaries.map((j) => j.salaryMin || j.salaryMax || 0).filter((n) => n > 0);
    const maxs = disclosedLocalSalaries.map((j) => j.salaryMax || j.salaryMin || 0).filter((n) => n > 0);
    return {
      count: disclosedLocalSalaries.length,
      min: Math.min(...mins),
      max: Math.max(...maxs),
    };
  }, [disclosedLocalSalaries]);

  // Leaflet Bangladesh Division Map
  useEffect(() => {
    if (!mapRef.current) return;
    const map = L.map(mapRef.current, { scrollWheelZoom: false }).setView([23.685, 90.3563], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const divCounts = new Map<string, number>();
    for (const j of localJobs) {
      divCounts.set(j.locationDivision, (divCounts.get(j.locationDivision) ?? 0) + 1);
    }

    for (const div of BANGLADESH_DIVISIONS) {
      const count = divCounts.get(div.name) ?? 0;
      const radius = Math.max(7, Math.min(26, 7 + count * 3));
      L.circleMarker([div.lat, div.lng], {
        radius,
        color: '#0f766e',
        fillColor: count > 0 ? '#0d9488' : '#94a3b8',
        fillOpacity: count > 0 ? 0.55 : 0.25,
        weight: 2,
      })
        .bindPopup(`<strong>${div.name} Division</strong><br/>${count} approved local listing(s)`)
        .addTo(map);
    }

    return () => {
      map.remove();
    };
  }, [localJobs]);

  const sourceBreakdown = useMemo(() => {
    const entries = Object.entries(remoteSourceCounts);
    if (localJobs.length > 0) entries.push(['Local Approved', localJobs.length]);
    return entries.sort((a, b) => b[1] - a[1]);
  }, [remoteSourceCounts, localJobs.length]);

  const fxResult = useMemo(() => {
    const num = Number(fxAmount);
    if (!Number.isFinite(num) || num < 0) return null;
    return convertBetweenCurrencies(num, fxFrom, 'BDT', exchangeRates);
  }, [fxAmount, fxFrom, exchangeRates]);

  const sourceMeta = `n=${dataset.length} records · Source: ${
    scope === 'local'
      ? 'Approved Local Employer Submissions'
      : scope === 'remote'
      ? 'Himalayas, Jobicy, Remotive, RemoteOK, Arbeitnow & WWR RSS'
      : 'Approved Local + 6 Permitted Public Job Feeds'
  }`;

  const isDark = theme === 'dark';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Salary & Job Market Insights
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Every metric below is calculated strictly from currently loaded records. JobBridge BD never invents market averages or national salary claims.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as typeof scope)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Loaded ({allJobs.length})</option>
            <option value="local">Local Approved ({localJobs.length})</option>
            <option value="remote">Remote API Feeds ({remoteJobs.length})</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Categories</option>
            {Array.from(CATEGORY_MAP.values()).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn}
              </option>
            ))}
          </select>
          <select
            value={experienceFilter}
            onChange={(e) => setExperienceFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All Experience</option>
            <option value="internship">Internship</option>
            <option value="entry-level">Entry-level</option>
            <option value="1-2-years">1–2 years</option>
            <option value="3-5-years">3–5 years</option>
            <option value="senior">Senior</option>
          </select>
        </div>
      </div>

      {/* Honest Summary Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total Loaded Records', value: String(dataset.length) },
          { label: 'Approved Local Jobs', value: String(localJobs.length) },
          { label: 'External Remote Feed', value: String(remoteJobs.length) },
          {
            label: 'Employer-Disclosed Salaries (BDT)',
            value: salaryRangeStats
              ? `${formatBDT(salaryRangeStats.min)} – ${formatBDT(salaryRangeStats.max)} (n=${salaryRangeStats.count})`
              : 'Insufficient sample (n=0)',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {dataset.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No records match the current filter. Charts require real approved listings or live remote feed data.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <EChartCard
            title="Jobs by Category"
            meta={sourceMeta}
            isDark={isDark}
            option={{
              tooltip: { trigger: 'axis' },
              grid: { left: 130, right: 20, top: 15, bottom: 30 },
              xAxis: { type: 'value', minInterval: 1 },
              yAxis: { type: 'category', data: byCategory.map((x) => x[0]).reverse() },
              series: [
                {
                  type: 'bar',
                  data: byCategory.map((x) => x[1]).reverse(),
                  itemStyle: { color: '#0f766e', borderRadius: [0, 4, 4, 0] },
                },
              ],
            }}
          />

          <EChartCard
            title="Jobs by Location / Division"
            meta={sourceMeta}
            isDark={isDark}
            option={{
              tooltip: { trigger: 'axis' },
              grid: { left: 95, right: 20, top: 15, bottom: 30 },
              xAxis: { type: 'value', minInterval: 1 },
              yAxis: { type: 'category', data: byDivision.map((x) => x[0]).reverse() },
              series: [
                {
                  type: 'bar',
                  data: byDivision.map((x) => x[1]).reverse(),
                  itemStyle: { color: '#0d9488', borderRadius: [0, 4, 4, 0] },
                },
              ],
            }}
          />

          <EChartCard
            title="Job Types Distribution"
            meta={sourceMeta}
            isDark={isDark}
            option={{
              tooltip: { trigger: 'item' },
              series: [
                {
                  type: 'pie',
                  radius: ['42%', '70%'],
                  data: byJobType.map(([name, value]) => ({ name, value })),
                },
              ],
            }}
          />

          <EChartCard
            title="Experience Levels"
            meta={sourceMeta}
            isDark={isDark}
            option={{
              tooltip: { trigger: 'axis' },
              grid: { left: 40, right: 20, top: 15, bottom: 55 },
              xAxis: {
                type: 'category',
                data: byExperience.map((x) => x[0]),
                axisLabel: { rotate: 20 },
              },
              yAxis: { type: 'value', minInterval: 1 },
              series: [
                {
                  type: 'bar',
                  data: byExperience.map((x) => x[1]),
                  itemStyle: { color: '#0284c7', borderRadius: [4, 4, 0, 0] },
                },
              ],
            }}
          />

          {topSkills.length > 0 && (
            <div className="lg:col-span-2">
              <EChartCard
                title="Most Mentioned Skills in Loaded Listings"
                meta={`${sourceMeta} · Counts reflect tagged skills only`}
                isDark={isDark}
                option={{
                  tooltip: { trigger: 'axis' },
                  grid: { left: 45, right: 20, top: 15, bottom: 55 },
                  xAxis: {
                    type: 'category',
                    data: topSkills.map((x) => x[0]),
                    axisLabel: { rotate: 18 },
                  },
                  yAxis: { type: 'value', minInterval: 1 },
                  series: [
                    {
                      type: 'bar',
                      data: topSkills.map((x) => x[1]),
                      itemStyle: { color: '#0f766e', borderRadius: [4, 4, 0, 0] },
                    },
                  ],
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Free Reference Currency Converter (USD/EUR/GBP -> BDT) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Remote Salary Converter (to BDT)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {exchangeRates
                ? `Live reference rates via ${exchangeRates.source}`
                : 'Reference FX rates currently unavailable (offline or blocked).'}
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={fxAmount}
              onChange={(e) => setFxAmount(e.target.value)}
              aria-label="Amount"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
            <select
              value={fxFrom}
              onChange={(e) => setFxFrom(e.target.value as typeof fxFrom)}
              aria-label="Currency"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Approximate BDT equivalent</p>
            <p className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums dark:text-teal-400">
              {fxResult !== null ? formatBDT(Math.round(fxResult)) : '—'}
            </p>
            {exchangeRates?.rates?.BDT && (
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                1 USD ≈ {exchangeRates.rates.BDT.toFixed(2)} BDT · Updated {exchangeRates.updatedAt.slice(0, 16)}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Live Feed Source Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Deduplicated record counts across permitted free public APIs and approved local submissions.
            </p>
          </div>
          {sourceBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">No feed sources loaded yet.</p>
          ) : (
            <dl className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {sourceBreakdown.map(([name, count]) => (
                <div key={name} className="flex items-center justify-between py-2">
                  <dt className="font-medium text-slate-800 dark:text-slate-200">{name}</dt>
                  <dd className="font-mono text-slate-600 tabular-nums dark:text-slate-300">{count} open</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Bangladesh Division Map (Leaflet + OpenStreetMap attribution) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Bangladesh Division Distribution Map
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Displays approved local listings across Bangladesh’s 8 divisions · Map data © OpenStreetMap contributors
          </p>
        </div>
        <div ref={mapRef} className="h-80 w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700" />
      </section>
    </div>
  );
}
