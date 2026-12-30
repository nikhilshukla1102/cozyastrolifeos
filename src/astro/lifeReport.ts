import { outlook } from './forecastText';
import { recentRoutine, relatedPrompt, type RoutineContext } from './chapterPrompts';
import { RASHIS } from './constants';
import { computeTransits } from './engine';
import { chartBodies, chartAspects } from './chartLayout';
import { houses, natalTraits, periodAt, planningClock, talent } from './chartGuidance';
import { computeCareerPathVerdict, computeWeeklyCosmicPlan, computeDayCosmicSchedule } from './cosmicPlannerEngine';
import type { FullChartResult, ClassicalPlanetId as Planet, DivisionalCode } from './types';
import type { PlannerTask, YearAutoPlan } from './plannerTypes';
import type { SkyChange } from './timeline';

export const readingVersion = '3.0';
export const workContexts = ['Exploring','Employed','Job search','Freelance','Studying','Running a business'] as const;
export type WorkContext = typeof workContexts[number];
type Category = PlannerTask['category'];
type Chapter = {
  id: string; title: string; house: number; division: DivisionalCode; indicators: Planet[];
  category: Category; keywords: string; question: string; theme: string; alternate: string; action: string; caution: string;
};

// Editorial prompts are separate from the evidence computed below. D1 is
// always whole-sign. Supplementary divisions are only used if stable.
export const chapters: Chapter[] = [
  {id:'career', title:'Work & career', house:10, division:'D10', indicators:['Sun','Mercury','Saturn'], category:'career',
   keywords:'career job work profession employed promotion company role salary interview review resign employment', question:'What should I prepare for my next work review?',
   theme:'Show the outcome of your work, especially if others only see the effort.',
   alternate:'The part of your role that others depend on may be more important than its title.',
   action:'Write a short case study of a result you helped create', caution:'A visible assignment can bring more work without more authority. Clarify what you will own.'},
  {id:'business',title:'Business & clients',house:7,division:'D10',indicators:['Mercury','Saturn','Jupiter'],category:'career',
   keywords:'business entrepreneur client partnership startup founder freelance consulting',question:'How should I approach a business partnership?',
   theme:'A small collaboration could reveal more about your working style than a formal proposal.',
   alternate:'Your independence may work best when each partner has explicit responsibilities.',
   action:'Draft a one-page pilot with responsibilities and a review date',caution:'A promising conversation can conceal different expectations about time and ownership.'},
  {id:'relationships',title:'Love & marriage',house:7,division:'D9',indicators:['Venus','Moon','Jupiter'],category:'personal',
   keywords:'relationship love partner dating spouse marriage wedding marry commitment romance married',question:'What pattern should I notice in a relationship?',
   theme:'An honest conversation about everyday expectations can bring you closer.',
   alternate:'How you handle boundaries may matter more than how quickly you agree.',
   action:'Ask what a good week together looks like and share your own answer',caution:'A partner may need time to respond. Avoid interpreting a pause as agreement.'},
  {id:'money',title:'Money & savings',house:2,division:'D2',indicators:['Jupiter','Venus'],category:'money',
   keywords:'wealth money saving finance income expense budget debt financial earn resources',question:'Which spending habit deserves a closer look?',
   theme:'It may be easier to keep a savings habit when you can name what it protects.',
   alternate:'A recurring obligation could be quietly shaping how much freedom you feel.',
   action:'Compare a month of recurring charges with the priorities you wrote down',caution:'Separate money already available from income that is still uncertain.'},
  {id:'self',title:'Personality & potential',house:1,division:'D9',indicators:['Sun','Moon'],category:'personal',
   keywords:'personality strength weakness confidence potential talent swot strongest weakest identity nature',question:'Which personal strength can I practice?',
   theme:'You may notice a skill that feels so natural you rarely give yourself credit for it.',
   alternate:'The way you respond to pressure can reveal a habit worth changing.',
   action:'Write down one situation where you used a strength and one where you overused it',caution:'A familiar role can become a default. Check whether it still fits your goals.'},
  {id:'education',title:'Education & exams',house:9,division:'D24',indicators:['Jupiter','Mercury'],category:'career',
   keywords:'education exam study student school competitive college learning skill university course degree',question:'How can I prepare for exams more effectively?',
   theme:'An explanation in your own words can reveal a gap that rereading conceals.',
   alternate:'A consistent practice schedule may help more than another new resource.',
   action:'Try a short timed exercise and review the first error in detail',caution:'Finishing a chapter does not show which parts you can recall without help.'},
  {id:'family',title:'Home & family',house:4,division:'D4',indicators:['Moon','Venus'],category:'personal',
   keywords:'home family parent mother father domestic household children child',question:'How can I ease tension at home?',
   theme:'A small change in the space you share could make a difficult conversation easier.',
   alternate:'Uneven household duties may deserve a direct conversation.',
   action:'Agree on a fair way to divide one recurring task at home',caution:'Taking over every task may make it harder for someone else to contribute.'},
  {id:'travel',title:'Travel & relocation',house:12,division:'D4',indicators:['Rahu','Jupiter','Saturn'],category:'personal',
   keywords:'travel foreign abroad relocation moving migration overseas visa country settle move',question:'What should I consider before relocating?',
   theme:'Time in a different environment may help you notice which routines support you.',
   alternate:'A change of place is easier to evaluate when the daily trade-offs are visible.',
   action:'Compare an ordinary weekday in two places, including commute and support',caution:'Leave space for delays and verify travel requirements independently.'},
  {id:'property',title:'Property & vehicles',house:4,division:'D4',indicators:['Mars','Venus','Saturn'],category:'money',
   keywords:'property house vehicle car land flat apartment real estate rent purchase',question:'What could I overlook when comparing homes or vehicles?',
   theme:'How a space or vehicle fits your everyday life deserves a second look.',
   alternate:'Long-term upkeep can change how attractive an option feels.',
   action:'List maintenance, access and usage questions for your next visit',caution:'A chart cannot establish an asset’s condition or value. Check the relevant records.'},
  {id:'community',title:'Friends & networks',house:11,division:'D1',indicators:['Jupiter','Mercury'],category:'personal',
   keywords:'friend community network social group peer team friendship',question:'Where could a connection help me grow?',
   theme:'A shared project may be an easier way to reconnect than an open-ended request.',
   alternate:'Your circle may benefit more from a few consistent exchanges than from new introductions.',
   action:'Ask one peer what they are working on and offer a specific contribution',caution:'Keep an invitation proportionate to the time both people can give.'},
  {id:'routine',title:'Wellbeing & habits',house:6,division:'D1',indicators:['Moon','Mars','Saturn'],category:'health',
   keywords:'wellbeing habits health routine rest sleep stress mood energy discipline emotional',question:'How could I make my routine easier to keep?',
   theme:'The transition between two activities can be a useful place to anchor a habit.',
   alternate:'Friction around one recurring task may be taking up more attention than it deserves.',
   action:'Attach a five-minute reset to a routine you already follow',caution:'Use your own observations to adjust workload. A chart cannot assess your health.'},
  {id:'purpose',title:'Purpose & spiritual life',house:9,division:'D20',indicators:['Jupiter','Ketu','Sun'],category:'remedy',
   keywords:'purpose spiritual spirituality meditation faith meaning dharma beliefs',question:'Which practice could help me clarify my priorities?',
   theme:'A lesson becomes more meaningful when you can translate it into a choice.',
   alternate:'A quiet pause may reveal where your calendar conflicts with your values.',
   action:'Choose one value and block a short period this week to live it out',caution:'Give a practice time to settle before adding another commitment.'},
  {id:'creativity',title:'Creativity & expression',house:5,division:'D7',indicators:['Venus','Mercury','Moon'],category:'personal',
   keywords:'creative creativity art expression project hobby writing music',question:'What would move a creative project forward?',
   theme:'An early version of an idea could spark a more useful discussion than a polished pitch.',
   alternate:'The work may benefit from a smaller scope and a clear stopping point.',
   action:'Share one draft with a reader and ask where their attention changed',caution:'A single response rarely represents your whole audience.'},
];

export function matchChapters(query:string) {
  if (/\b(jobs?|career)\b.*\b(business|start.?up)\b|\bbusiness\b.*\bjobs?\b/i.test(query) && /should|start|switch|compare|change/i.test(query)) return [chapters[0]];
  if (/strongest|weakest|difficult period|challenging|what should i focus on|life path/i.test(query)) return chapters.filter(c=>c.id==='self');
  const words=query.toLowerCase().match(/[a-z]+/g) || [];
  const candidates=chapters.map(chapter=>({chapter,score:chapter.question.toLowerCase()===query.trim().toLowerCase() ? 100 :
    words.reduce((n,w)=>n+Number(chapter.keywords.split(' ').some(k=>w===k || w===k+'s' || w===k+'es')),0)}));
  const max=Math.max(...candidates.map(c=>c.score));
  return candidates.filter(c=>max && c.score===max).map(c=>c.chapter);
}

const reviewActions: Record<WorkContext,string> = {
  Exploring:'Compare two real job descriptions and identify a task you would enjoy repeating',
  Employed:'Prepare two review examples and ask your manager for one specific responsibility',
  'Job search':'Turn one completed project into a portfolio example for a target role',
  Freelance:'Ask a client for permission to document a result and share it in your portfolio',
  Studying:'Translate one class project into a short example of a professional skill',
  'Running a business':'Document one customer outcome and check the numbers with your team',
};

const careerAngles: Record<Planet, [string,string]> = {
  Mars:['Make your initiative visible','Show a result you led and name the next decision you want to own'],
  Saturn:['Make hidden work visible','Document your recurring duties and ask who owns each one'],
  Jupiter:['Show how others grew','Prepare an example of someone you trained and what they can now do'],
  Mercury:['Explain the change you made','Bring a before-and-after example that a non-specialist can understand'],
  Venus:['Show how collaboration helped','Ask a collaborator to describe how you helped resolve a disagreement'],
  Moon:['Look at the work people bring you','Collect a recurring request and propose a better way to handle it'],
  Sun:['Define the authority you need','Describe one responsibility that needs clearer decision rights'],
  Rahu:['Show the value of an experiment','Compare an experimental result with your original assumptions'],
  Ketu:['Identify work you can simplify','Show one step your team could stop repeating'],
};

export interface Finding {
  id: string; title:string; headline:string; summary:string; category:Category; question:string;
  action:string; caution:string; evidence:string[]; timing:string; changes:SkyChange[];
  checkIns?:string[];
  status:'Supported'|'Mixed'|'Limited timing'; date:string; until:string; basis:string;
}

export function buildLifeReport(chart:FullChartResult, date:string, plan:YearAutoPlan|undefined, context:WorkContext='Exploring', routine?:RoutineContext): Finding[] {
  const clock=planningClock(chart.profile);
  const instant=clock.noon(date);
  const natal=chart.planets.filter(p=>p.dignity!=='Outer');
  const period=periodAt(chart,instant);
  const sky=computeTransits(instant,chart.settings,chart.ascendantSignIndex).planets;
  const changes=plan?plan.months.flatMap(m=>m.changes).concat(plan.followingChanges).filter(c=>c.iso>instant.toISOString()):[];
  const traits=natalTraits(chart);
  const verdict=computeCareerPathVerdict(chart);
  const aspects=chartAspects(chartBodies(chart.divisionalCharts.D1,chart.planets,[]),false);
  const {limited,stableDivisions,stableSigns,approximate}=chart.reliability;
  return chapters.map(ch=>{
    const {id,title,action,question,category,caution,house,division}=ch;
    const checkIns=id==='routine'?recentRoutine(routine,date):undefined;
    const common={id,title,action,question,category,date,caution,checkIns};
    if (limited) {
      const reliable=natal.filter(p=>stableSigns.includes(p.id) && ch.indicators.includes(p.id as Planet));
      const evidence=reliable.map(p=>`${p.id} stays in ${p.signName} across the sampled birth times.`);
      const planet=reliable[0]?.id as Planet | undefined;
      return {...common,evidence,headline:planet ? talent[planet][0] : 'Birth time needed',
        summary:planet ? `${planet} is a starting point for thinking about ${talent[planet][0].toLowerCase()}. ${ch.alternate}` : 'There is too little stable information for a personal reading here. Use the question as a reflection prompt.',
        status:'Limited timing', timing:'A more precise birth time is needed for house-based timing and periods.',
        changes:[],until:date,basis:'Stable signs only'};
    }
    const sign=RASHIS[(chart.ascendantSignIndex+house-1)%12];
    const ruler=natal.find(p=>p.id===sign.lord)!;
    const occupants=natal.filter(p=>p.houseNumber===house);
    const focus=occupants.find(p=>period.lords.includes(p.id)) ??
      occupants.find(p=>p.id===ruler.id) ?? occupants.find(p=>ch.indicators.includes(p.id as Planet)) ?? occupants[0] ?? ruler;
    const key=focus.id as Planet;
    const factors=new Set([ruler.id,focus.id,...ch.indicators,...occupants.map(p=>p.id)]);
    const active=[...new Set(period.lords.filter(id=>factors.has(id as Planet)))];
    const related=sky.filter(p=>factors.has(p.id) && p.houseNumber===house);
    const transit=related.find(p=>p.isRetrograde && p.dignity!=='Node') ?? related[0] ?? sky.find(p=>p.id===ruler.id)!;
    const divisionOK=division!=='D1' && stableDivisions.includes(division);
    const placements=chart.divisionalCharts[division].placements;
    const secondary=placements.find(p=>p.id===key)!;
    const secondLord=placements.find(p=>p.id===ruler.id)!;
    const repeats=divisionOK && (secondary.houseNumber===house || secondary.signIndex===focus.signIndex);
    const linked=divisionOK && focus.id!==ruler.id && secondary.houseNumber===secondLord.houseNumber;
    const strength=chart.shadbala.find(s=>s.planet===key);
    const tension=focus.isCombust || focus.dignity==='Debilitated' || transit.isRetrograde && transit.dignity!=='Node';
    const status=Number(active.length>0) + Number(related.length>0)+Number(repeats || linked) >= 2 && !tension ? 'Supported' : 'Mixed';
    const evidence=[
      `D1 · ${sign.name} H${house} is ruled by ${ruler.id} in ${ruler.signName} H${ruler.houseNumber}. ${occupants.length ? 'Occupants · '+occupants.map(p=>p.id).join(', ') : 'The house is empty, so its ruler anchors this reading.'}`,
      `${focus.id} in ${focus.signName} H${focus.houseNumber} · ${focus.dignity.toLowerCase()}${focus.isCombust?' · combust':''}${approximate?'':' · '+focus.nakshatra.name+' pada '+focus.nakshatra.pada}.`,
    ];
    if (divisionOK) {
      evidence.push(`${division} · ${key} in ${secondary.signName} H${secondary.houseNumber}${key!==ruler.id ? ', '+ruler.id+' in '+secondLord.signName+' H'+secondLord.houseNumber : ''}. ${repeats?'This repeats a D1 house or sign.':linked?'They share this house.':'This adds a different emphasis.'} Consider ${houses[secondary.houseNumber].topic.toLowerCase()}.`);
    } else if (division!=='D1') evidence.push(division+' changes across the possible birth times and is excluded.');
    const received=aspects.filter(a=>a.targetHouse===house);
    if (received.length) evidence.push('Full natal aspects reaching H'+house+' · '+received.map(a=>a.source.id+' ('+a.label+')').join(', ')+'.');
    if (!approximate) {
      evidence.push(`${chart.ashtakavarga.sarva[sign.index]} Ashtakavarga points in ${sign.name}.${strength?' Estimated Shadbala for '+key+' · '+strength.rupas.toFixed(2)+' of '+strength.requiredRupas.toFixed(2)+' reference rupas.':''}`);
      const yoga=chart.yogas.find(y=>y.present && y.strength!=='Cancelled' && y.involvedPlanets.includes(key) && y.involvedHouses.includes(house));
      if (yoga) evidence.push(yoga.name+' · '+(yoga.conditionsMet[0]||yoga.explanation));
    }
    const link=relatedPrompt(id,chart.ascendantSignIndex,house,ruler,focus,ch.indicators,natal,period.lords);
    if (link) evidence.push('D1 · '+link.fact+' This connects the question to '+houses[link.other].topic.toLowerCase()+'.');
    const headline=id==='career' ? careerAngles[key][0] : link?.headline ?? talent[key][0]+' · '+houses[ruler.houseNumber].topic.toLowerCase();
    let summary=`${status==='Supported' ? ch.theme : ch.alternate} ${key} in H${focus.houseNumber} draws attention to ${talent[key][0].toLowerCase()}.`;
    if (id==='career') {
      summary+=' '+careerAngles[key][1]+'.';
      if (linked) summary+=` ${key} and ${ruler.id} meet in D10 H${secondary.houseNumber}, linking your next step with ${houses[secondary.houseNumber].topic.toLowerCase()}.`;
      evidence.push(verdict.winningHeadline+' · '+verdict.marginNote+'. '+verdict.modes[0].summary);
    }
    if (id==='self' && !approximate) evidence.push('From SWOT · '+traits.strengths.map(t=>t.talent[0]+' ('+t.planet+')').join(' and ')+'. Watch for '+traits.weaknesses[0].talent[1].toLowerCase()+'.');
    if (link) summary+=' '+link.fact+' Consider how '+houses[link.other].topic.toLowerCase()+' affects this choice.';
    const activeFocus=active.includes(key);
    const prompt = id==='career' ? context==='Exploring' ? careerAngles[key][1] : reviewActions[context] : link?.action ?? action;
    if (id!=='career' && activeFocus) summary+=' '+key+' also rules part of the current period, so use this theme in '+title.toLowerCase()+'.';
    const decision=changes.filter(e=>e.kind==='period' || (e.planet!=='Moon' && (e.house===house || factors.has(e.planet as Planet))));
    const window=decision.slice(0,3);
    const timing=`${period.lords.length ? 'Vimshottari · ' : ''}${period.label}. ${active.length ? 'Period links to this topic · '+active.join(', ')+'. ' : ''}${transit.id} is ${transit.isRetrograde && transit.dignity!=='Node' ? 'retrograde ' : ''}in ${transit.signName} H${transit.houseNumber} at local noon. ${transit.isRetrograde && transit.dignity!=='Node' ? 'Revisit an earlier decision before adding another commitment.' : related.length ? 'This transit revisits the house in focus.' : 'This points toward '+houses[transit.houseNumber].topic.toLowerCase()+'.'}`;
    const phase=period.lords.at(-1);
    if(phase)summary=outlook(id,phase).possibility+' '+summary;
    return {...common,headline,summary,status,evidence,changes:window, timing,
      basis:divisionOK ? 'D1 + '+division : 'D1', until:window[0]?.date ?? (plan?(plan.year+1)+'-02-15':date),
      caution:(tension ? 'Watch for '+talent[key][1].toLowerCase()+'. ' : '')+caution,
      action:prompt};
  });
}

export type Review = 'Pending'|'Helpful'|'Partly useful'|'Missed'|'Irrelevant';
export type JournalEntry = { id:string; created:string; version:string; snapshot:Finding; outcome:Review; note:string; context:WorkContext; zone:string };
// Focused questions reuse the same chapter and calendar facts. Unknown requests
// stay in topic search instead of receiving a fabricated yes/no answer.
export const questions = [
  'Which career path fits my chart?',
  'Should I change jobs or start a business?',
  'How should I prepare for an interview?',
  'Which planets are strongest and weakest?',
  'What should I focus on this month?',
  'Why does this period feel challenging?',
  'When should I revisit my relationship plans?',
];

export function answerQuestion(query:string, result:Finding, chart:FullChartResult, plan:YearAutoPlan): Finding {
  const text=query.trim().toLowerCase();
  const answer={...result,question:query.trim() || result.question};
  if (!text || chart.reliability.limited) return answer;
  if (/strongest|weakest|strengths|weaknesses/.test(text)) {
    if(chart.reliability.approximate)return {...answer,summary:'A reliable strength comparison needs more precise birth timing. '+result.summary};
    const {strengths,weaknesses}=natalTraits(chart);
    const strong=strengths[0],weak=weaknesses[0];
    return {...answer,headline:strong.planet+' and '+weak.planet+' · contrasting patterns',
      summary:`${strong.planet} leads the natal comparison. Practice ${strong.talent[0].toLowerCase()} in ${strong.theme.topic.toLowerCase()}. ${weak.planet} is more sensitive, so watch for ${weak.talent[1].toLowerCase()} in ${weak.theme.topic.toLowerCase()}.`,
      evidence:[...strong.evidence,...weak.evidence],action:weak.talent[3],caution:'This ranking combines estimated Shadbala, dignity, combustion and repeated D9 signs. Observe how each pattern shows up for you.'};
  }
  if (/this month|current month|this week|this year|today|challenging|difficult period/.test(text) && result.id==='self') {
    const month=plan.months[Number(result.date.slice(5,7))-1];
    const day=computeDayCosmicSchedule(result.date,chart,chart.settings).reading;
    const relevant=(end:string)=>plan.months.flatMap(m=>m.changes).concat(plan.followingChanges)
      .filter(e=>e.date>=result.date && e.date<=end && e.planet!=='Moon').slice(0,3);
    if (/this year/.test(text)) {
      const q=plan.yearGoalsSuggested[Math.floor(month.monthIndex/3)];
      return {...answer,headline:plan.headline,summary:plan.overview,action:q.title,until:plan.year+'-12-31',changes:relevant(plan.year+'-12-31'),
        evidence:plan.yearGoalsSuggested.map(item=>item.quarter+' · '+item.rationale),timing:q.rationale};
    }
    if (/this week/.test(text)){
      const week=computeWeeklyCosmicPlan(result.date,chart,chart.settings);
      return {...answer,headline:week.weekTheme,summary:week.goldenDay.reading.interpretation,
        evidence:week.weekLeanInto,action:week.goldenDay.leanInto,caution:week.cautionDay.distanceFrom,
        changes:relevant(week.days[6].dateYmd),timing:week.rangeLabel+' · '+week.goldenDay.dateYmd+' · '+week.goldenDay.reading.reason,until:week.days[6].dateYmd};
    }
    if (/month/.test(text)) {
      const upcoming=month.highlights.find(h=>h.dateYmd>=result.date);
      return {...answer,headline:month.theme,summary:month.solarReading,evidence:Object.values(month.scoreDetails),
        action:upcoming?.reading.action??day.action,caution:month.cautionNote,timing:upcoming?upcoming.dateYmd+' · '+upcoming.reading.reason:day.reason,
        until:result.date.slice(0,8)+month.dayCount,changes:relevant(result.date.slice(0,8)+month.dayCount)};
    }
    return {...answer,headline:day.topic,summary:day.interpretation,action:day.action,evidence:day.evidence,
      caution:day.caution,timing:day.reason,until:result.date,changes:[]};
  }
  if(result.id==='career') {
    const verdict=computeCareerPathVerdict(chart);
    if (/job change|chang\w* (my )?(job|role)|switch|resign|quit|business|start.?up|suit|fits?|which career/.test(text)) {
      return {...answer,headline:verdict.winningHeadline, evidence:[...result.evidence.slice(0,3),...verdict.whyThisWins],
        summary:(verdict.close?'The leading options are close. ':'The clearest emphasis is '+verdict.winningLabel.toLowerCase()+'. ')+
          'Compare an actual vacancy with a small independent project. Look at the demands on your time, the support available and how you would find your next opportunity.',
        action:verdict.first30DayMove,caution:'Try a reversible experiment before making a decision about leaving an existing role.'};
    }
    if (/interview|application|job search|applying/.test(text)) {
      return {...answer,headline:'An example for your next interview',summary:result.summary+' Practice explaining the situation, your own contribution and a result another person could verify.',
        action:reviewActions['Job search']};
    }
  }
  if (result.id==='money' && /income|earn|salary/.test(text)) {
    const gains=RASHIS[(chart.ascendantSignIndex+10)%12];
    const lord=chart.planets.find(p=>p.id===gains.lord)!;
    return {...answer,headline:'Where your work reaches others',
      summary:`Your eleventh house of gains connects to ${houses[lord.houseNumber].topic.toLowerCase()} through ${lord.id}. Look at the last three opportunities that brought you paid work and trace how each reached you.`,
      evidence:[`H11 · ${gains.name}. ${lord.id} in ${lord.signName}, H${lord.houseNumber}.`,...result.evidence],
      action:'Map three sources of paid work and choose one contact to follow up with'};
  }
  if (/when|date|timing|how soon/.test(text)){
    const next=result.changes[0];
    return {...answer,headline:next?'A review point on '+next.date:'A period to observe',
      summary:(next?next.title+'. Set this as a reminder to revisit the question. ':'')+result.summary,
      caution:'The calendar can date planetary changes. It cannot determine when a personal event will happen. '+result.caution};
  }
  return answer;
}

export function lifeChapters(chart:FullChartResult) {
  if (chart.reliability.approximate) return [];
  const clock=planningClock(chart.profile);
  return chart.vimshottariDashas.map(d=>{
    const p=chart.planets.find(item=>item.id===d.lord)!;
    const [gift,challenge]=talent[p.id as Planet];
    const theme=houses[p.houseNumber];
    return {lord:d.lord, start:clock.localDate(new Date(d.startDate)), end:clock.localDate(new Date(d.endDate)),
      title:theme.topic, text:`Natal ${p.id} in ${p.signName}, H${p.houseNumber}. Practice ${gift.toLowerCase()} and watch for ${challenge.toLowerCase()}. ${theme.reading}`};
  });
}
