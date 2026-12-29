import { useEffect, useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Search } from 'lucide-react';
import { LEARNING_RESOURCES } from '../data/career-paths/index.ts';
import { useApp } from '../app/AppContext.tsx';
import { listLearningProgress, upsertLearningProgress } from '../repositories/firestoreRepo.ts';

interface ResourceState {
  saved: boolean;
  completed: boolean;
  note: string;
}

const LOCAL_RES_KEY = 'jobbridge_resources_state_v1';

export function ResourcesPage() {
  const { user, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [stateMap, setStateMap] = useState<Record<string, ResourceState>>(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_RES_KEY) || '{}') as Record<string, ResourceState>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!user) return;
    void listLearningProgress(user.uid)
      .then((records) => {
        const next: Record<string, ResourceState> = {};
        for (const r of records) {
          if (r.itemType === 'resource') {
            next[r.itemId] = {
              saved: Boolean(r.saved),
              completed: Boolean(r.completed),
              note: r.note ?? '',
            };
          }
        }
        setStateMap((prev) => ({ ...prev, ...next }));
      })
      .catch(() => undefined);
  }, [user]);

  const updateState = async (itemId: string, patch: Partial<ResourceState>) => {
    const current = stateMap[itemId] ?? { saved: false, completed: false, note: '' };
    const nextItem = { ...current, ...patch };
    const nextMap = { ...stateMap, [itemId]: nextItem };
    setStateMap(nextMap);
    try {
      localStorage.setItem(LOCAL_RES_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore
    }
    if (user) {
      try {
        await upsertLearningProgress({
          userId: user.uid,
          itemId,
          itemType: 'resource',
          saved: nextItem.saved,
          completed: nextItem.completed,
          note: nextItem.note.slice(0, 1000),
        });
      } catch {
        showToast('Saved locally.', 'info');
      }
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEARNING_RESOURCES.filter((r) => {
      if (difficulty && r.difficulty !== difficulty) return false;
      if (!q) return true;
      return `${r.title} ${r.provider} ${r.topic} ${r.skills.join(' ')} ${r.description}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, difficulty]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Free Learning Resource Directory
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Curated official links to legitimate free learning platforms. Track completion and keep personal study notes.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by provider, topic, or skill..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((res) => {
          const st = stateMap[res.id] ?? { saved: false, completed: false, note: '' };
          return (
            <article
              key={res.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  {res.provider} · {res.topic} · {res.difficulty} · {res.costNote}
                </p>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">{res.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{res.description}</p>
                <p className="text-xs text-slate-500">Skills: {res.skills.join(', ')}</p>
                <input
                  value={st.note}
                  onChange={(e) => void updateState(res.id, { note: e.target.value })}
                  placeholder="Add personal study note..."
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void updateState(res.id, { saved: !st.saved })}
                    className={`inline-flex items-center gap-1 font-medium ${st.saved ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500'}`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${st.saved ? 'fill-current' : ''}`} />
                    {st.saved ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateState(res.id, { completed: !st.completed })}
                    className={`inline-flex items-center gap-1 font-medium ${st.completed ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {st.completed ? 'Completed' : 'Mark done'}
                  </button>
                </div>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
