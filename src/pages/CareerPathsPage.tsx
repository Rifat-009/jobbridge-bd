import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, ExternalLink, Square } from 'lucide-react';
import { CAREER_PATHS, LEARNING_RESOURCES } from '../data/career-paths/index.ts';
import { useApp } from '../app/AppContext.tsx';
import { listLearningProgress, upsertLearningProgress } from '../repositories/firestoreRepo.ts';

const LOCAL_ROADMAP_KEY = 'jobbridge_roadmap_progress_v1';

export function CareerPathsPage() {
  const { user, language, allJobs, showToast } = useApp();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('path') || CAREER_PATHS[0].id;
  const activePath = CAREER_PATHS.find((p) => p.id === selectedId) ?? CAREER_PATHS[0];

  const [completedMap, setCompletedMap] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_ROADMAP_KEY) || '{}') as Record<string, string[]>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!user) return;
    void listLearningProgress(user.uid)
      .then((records) => {
        const next: Record<string, string[]> = {};
        for (const r of records) {
          if (r.itemType === 'roadmap' && Array.isArray(r.completedSkills)) {
            next[r.itemId] = r.completedSkills;
          }
        }
        setCompletedMap((prev) => ({ ...prev, ...next }));
      })
      .catch(() => undefined);
  }, [user]);

  const completedSkills = completedMap[activePath.id] ?? [];
  const allPathSkills = [...activePath.beginnerSkills, ...activePath.intermediateSkills, ...activePath.advancedSkills];
  const progressPct = allPathSkills.length
    ? Math.round((completedSkills.filter((s) => allPathSkills.includes(s)).length / allPathSkills.length) * 100)
    : 0;

  // Aggregated skill mentions from actual loaded job listings
  const liveDemandMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of allJobs) {
      for (const sk of job.skills ?? []) {
        const key = sk.toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  }, [allJobs]);

  const toggleSkill = async (skill: string) => {
    const prev = completedMap[activePath.id] ?? [];
    const next = prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill];
    const updatedMap = { ...completedMap, [activePath.id]: next };
    setCompletedMap(updatedMap);
    try {
      localStorage.setItem(LOCAL_ROADMAP_KEY, JSON.stringify(updatedMap));
    } catch {
      // Ignore
    }
    if (user) {
      try {
        await upsertLearningProgress({
          userId: user.uid,
          itemId: activePath.id,
          itemType: 'roadmap',
          completedSkills: next.slice(0, 40),
        });
      } catch {
        showToast('Progress saved locally.', 'info');
      }
    }
  };

  const linkedResources = LEARNING_RESOURCES.filter((r) => activePath.resourceIds.includes(r.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Career Roadmap Explorer
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Structured learning guides for 14 common career paths. Requirements vary by employer; check real listings to prioritize skills.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-2 divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
            {CAREER_PATHS.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => setParams({ path: cp.id })}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors rounded-lg ${
                  cp.id === activePath.id
                    ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <span>{language === 'bn' ? cp.titleBn : cp.title}</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {Math.round(
                    ((completedMap[cp.id]?.length ?? 0) /
                      (cp.beginnerSkills.length + cp.intermediateSkills.length + cp.advancedSkills.length)) *
                      100
                  )}
                  %
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">{activePath.category}</p>
                <h2 className="font-display mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                  {language === 'bn' ? activePath.titleBn : activePath.title}
                </h2>
              </div>
              <span className="font-mono text-lg font-bold text-teal-700 tabular-nums dark:text-teal-400">
                {progressPct}% complete
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activePath.overview}
            </p>
            <div className="mt-4 h-2 w-full rounded bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded bg-teal-700 transition-all dark:bg-teal-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {([
              { label: 'Beginner Skills', list: activePath.beginnerSkills },
              { label: 'Intermediate Skills', list: activePath.intermediateSkills },
              { label: 'Advanced Skills', list: activePath.advancedSkills },
            ] as const).map((tier) => (
              <div key={tier.label} className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{tier.label}</h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {tier.list.map((skill) => {
                    const checked = completedSkills.includes(skill);
                    const mentions = liveDemandMap.get(skill.toLowerCase()) ?? 0;
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => void toggleSkill(skill)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-teal-600/50 dark:border-slate-800"
                      >
                        <span className="flex items-center gap-2">
                          {checked ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span className={checked ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}>
                            {skill}
                          </span>
                        </span>
                        {mentions > 0 && (
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                            {mentions} live
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-4 md:grid-cols-2 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-semibold">Suggested Portfolio Projects</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activePath.suggestedProjects.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Portfolio Tips</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activePath.portfolioTips.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>

            {linkedResources.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                <h3 className="text-sm font-semibold">Free Recommended Resources</h3>
                <div className="mt-2 space-y-2">
                  {linkedResources.map((r) => (
                    <a
                      key={r.id}
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:border-teal-600/50 dark:border-slate-800"
                    >
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">{r.provider}:</strong> {r.title}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
