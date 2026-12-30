import { BODY_LIST,getBodyEcliptic } from './ephemeris';
import { computeAngles,computeAyanamsa,dateToJulianDay,norm360,signedDelta } from './timeAndAyanamsa';
import { RASHIS } from './constants';
import { computeTransits } from './engine';
import { houses,periodAt,planningClock } from './chartGuidance';
import { localStamp, type SkyChange } from './timeline';
import { answerQuestion,buildLifeReport,chapters,type Finding,type WorkContext } from './lifeReport';
import type { RoutineContext } from './chapterPrompts';
import type { FullChartResult } from './types';
import type { YearAutoPlan } from './plannerTypes';
import { gochara,lordRole,transitWeight } from './readingRules';
import { outlook,relevantHouses } from './forecastText';
import { pairReading,transitBindu } from './vedAstro';
import { plusDays,type Request,type Window } from './readingRequest';

type Chart=FullChartResult;
export type Stage={startMs:number;endMs:number;transit?:SkyChange;date:string;time:string;label:string;theme:string;reason:string;action:string};
export type Forecast={
  finding:Finding;steps:{title:string;body:string[]}[];stages:Stage[];
  next?:string;anchor:string;dominant:string;planDay:string;
};
const dayMs=86400000;
export const firstDay=(c:Chart,date:string)=>{
  const clock=planningClock(c.profile);
  // Find the first local instant, including a DST transition at midnight.
  let lo=clock.noon(date).getTime()-2*dayMs,hi=lo+3*dayMs;
  while(hi-lo>1){
    const mid=Math.floor((lo+hi)/2);
    if(clock.localDate(new Date(mid))<date)lo=mid;
    else hi=mid;
  }
  return hi;
};

export function solarReturn(c:Chart,year:number){
  if(c.reliability.approximate)throw Error('A solar return needs a recorded birth time. Use a calendar year for a limited reading.');
  const age=year-Number(c.profile.date.slice(0,4));
  if(age<0)throw Error('Choose a solar return in or after the birth year.');
  const natal=c.planets.find(p=>p.id==='Sun')!;
  const sun=BODY_LIST.find(p=>p.id==='Sun')!.body;
  const error=(ms:number)=>{
    const d=new Date(ms);
    const sidereal=norm360(getBodyEcliptic(sun,d).lon-computeAyanamsa(dateToJulianDay(d),c.settings.ayanamsa));
    return signedDelta(sidereal,natal.siderealLongitude);
  };
  const approx=Date.parse(c.utcIso)+age*365.25636*dayMs;
  let lo=approx-7*dayMs,hi=approx+7*dayMs;
  if(error(lo)>0||error(hi)<0)throw Error('Could not bracket a solar return for that year.');
  while(hi-lo>100){
    const mid=(lo+hi)/2;
    if(error(mid)<0)lo=mid;else hi=mid;
  }
  const d=new Date(age?hi:c.utcIso);
  const loc=c.profile.planningPlace??c.profile;
  const ayan=computeAyanamsa(dateToJulianDay(d),c.settings.ayanamsa);
  const asc=Math.floor(computeAngles(d,loc.latitude,loc.longitude,ayan).ascendantSidereal/30);
  const m=(c.ascendantSignIndex+age)%12;
  const munthaHouse=(m+12-asc)%12+1;
  const planets=computeTransits(d,c.settings,asc).planets;
  const lord=planets.find(p=>p.id===RASHIS[m].lord)!;
  const stamp=localStamp(planningClock(c.profile),d);
  return {...stamp,asc,m,age,munthaHouse,planets,description:[
    'Sidereal solar return on '+stamp.date+' at '+stamp.time+' in '+loc.placeName+'. Annual ascendant · '+RASHIS[asc].name+'.',
    'Muntha advances one sign per completed year. At age '+age+' it falls in '+RASHIS[m].name+' H'+munthaHouse+', highlighting '+houses[munthaHouse].topic.toLowerCase()+'.',
    'Its ruler '+lord.id+' occupies '+lord.signName+' H'+lord.houseNumber+' in the return chart. '+houses[lord.houseNumber].reading,
  ]};
}

function interval(c:Chart,w:Window) {
  if(w.kind==='return'){
    const start=solarReturn(c,+w.start.slice(0,4));
    const end=solarReturn(c,+w.start.slice(0,4)+1);
    return {from:Date.parse(start.iso),until:Date.parse(end.iso),start:start.date,end:end.date,solar:start};
  }
  return {from:firstDay(c,w.start),until:firstDay(c,plusDays(w.end,1)),start:w.start,end:w.end,solar:undefined};
}

export function forecastYears(c:Chart,r:Request){
  const years=new Set<number>();
  for(const w of r.windows){
    const {start,end}=interval(c,w);
    for(let y=+start.slice(0,4);y<=+end.slice(0,4);y++)years.add(y);
  }
  return [...years];
}

export function periodRows(c:Chart,from:number,until:number,topic:string,related:number[]){
  const clock=planningClock(c.profile);
  const stages:Stage[]=[];
  if(c.reliability.approximate)return stages;
  for(const m of c.vimshottariDashas){
    if(Date.parse(m.endDate)<=from||Date.parse(m.startDate)>=until)continue;
    for(const a of m.children??[])for(const p of a.children??[]){
      const start=Math.max(Date.parse(m.startDate),Date.parse(a.startDate),Date.parse(p.startDate),from);
      const end=Math.min(Date.parse(m.endDate),Date.parse(a.endDate),Date.parse(p.endDate),until);
      if(start>=end)continue;
      const stamp=localStamp(clock,new Date(start));
      const reading=outlook(topic,p.lord);
      stages.push({startMs:start,endMs:end,date:stamp.date,time:stamp.time,label:[m.lord,a.lord,p.lord].join(' / '),
        theme:reading.possibility,reason:lordRole(c,p.lord,related)?.description??'',action:reading.move});
    }
  }
  return stages;
}

function eventExplanation(e:SkyChange){
  if(e.kind==='station')return e.title.includes('retrograde')?'Recheck any assumptions you made before this change.':'Review what has changed since the retrograde began.';
  return e.house?'The emphasis moves to '+houses[e.house].topic.toLowerCase()+'.':'A sign change, with the natal house uncertain.';
}

export function makeForecasts(c:Chart,req:Request,plans:YearAutoPlan[],work:WorkContext='Exploring',routine?:RoutineContext):Forecast[]{
  const clock=planningClock(c.profile);
  const result:Forecast[]=[];
  const events=plans.flatMap(p=>p.months.flatMap(m=>m.changes)).filter(e=>e.kind!=='period').sort((a,b)=>a.iso.localeCompare(b.iso));
  for(const w of req.windows){
    const {from,until,start,end,solar}=interval(c,w);
    const plan=plans.find(p=>p.year===Number(start.slice(0,4)));
    if(!plan)throw Error('The calendar is still loading. Try again shortly.');
    const instant=solar?new Date(from):clock.noon(start);
    const before=until<=Date.parse(c.utcIso);
    if(before)throw Error('This is before the profile’s birth. Select a later date for a personal reading.');
    const base=buildLifeReport(c,start,plan,work,routine);
    const sky=computeTransits(instant,c.settings,c.ascendantSignIndex).planets;
    const active=periodAt(c,instant);
    const limited=c.reliability.limited;
    const currentYear=+start.slice(0,4);
    const horizon=w.kind==='range'?(until-from>45*dayMs?'year':until-from>8*dayMs?'month':'week'):w.kind;
    for(const topic of req.topics){
      const ch=chapters.find(item=>item.id===topic)!;
      const natal=base.find(item=>item.id===topic)!;
      const focused=answerQuestion(req.question,natal,c,plan);
      // The legacy “when” answer looks beyond the requested window. Use the
      // clipped events below for every timing question.
      const response=/\b(when|date|timing|how soon)\b/i.test(req.question)?natal:focused;
      const house=req.house??ch.house;
      const related=req.house?[house]:relevantHouses[topic];
      const lord=RASHIS[(c.ascendantSignIndex+house-1)%12].lord;
      const natalPlanets=c.planets.filter(p=>p.dignity!=='Outer');
      const occupant=natalPlanets.filter(p=>p.houseNumber===house);
      const factors=new Set<string>(ch.indicators);
      if(!limited){factors.add(lord);occupant.forEach(p=>factors.add(p.id));}
      if(req.planet)factors.add(req.planet);
      const stages=periodRows(c,from,until,topic,related);
      const dashaRoles=[...new Set(active.lords)].map(id=>lordRole(c,id,related)).filter(x=>!!x);
      const linked=dashaRoles.some(r=>r.linked);
      const scored=sky.filter(p=>p.dignity!=='Outer'&&(req.planet?p.id===req.planet:factors.has(p.id))).map(p=>({
        p,value:transitWeight(p.id,horizon)*(limited?1:p.houseNumber===house?3:related.includes(p.houseNumber)?2:1)
      })).sort((a,b)=>b.value-a.value);
      const lead=scored[0].p;
      const moving=gochara(c,lead);
      const tension=moving&&!moving.supportive||lead.isRetrograde&&lead.dignity!=='Node';
      const selected=events.filter(e=>Date.parse(e.iso)>=from&&Date.parse(e.iso)<until&&
        (req.planet?e.planet===req.planet:(e.house===house||factors.has(e.planet))&&(horizon==='day'||horizon==='week'||e.planet!=='Moon')));
      // Attach one useful movement per phase, using actual instants even if
      // two changes fall on the same local day. All other movements stay visible.
      for(const stage of stages){
        const lords=stage.label.split(' / ');
        const priority=(e:SkyChange)=>Number(e.house===house)*4+Number(lords.includes(e.planet))*2+transitWeight(e.planet,horizon);
        stage.transit=selected.filter(e=>Date.parse(e.iso)>=stage.startMs&&Date.parse(e.iso)<stage.endMs)
          .sort((a,b)=>priority(b)-priority(a))[0];
      }
      const atStart=active.lords.at(-1);
      const body=req.planet??atStart??lead.id;
      const interpretation=outlook(topic,body);
      const direct=!!req.planet||!!req.house;
      const natalP=natalPlanets.find(p=>p.id===req.planet);
      const fixed=direct?[
        ...(natalP&&c.reliability.stableSigns.includes(natalP.id)?['Natal '+natalP.id+' in '+natalP.signName+(limited?'':', H'+natalP.houseNumber)+'.']:[]),
        ...(req.house&&!limited?['H'+house+' concerns '+houses[house].topic.toLowerCase()+'. Ruled by '+lord+'. Occupants · '+(occupant.map(p=>p.id).join(', ')||'none')+'.']:[]),
        ...(!limited&&req.planet?[lordRole(c,req.planet,related)!.description]:[]),
      ]:response.evidence;
      const steps:Forecast['steps']=[
        {title:direct?'Your natal placement':'Birth chart and supporting evidence',body:fixed.length?fixed:['The requested placement changes across the possible birth times.']},
      ];
      const dashaText=c.reliability.approximate?'Personal period dates are withheld because the birth time is uncertain.':
        active.lords.length?active.label+' · major, sub and smaller period at '+(solar?'the return':'local noon')+' on '+start+'.':
        'This date falls outside your calculated Vimshottari periods.';
      const coverage=!c.reliability.approximate&&(from<Date.parse(c.utcIso)||until>Date.parse(c.vimshottariDashas.at(-1)!.endDate))?
        ['Only the part inside your calculated lifetime periods is shown.']:[];
      const pair=pairReading(active.lords);
      steps.push({title:'Which dashas are active?',body:[dashaText,...(pair?[pair]:[]),...dashaRoles.map(r=>r.description),...coverage]});
      if(solar){
        const annualLord=RASHIS[(solar.asc+house-1)%12].lord;
        const placement=solar.planets.find(p=>p.id===annualLord)!;
        steps.push({title:'Varshaphal · solar return',body:[...solar.description,'Annual H'+house+' ruler '+placement.id+' occupies '+placement.signName+' H'+placement.houseNumber+'. The return year ends at the next solar return on '+end+'.']});
      }
      const transitLines=scored.slice(0,2).map(({p})=>{
        const rule=gochara(c,p);
        const sign=p.id+' is '+(p.isRetrograde&&p.dignity!=='Node'?'retrograde ':'')+'in '+p.signName+(limited?'':' · H'+p.houseNumber+' from the ascendant')+'.';
        const bindu=transitBindu(c,p.id,p.signIndex);
        return sign+(rule&&!limited?' Counted from the birth Moon, this is H'+rule.fromMoon+', a '+(rule.supportive?'supportive':'more demanding')+' transit in the traditional gochara rule.'+(bindu?' Ashtakavarga · '+bindu.points+' of 8 points, '+bindu.tone+' on the VedAstro scale.':''):'');
      });
      steps.push({title:'Transits at the start',body:transitLines});
      const next=c.reliability.approximate?undefined:c.vimshottariDashas.flatMap(m=>m.children??[]).flatMap(a=>a.children??[]).find(p=>Date.parse(p.startDate)>instant.getTime()&&Date.parse(p.startDate)>=Date.parse(c.utcIso));
      const nextNote=next&&active.lords.length?'Next smaller period · '+next.lord+' starts '+clock.localDate(new Date(next.startDate))+'.':undefined;
      const keys=selected.slice().sort((a,b)=>transitWeight(b.planet,horizon)-transitWeight(a.planet,horizon)).slice(0,3).sort((a,b)=>a.iso.localeCompare(b.iso));
      if(keys.length)steps.push({title:'Changes to watch',body:keys.map(e=>e.date+' · '+e.title+'. '+eventExplanation(e))});
      const emphasis=stages.find(s=>s.transit?.house===house&&s.label.split(' / ').includes(s.transit.planet))
        ??stages.find(s=>s.transit?.house===house)
        ??stages.find(s=>s.label.split(' / ').some(id=>lordRole(c,id,related)?.linked));
      const actionDate=emphasis?.transit?.date??emphasis?.date??start;
      const checkpoint=stages.length>1&&emphasis?.transit?' A date to revisit this is '+actionDate+', when '+emphasis.transit.title+'.':'';
      const relation=linked?'A period ruler is directly connected to the houses in this question.':'The period has a weaker connection to this topic. Give more weight to your actual circumstances.';
      const counterpoint=(/\b(when|will i|exact|kab)\b|कब|ક્યારે/i.test(req.question)?'These dates mark planetary changes. Personal outcomes depend on circumstances and choices. ':'')+(tension?'The opening transit adds a reason to review the details. ':'')+response.caution;
      const stageLead=active.lords.length&&!response.summary.includes(interpretation.possibility)?interpretation.possibility+' ':'';
      const summary=limited?response.summary:req.house&&!req.planet?houses[house].reading+' '+fixed.join(' '):
        direct||req.focus==='transit'?transitLines[0]+' '+(req.house?houses[house].reading:houses[lead.houseNumber].reading):
        req.focus==='why'?relation+' '+(dashaRoles.find(r=>r.linked)?.description??transitLines[0]):
        req.focus==='dasha'?dashaText+' '+(active.lords.length?relation+' '+interpretation.possibility:''):
        req.focus==='action'?(active.lords.length?interpretation.move+' ':'')+response.action:
        stageLead+response.summary+checkpoint;
      const headline=limited?'What stays consistent':req.focus==='dasha'?active.label:
        direct?(req.planet??'House '+house)+' · '+houses[req.house??lead.houseNumber].topic:
        horizon==='year'&&stages.length?stages.length+' phases of '+ch.title.toLowerCase():response.headline;
      const action=limited?response.action:req.house?houses[house].start:
        req.planet?houses[lead.houseNumber].start:
        req.focus==='action'&&active.lords.length?interpretation.move+' '+response.action:response.action;
      const timing=(solar?'Solar return year':w.kind==='year'?'Calendar year '+currentYear:'Reading')+' · '+start+(end!==start?' to '+end:'')+'. '+dashaText;
      const status=limited||c.reliability.approximate||!active.lords.length?'Limited timing':linked&&!tension&&moving?.supportive&&!dashaRoles.some(x=>x.mixed&&x.linked)?'Supported':'Mixed';
      const finding:Finding={...response,headline,date:start,until:end,question:req.question,summary,status,caution:counterpoint,action,timing:timing+(nextNote&&w.kind==='day'?' '+nextNote:''),
        basis:direct?'D1':response.basis,changes:selected,evidence:[...steps.flatMap(s=>[s.title,...s.body]),...stages.map(s=>[s.date,s.time,s.label,s.theme,s.reason,s.action,s.transit?s.transit.date+' '+s.transit.time+' '+s.transit.title:''].filter(Boolean).join(' · '))]};
      result.push({finding,steps,stages,next:w.kind==='day'?nextNote:undefined,anchor:active.label,dominant:lead.id,planDay:actionDate});
    }
  }
  return result;
}
