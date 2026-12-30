import { BODY_LIST, computeTrueNodeTropical, computeMeanNodeTropical, getBodyEcliptic } from './ephemeris';
import { computeAyanamsa, dateToJulianDay, norm360, signedDelta } from './timeAndAyanamsa';
import { planningClock } from './chartGuidance';
import { RASHIS } from './constants';
import type { FullChartResult, PlanetPosition, PlanetId } from './types';

export type SkyChange = {
  iso: string; date: string; time: string; title: string;
  kind: 'ingress' | 'station' | 'period'; planet: string; house?: number;
};

export function localStamp(clock: ReturnType<typeof planningClock>, date: Date) {
  const local = new Date(date.getTime() + clock.offsetAt(date)*60000).toISOString();
  return {iso: date.toISOString(), date: local.slice(0,10), time: local.slice(11,16)};
}

// Same ephemeris, ayanamsa and centered speed measurement as the chart.
// Only evaluate the planet whose state changed during the sample interval.
export function siderealLongitude(ms: number, id: PlanetId, c: FullChartResult) {
  const t = new Date(ms);
  const jd = dateToJulianDay(t);
  const body = BODY_LIST.find(x=>x.id === id)?.body;
  const tropical = body ? getBodyEcliptic(body,t).lon :
    (c.settings.nodeType === 'true' ? computeTrueNodeTropical(t) : computeMeanNodeTropical(jd)) + (id === 'Ketu' ? 180 : 0);
  return norm360(tropical-computeAyanamsa(jd,c.settings.ayanamsa));
}

export function position(ms: number, id: PlanetId, c: FullChartResult) {
  const body = BODY_LIST.find(x=>x.id === id)?.body;
  const longitude=siderealLongitude(ms,id,c);
  const sign=Math.floor(longitude/30);
  const retro = body ? signedDelta(getBodyEcliptic(body,new Date(ms+3600000)).lon,getBodyEcliptic(body,new Date(ms-3600000)).lon)<0 : false;
  return {sign,retro,longitude};
}

export function timelineFor(c: FullChartResult, year: number) {
  const clock = planningClock(c.profile);
  const events: SkyChange[] = [];
  function push(event: SkyChange) {
    if (event.date>=year+'-01-01' && event.date<=(year+1)+'-02-15') events.push(event);
  }
  if (!c.reliability.approximate) {
    for (const maha of c.vimshottariDashas) {
      for (const antar of maha.children || []) {
        if (antar.startDate <= c.utcIso) continue;
        push({...localStamp(clock,new Date(antar.startDate)), kind:'period', planet:antar.lord,
          title: 'Dasha · '+maha.lord+' / '+antar.lord+' begins'});
      }
    }
  }
  type Sample = {instant:Date; sky:Pick<PlanetPosition,'id'|'signIndex'|'dignity'|'isRetrograde'>[]};
  function scan(a: Sample, b: Sample) {
    for (const [i,p] of b.sky.entries()) {
      if (p.dignity === 'Outer') continue;
      const prior = a.sky[i];
      for (const kind of ['ingress','station'] as const) {
        if (kind === 'ingress' ? prior.signIndex === p.signIndex : p.dignity === 'Node' || p.isRetrograde === prior.isRetrograde) continue;
        let lo=a.instant.getTime(), hi=b.instant.getTime();
        while (hi-lo > 1000) {
          const mid=Math.floor((hi+lo)/2);
          const pos=position(mid,p.id,c);
          if (kind === 'ingress' ? pos.sign === prior.signIndex : pos.retro === prior.isRetrograde) lo=mid;
          else hi=mid;
        }
        const sign=position(hi,p.id,c).sign;
        const house=c.reliability.limited ? undefined : (sign+12-c.ascendantSignIndex)%12+1;
        const verb=kind === 'ingress' ? 'enters' : p.isRetrograde ? 'turns retrograde in' : 'turns direct in';
        push({...localStamp(clock,new Date(hi)),planet:p.id,kind,house,
          title:`${p.id} ${verb} ${RASHIS[sign].name}${house ? ' · H'+house : ''}`});
      }
    }
  }
  return {events,scan};
}

// Use the same crossing refinement as the daily planner without calculating
// thousands of irrelevant Moon events or building a full planner per year.
export function slowChanges(c:FullChartResult,year:number,from:number,until:number) {
  const {events,scan}=timelineFor(c,year);
  const sample=(ms:number)=>({
    instant:new Date(ms),
    sky:(['Jupiter','Saturn'] as const).map(id=>{
      const p=position(ms,id,c);
      return {id,signIndex:p.sign,isRetrograde:p.retro,dignity:'Neutral' as const};
    })
  });
  let prev=sample(from);
  for(let t=from;t<until;t+=86400000){
    const next=sample(Math.min(until-1,t+86400000));
    scan(prev,next);
    prev=next;
  }
  return events.filter(e=>e.kind!=='period').sort((a,b)=>a.iso.localeCompare(b.iso));
}
