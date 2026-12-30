// MIT, Copyright (c) 2014–2022 VedAstro @ VedAstro.org.
// TypeScript adaptations from 4d14da8. See public/third-party-readings.txt.
import type {ClassicalPlanetId as Planet,FullChartResult} from './types';

// VimshottariDasa.PlanetDasaMajorPlanetAndMinorRelationship affects only
// the major/sub relationship. Do not treat it as a verdict on a particular event.
const order:Planet[]=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const pairs:Record<Planet,string>={
  Sun:    '-+-.++---',
  Moon:   '.+-+++---',
  Mars:   '.+-.++---',
  Mercury:'-..+.+---',
  Jupiter:'.+-+++--.',
  Venus:  '-+.+++---',
  Saturn: '---+++---',
  Rahu:   '.+-.++---',
  Ketu:   '---.++---'
};
export function pairTone(major:string,sub:string){
  const value=pairs[major as Planet]?.[order.indexOf(sub as Planet)];
  return value==='+'?'supportive':value==='-'?'demanding':value==='.'?'mixed':undefined;
}
export function pairReading(lords:string[]){
  const [major,sub]=lords;
  const tone=pairTone(major,sub);
  if(!tone)return;
  return major+' / '+sub+' is a '+tone+' pairing in VedAstro’s period table. '+
    (tone==='supportive'?'Look for a way to build on work already underway.':tone==='demanding'?'Allow extra time for commitments that compete with each other.':'Compare the opening you see with the effort it would require.');
}

// Core.IsPlanetYogakarakaToLagna, indexed Aries to Pisces. This particular
// convention is broader than requiring simultaneous angle and trine ownership.
const byAscendant:Planet[][]=[
  ['Sun'],['Saturn'],['Venus','Saturn'],['Mars'],['Mars'],['Mercury','Venus'],
  ['Moon','Mercury','Saturn'],['Sun','Moon'],['Sun','Mars'],['Mercury','Venus'],
  ['Mars','Venus'],['Mars','Jupiter','Moon']
];
export function yogaKaraka(c:FullChartResult){
  return c.reliability.limited?[]:byAscendant[c.ascendantSignIndex];
}

// Algorithms.GocharaAshtakvargaBindu. The ephemeris already supplies the
// absolute sidereal sign. Keep missing information distinct from zero.
export function transitBindu(c:FullChartResult,id:string,sign:number){
  if(c.reliability.approximate||!order.slice(0,7).includes(id as Planet))return;
  const points=c.ashtakavarga.bhinna[id as Planet]?.[sign];
  if(points==null)return;
  const value=points*1.25-5;
  return {points,value,tone:value>0?'supportive':value<0?'demanding':'neutral'};
}
