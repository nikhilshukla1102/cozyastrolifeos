import {houses,planningClock,talent} from './chartGuidance';
import {RASHIS} from './constants';
import {buildLifeReport,lifeChapters,matchChapters,type Finding,type WorkContext} from './lifeReport';
import {ageOn,block,contact,natal,pickWindow,rangeText,ruler,yearSections,yearWindows,type Block,type Section,type YearData} from './reportYears';
import {transitBindu,yogaKaraka} from './vedAstro';
import {birthDiagrams,type Diagram} from './reportCharts';
import {readMonths,type MonthEvent} from './reportMonths';
import type {FullChartResult as Chart,ClassicalPlanetId as Planet,PlanetPosition} from './types';

export const catalogue=[
  ['life','Lifetime reading','Birth chart, strengths and major periods'],
  ['annual','Year ahead','Monthly readings, seven life areas and a solar return chart'],
  ['five','Five-year forecast','60 monthly readings with dasha changes and transit charts'],
  ['raj','Raj Yog','Leadership combinations and which rulers are active'],
  ['luck','Luck meter','Ninth house, Jupiter and supporting factors'],
  ['dosha','Dosha check','Manglik, Kaal Sarp and Kemadruma'],
  ['path','Love or arranged marriage','Personal choice and family introductions'],
  ['meeting','Meeting a partner','Social settings and introductions'],
  ['traits','Spouse traits','Partnership needs in D1 and D9'],
  ['marriage','Marriage timing','Windows and ages for the next five calendar years'],
  ['divorce','Relationship strain & divorce','Conflict patterns and ways to discuss them'],
  ['career','Career analysis','Roles, strengths and professional development'],
  ['finance','Finance analysis','Income, savings and shared resources'],
  ['health','Health & habits','Daily routines, rest and wellbeing'],
  ['legacy','Mortality & preparedness','Eighth house and legacy. A chart cannot identify a cause of death.']
] as const;
export type ReportId=typeof catalogue[number][0];
export const groups=['Life & time','Chart patterns','Relationships','Everyday life'];
export const groupIndex=(index:number)=>index<3?0:index<6?1:index<11?2:3;
export interface Book {title:string;span:string;identity:string[];method:string[];sections:Section[];charts:Diagram[]}
export interface BookInput {chart:Chart;year:number;ids:ReportId[];work:WorkContext;focus?:string}
export function fiveYearQuery(question:string,year:number){
  if(!/\b(?:five|5)[ -]years?\b/i.test(question)||/\b(?:last|previous|ago)\b/i.test(question))return;
  const requested=question.match(/\b[1-9]\d{3}\b/g);
  if(requested&&requested.length>1)return;
  const matched=matchChapters(question)[0]?.id;
  const focus=matched==='business'?'career':matched==='property'?'family':matched;
  if(!focus&&!/forecast|predict|outlook|future|life|report|overview|^(?:next )?(?:five|5)[ -]years?\s*\??$/i.test(question))return;
  return {year:requested?Number(requested[0]):year,focus};
}
const titleOf=(id:ReportId)=>catalogue.find(row=>row[0]===id)![1];
export const fiveYears=(ids:ReportId[])=>ids.includes('five')||ids.includes('marriage');
const isPartner=(id:ReportId)=>['path','meeting','traits','divorce','marriage'].includes(id);
const describe=(p:PlanetPosition)=>p.id+' in '+p.signName+' H'+p.houseNumber;
const strength=(p:PlanetPosition)=>p.dignity.toLowerCase()+(p.isCombust?', combust':'')+(p.isRetrograde&&p.dignity!=='Node'?', retrograde':'');
const places=['a personal project or an activity you host','a gathering around food or family traditions','a class, writing group or neighbourhood event','a gathering at home or a local community project','a creative club, performance or shared hobby','a regular class or volunteer shift','an introduction through a collaborator','a project where people share responsibility','study, travel or a mentoring group','a professional event or public project','a mutual friend or organised group','a retreat or a long-distance community'];

function houseBlock(c:Chart,h:number,title:string){
  const p=ruler(c,h);
  const occupants=c.planets.filter(b=>b.dignity!=='Outer'&&b.houseNumber===h).map(b=>b.id);
  const text=occupants.length?'Also in H'+h+' · '+occupants.join(', ')+'.':'With no occupant, the ruler is the main clue.';
  return block(title,'H'+h+' is ruled by '+describe(p)+' ('+strength(p)+'). '+text,
    'This links the question to '+houses[p.houseNumber].topic.toLowerCase()+'. '+houses[p.houseNumber].reading);
}
function stableOnly(c:Chart){
  const lines=c.planets.filter(p=>c.reliability.stableSigns.includes(p.id)&&p.dignity!=='Outer').map(p=>p.id+' in '+p.signName);
  return block('What stays consistent',lines.join(' · '),'Add a more precise birth time to use the ascendant, house rulers, divisional charts and personal periods.');
}
function life(c:Chart,readings:Finding[],date:string,minor:boolean):Section[]{
  const limited=c.reliability.limited;
  const overview:Section={label:'Lifetime reading',title:'Your birth chart',intro:limited?'Only stable placements are included.':
    RASHIS[c.ascendantSignIndex].name+' rising. '+describe(ruler(c,1))+' rules your first house. '+houses[ruler(c,1).houseNumber].reading,
    blocks:limited?[stableOnly(c)]:c.planets.filter(p=>p.dignity!=='Outer').map(p=>{
      const [skill,challenge]=talent[p.id as Planet];
      return block(describe(p),strength(p)+(c.reliability.approximate?'':' · '+p.nakshatra.name+' pada '+p.nakshatra.pada)+'. '+skill+' can help with '+houses[p.houseNumber].topic.toLowerCase()+'. Watch for '+challenge.toLowerCase()+'.');
    })};
  const periods=lifeChapters(c);
  const chapters=readings.filter(r=>!minor||['self','family','education','community','routine','creativity'].includes(r.id));
  const areas:Section[]=[];
  for(let i=0;i<chapters.length;){
    const size=Math.ceil((chapters.length-i)/Math.ceil((chapters.length-i)/4));
    areas.push({label:'Lifetime reading   /   '+date,title:'Life areas '+(i+1)+'–'+(i+size),
      intro:'Natal patterns with a timing example from the opening day of the selected year.',
      blocks:chapters.slice(i,i+size).map(r=>block(r.title+' · '+r.basis,r.summary,r.evidence[0],r.evidence.find(t=>/^D\d+ ·/.test(t)&&!t.startsWith('D1 ·')),r.caution))});
    i+=size;
  }
  if(!periods.length)return [overview,...areas];
  return [overview,{label:'Lifetime reading',title:'Major periods',intro:'Vimshottari begins with the balance of the birth period. The last date marks the end of the calculated cycle. It says nothing about lifespan.',
    blocks:periods.map(p=>block(p.lord+'   /   '+p.start+' – '+p.end,p.text))},...areas];
}
function patterns(c:Chart,id:ReportId,d:YearData){
  const blocks:Block[]=[];
  if(id==='raj'){
    const kings=c.yogas.filter(y=>y.present&&y.category==='Raja');
    blocks.push(houseBlock(c,9,'Learning and purpose'),houseBlock(c,10,'Work and public responsibility'));
    blocks.push(block('Potential support by ascendant',yogaKaraka(c).map(id=>describe(natal(c,id))).join(' · ')+'. VedAstro treats these as yogakarakas for '+RASHIS[c.ascendantSignIndex].name+' rising. This alone does not establish a Raj Yog.'));
    if(!kings.length)blocks.push(block('No match in this rule set','The checks for a link between H9 and H10 rulers, Vipareeta and Neecha Bhanga returned no match. This sets no limit on what you can achieve.'));
    for(const y of kings){
      const match=d.phases.find(p=>p.label.split(' / ').some(l=>y.involvedPlanets.includes(l)));
      blocks.push(block(y.name+' · '+y.strength,...y.conditionsMet,y.explanation,...y.cancellations,
        match?'First matching period in this year · '+match.date+' · '+match.label+'.':'No matching period ruler was found in this year.'));
    }
  }else if(id==='dosha'){
    for(const [key,name,absent] of [
      ['manglik-dosha','Manglik',describe(natal(c,'Mars'))+'. The check uses H1, H2, H4, H7, H8 and H12 from the ascendant.'],
      ['kaal-sarp','Kaal Sarp','The seven classical planets do not all lie on one side of the Rahu–Ketu axis.'],
      ['kemadruma','Kemadruma','A non-solar classical planet occupies an adjacent sign to the Moon.']
    ]){
      const y=c.yogas.find(y=>y.id===key&&y.present);
      blocks.push(y?block(name+' · '+y.strength,...y.conditionsMet,...y.cancellations.map(s=>'Mitigation · '+s),y.explanation):block(name+' · No match',absent));
    }
    blocks.push(block('How to use these checks','A cancellation changes how the initial condition is read. Schools differ on the exceptions. A label cannot determine whether two people should marry.'));
  }else{
    const lord=ruler(c,9);
    const sign=(c.ascendantSignIndex+8)%12;
    const sav=c.ashtakavarga.sarva[sign];
    const j=natal(c,'Jupiter');
    const bav=transitBindu(c,'Jupiter',sign)!;
    const factors:[boolean,string][]=[
      [['Own Sign','Exalted','Moolatrikona'].includes(lord.dignity),describe(lord)+' rules H9. Its dignity is '+lord.dignity.toLowerCase()+'. The check looks for own sign, exaltation or moolatrikona.'],
      [sav>c.ashtakavarga.totalBindus/12,'H9 receives '+sav+' total points. The twelve-sign average is '+(c.ashtakavarga.totalBindus/12).toFixed(1)+'. The check looks for an above-average value.'],
      [bav.value>0,describe(j)+'. Jupiter contributes '+bav.points+'/8 points in the ninth sign from the ascendant. The supportive threshold is above four.']
    ];
    blocks.push(block(factors.filter(f=>f[0]).length+' of 3 indicators supportive','This is a count of traditional factors. It cannot measure the probability of success.'),
      ...factors.map(([ok,text],i)=>block(['Ninth ruler','Whole chart support','Jupiter'][i]+' · '+(ok?'Supportive':'Mixed'),text)),
      block('Where to look for an opening',houses[lord.houseNumber].start+'. '+houses[lord.houseNumber].reading));
  }
  return blocks;
}
function marriage(c:Chart,data:YearData[]){
  const owner=ruler(c,7);
  const blocks=[houseBlock(c,7,'Marriage and commitment'),block('Reading the ages','The age is your age at the opening of a window. We look for Venus or the seventh ruler in one of three periods, together with Jupiter or Saturn reaching H7. A match cannot predict a wedding.')];
  for(const d of data){
    const candidates=d.windows.filter(w=>ageOn(c,w.date)>=18&&w.lords.some(l=>l==='Venus'||l===owner.id)&&w.sky.some(p=>contact(p,7)));
    if(!candidates.length){
      blocks.push(block(String(d.year),d.age<18?'Adult partnership timing is omitted before age 18.':!d.phases.length?'Personal dasha coverage is unavailable.':'The period and transit tests do not overlap. This does not rule out a commitment.'));
      continue;
    }
    const {w}=pickWindow(c,candidates,'relationships');
    const reach=w.sky.filter(p=>contact(p,7));
    blocks.push({...block(d.year+' · '+rangeText(w)+' · Age '+ageOn(c,w.date),w.phase!.label+'. '+reach.map(p=>p.id+' '+(p.houseNumber===7?'occupies':'aspects')+' H7').join(' and ')+'.',
      'Discuss '+houses[natal(c,w.lords[2]).houseNumber].topic.toLowerCase()+' before agreeing on a timeline.'),date:w.date});
  }
  return blocks;
}
function partnership(c:Chart,id:ReportId){
  const one=ruler(c,7),five=ruler(c,5),two=ruler(c,2),venus=natal(c,'Venus');
  const shared=(p:PlanetPosition,h:number)=>p.signIndex===one.signIndex||p.houseNumber===7||one.houseNumber===h;
  const d9=c.divisionalCharts.D9;
  const nav=d9.placements.find(p=>p.id===one.id)!;
  const check=block('Navamsha cross-check',c.reliability.stableDivisions.includes('D9')?
    'The D1 seventh ruler '+one.id+' moves to '+nav.signName+' H'+nav.houseNumber+' in D9. '+(nav.houseNumber===7?'Partnership is repeated.':houses[nav.houseNumber].reading):'D9 varies with the recorded time range.');
  if(id==='path'){
    const love=shared(five,5),family=shared(two,2);
    return [block(love&&family?'Both routes are connected':love?'Personal choice has the closer link':family?'Family introductions have the closer link':'No clear preference',
      'We check whether the ruler of romance or family shares a sign with the partnership ruler, or either ruler occupies the other house. These routes can overlap.'),
      houseBlock(c,5,'Personal attraction'),houseBlock(c,2,'Family involvement'),houseBlock(c,7,'Partnership'),check,block('Your choice','Decide whose advice you want and which decisions belong to you and your partner.')];
  }
  if(id==='meeting')return [
    block('One setting to try','The seventh ruler is '+describe(one)+'. That suggests '+places[one.houseNumber-1]+'.'),
    block('A second clue',describe(venus)+'. '+(venus.houseNumber===one.houseNumber?'Venus repeats the same setting. Look for a shared interest there.':'Venus suggests '+places[venus.houseNumber-1]+'.')),
    houseBlock(c,11,'Who could introduce you?'),check,block('A practical invitation','Choose a setting you genuinely enjoy. A chart cannot identify a stranger, exact location or first meeting.')];
  if(id==='traits'){
    const dk=c.jaimini.charaKarakas.find(k=>k.code==='DK')!;
    const trait=(p:PlanetPosition)=>block(describe(p),talent[p.id as Planet][0]+' may be a quality you value. Ask how the two of you handle '+talent[p.id as Planet][1].toLowerCase()+'.');
    return [block('Seventh ruler','Read these as preferences to explore, not facts about a future spouse.'),trait(one),
      block('Darakaraka · '+dk.planet,'In the '+c.jaimini.charaKarakas.length+'-planet scheme, '+dk.planet+' has the lowest ranked degree. '+(dk.planet===one.id?'It repeats the seventh ruler.':trait(natal(c,dk.planet)).lines[0])),
      check,block('Upapada Lagna',c.jaimini.upapadaLagna.signName+' is the projected sign of the twelfth house. Its ruler is '+describe(natal(c,RASHIS[c.jaimini.upapadaLagna.signIndex].lord))+'. Discuss expectations about privacy and time apart.')];
  }
  return [houseBlock(c,7,'Mutual expectations'),ruler(c,6).id===one.id?
    block('When the same planet rules H6 and H7',one.id+' links disagreements and partnership through H'+one.houseNumber+'. Give each person time to explain their needs before agreeing on a solution.'):
    houseBlock(c,6,'How conflict is handled'),houseBlock(c,8,'Shared commitments'),check,
    block('A conversation to have',talent[one.id as Planet][3]+'. Ask which disagreements keep coming back and consider what has changed since the last one. A chart cannot estimate divorce odds or decide whether you should stay.')];
}
function practical(c:Chart,id:ReportId|'education',readings:Finding[],annual:Section[]){
  if(id==='legacy')return [
    block('Can a chart tell the cause of death?','No. A birth chart cannot establish a cause, date or age of death. The traditional eighth house offers a way to reflect on change and shared responsibilities.'),
    houseBlock(c,8,'What you share'),houseBlock(c,2,'What you want to preserve'),block('A useful first step','Write down who knows where important records are kept and who could help if you were unavailable. Leave passwords and private details out of this report.')];
  const topic=id==='finance'?'money':id==='health'?'routine':id;
  const r=readings.find(r=>r.id===topic)!;
  const window=annual[1]?.blocks.find(b=>b.title.startsWith(id==='finance'?'Finances':id==='health'?'Health':topic==='education'?'Education':'Career'));
  const extra=id==='finance'?houseBlock(c,11,'Gains and networks'):id==='health'?houseBlock(c,12,'Rest and recovery'):houseBlock(c,6,'Everyday responsibilities');
  return [block(r.headline,r.summary),block('Chart evidence · '+r.basis,...r.evidence),extra,...(window?[window]:[]),
    block('A next step',r.action+'.',r.caution,id==='health'?'A chart cannot diagnose illness. Use a clinician for health concerns.':id==='finance'?'These prompts cannot estimate financial returns. Check decisions against your actual budget.':undefined)];
}

export function makeBook(input:BookInput,progress:(message:string)=>void=()=>{}):Book{
  const {chart:c,ids,year,work}=input;
  const count=fiveYears(ids)?5:1;
  if(!ids.length)throw Error('Choose at least one report.');
  if(!Number.isInteger(year)||year<1000||year+count-1>9998)throw Error('Choose a valid starting year through '+(9999-count)+'.');
  const data=Array.from({length:count},(_,i)=>{
    progress('Checking periods and transits for '+(year+i)+' · '+(i+1)+' of '+count);
    return yearWindows(c,year+i);
  });
  const clock=planningClock(c.profile);
  const date=clock.localDate(new Date(data[0].from));
  const snap=clock.noon(date).getTime()<data[0].from?clock.localDate(new Date(data[0].from+86400000)):date;
  const readings=buildLifeReport(c,snap,undefined,work);
  const minor=data[0].age<18;
  const includeMonths=ids.includes('annual')||ids.includes('five');
  const covered=new Map<string,MonthEvent>();
  function annualChapters(d:YearData){
    if(includeMonths)progress('Matching transits with natal placements month by month · '+d.year);
    const months=includeMonths?readMonths(c,d,work,input.focus,covered):undefined;
    return yearSections(c,d,work,input.focus,months);
  }
  const annual=annualChapters(data[0]);
  const sections:Section[]=[];
  if(ids.includes('life'))sections.push(...life(c,readings,snap,minor));
  if(ids.includes('five')){
    const years=[annual,...data.slice(1).map(annualChapters)];
    sections.push({label:'Five-year forecast',title:year+' – '+(year+4),intro:input.focus?'Your selected area appears first where available. Open each year to compare the dates and the reasons behind them.':'Compare the closest chart connections in each year. Each chapter includes its own timing and evidence.',
      blocks:years.map(([first,areas])=>{
        const yearLead=first.months?.find(m=>m.lead.topic===input.focus)??first.months?.find(m=>m.periods.length>1)??first.months?.[0];
        return block(first.title,first.label,areas?.blocks[0].title,yearLead?yearLead.name+' · '+yearLead.lead.headline+'. '+yearLead.lead.reading:first.blocks[0].lines.join(' '));
      })},...years.flat());
  }else if(ids.includes('annual'))sections.push(...annual);
  for(const [id,title] of catalogue){
    if(!ids.includes(id)||['annual','five','life'].includes(id))continue;
    let blocks:Block[];
    if(c.reliability.limited)blocks=[stableOnly(c)];
    else if(c.reliability.approximate&&['luck','dosha','raj','marriage','traits'].includes(id))blocks=[block('Birth time needed','This calculation depends on precise timing. Edit the time in your profile to check it.')];
    else if(minor&&isPartner(id)&&id!=='marriage')blocks=[block('Friendship and trust','Adult partnership analysis is withheld for this age.'),houseBlock(c,11,'Community')];
    else if(['raj','luck','dosha'].includes(id))blocks=patterns(c,id,data[0]);
    else if(id==='marriage')blocks=marriage(c,data);
    else if(isPartner(id))blocks=partnership(c,id);
    else blocks=practical(c,id==='career'&&(minor||work==='Studying')?'education':id,readings,annual);
    sections.push({title:id==='career'&&(minor||work==='Studying')?'Education & career':title,label:id==='marriage'?year+' – '+(year+4):'Kundli   /   '+year,
      intro:c.reliability.limited?'House-based interpretation is unavailable for this birth time.':catalogue.find(x=>x[0]===id)![2].replace(/\.$/,'')+'.',blocks});
  }
  const p=c.profile,loc=p.planningPlace??p;
  return {charts:birthDiagrams(c),title:ids.length===1?titleOf(ids[0]):'Personal Kundli',span:count===1?String(year):year+' – '+(year+4),
    identity:[p.name,p.date+' · '+(p.unknownBirthTime?'Time unknown':p.time+(p.uncertaintyMinutes?' ± '+p.uncertaintyMinutes+' min':''))+' · '+p.placeName,p.timezoneId+' at birth · Reading times in '+loc.timezoneId],
    method:[c.settings.ayanamsa+' ayanamsa · '+c.settings.nodeType+' nodes · whole-sign houses · '+c.settings.yearLength+' days per dasha year.',
      c.reliability.approximate?'Birth time is uncertain. Personal period dates are withheld.':'D1 is the natal chart. H means house. D9 explores partnerships, D10 work and D2 resources. Strength estimates and bindus describe traditional rules.',
      'The readings use CozyAstro calculations with rules adapted from VedAstro, Rashisvara and Jyotish. Dates describe chart changes. No life event is guaranteed.'],sections};
}
