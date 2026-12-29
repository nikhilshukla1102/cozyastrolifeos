// Adapted from Rashisvara 84fb88c (MIT) and @prisri/jyotish b505588 (ISC).
// Copyright (c) 2026 Rizzon and Copyright (c) 2026, Priyansh Srivastava.
// Full license notices in public/third-party-readings.txt.
import { RASHIS } from './constants';
import type { ClassicalPlanetId as Planet, FullChartResult, PlanetPosition } from './types';
import type { Horizon } from './readingRequest';

// Rashisvara js/outlook.js PLANET_W and GOCHARA_FAV, keyed by CozyAstro planet IDs.
// Use the weights for ordering explanations only. No score spreading or probabilities.
const weight:Record<Planet,number[]>={
  Sun:[1,1,.8,.4], Moon:[3,1.5,.7,.2], Mars:[1,1,.8,.6], Mercury:[1,1,.8,.4],
  Jupiter:[1.2,1.5,2,3], Venus:[1,1,.8,.6], Saturn:[1.2,1.5,2,3], Rahu:[.6,.8,1.2,2], Ketu:[.6,.8,1.2,2],
};
const favorable:Record<Planet,number[]>={
  Sun:[3,6,10,11], Moon:[1,3,6,7,10,11], Mars:[3,6,11], Mercury:[2,4,6,8,10,11],
  Jupiter:[2,5,7,9,11], Venus:[1,2,3,4,5,8,9,11,12], Saturn:[3,6,11], Rahu:[3,6,11], Ketu:[3,6,11],
};
export function transitWeight(id:string,period:Horizon){
  const index=period==='day'?0:period==='week'?1:period==='month'?2:3;
  return weight[id as Planet]?.[index]??0;
}
export function gochara(c:FullChartResult,p:PlanetPosition){
  const moon=c.planets.find(x=>x.id==='Moon')!;
  const id=p.id as Planet;
  if(!c.reliability.stableSigns.includes('Moon')||!favorable[id])return;
  const fromMoon=(p.signIndex-moon.signIndex+12)%12+1;
  const fromAsc=c.reliability.limited?undefined:(p.signIndex-c.ascendantSignIndex+12)%12+1;
  const supportive=favorable[id].includes(fromMoon);
  const points=c.reliability.approximate||id==='Rahu'||id==='Ketu'?undefined:c.ashtakavarga.bhinna[id]?.[p.signIndex];
  return {fromMoon,fromAsc,supportive,points};
}

// Adapted from Jyotish src/predictions/dasha_timeline.ts, ruledBy and theme.
// Work from the supplied period, even when a different period is current today.
export function lordRole(c:FullChartResult,id:string,relevant:number[]){
  const p=c.planets.find(x=>x.id===id);
  if(!p||c.reliability.limited)return;
  const ruled=Array.from({length:12},(_,i)=>i+1).filter(h=>RASHIS[(c.ascendantSignIndex+h-1)%12].lord===id);
  const linked=relevant.some(h=>ruled.includes(h)||p.houseNumber===h);
  const mixed=[6,8,12].includes(p.houseNumber)||p.dignity==='Debilitated'||p.isCombust||ruled.some(h=>[6,8,12].includes(h));
  const ownership=ruled.length?'rules '+ruled.map(h=>'H'+h).join(' and '):'takes its sign from '+RASHIS[p.signIndex].lord;
  return {linked,mixed,description:id+' occupies '+p.signName+' H'+p.houseNumber+' and '+ownership+'. '+
    (linked ? mixed?'This is a direct link with competing demands.':'This directly connects to the question.':'Its connection to this topic is indirect.')};
}
