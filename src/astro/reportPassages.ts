import {planningClock} from './chartGuidance';
import {localStamp,position,siderealLongitude,timelineFor} from './timeline';
import {signedDelta} from './timeAndAyanamsa';
import {aspectHouses} from './chartLayout';
import type {FullChartResult as Chart,ClassicalPlanetId as Planet} from './types';
import type {YearData} from './reportYears';

export type Passage={
  iso:string;date:string;time:string;planet:Planet;sign:number;house?:number;retro:boolean;
  kind:'ingress'|'station'|'contact'|'snapshot';target?:Planet;distance?:number;
};
const planets:Planet[]=['Sun','Mars','Mercury','Venus','Jupiter','Saturn','Rahu','Ketu'];

// Use the chart's full graha drishti offsets. Match the natal degree within
// the receiving sign so the date names a specific crossing, not a whole month.
export function passages(c:Chart,d:YearData){
  const clock=planningClock(c.profile);
  const {scan,events}=timelineFor(c,d.year);
  const hits:Passage[]=[];
  const targets=c.reliability.approximate?[]:c.planets.filter(p=>p.dignity!=='Outer');
  const house=(s:number)=>c.reliability.limited?undefined:(s+12-c.ascendantSignIndex)%12+1;
  function sample(ms:number){
    return {instant:new Date(ms),sky:planets.map(id=>{
      const p=position(ms,id,c);
      return {id,signIndex:p.sign,isRetrograde:p.retro,longitude:p.longitude,
        dignity:id==='Rahu'||id==='Ketu'?'Node' as const:'Neutral' as const};
    })};
  }
  const angles=planets.map(id=>targets.flatMap(p=>{
    // The nodes are always opposite. Keep their conjunctions instead of
    // counting the same axis twice as both a conjunction and opposition.
    const distances=id==='Rahu'||id==='Ketu'?[1]:[1,...aspectHouses(id)];
    return distances.map(distance=>({target:p.id as Planet,distance,lon:p.siderealLongitude-30*(distance-1)}));
  }));
  const day=86400000;
  let prev=sample(d.from-1);
  for(let t=d.from-1;t<d.until-1;t+=day){
    const cur=sample(Math.min(d.until-1,t+day));
    scan(prev,cur);
    for(const [i,p] of cur.sky.entries()){
      const before=prev.sky[i].longitude;
      for(const {distance,target,lon} of angles[i]){
        const left=signedDelta(before,lon),right=signedDelta(p.longitude,lon);
        if(Math.abs(left-right)>180||(left<0)===(right<0))continue;
        let lo=t,hi=cur.instant.getTime();
        while(hi-lo>1000){
          const mid=Math.floor((lo+hi)/2);
          if((signedDelta(siderealLongitude(mid,p.id,c),lon)<0)===(left<0))lo=mid;
          else hi=mid;
        }
        const state=position(hi,p.id,c);
        hits.push({...localStamp(clock,new Date(hi)),planet:p.id,kind:'contact',target,distance,
          sign:state.sign,house:house(state.sign),retro:state.retro});
      }
    }
    prev=cur;
  }
  for(const e of events){
    if(e.kind==='period'||Date.parse(e.iso)<d.from)continue;
    const id=e.planet as Planet;
    const p=position(Date.parse(e.iso),id,c);
    hits.push({iso:e.iso,date:e.date,time:e.time,planet:id,kind:e.kind,sign:p.sign,house:house(p.sign),retro:p.retro});
  }
  return hits.sort((a,b)=>a.iso.localeCompare(b.iso));
}
