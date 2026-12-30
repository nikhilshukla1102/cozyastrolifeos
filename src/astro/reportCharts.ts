import {housePolygon,packHouse} from './chartLayout';
import {RASHIS} from './constants';
import type {FullChartResult,PlanetId,ClassicalPlanetId,DivisionalCode} from './types';

export const glyphs:Record<ClassicalPlanetId,string>={
  Sun:'Su',Moon:'Mo',Mars:'Ma',Mercury:'Me',Jupiter:'Ju',Venus:'Ve',Saturn:'Sa',Rahu:'Ra',Ketu:'Ke'
};
export type Diagram={
  name:string;asc:number;highlight?:number;
  bodies:{id:ClassicalPlanetId;sign:number;house:number;degree?:number;retro:boolean}[]
};
type Source={id:PlanetId|'Ascendant';signIndex:number;isRetrograde:boolean;degreeInSign:number};

export function diagram(name:string,asc:number,sky:Source[],highlight?:number,showDegrees=true):Diagram{
  const bodies=sky.filter(p=>p.id in glyphs).map(p=>({
    id:p.id as ClassicalPlanetId,sign:p.signIndex,house:(p.signIndex+12-asc)%12+1,
    degree:showDegrees?p.degreeInSign:undefined,retro:p.isRetrograde&&p.id!=='Rahu'&&p.id!=='Ketu'
  }));
  return {name,asc,bodies,highlight};
}
const divisions:[DivisionalCode,string][]=[
  ['D1','D1 · Birth chart'],['D9','D9 · Navamsha'],['D10','D10 · Dashamsha'],['D2','D2 · Hora']
];
export function birthDiagrams(c:FullChartResult){
  if(c.reliability.limited)return [];
  return divisions.filter(([code])=>c.reliability.stableDivisions.includes(code)).map(([code,name])=>{
    const d=c.divisionalCharts[code];
    return diagram(name,d.ascendantSignIndex,code==='D1'?c.planets:d.placements,undefined,code==='D1'&&!c.reliability.approximate);
  });
}

// Use the same whole-sign polygons and collision-tested text slots in SVG and PDF.
export function diagramCells(d:Diagram){
  return Array.from({length:12},(_,i)=>{
    const h=i+1,sign=(d.asc+i)%12;
    const bodies=d.bodies.filter(p=>p.house===h);
    const points=housePolygon('north',h,sign);
    const pack=packHouse(points,bodies.length);
    return {h,points,sign:RASHIS[sign].short,pack,highlight:h===d.highlight,
      labels:bodies.map((p,k)=>({xy:pack.slots[k],name:glyphs[p.id]+(p.retro?'*':'')}))};
  });
}
export const chartKey='Su Sun   ·   Mo Moon   ·   Ma Mars   ·   Me Mercury   ·   Ju Jupiter   ·   Ve Venus   ·   Sa Saturn   ·   Ra Rahu   ·   Ke Ketu';
export const chartGuide='The first house is at the top. Count counterclockwise. Each cell shows the house number and sign. An asterisk marks retrograde motion for non-node planets.';
