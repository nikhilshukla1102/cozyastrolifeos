import { chapters } from '../astro/lifeReport';
import { RASHIS } from '../astro/constants';
import { computeTransits } from '../astro/engine';
import { planningClock, periodAt } from '../astro/chartGuidance';
import { chartAspects, chartBodies } from '../astro/chartLayout';
import { gochara, lordRole } from '../astro/readingRules';
import { requestFor, span } from '../astro/readingRequest';
import type { FullChartResult } from '../astro/types';

// A projection, never a serialized profile. Avoid spreading objects from the
// planner: they can contain free text, names, precise places and private notes.
export function chartContext(c:FullChartResult, question:string, selected:string, today:string, prior?:string) {
  const { limited, approximate, stableSigns, stableDivisions } = c.reliability;
  const req = requestFor(question,span(selected),today,undefined,prior?.split(',')[0] || 'self');
  const topics = chapters.filter(ch=>req.topics.includes(ch.id));
  const houses = [...new Set([...topics.map(ch=>ch.house),...(req.house?[req.house]:[])])];
  const clock = planningClock(c.profile);
  const date = req.windows[0].start;
  const planets = c.planets.filter(p=>p.dignity!=='Outer' && stableSigns.includes(p.id));
  const natal = planets.map(p=>limited ? [p.id,p.signName] : approximate ?
    [p.id,p.signName,p.houseNumber] :
    [p.id,p.signName,p.houseNumber,+p.degreeInSign.toFixed(2),p.nakshatra.name,p.nakshatra.pada,
      p.dignity,p.isRetrograde,p.isCombust]);
  const base = {
    version:1, date, topic:req.topics.join(','), engine:c.engineVersion,
    ayanamsa:c.settings.ayanamsa, nodes:c.settings.nodeType,
    windows:req.windows.map(w=>[w.start,w.end]), limited, approximate,
    natalColumns:limited?'planet,sign':approximate?'planet,sign,house':
      'planet,sign,house,degree,nakshatra,pada,dignity,retrograde,combust',
    natal,
  };
  if(limited) return {...base, snapshots:[]};

  const days = [...new Set(req.windows.flatMap(w=>[w.start,w.end]))];
  const snapshots = days.map(day=>{
    const noon = clock.noon(day);
    const lords = periodAt(c,noon).lords;
    const sky = computeTransits(noon,c.settings,c.ascendantSignIndex).planets;
    return {
      day, vimshottari:lords,
      periodLinks:lords.map(id=>lordRole(c,id,houses)?.description),
      transits:sky.filter(p=>p.dignity!=='Outer').map(p=>{
        const rule=gochara(c,p);
        return [p.id,p.signName,p.houseNumber,p.isRetrograde,rule?.fromMoon,rule?.supportive];
      }),
    };
  });
  const divisions = [...new Set([...topics.map(t=>t.division),'D9' as const,'D10' as const])];
  const aspects = chartAspects(chartBodies(c.divisionalCharts.D1,c.planets,[]),false);
  const detail = {
    ...base, wholeSignAscendant:RASHIS[c.ascendantSignIndex].name,
    topics:topics.map(t=>({area:t.id,house:t.house,lord:RASHIS[(c.ascendantSignIndex+t.house-1)%12].lord,
      indicators:t.indicators, division:stableDivisions.includes(t.division)?t.division:undefined})),
    houseLordsFrom1:Array.from({length:12},(_,i)=>RASHIS[(c.ascendantSignIndex+i)%12].lord),
    aspectsToHouse:aspects.map(a=>[a.source.id,a.targetHouse]),
    stableDivisions:Object.fromEntries(divisions.filter(d=>stableDivisions.includes(d)).map(d=>
      [d,c.divisionalCharts[d].placements.filter(p=>p.id==='Ascendant'||planets.some(x=>x.id===p.id))
        .map(p=>[p.id,p.signName,p.houseNumber])])),
    strength:approximate?undefined:c.shadbala.map(s=>[s.planet,s.status]),
    sarvaFromAries:approximate?undefined:c.ashtakavarga.sarva,
    yogas:approximate?undefined:c.yogas.filter(y=>y.present && y.strength!=='Cancelled').map(y=>
      [y.name,y.strength,y.involvedPlanets]).slice(0,10),
    transitColumns:'planet,sign,house,retrograde,housesFromMoon,supportiveFromMoon',
    snapshots,
  };
  return detail;
}
