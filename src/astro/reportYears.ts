import {houses,planningClock} from './chartGuidance';
import {computeTransits} from './engine';
import {outlook,relevantHouses} from './forecastText';
import {firstDay,periodRows,solarReturn} from './kundaliForecast';
import {chapters,type WorkContext} from './lifeReport';
import {gochara,lordRole} from './readingRules';
import {RASHIS} from './constants';
import {localStamp,slowChanges} from './timeline';
import type {FullChartResult as Chart,PlanetPosition} from './types';
import {pairReading,pairTone,transitBindu} from './vedAstro';
import type {MonthReading} from './reportMonths';
import {diagram,type Diagram} from './reportCharts';

export type Block={title:string;lines:string[];date?:string};
export type Section={label:string;title:string;intro:string;blocks:Block[];months?:MonthReading[];returnChart?:Diagram};
export function block(title:string,...lines:(string|undefined)[]):Block{
  return {title,lines:lines.filter((s):s is string=>!!s)};
}
export const natal=(c:Chart,id:string)=>c.planets.find(p=>p.id===id)!;
export const ruler=(c:Chart,h:number)=>natal(c,RASHIS[(c.ascendantSignIndex+h-1)%12].lord);
export const shortDate=(date:string)=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
export function ageOn(c:Chart,date:string){
  return +date.slice(0,4)-Number(c.profile.date.slice(0,4))-Number(date.slice(5)<c.profile.date.slice(5));
}
function slowSky(c:Chart,instant:number){
  return computeTransits(new Date(instant),c.settings,c.ascendantSignIndex).planets.filter(p=>p.id==='Jupiter'||p.id==='Saturn');
}
function describeSky(c:Chart,p:PlanetPosition){
  const bindu=transitBindu(c,p.id,p.signIndex);
  const rule=gochara(c,p);
  const base=p.id+' in '+p.signName+(p.isRetrograde?' (retrograde)':'');
  if(c.reliability.limited)return base+'.';
  return base+', H'+p.houseNumber+' from the ascendant'+(rule?', H'+rule.fromMoon+' from the Moon ('+(rule.supportive?'supportive':'demanding')+')':'')+
    (bindu?'. '+bindu.points+'/8 bindus, '+bindu.tone+' by VedAstro':'')+'.';
}

// Intersect periods with actual crossings. Select by relevance, never by
// whether the interpretation is positive. Keep each window half-open in UTC.
export function yearWindows(c:Chart,year:number){
  const clock=planningClock(c.profile);
  const from=Math.max(Date.parse(c.utcIso),firstDay(c,year+'-01-01'));
  const until=firstDay(c,(year+1)+'-01-01');
  if(from>=until)throw Error('Choose a year that includes or follows the birth date.');
  const phases=periodRows(c,from,until,'self',[1]);
  const changes=slowChanges(c,year,from,until);
  const cuts=[...new Set([from,until,...phases.flatMap(p=>[p.startMs,p.endMs]),...changes.map(e=>Date.parse(e.iso))])].sort((a,b)=>a-b);
  const windows=cuts.slice(0,-1).map((start,i)=>{
    const end=cuts[i+1];
    const phase=phases.find(p=>p.startMs<=start&&p.endMs>start);
    const mid=Math.floor((start+end)/2);
    const date=clock.localDate(new Date(start)),last=clock.localDate(new Date(end-1));
    return {start,end,date,last,phase,lords:phase?.label.split(' / ')??[],sky:slowSky(c,mid)};
  });
  return {year,from,until,phases,changes,windows,age:Math.max(0,ageOn(c,windows[0].date))};
}
export type YearData=ReturnType<typeof yearWindows>;
type Slice=YearData['windows'][number];
export function contact(p:PlanetPosition,h:number){
  const n=(h+12-p.houseNumber)%12+1;
  return n===1?'occupies':(p.id==='Jupiter'?[5,7,9]:[3,7,10]).includes(n)?'aspects':'';
}
export function pickWindow(c:Chart,windows:Slice[],topic:string){
  const ch=chapters.find(x=>x.id===topic)!;
  const links=relevantHouses[topic];
  const owner=ruler(c,ch.house);
  return windows.map(w=>{
    const direct:number[]=w.lords.map(id=>id===owner.id||natal(c,id).houseNumber===ch.house?3:
      lordRole(c,id,links)?.linked?2:ch.indicators.some(k=>k===id)?1:0);
    const transits=w.sky.map(p=>{
      const h=[ch.house,...links].find(h=>contact(p,h));
      return {p,h,weight:h===ch.house?3:h?1:0};
    }).sort((a,b)=>b.weight-a.weight);
    const match=transits[0];
    const relevance=direct.reduce((s,v)=>s+v,0)+transits.reduce((s,v)=>s+v.weight,0);
    return {w,match,direct,relevance};
  }).sort((a,b)=>b.relevance-a.relevance||(b.w.end-b.w.start)-(a.w.end-a.w.start))[0];
}

export function rangeText(w:Slice){
  return shortDate(w.date)+(w.date===w.last?'':' – '+shortDate(w.last));
}
const topics:Record<string,string>={
  career:'Career',education:'Education',money:'Finances',relationships:'Love & partnership',community:'Friendship',
  routine:'Health & habits',family:'Home & family',purpose:'Inner life',travel:'Travel & relocation'
};
const young:Record<string,string>={
  education:'Try a learning activity together and ask which part they want to repeat.',
  money:'Use a small everyday choice to talk about saving and sharing.',
  community:'Notice which friendships leave room for both people to choose the activity.',
  routine:'Make an ordinary routine easier to follow together.',
  family:'Agree on one household responsibility and when to ask for help.',
  purpose:'Make space for a question about something they find meaningful.',
  travel:'Try a new place with a familiar adult and leave time to talk about it afterwards.'
};
// What a Jupiter or Saturn contact may mean for this particular topic.
const perspectives:Record<string,[string,string]>={
  career:['An introduction or a chance to teach could widen the role. Ask who will see the result.','A handover may test the limits of your role. Agree on the deadline and what you can delegate.'],
  education:['Seek out the person who can explain a difficult idea a second way.','Test understanding by revisiting one topic without notes.'],
  money:['A new source of income may also bring costs. Compare the full commitment with the headline figure.','A recurring payment may deserve more attention than a one-off purchase. Check its renewal terms.'],
  relationships:['A shared invitation could open a conversation about the future. Ask what each of you hopes for.','Different schedules may make expectations clearer. Agree on how much time you can reliably offer.'],
  family:['A change at home may involve more people than expected. Invite each person to name a priority.','A household duty may need a clearer owner. Try dividing it differently for one week.'],
  purpose:['A teacher or a new perspective could change how you understand an old question.','Set aside a repeatable time for reflection. Notice what keeps getting in the way.'],
  routine:['A shared routine could make it easier to begin. Start with the smallest version you can repeat.','When demands compete, protect one regular break and observe how the day goes.'],
  travel:['An invitation could widen the scope of a trip. Decide which part you most want to keep.','A scheduling constraint may shape your route. Check travel time and leave room for delays.']
};
function nextChange(d:YearData,w:Slice){
  if(w.end===d.until)return 'This combination continues through the end of the calendar year.';
  const e=d.changes.find(e=>Date.parse(e.iso)===w.end);
  if(e)return 'On '+shortDate(e.date)+', '+e.title+'.';
  const phase=d.phases.find(p=>p.startMs===w.end);
  return phase?'On '+shortDate(phase.date)+', the period changes to '+phase.label+'.':'Personal timing ends at the edge of the calculated period table.';
}
function domain(c:Chart,data:YearData,topic:string,work:WorkContext,months?:MonthReading[]){
  const ch=chapters.find(x=>x.id===topic)!;
  const {w,match,direct,relevance}=pickWindow(c,data.windows,topic);
  const {p,h}=match;
  const owner=ruler(c,ch.house);
  const chosen=Math.max(...direct)>0?w.lords[direct.lastIndexOf(Math.max(...direct))]:undefined;
  const lead=chosen?natal(c,chosen):owner;
  const active=chosen&&Math.max(...direct)>0;
  const reason=active?lead.id===owner.id?lead.id+' rules H'+ch.house:natal(c,chosen).houseNumber===ch.house?
    lead.id+' occupies H'+ch.house:lordRole(c,chosen,relevantHouses[topic])?.linked?
    lead.id+' connects to '+relevantHouses[topic].filter(n=>ruler(c,n).id===chosen||lead.houseNumber===n).map(n=>'H'+n).join(' and '):
    lead.id+' is a traditional indicator for this area':'';
  const skyLink=h?p.id+(h===p.houseNumber?' occupies H'+h:' in H'+p.houseNumber+' aspects H'+h):'Neither Jupiter nor Saturn directly reaches H'+ch.house;
  const tie=w.phase?w.phase.label+'. '+(reason||'The periods have an indirect connection')+'. ':'No reliable dasha for this interval. ';
  const bindu=h?transitBindu(c,p.id,p.signIndex):undefined;
  const planetState=lead.isCombust?'combust':lead.dignity==='Debilitated'?'debilitated':'';
  const pressure=planetState||h&&p.isRetrograde||bindu&&bindu.value<0||pairTone(w.lords[0],w.lords[1])==='demanding';
  const div=ch.division;
  const placement=div!=='D1'&&c.reliability.stableDivisions.includes(div)?c.divisionalCharts[div].placements.find(b=>b.id===owner.id):undefined;
  const foundation='H'+ch.house+' ruler '+owner.id+' sits in '+owner.signName+' H'+owner.houseNumber+
    (placement?' and in '+div+' H'+placement.houseNumber:'')+'.';
  const scenario=outlook(topic,active?chosen:owner.id);
  const caution=planetState?'Natal '+lead.id+' is '+planetState+'. ':h&&p.isRetrograde?p.id+' is retrograde. ':'';
  const response=h?perspectives[topic]?.[p.id==='Jupiter'?0:1]:undefined;
  const text=data.age<18?young[topic]:scenario.possibility+' '+(pressure?caution:'')+(response??(pressure?ch.caution:ch.action+'.'));
  const title=topics[topic]+(topic==='career'&&work!=='Exploring'?' · '+work:'');
  const evidence=foundation+' '+tie+skyLink+(bindu?' ('+bindu.points+'/8 bindus, '+bindu.tone+')':'')+'.';
  const strongest=months?.flatMap(m=>m.highlights).filter(e=>e.receiving===ch.house||e.target===owner.id)
    .sort((a,b)=>Number(b.receiving===ch.house)-Number(a.receiving===ch.house)||Number(b.kind==='contact')-Number(a.kind==='contact')||
      Math.abs(Date.parse(a.iso)-w.start)-Math.abs(Date.parse(b.iso)-w.start))[0];
  const check=strongest?'Related transit on '+shortDate(strongest.date)+' · '+strongest.headline+'. '+strongest.reading:nextChange(data,w);
  const interpretation=strongest&&data.age>=18?scenario.possibility+' '+(caution||'')+nextChange(data,w):text;
  return {...block(title+'   /   '+rangeText(w),interpretation,evidence,check),date:w.date,relevance,area:topics[topic]};
}
export function yearSections(c:Chart,d:YearData,work:WorkContext,focus?:string,months?:MonthReading[]):Section[]{
  const {year,phases,changes,age,windows}=d;
  const limited=c.reliability.limited;
  const label='Calendar year   /   '+year;
  const clock=planningClock(c.profile);
  const start=localStamp(clock,new Date(d.from));
  const opening=slowSky(c,d.from).map(p=>describeSky(c,p));
  const blocks:Block[]=[block('At the start of the reading',...opening)];
  let returnChart:Diagram|undefined;
  if(!c.reliability.approximate){
    const solar=solarReturn(c,year);
    returnChart=diagram('Solar return · '+solar.date,solar.asc,solar.planets,solar.munthaHouse);
    blocks.push(block('Birthday cycle · Varshaphal','Sidereal solar return on '+solar.date+' at '+solar.time+' local time. Annual ascendant · '+RASHIS[solar.asc].name+'.',...solar.description.slice(1)));
  }
  if(changes.length)blocks.push(block('Jupiter and Saturn · changes in local time',...changes.map(e=>shortDate(e.date)+'  '+e.time+'   '+e.title+
    (!e.house?'':'. Revisit '+houses[e.house].topic.toLowerCase()+'.'))));
  let priorPair='';
  const events=months?.flatMap(m=>m.highlights)??[];
  for(const ph of phases){
    const ids=ph.label.split(' / ');
    const pair=ids.slice(0,2).join('/');
    const p=natal(c,ids[2]);
    const strength=c.shadbala.find(s=>s.planet===p.id);
    // Give each phase its own dated evidence. Prefer a transit to the active
    // ruler, then a transit by that ruler or to its natal house.
    const related=events.filter(e=>Date.parse(e.iso)>=ph.startMs&&Date.parse(e.iso)<ph.endMs);
    const touch=related.find(e=>e.target===p.id)??related.find(e=>e.planet===p.id)??related.find(e=>e.receiving===p.houseNumber);
    const end=shortDate(clock.localDate(new Date(ph.endMs-1)));
    const scene=touch?shortDate(touch.date)+' · '+touch.headline+'.':
      related.length?'First highlighted transit in this phase · '+shortDate(related[0].date)+' · '+related[0].headline+'.':
      'Through '+end+', '+ph.theme.charAt(0).toLowerCase()+ph.theme.slice(1);
    const description=p.id+' in natal H'+p.houseNumber+' highlights '+houses[p.houseNumber].topic.toLowerCase()+'. '+scene+
      (strength?' Estimated strength · '+strength.rupas.toFixed(1)+' / '+strength.requiredRupas.toFixed(1)+' reference rupas.':'');
    const [major,sub]=ids.map(id=>natal(c,id));
    const background=major.id+' sets a longer theme of '+houses[major.houseNumber].topic.toLowerCase()+' (H'+major.houseNumber+'). '+
      (major.houseNumber===sub.houseNumber?sub.id+' reinforces the same house.':sub.id+' brings in '+houses[sub.houseNumber].topic.toLowerCase()+' (H'+sub.houseNumber+').');
    blocks.push({...block(shortDate(ph.date)+'  '+ph.time+'   /   '+ph.label,priorPair!==pair?background+' '+pairReading(ids):undefined,description),date:ph.date});
    priorPair=pair;
  }
  if(!phases.length||phases.at(-1)!.endMs<d.until)blocks.push(block('Timing limit',c.reliability.approximate?'Birth time is uncertain. Personal period dates and the return chart are withheld.':'The Vimshottari table does not cover the entire year. No period has been extrapolated.'));
  const areas=limited?[]:[age<18||work==='Studying'||focus==='education'?'education':'career','money',age<18||focus==='community'?'community':'relationships','routine','family','purpose','travel']
    .map(id=>domain(c,d,id,work,months)).sort((a,b)=>Number(b.area===topics[focus??''])-Number(a.area===topics[focus??''])||b.relevance-a.relevance);
  const title=year+' · '+(areas.length?areas[0].area: 'Sky changes');
  const first:Section={title,months,returnChart,label:'Age '+age+' on '+shortDate(start.date)+'   /   '+phases.length+' timed phases',
    intro:phases.length?'Read the three names as major, sub and smaller period. The first row starts at the opening of this reading. Each later row begins a new phase.':'The dates below are planetary movements. Personal timing is limited.',blocks};
  if(!areas.length)return [first];
  return [first,{label,title:'Seven areas of life',intro:'These dates highlight links between a topic, its period rulers and the sky. Windows can share a day when a shift happens partway through it. See the preceding timeline for the local time.',blocks:areas}];
}
