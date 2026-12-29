import type { JournalEntry, WorkContext } from './astro/lifeReport';
import { useEffect, useState, type SetStateAction } from 'react';
import type { DailyWellnessLog, ExecutionGoal, PlannerTask, RemedyHabit } from './astro/plannerTypes';

export interface PlannerData {
  journal: JournalEntry[];
  work: WorkContext;
  tasks: PlannerTask[];
  wellnessMap: Record<string, DailyWellnessLog>;
  customHabits: RemedyHabit[];
  executionGoals: ExecutionGoal[];
}
const empty: PlannerData = { journal: [], work:'Exploring', tasks: [], wellnessMap: {}, customHabits: [], executionGoals: [] };
const key = 'cozyastro_profile_planners_v2';

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
}

function loadPlanners(activeId: string): Record<string, PlannerData> {
  const saved = read<Record<string, PlannerData> | null>(key, null);
  if (saved) return saved;
  if (!activeId) return {};
  // The original storage had no ownership information. Keep that data together
  // under the last active profile and leave the original keys intact as backup.
  return { [activeId]: {
    ...empty,
    tasks: read('jyotish_kendra_tasks_v1', []),
    wellnessMap: read('jyotish_kendra_wellness_v1', {}),
    customHabits: read('jyotish_kendra_custom_habits_v1', []),
    executionGoals: read('cozyastro_lifeos_goals_v1', []),
  } };
}

export function useProfilePlanner(id: string) {
  const [planners, setPlanners] = useState(() => loadPlanners(id));
  const [storageError,setStorageError]=useState(false);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(planners)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [planners]);

  function setter<K extends keyof PlannerData>(field: K) {
    return (next: SetStateAction<PlannerData[K]>) => setPlanners(all => {
      const current = {...empty,...all[id]};
      const value = typeof next === 'function' ? next(current[field]) : next;
      return { ...all, [id]: { ...current, [field]: value } };
    });
  }
  return {
    ...empty, ...planners[id], storageError,
    data:{...empty,...planners[id]},
    setJournal:setter('journal'), setWork:setter('work'),
    importPlanner(profileId:string,data:PlannerData) {
      setPlanners(all=>({...all,[profileId]:data}));
    },
    setTasks: setter('tasks'), setWellnessMap: setter('wellnessMap'),
    setCustomHabits: setter('customHabits'), setExecutionGoals: setter('executionGoals'),
    removePlanner(profileId: string) {
      setPlanners(all => {
        const updated = { ...all };
        delete updated[profileId];
        return updated;
      });
    },
  };
}
