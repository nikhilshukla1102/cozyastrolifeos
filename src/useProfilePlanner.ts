import { useEffect, useState, type SetStateAction } from 'react';
import type { DailyWellnessLog, ExecutionGoal, PlannerTask, RemedyHabit } from './astro/plannerTypes';

interface PlannerData {
  tasks: PlannerTask[];
  wellnessMap: Record<string, DailyWellnessLog>;
  customHabits: RemedyHabit[];
  executionGoals: ExecutionGoal[];
}
const empty: PlannerData = { tasks: [], wellnessMap: {}, customHabits: [], executionGoals: [] };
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
    tasks: read('jyotish_kendra_tasks_v1', []),
    wellnessMap: read('jyotish_kendra_wellness_v1', {}),
    customHabits: read('jyotish_kendra_custom_habits_v1', []),
    executionGoals: read('cozyastro_lifeos_goals_v1', []),
  } };
}

export function useProfilePlanner(id: string) {
  const [planners, setPlanners] = useState(() => loadPlanners(id));
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(planners)); }
    catch { /* Continue in memory if storage is unavailable. */ }
  }, [planners]);

  function setter<K extends keyof PlannerData>(field: K) {
    return (next: SetStateAction<PlannerData[K]>) => setPlanners(all => {
      const current = all[id] || empty;
      const value = typeof next === 'function' ? next(current[field]) : next;
      return { ...all, [id]: { ...current, [field]: value } };
    });
  }
  return {
    ...(planners[id] || empty),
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
