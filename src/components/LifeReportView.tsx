import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, BookOpen, Check, ChevronRight, MessageCircleQuestion, Printer, Search, NotebookPen, ArrowUpRight, Compass } from 'lucide-react';
import { answerQuestion, questions, lifeChapters, buildLifeReport, chapters, matchChapters, readingVersion, workContexts, type Finding, type JournalEntry, type WorkContext, type Review } from '../astro/lifeReport';
import { RASHIS } from '../astro/constants';
import { timeNote } from '../astro/reliability';
import type { FullChartResult } from '../astro/types';
import type { DailyWellnessLog, PlannerTask, YearAutoPlan } from '../astro/plannerTypes';
import { PlanButton } from './PlanButton';

type Mode = 'Report'|'Ask'|'Journal';
interface Props {
  chart:FullChartResult; today:string; plan:YearAutoPlan; initialAsk:boolean;
  work:WorkContext; onWork:(value:WorkContext)=>void;
  journal:JournalEntry[]; setJournal:Dispatch<SetStateAction<JournalEntry[]>>;
  tasks:PlannerTask[]; wellnessMap:Record<string,DailyWellnessLog>;
  onAdd:(title:string,category:PlannerTask['category'],time:string,date:string,source:string,notes:string)=>void;
  openDate:(date:string)=>void;
  openChart:()=>void;
  openSWOT:()=>void;
  year:number; changeYear:(year:number)=>void;
}

const outcomes:Review[]=['Pending','Helpful','Partly useful','Missed','Irrelevant'];
const fmt=(date:string)=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

function Notes({entries,set}:{entries:JournalEntry[];set:Props['setJournal']}) {
  function change(id:string,patch:Partial<Pick<JournalEntry,'note'|'outcome'>>) {
    set(all=>all.map(item=>item.id===id ? {...item,...patch} : item));
  }
  const [filter,select]=useState('All');
  return <div className="space-y-4">
    <div className="astro-card cozy-tone-honey">
      <h2 className="font-display font-semibold text-2xl">Prediction journal</h2>
      <p className="astro-copy">Save the original reading before you act. Record what happened, including anything the reading missed. Your notes stay in this browser unless you export them.</p>
      <div className="flex flex-wrap gap-2">{['All',...outcomes].map(f=><button className="astro-small" aria-pressed={filter===f} key={f} onClick={()=>select(f)}>{f} · {f==='All'?entries.length:entries.filter(e=>e.outcome===f).length}</button>)}</div>
    </div>
    {!entries.length && <p className="astro-copy">Choose “Save reading” inside any chapter to start your journal.</p>}
    {entries.filter(e=>filter==='All'||filter===e.outcome).map(({id,created,snapshot:s,note,outcome,version,zone,context})=>
      <article key={id} className="astro-card glass-panel">
        <p className="astro-kicker">{s.title} · {s.date} – {s.until} · {zone}</p>
        <h3 className="text-xl font-display font-semibold">{s.headline}</h3>
        <p className="astro-copy">{s.summary}</p>
        <details className="astro-meta"><summary>Original reading · saved {new Date(created).toLocaleDateString()}</summary>
          <p>{s.question} · {context} · {s.status} · v{version}</p>
          <ul className="list-disc pl-5 my-2">{s.evidence.map(t=><li key={t}>{t}</li>)}</ul>
          {s.checkIns?.map(line=><p key={line}>{line}</p>)}
          <p>{s.timing}</p>{s.changes.map(e=><p key={e.iso+e.title}>{e.date} · {e.time} · {e.title}</p>)}
          <p>{s.caution}</p><p>{s.action}</p>
        </details>
        <label className="astro-kicker">How useful was it?
          <select className="reading-field mt-1" value={outcome} onChange={e=>change(id,{outcome:e.target.value as Review})}>
            {outcomes.map(v=><option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="astro-kicker">What actually happened?
          <textarea className="reading-field mt-1" rows={3} maxLength={4000} placeholder="Add an observation or a missed prediction…" value={note} onChange={e=>change(id,{note:e.target.value})}/>
        </label>
        <div className="flex justify-between items-center gap-2 astro-meta">Saved on this device
          <button className="astro-small" onClick={()=>{if(window.confirm('Remove this journal entry and its note?')) set(all=>all.filter(e=>e.id!==id))}}>Remove</button>
        </div>
      </article>)}
  </div>;
}

function PrintReport({readings,chart,label,zone}:{readings:Finding[];chart:FullChartResult;label:string;zone:string}) {
  return createPortal(<section className="print-life">
    <header><p>CozyAstro LifeOS · {zone} · {chart.settings.ayanamsa} · {chart.settings.nodeType} nodes · Whole-sign houses</p>
      <h1>{chart.profile.name} · Life report</h1><p>{label} · {readings[0].date} · Rules v{readingVersion}</p>
      <p>{timeNote(chart)} Traditional interpretations for reflection. The dates describe chart changes. They cannot guarantee life events.</p>
    </header>
    {lifeChapters(chart).length>0 && <section><h2>Lifetime periods · Vimshottari</h2>
      {lifeChapters(chart).map(p=><p key={p.start}><strong>{p.start} – {p.end} · {p.lord}</strong> · {p.text}</p>)}</section>}
    {readings.map(r=><article key={r.id}>
      <h2>{r.title} · {r.headline}</h2><p>{r.basis} · {r.status}</p>
      <p>{r.summary}</p><ul>{r.evidence.map(t=><li key={t}>{t}</li>)}</ul>
      <p>{r.timing}</p>
      {r.changes.map(e=><p key={e.iso+e.title}>{e.date} · {e.time} · {e.title}</p>)}
      <p><strong>Consider</strong> · {r.caution}</p><p><strong>Next step</strong> · {r.action}</p>
    </article>)}
  </section>,document.body);
}

export function LifeReportView({chart,today,plan,initialAsk,work,onWork,journal,setJournal,tasks,wellnessMap,onAdd,openDate,openChart,openSWOT,year,changeYear}:Props) {
  const [mode,setMode]=useState<Mode>(initialAsk?'Ask':'Report');
  const [selected,select]=useState('career');
  const [query,setQuery]=useState('');
  const [ask,setAsk]=useState('');
  const [date,setDate]=useState(year===Number(today.slice(0,4)) ? today : year+'-01-01');
  const readings=useMemo(()=>buildLifeReport(chart,date,plan,work,{wellnessMap,tasks}),[chart,date,plan,work,wellnessMap,tasks]);
  const place=chart.profile.planningPlace??chart.profile;
  const zone=place.timezoneId;
  const ready=year===plan.year && date.startsWith(year+'-');
  const answer=matchChapters(ask);
  const chapter=readings.find(x=>x.id===(mode==='Ask'?answer[0]?.id:selected)) ?? readings[0];
  const r=useMemo(()=>mode==='Ask' && answer.length===1 ? answerQuestion(ask,chapter,chart,plan) : chapter,[mode,ask,answer.length,chapter,chart,plan]);
  const lifetime=useMemo(()=>lifeChapters(chart),[chart]);
  const saved=journal.some(j=>j.snapshot.id===r.id && j.context===work && j.zone===zone && j.version===readingVersion && JSON.stringify(j.snapshot)===JSON.stringify(r));
  const label=chart.reliability.limited ? 'Stable signs only' : RASHIS[chart.ascendantSignIndex].name+' rising · '+chart.planets.find(p=>p.id==='Moon')!.signName+' Moon';
  const chooseQuestion=(q:string)=>{setQuery(q);setAsk(q)};
  const choices=ask && answer.length>1?answer:chapters;
  const yearNow=Number(today.slice(0,4));
  function save(){
    if(saved)return;
    const entry:JournalEntry={id:crypto.randomUUID?.() ?? 'entry-'+Date.now(),version:readingVersion,created:new Date().toISOString(),
      zone,context:work,outcome:'Pending',note:'',snapshot:r};
    setJournal(all=>[entry,...all]);
  }
  return <div className="life-report space-y-4">
    {mode==='Report' && <section className="reading-hero">
      <svg aria-hidden="true" viewBox="0 0 280 220" fill="none">
        <g transform="translate(140 110)" stroke="currentColor">
          {[42,63,89,111].map(radius=><circle key={radius} r={radius} strokeWidth=".65"/>)}
          {Array.from({length:24},(_,i)=><path key={i} d={i%2?'M0 -92V-98':'M0 -89V-106'} transform={'rotate('+i*15+')'}/>)}
          <ellipse rx="137" ry="47" transform="rotate(-28)"/>
          <circle cx="68" cy="-58" r="5" fill="currentColor"/><circle cx="-104" cy="38" r="3" fill="currentColor"/>
          <path d="M0 -39Q5 -5 30 0Q5 5 0 39Q-5 5 -30 0Q-5 -5 0 -39" fill="currentColor"/>
        </g>
      </svg>
      <div className="relative space-y-2">
        <p className="text-xs tracking-widest uppercase text-[#f1d49e]">{label}</p>
        <h2 className="font-display font-semibold text-3xl sm:text-4xl">Life report</h2>
        <p className="text-sm text-[#eee9fd]">{readings.length} chapters · {place.placeName.split(',')[0]}</p>
        <button type="button" disabled={!ready} className="astro-small mt-2" onClick={()=>window.print()}><Printer size={14}/> Print / Save PDF</button>
      </div>
    </section>}
    <nav aria-label="Reading views" className="astro-segments grid grid-cols-3 max-w-xl">
      {(['Report','Ask','Journal'] as const).map((v,i)=>{const Icon=[BookOpen,MessageCircleQuestion,NotebookPen][i];
        return <button type="button" key={v} aria-pressed={mode===v} onClick={()=>setMode(v)} className="flex items-center justify-center gap-1.5"><Icon size={14}/>{v}</button>})}
    </nav>
    {mode==='Journal'? <Notes entries={journal} set={setJournal}/> : <>
      <div className="flex gap-2 items-center justify-between flex-wrap">
        <label className="astro-meta flex items-center gap-2">Reading date
          <input className="astro-small min-w-0" type="date" min={yearNow-3+'-01-01'} max={yearNow+8+'-12-31'} value={date}
            onChange={e=>{const day=e.target.value;if(day && e.target.validity.valid){setDate(day);changeYear(Number(day.slice(0,4)))}}}/>
        </label>
        {date!==today && <button className="astro-small" onClick={()=>{setDate(today);changeYear(yearNow)}}>Use today</button>}
        <span className="astro-meta">{zone}</span>
      </div>
      {mode==='Ask' && <div className="glass-panel astro-card">
        <h3 className="font-display text-xl font-semibold">Ask my Kundali</h3>
        <form className="flex gap-2" onSubmit={e=>{e.preventDefault();setAsk(query.trim())}}>
          <input aria-label="Kundali question" className="reading-field flex-1 min-w-0" maxLength={200} value={query} placeholder="Ask about work, love or study…" onChange={e=>{setQuery(e.target.value);setAsk('')}}/>
          <button aria-label="Find answer" type="submit" className="astro-button"><Search size={17}/></button>
        </form>
        <p role="status" className="astro-meta">{!ask?'Private topic search. Choose a question or type your own to find the closest chart reading.':answer.length>1?'Several topics fit. Choose a question below.':!answer.length?'I couldn’t match that to a supported topic. Try one of these questions.':'Matched topic · '+r.title}</p>
        {(!ask || answer.length!==1) && <div className="grid sm:grid-cols-2 gap-2">
          {!ask && questions.map(q=><button key={q} className="reading-choice" onClick={()=>chooseQuestion(q)}>{q}<ChevronRight size={15}/></button>)}
          {choices.map(c=><button key={c.id} className="reading-choice" onClick={()=>chooseQuestion(c.question)}>{c.question}<ChevronRight size={15}/></button>)}
        </div>}
      </div>}
      {mode==='Report' && <label className="lg:hidden block astro-kicker">Explore a chapter
        <select value={selected} className="reading-field mt-1" onChange={e=>select(e.target.value)}>{chapters.map((ch,i)=><option key={ch.id} value={ch.id}>{i+1}. {ch.title}</option>)}</select>
      </label>}
      {!ready ? <p role="status" className="astro-card glass-panel">Calculating transits for {year}…</p> :
        (mode==='Report' || answer.length===1) && <div className={mode==='Report'?'grid lg:grid-cols-[15rem_minmax(0,1fr)] items-start gap-4':'max-w-4xl mx-auto'}>
          {mode==='Report' && <nav className="hidden lg:grid gap-1 glass-panel p-3 rounded-3xl" aria-label="Report chapters">
            {chapters.map((ch,i)=><button type="button" key={ch.id} aria-pressed={selected===ch.id} className="reading-choice" onClick={()=>select(ch.id)}>
              <span><small className="opacity-65 mr-2 font-mono">{String(i+1).padStart(2,'0')}</small>{ch.title}</span>
            </button>)}
          </nav>}
          <div className="space-y-4 min-w-0" key={r.id}>
            <section className="astro-card glass-panel">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="astro-kicker">{r.title} · {r.basis}</p>
                <span className="astro-meta rounded-full px-3 py-1 bg-[var(--tone-lavender)]">{r.status}</span>
              </div>
              <h3 className="font-display text-2xl font-semibold leading-tight">{r.headline}</h3>
              <p className="astro-copy">{r.summary}</p>
              {!!r.checkIns?.length && <aside className="glass-subtle rounded-2xl p-3 space-y-1">
                <h4 className="astro-kicker">Your own records</h4>
                {r.checkIns.map(line=><p className="astro-copy" key={line}>{line}</p>)}
                <p className="astro-meta">These details stay out of the printed report.</p>
              </aside>}
              {r.id==='career' && <label className="astro-meta">Your work situation · optional
                <select className="reading-field mt-1" value={work} onChange={e=>onWork(e.target.value as WorkContext)}>{workContexts.map(w=><option key={w}>{w}</option>)}</select>
              </label>}
              <div className="border-t pt-3 border-[var(--border-hairline)]">
                <h4 className="astro-kicker">A counterpoint</h4>
                <p className="astro-copy mt-1">{r.caution}</p>
              </div>
              <details className="astro-meta" open>
                <summary className="astro-kicker">Why this reading?</summary>
                <ol className="mt-2 space-y-2 list-decimal pl-5">{r.evidence.map(e=><li key={e}>{e}</li>)}</ol>
              </details>
              <div className="flex gap-2 flex-wrap">
                <button className="astro-small" onClick={openChart}><Compass size={15}/> Birth chart</button>
                <button className="astro-small" onClick={openSWOT}>View SWOT <ArrowUpRight size={13}/></button>
              </div>
            </section>
            <section className="astro-card cozy-tone-lavender">
              <h3 className="text-xl font-display font-semibold">Timing & upcoming changes</h3>
              <p className="astro-kicker">{fmt(date)}{date!==r.until?' to '+fmt(r.until):''} · {zone}</p>
              <p className="astro-copy">{r.timing}</p>
              {r.changes.map(t=><button type="button" key={t.iso+t.title} className="reading-choice" onClick={()=>openDate(t.date)}>
                <span><span className="block astro-meta">{fmt(t.date)} · {t.time}</span>{t.title}</span><ChevronRight size={15}/>
              </button>)}
              {r.changes.length>0 && <p className="astro-meta">Use these dates as reminders to review your reading. Times are estimated. Open a date to see its week.</p>}
            </section>
            <section className="astro-card cozy-tone-sage">
              <h3 className="font-display text-xl font-semibold">One step to try</h3>
              <p className="astro-copy">{r.action}</p>
              <div className="flex flex-wrap items-center gap-2">
                <PlanButton date={date} category={r.category} title={r.action} disabled={tasks.some(t=>t.dateYmd===date && t.title===r.action)}
                  onSave={(title,category,day)=>onAdd(title,category,'Flexible',day,'Life report · '+r.title,r.headline+' · '+r.timing)}/>
                <button className="astro-small" disabled={saved} onClick={save}>{saved?<><Check size={14}/> Saved to journal</>:<><Bookmark size={14}/> Save reading</>}</button>
              </div>
            </section>
          </div>
        </div>}
      {mode==='Report' && lifetime.length>0 && <details className="astro-meta glass-panel p-4 rounded-2xl">
        <summary className="astro-kicker">Lifetime timeline · {lifetime.length} major periods</summary>
        <p className="mt-2">Vimshottari periods in {zone}. Select Life Chapters above to inspect the subperiods.</p>
        <ol className="grid md:grid-cols-2 gap-3 mt-3">{lifetime.map(p=><li key={p.start} className="glass-subtle p-3 rounded-xl">
          <h4 className="astro-kicker">{p.lord} · {p.title}</h4><p>{p.start} – {p.end}</p>
          <p className="mt-2">{p.text}</p>
        </li>)}</ol>
      </details>}
      <details className="astro-meta glass-panel p-4 rounded-2xl">
        <summary className="astro-kicker">How this is calculated</summary>
        <p className="mt-3">{chart.settings.ayanamsa} ayanamsa · {chart.settings.nodeType} nodes · {chart.settings.yearLength} days per dasha year. All report houses use whole signs. Transits use local noon in {place.placeName}. Changes use the estimated crossing or station time. D1 is your birth chart. D9 explores relationships, D10 career, D2 resources, D4 home and D24 education. D20 informs spiritual practice. Using D7 as a prompt for creative work is an editorial choice. H numbers identify whole-sign houses.</p>
        <p className="mt-2">Supported means two or more factors agree across periods, transits and divisional charts, without a flagged conflict. Mixed means fewer agree or a caution is present. Shadbala strength is estimated. These traditional interpretations are prompts for reflection. The labels do not express odds of future events.</p>
      </details>
    </>}
    {ready && <PrintReport readings={readings} chart={chart} label={label} zone={zone}/>}
  </div>;
}
