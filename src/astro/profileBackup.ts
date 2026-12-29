import { validCoordinates } from './birthplace';
import { workContexts } from './lifeReport';
import type { BirthProfile } from './types';
import type { PlannerData } from '../useProfilePlanner';

export function makeBackup(profile:BirthProfile,data:PlannerData) {
  return JSON.stringify({format:'cozyastro-profile-1',profile,data},null,2);
}

export function readBackup(raw:string):{profile:BirthProfile;data:PlannerData} {
  const fail=()=>{throw Error('Choose a valid CozyAstro profile backup.')};
  if (raw.length>8_000_000) fail();
  const parsed=JSON.parse(raw);
  if (parsed?.format!=='cozyastro-profile-1') fail();
  const p:BirthProfile=parsed.profile;
  const d:PlannerData=parsed.data;
  const str=(s:unknown)=>typeof s==='string';
  function placeValid(v:NonNullable<BirthProfile['planningPlace']>) {
    return v && str(v.placeName) && str(v.timezoneId) && validCoordinates(v.latitude,v.longitude) &&
      Number.isInteger(v.utcOffsetMinutes) && v.utcOffsetMinutes>=-720 && v.utcOffsetMinutes<=840;
  }
  if (!placeValid(p) || !str(p.name) || !p.name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
    || !/^\d\d:\d\d(:\d\d)?$/.test(p.time) || !Number.isFinite(Date.parse(p.date+'T'+p.time+'Z'))
    || (p.gender && !['male','female','non_binary','prefer_not_to_say'].includes(p.gender))
    || (p.uncertaintyMinutes!=null && ![0,5,15,30,60,120].includes(p.uncertaintyMinutes))
    || (p.planningPlace && !placeValid(p.planningPlace))) fail();
  if (!d || !workContexts.includes(d.work) || ![d.tasks,d.customHabits,d.journal,d.executionGoals].every(Array.isArray)
    || !d.wellnessMap || typeof d.wellnessMap !== 'object') fail();
  for (const t of d.tasks) {
    if (![t.id,t.title,t.dateYmd,t.category,t.timeWindow,t.notes??'',t.source??''].every(str) ||
      !['money','career','health','remedy','personal'].includes(t.category)) fail();
  }
  for (const h of d.customHabits) if (![h.id,h.title,h.timeSlot,h.durationLabel,h.planet,h.whyChart].every(str)) fail();
  for (const g of d.executionGoals) if (![g.id,g.desire,g.friction,g.microStep,g.category].every(str)) fail();
  for (const l of Object.values(d.wellnessMap)) {
    if (!Array.isArray(l.completedHabitIds) || !str(l.journalEntry) || !str(l.mood) || !str(l.gymType) ||
      ![l.waterGlasses,l.sleepHours,l.sleepQuality,l.energy,l.gymMinutes].every(Number.isFinite)) fail();
  }
  for (const e of d.journal) {
    const s=e.snapshot;
    if (s.checkIns!=null && (!Array.isArray(s.checkIns) || !s.checkIns.every(str))) fail();
    if (![e.id,e.note,e.created,e.context,e.zone,e.version,e.outcome,s.id,s.title,s.headline,s.summary,s.question,s.action,s.caution,s.timing,s.date,s.until,s.basis,s.status].every(str) ||
      !Array.isArray(s.evidence) || !s.evidence.every(str) || !Array.isArray(s.changes) || !s.changes.every(t=>[t.title,t.date,t.time].every(str))) fail();
  }
  // Import as a separate profile. Never replace a local user with an ID from a file.
  return {profile:{...p,id:'restored-'+(crypto.randomUUID?.() ?? Date.now()),name:p.name+' (restored)'},data:d};
}
