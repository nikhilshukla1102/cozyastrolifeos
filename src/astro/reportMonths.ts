import {houses,periodAt,planningClock} from './chartGuidance';
import {RASHIS} from './constants';
import {computeTransits} from './engine';
import {relevantHouses} from './forecastText';
import {firstDay} from './kundaliForecast';
import {chapters,type WorkContext} from './lifeReport';
import {gochara} from './readingRules';
import {diagram,type Diagram} from './reportCharts';
import {interpretation,stepFor,targetTheme} from './reportInterpretation';
import {passages,type Passage} from './reportPassages';
import {ageOn,natal,ruler,shortDate,type YearData} from './reportYears';
import {localStamp} from './timeline';
import {transitBindu} from './vedAstro';
import type {FullChartResult as Chart,ClassicalPlanetId as Planet} from './types';

export type MonthEvent=Passage & {headline:string;reading:string;period:string;receiving?:number;topic:string;detail:string};
export type MonthReading={
  key:string;name:string;year:number;start:number;end:number;periods:string[];
  highlights:MonthEvent[];lead:MonthEvent;chart?:Diagram;basis:string;balance:string;step:string;
};
const monthNames='January February March April May June July August September October November December'.split(' ');
const mainTopics=['','self','money','community','family','creativity','routine','relationships','money','education','career','community','travel'];
const weight:Record<Planet,number>={Sun:0,Moon:0,Venus:1,Mercury:1,Mars:2,Jupiter:5,Saturn:5,Rahu:3,Ketu:3};

function headline(c:Chart,p:Passage){
  const where=RASHIS[p.sign].name+(p.house?' H'+p.house:'');
  if(p.kind==='station')return p.planet+' turns '+(p.retro?'retrograde':'direct')+' in '+where;
  if(p.kind==='ingress')return p.planet+' enters '+where;
  const target=natal(c,p.target!);
  const body=p.planet+(p.retro?' retrograde':'');
  if(p.distance===1)return body+' crosses natal '+target.id+' in '+where;
  const aspect=p.distance===3?'3rd':p.distance+'th';
  return body+' in '+where+' casts its '+aspect+' aspect on natal '+target.id+' in H'+target.houseNumber;
}
function timing(c:Chart,d:YearData,start:number,end:number){
  const clock=planningClock(c.profile);
  if(c.reliability.approximate)return ['Personal periods withheld because the birth time is uncertain.'];
  const rows=d.phases.filter(p=>p.startMs<end&&p.endMs>start).map(p=>{
    const stamp=localStamp(clock,new Date(Math.max(start,p.startMs)));
    return shortDate(stamp.date)+'  '+stamp.time+'  ·  '+p.label;
  });
  const last=Date.parse(c.vimshottariDashas.at(-1)!.endDate);
  if(!rows.length)return ['Outside the calculated Vimshottari periods.'];
  if(last<end)rows.push('Period coverage ends on '+shortDate(clock.localDate(new Date(last)))+'.');
  return rows;
}
function chartLinks(c:Chart,e:MonthEvent,topic:string,active:Planet[]){
  const h=e.receiving!;
  const ch=chapters.find(ch=>ch.id===topic)!;
  const owner=ruler(c,h);
  const role=[...active].reverse().find(id=>id===e.target||id===owner.id||id===e.planet||natal(c,id).houseNumber===h);
  const lord=role??active.at(-1);
  const timing=!lord?'':!role?'The link to the '+lord+' period is indirect. ':
    role===owner.id?role+' rules H'+h+' and is active in the dasha. ':
    role===e.target?role+' is both the natal planet contacted and an active period ruler. ':
    role===e.planet?role+' is both the moving planet and an active period ruler. ':
    role+' occupies H'+h+' at birth and is active in the dasha. ';
  const code=ch.division;
  const div=code!=='D1'&&c.reliability.stableDivisions.includes(code)?c.divisionalCharts[code]:undefined;
  const body=e.target??owner.id;
  const d=div?.placements.find(p=>p.id===body);
  const primary=ruler(c,ch.house);
  const connection=h!==ch.house&&primary.id===e.target?
    e.target+' rules H'+ch.house+' ('+ch.title.toLowerCase()+') from H'+h+', linking it to '+houses[h].topic.toLowerCase()+'. ':
    h!==ch.house&&relevantHouses[topic].includes(h)?
    'For '+ch.title.toLowerCase()+', H'+h+' brings in '+houses[h].topic.toLowerCase()+'. ':
    e.target?e.target+' links '+targetTheme[e.target]+' with '+houses[h].topic.toLowerCase()+'. ':
    'H'+h+' is ruled by '+owner.id+' in natal H'+owner.houseNumber+'. ';
  return timing+connection+(d?code+' places '+body+' in '+d.signName+' H'+d.houseNumber+(d.houseNumber===h?', repeating the natal house.':', highlighting '+houses[d.houseNumber].topic.toLowerCase()+'.'):'');
}

const questions:Record<Planet,string>={
  Sun:'Which decision can you make yourself, and whose approval do you still need?',
  Moon:'Has the support you needed last time become easier to ask for?',
  Mars:'What held up the first attempt, and is that obstacle still there?',
  Mercury:'Which part of the earlier conversation now needs a written answer?',
  Jupiter:'Which piece of advice has held up in practice?',
  Venus:'Do both people still value the same outcome?',
  Saturn:'Which commitment is harder to keep than you expected?',
  Rahu:'What have you learned about the opportunity since it first looked attractive?',
  Ketu:'What can you now leave behind without losing what mattered?'
};
function revisit(c:Chart,previous:MonthEvent,e:MonthEvent,active:Planet[]){
  const then=shortDate(previous.date)+' '+previous.date.slice(0,4);
  const h=e.receiving!;
  const current=e.target??active.at(-1)??e.planet;
  const earlier=previous.target;
  const prior=previous.period.split(' / ');
  const level=active.findIndex((id,i)=>id!==prior[i]);
  const change=earlier&&earlier!==current?'The focus shifts from '+targetTheme[earlier]+' to '+targetTheme[current]+'.':
    e.kind==='station'?(e.retro?'The retrograde turn may reopen a settled decision.':'The direct turn favours trying a revised approach.'):
    level>=0&&prior.length===3?'Since '+then+', the '+['major','sub','smaller'][level]+' ruler has changed from '+prior[level]+' to '+active[level]+', bringing in '+houses[natal(c,active[level]).houseNumber].topic.toLowerCase()+'.':
    previous.retro!==e.retro?'The planet now moves '+(e.retro?'back over':'forward across')+' familiar ground.':
    'The contact returns to H'+h+' under '+e.period+'.';
  const origin=change.startsWith('Since')?'':('Think back to '+then+' when '+previous.planet+' also highlighted '+houses[h].topic.toLowerCase()+'. ');
  return {reading:e.reading+' '+change,step:origin+questions[current]};
}

function explainContact(c:Chart,e:Passage){
  if(!e.house)return 'Sky movement only. The rising sign is uncertain.';
  if(!e.target){
    const r=ruler(c,e.house);
    return 'H'+e.house+' is ruled by '+r.id+' in natal H'+r.houseNumber+'.';
  }
  const p=natal(c,e.target);
  const own=RASHIS.flatMap(s=>s.lord===p.id?['H'+((s.index-c.ascendantSignIndex+12)%12+1)]:[]);
  const deg=(Math.floor(p.degreeInSign*100)/100).toFixed(2);
  return e.planet+' at '+deg+'° '+RASHIS[e.sign].name+(e.distance===1?' meets ':' aspects ')+
    'natal '+p.id+' at '+deg+'° '+p.signName+'. '+(own.length?p.id+' rules '+own.join(' and ')+'.':p.id+' occupies H'+p.houseNumber+'.');
}

export function readMonths(c:Chart,d:YearData,work:WorkContext,focus?:string,used=new Map<string,MonthEvent>()){
  const clock=planningClock(c.profile);
  const all=passages(c,d);
  const months:MonthReading[]=[];
  const limited=c.reliability.limited;
  const request=chapters.find(ch=>ch.id===focus);
  for(let m=1;m<=12;m++){
    const key=d.year+'-'+String(m).padStart(2,'0');
    const end=m===12?d.until:firstDay(c,d.year+'-'+String(m+1).padStart(2,'0')+'-01');
    const start=Math.max(d.from,firstDay(c,key+'-01'));
    if(start>=end)continue;
    const ranked=all.filter(e=>e.date.startsWith(key)).map(e=>{
      const target=e.target?natal(c,e.target):undefined;
      const h=target?.houseNumber??e.house;
      const period=periodAt(c,new Date(e.iso));
      const child=ageOn(c,e.date)<18;
      const direct=h&&request&&(relevantHouses[request.id].includes(h)||ruler(c,request.house).id===target?.id);
      const topic=!h?'':child&&h===7?'community':child&&h===10?'education':
        direct&&!(child&&focus==='relationships')?request.id:work==='Studying'&&h===10?'education':mainTopics[h];
      const links=period.lords;
      const score=weight[e.planet]+(e.kind==='station'?3:e.kind==='contact'?4:0)
        +(links.includes(e.planet)?3:0)+(target&&links.includes(target.id)?4:0)
        +(h&&links.includes(ruler(c,h).id)?2:0)+(direct?9:0);
      const event:MonthEvent={...e,receiving:h,headline:headline(c,e),period:period.label,topic,detail:explainContact(c,e),
        reading:h?interpretation(e,h,child):'The ascendant varies across the birth-time range. This is a sky change only.'};
      return {event,score};
    });
    // Prefer different dates and different chart factors when two contacts
    // are similarly relevant. Never change a planet or a date for variety.
    const highlights:MonthEvent[]=[];
    const rank=({event:e,score}:{event:MonthEvent;score:number})=>score
      -(used.has(e.reading)?3:0)
      -(highlights.some(x=>x.receiving===e.receiving)?4:0)
      -(highlights.some(x=>x.planet===e.planet)?3:0)
      -(highlights.some(x=>Math.abs(Date.parse(x.iso)-Date.parse(e.iso))<6*86400000)?6:0);
    while(ranked.length&&highlights.length<3){
      ranked.sort((a,b)=>rank(b)-rank(a));
      const {event}=ranked.shift()!;
      if(highlights.some(x=>x.date===event.date||!limited&&x.reading===event.reading))continue;
      highlights.push(event);
    }
    if(!highlights.length){
      // A partial birth month can start after the last transit of that month.
      const instant=new Date(start),saturn=computeTransits(instant,c.settings,c.ascendantSignIndex).planets.find(p=>p.id==='Saturn')!;
      const h=limited?undefined:saturn.houseNumber;
      highlights.push({...localStamp(clock,instant),kind:'snapshot',planet:'Saturn',sign:saturn.signIndex,house:h,receiving:h,retro:saturn.isRetrograde,
        headline:'Saturn in '+saturn.signName+' at the start of this partial month',period:periodAt(c,instant).label,detail:'Partial month from the recorded birth instant.',
        topic:h?mainTopics[h]:'',reading:h?houses[h].reading:'Only the stable sky positions are shown.'});
    }
    const lead=highlights[0];
    const instant=new Date(lead.iso);
    const active=periodAt(c,instant).lords as Planet[];
    const sky=computeTransits(instant,c.settings,c.ascendantSignIndex).planets;
    const p=sky.find(p=>p.id===lead.planet)!;
    const bav=transitBindu(c,p.id,p.signIndex);
    const moon=gochara(c,p);
    const mix=bav&&moon&&bav.value!==0&&(bav.value>0)!==moon.supportive;
    const balance=limited?'A more precise time is needed for a personal house reading.':
      (moon?p.id+' is H'+moon.fromMoon+' from the natal Moon ('+(moon.supportive?'supportive':'demanding')+'). ':'')+
      (bav?bav.points+'/8 bindus in '+p.signName+' ('+bav.tone+'). ':'')+
      (mix?'The two rules disagree. Keep the next step reversible.':p.isRetrograde&&p.dignity!=='Node'?'Retrograde motion favours a second look at an earlier decision.':'');
    const h=lead.receiving;
    const before=used.get(lead.reading);
    const adult=h&&ageOn(c,lead.date)>=18;
    let step=adult?stepFor(h,lead.target??active.at(-1)??lead.planet):'';
    if(adult){
      used.set(lead.reading,lead);
      if(before){
        const update=revisit(c,before,lead,active);
        lead.reading=update.reading;
        step=update.step;
      }
    }
    const basis=h?chartLinks(c,lead,lead.topic,active):'No natal degrees or house links are assumed.';
    const chart=limited?undefined:diagram('Transits · '+shortDate(lead.date)+' at '+lead.time,c.ascendantSignIndex,sky,lead.house);
    months.push({key,name:monthNames[m-1],year:d.year,start,end,lead,chart,periods:timing(c,d,start,end),
      basis,balance,step,highlights:highlights.sort((a,b)=>a.iso.localeCompare(b.iso))});
  }
  return months;
}
