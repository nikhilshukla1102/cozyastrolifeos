import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUp,Bookmark,Check,ChevronRight,MessageCircle,Printer,Sparkles} from 'lucide-react';
import {chapters,questions,readingVersion,workContexts,type Finding,type WorkContext} from '../astro/lifeReport';
import {forecastYears,makeForecasts,type Forecast} from '../astro/kundaliForecast';
import {requestFor,span,yearDate, type Horizon,type Request} from '../astro/readingRequest';
import {installedModel,classifyQuestion} from '../astro/localTopic';
import {loadPlan} from '../useYearPlan';
import {DateField,YearInput} from './ReadingDate';
import {PlanButton} from './PlanButton';
import {fiveYearQuery} from '../astro/reportBook';
import {ChartGallery} from './ReadingCharts';
import {birthDiagrams} from '../astro/reportCharts';
import type {ReportProps} from './LifeReportView';

type Turn={assisted?:boolean;request:Request;answers:Forecast[];work:WorkContext};
const memory=new WeakMap<ReportProps['chart'],Turn[]>();
const modes:[Horizon,string][]=[['day','Day'],['week','7 days'],['month','Month'],['year','Year'],['range','Dates'],['return','Solar return']];
const pretty=(day:string)=>new Date(day+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const dates=(r:Finding)=>pretty(r.date)+(r.until!==r.date?' – '+pretty(r.until):'');
const intent:Record<string,string>={career:'How will my career develop?',relationships:'What can I expect in marriage?',money:'Which spending habit deserves a closer look?',education:'How can I prepare for exams?',travel:'Should I move for a job?'};
function Comparison({answers}:{answers:Forecast[]}){
  if(answers.length<2)return null;
  const [left]=answers;
  const second=answers.find(item=>item!==left&&item.finding.id===left.finding.id);
  const same=!!second;
  return <div className="astro-card cozy-tone-honey">
    <h3 className="astro-kicker">{same?'What changes between dates?':'How the topics connect'}</h3>
    <p className="astro-copy">{same?(left.anchor===second!.anchor?'The starting dasha is the same in both readings.':'The opening dasha changes from '+left.anchor+' to '+second!.anchor+'.'):
      'Both questions share the same sky. Each reading checks the houses and rulers for its own topic.'}</p>
    {answers.map((a,i)=><p key={i} className="astro-meta"><strong>{a.finding.title} · {pretty(a.finding.date)}</strong> · {a.dominant} transit. {a.stages[0]?.theme??a.finding.headline}</p>)}
  </div>;
}

function Answer({item,props,work}:{item:Forecast;props:ReportProps;work:WorkContext}){
  const {finding:r,steps,stages,next,planDay}=item;
  const {chart,journal,setJournal,openDate,onAdd,tasks}=props;
  const zone=(chart.profile.planningPlace??chart.profile).timezoneId;
  const saved=journal.some(j=>j.version===readingVersion&&j.zone===zone&&JSON.stringify(j.snapshot)===JSON.stringify(r));
  const save=()=>setJournal(all=>[{id:crypto.randomUUID?.()??String(Date.now()),version:readingVersion,created:new Date().toISOString(),
    zone,context:work,outcome:'Pending',note:'',snapshot:r},...all]);
  return <article className="kundali-result astro-card glass-panel">
    <div className="flex flex-wrap justify-between items-center gap-1">
      <strong className="astro-kicker">{r.title} · {r.basis}</strong>
      <span className="astro-meta">{r.status}</span>
    </div>
    <p className="astro-meta">{dates(r)} · {zone}</p>
    <h3 className="font-display font-semibold text-2xl leading-tight">{r.headline}</h3>
    <p className="astro-copy">{r.summary}</p>
    <ol className="kundali-steps">
      {steps.map((s,i)=><li key={s.title}>
        <span aria-hidden="true">{i+1}</span>
        <section><h4>{s.title}</h4>{s.body.map((line,k)=><p key={k}>{line}</p>)}</section>
      </li>)}
      <li><span aria-hidden="true">{steps.length+1}</span>
        <section><h4>What could change this reading?</h4><p>{r.caution}</p>{next&&<p>{next}</p>}</section>
      </li>
    </ol>
    {!!r.checkIns?.length&&<div className="astro-meta">Your records · {r.checkIns.join(' ')}</div>}
    {stages.length>1&&<div className="kundali-stages">
      <h4 className="font-display font-semibold text-xl">Your timeline</h4>
      <p className="astro-meta">The first row starts at the selected boundary. Later rows mark changes of period in local time. Tap a date to open its week.</p>
      {stages.map((s,i)=><section key={s.date+s.time+s.label}>
        <button type="button" className="reading-choice" onClick={()=>openDate(s.date)}>
          <span>{pretty(s.date)} · {s.time}<small className="block font-normal">{s.label}</small></span><ChevronRight size={16}/>
        </button>
        <p className="astro-copy">{s.theme} {s.action}</p>
        <p className="astro-meta">{s.reason}</p>
        {s.transit&&<p className="astro-meta"><strong>{pretty(s.transit.date)} · {s.transit.time}</strong> · {s.transit.title}</p>}
      </section>)}
    </div>}
    {r.changes.length>0&&<details className="astro-meta"><summary>All relevant sky changes · {r.changes.length}</summary>
      {r.changes.map(t=><button className="reading-choice" key={t.iso+t.title} onClick={()=>openDate(t.date)}>
        <span>{t.date} · {t.time}<span className="block font-normal">{t.title}</span></span><ChevronRight size={14}/>
      </button>)}</details>}
    <section className="cozy-tone-sage p-4 rounded-2xl space-y-2">
      <h4 className="astro-kicker">Suggested plan · {pretty(planDay)}</h4>
      <p className="astro-copy">{r.action}</p>
      <div className="flex gap-2 flex-wrap">
        <PlanButton title={r.action} category={r.category} date={planDay} disabled={tasks.some(t=>t.title===r.action&&t.dateYmd===planDay)}
          onSave={(title,cat,day)=>onAdd(title,cat,'Flexible',day,'Ask my Kundali · '+r.title,r.headline+' · '+r.timing)}/>
        <button className="astro-small" onClick={save} disabled={saved}>{saved?<><Check size={14}/> Saved to journal</>:<><Bookmark size={14}/> Save reading</>}</button>
      </div>
    </section>
  </article>;
}

export function KundaliChat(props:ReportProps & {initialTopic:string;yearMode:boolean;openForecast:(year:number,focus?:string)=>void}){
  const {chart,today,date,setDate,plan,work,onWork}=props;
  const zone=(chart.profile.planningPlace??chart.profile).timezoneId;
  const [turns,setTurns]=useState<Turn[]>(()=>memory.get(chart)??[]);
  const last=turns.at(-1);
  const restored=last?.request.windows[0].start===date?last.request.windows[0]:undefined;
  const [kind,setKind]=useState<Horizon>(props.yearMode?'year':restored?.kind??'day');
  const [end,setEnd]=useState(restored?.end??date);
  const [ai,setAI]=useState(false);
  const [available,hasModel]=useState(false);
  useEffect(()=>{void installedModel().then(hasModel)},[]);
  const [text,write]=useState('');
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const pending=useRef<AbortController|null>(null);
  const output=useRef<HTMLDivElement>(null);
  const [topic,pick]=useState(props.yearMode?props.initialTopic:last?.request.topics[0]??props.initialTopic);
  const year=Number(date.slice(0,4));
  useEffect(()=>()=>pending.current?.abort(),[chart]);
  function remember(next:Turn[]){
    memory.set(chart,next);setTurns(next);
  }
  function cancel(){
    pending.current?.abort();pending.current=null;setBusy('');
  }
  async function ask(question:string,fromTopic=false){
    if(!question.trim())return;
    cancel();setError('');
    const report=!fromTopic&&fiveYearQuery(question,year);
    if(report){
      props.openForecast(report.year,report.focus);
      return;
    }
    const controller=new AbortController();
    pending.current=controller;
    try{
      const fallback=span(date,kind,end);
      let req:Request;
      let assisted=false;
      try {req=requestFor(question,fallback,today,last?.request)}
      catch(e) {
        if(!ai||!(e instanceof Error)||!e.message.startsWith('Which part'))throw e;
        setBusy('Matching your question on this device…');
        const id=await classifyQuestion(question,last?.request.topics??[],controller.signal);
        if(controller.signal.aborted)return;
        if(!id)throw e;
        req=requestFor(question,fallback,today,last?.request,id);assisted=true;
      }
      if(fromTopic)req.topics=[topic];
      const years=forecastYears(chart,req);
      const plans=[];
      for(const yr of years){
        setBusy('Checking periods and transits for '+yr+'…');
        plans.push(yr===plan.year?plan:await loadPlan(chart,yr,controller.signal));
        if(controller.signal.aborted)return;
      }
      const answers=makeForecasts(chart,req,plans,work,{wellnessMap:props.wellnessMap,tasks:props.tasks});
      const first=req.windows[0];
      setDate(first.kind==='return'?answers[0].finding.date:first.start);setKind(first.kind);setEnd(first.end);pick(req.topics[0]);
      remember([...turns.slice(-11),{request:req,answers,work,assisted}]);
      write('');
      if(document.activeElement instanceof HTMLTextAreaElement)document.activeElement.blur();
      requestAnimationFrame(()=>requestAnimationFrame(()=>output.current?.scrollIntoView({block:'start',behavior:'instant'})));
    }catch(e){
      if(!controller.signal.aborted){setError(e instanceof Error?e.message:'Unable to calculate this period.');write(question)}
    }finally{
      if(!controller.signal.aborted){setBusy('');pending.current=null}
    }
  }
  const selected=chapters.find(c=>c.id===topic)!;
  useEffect(()=>{
    if(!props.yearMode)return;
    const task=window.setTimeout(()=>void ask(intent[topic]??selected.question,true),0);
    return ()=>clearTimeout(task);
  },[]);
  const form=<form className="kundali-composer" onSubmit={e=>{e.preventDefault();void ask(text)}}>
    <textarea rows={2} maxLength={600} value={text} aria-label="Kundali question" placeholder={last?'Ask a follow-up…':'How will my career change in '+(year+1)+'?'}
      onChange={e=>{write(e.target.value);setError('')}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void ask(text)}}}/>
    <button type="submit" aria-label="Find answer" className="astro-button" disabled={!!busy||!text.trim()}><ArrowUp size={18}/></button>
  </form>;
  const status=<>{busy&&<div className="flex gap-2 justify-between items-center"><p className="astro-meta" role="status">{busy}</p><button onClick={cancel} className="astro-small">Stop</button></div>}
    {error&&<p className="astro-copy" role="alert">{error}</p>}</>;
  return <div className="space-y-4 kundali-chat">
    <section className="astro-card glass-panel">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="font-display font-semibold text-2xl flex items-center gap-2"><Sparkles size={19}/>Ask my Kundali</h2>
        {last&&<button className="astro-small" onClick={()=>{cancel();remember([]);setError('');write('');setKind('day')}}>Clear chat</button>}
      </div>
      <p className="astro-meta">Private · Free · {zone} · {chart.profile.name.split(' ')[0]}</p>
      <div className="kundali-modes">{modes.map(([id,label])=><button type="button" key={id} aria-pressed={id===kind}
        onClick={()=>{cancel();setKind(id);setError('');if(end<date)setEnd(date)}}>{label}</button>)}</div>
      <div className="flex flex-wrap items-center gap-2 justify-between">
        {kind==='year'||kind==='return'?<YearInput year={year} change={y=>{cancel();setDate(yearDate(date,y))}}/>:
          kind==='month'?<label className="astro-meta">Month <input type="month" className="astro-small" value={date.slice(0,7)} onChange={e=>{cancel();if(e.target.value)setDate(e.target.value+'-01')}}/></label>:
          <DateField label={kind==='range'?'Start date':'Reading date'} value={date} change={d=>{cancel();setDate(d);if(d>end)setEnd(d)}}/>}
        {kind==='range'&&<DateField label="End date" value={end} change={d=>{cancel();setEnd(d)}}/>}
        {date!==today&&<button type="button" className="astro-small" onClick={()=>{cancel();setDate(today);setKind('day')}}>Use today</button>}
      </div>
      {kind==='return'&&<p className="astro-meta">Varshaphal runs from the Sun’s return to its birth longitude until the next return. Annual houses use your planning location.</p>}
      <button type="button" className="reading-choice" onClick={()=>props.openForecast(year)}>Five-year forecast · {year} – {year+4} <ChevronRight size={15}/></button>
      <div className="flex flex-wrap gap-2">
        <select className="reading-field flex-1 min-w-[9rem]" aria-label="Reading topic" value={topic} onChange={e=>{cancel();pick(e.target.value)}}>
          {chapters.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button type="button" disabled={!!busy} className="astro-button" onClick={()=>ask(intent[topic]??selected.question,true)}>Read {kind==='year'?year:kind==='return'?'return':kind==='range'?'range':kind==='week'?'week':kind}</button>
      </div>
      <p className="astro-meta">{last?'Ask a follow-up or change the dates and tap Read.':'Type a question with a date, or choose a topic and tap Read.'}</p>
      {form}{status}
      {!last&&<div className="flex flex-wrap gap-2">{[questions[1],'Marriage in '+(year+1)+'?','What is my current dasha?','Saturn in '+(year+2)+'?'].map(q=>
        <button key={q} type="button" className="astro-small" disabled={!!busy} onClick={()=>ask(q)}>{q}</button>)}</div>}
      {available&&<label className="astro-meta flex gap-2 items-center">
        <input type="checkbox" checked={ai} onChange={e=>setAI(e.target.checked)}/>
        Use installed on-device AI to match unfamiliar English questions. Only the question and previous topic names are used.
      </label>}
      <details className="astro-meta"><summary>More questions and work situation</summary>
        <label className="block my-2">Your work situation · optional<select value={work} className="reading-field" onChange={e=>onWork(e.target.value as WorkContext)}>{workContexts.map(w=><option key={w} value={w}>{w==='Exploring'?'No preference':w}</option>)}</select></label>
        {[...questions,...chapters.map(c=>c.question)].map(q=><button key={q} className="reading-choice" disabled={!!busy} onClick={()=>ask(q)}>{q}<ChevronRight size={14}/></button>)}
      </details>
    </section>
    {last&&<>
      {turns.length>1&&<details className="astro-meta astro-card glass-panel"><summary>Earlier questions · {turns.length-1}</summary>
        {turns.slice(0,-1).map((turn,i)=><details key={i}><summary>{turn.request.question}</summary>
          {turn.answers.map((a,k)=><Answer item={a} key={k} props={props} work={turn.work}/>)}
        </details>)}</details>}
      <div ref={output} className="space-y-3 scroll-mt-5">
        <p className="astro-kicker">{last.answers[0].finding.date===date?'Your reading':'Previous answer'} · {dates(last.answers[0].finding)}</p>
        <div className="kundali-question"><MessageCircle size={16}/><strong>{last.request.question}</strong></div>
        <div className="flex gap-2 items-center justify-between flex-wrap">
          <span className="astro-meta" role="status">{last.assisted?'On-device AI match':'Matched topic'} · {last.answers[0].finding.title}</span>
          <button className="astro-small" onClick={()=>window.print()}><Printer size={14}/> Save PDF</button>
        </div>
        <Comparison answers={last.answers}/>
        {last.answers.map((item,i)=><Answer key={i} item={item} props={props} work={last.work}/>)}
      </div>
      <section className="astro-card glass-panel">
        <div className="flex flex-wrap gap-2">{['Why then?','What about next month?','What should I do next?'].map(q=>
          <button key={q} className="astro-small" disabled={!!busy} onClick={()=>ask(q)}>{q}</button>)}</div>
        <button className="reading-choice" onClick={()=>{const field=document.querySelector<HTMLTextAreaElement>('.kundali-composer textarea');field?.focus();field?.scrollIntoView({block:'center'})}}>Ask a follow-up <ArrowUp size={14}/></button>
      </section>
      {createPortal(<section className="print-life">
        <header><h1>CozyAstro · {chart.profile.name}</h1><p>{last.request.question} · {zone} · {chart.settings.ayanamsa} · {chart.settings.yearLength} days per dasha year</p></header>
        <ChartGallery charts={birthDiagrams(chart)}/>
        {last.answers.map(({finding:r,steps,stages},i)=><article key={i}>
          <h2>{r.title} · {dates(r)}</h2><p>{r.summary}</p>
          {steps.map(s=><section key={s.title}><strong>{s.title}</strong>{s.body.map((b,k)=><p key={k}>{b}</p>)}</section>)}
          {stages.map(s=><p key={s.date+s.time}>{s.date} · {s.time} · {s.label} · {s.theme} {s.action} {s.reason} {s.transit&&s.transit.date+' · '+s.transit.title}</p>)}
          <p>{r.caution}</p><p>{r.action}</p>
        </article>)}
        <p>Traditional interpretations for reflection. Chart changes cannot guarantee events.</p>
      </section>,document.body)}
    </>}
    <details className="astro-meta glass-panel rounded-2xl p-4">
      <summary>How to read these steps</summary>
      <p>D1 shows your birth chart. H means house, counted from your rising sign unless the reading specifies the Moon. D10 adds career detail, D9 relationships and D2 money. The three dasha names run from the longest period to the shortest.</p>
      <p className="mt-2">Supported means a period ruler connects to the topic and the opening transit agrees. Mixed means a caution or weaker connection. Limited timing means a period cannot be used reliably. These labels describe how the rules agree. They do not measure the odds of an event.</p>
      <p className="mt-2">Chart settings · {chart.settings.ayanamsa} · {chart.settings.nodeType} nodes · whole signs · {chart.settings.yearLength} days per dasha year. Day readings use local noon. Solar returns use the calculated return instant.</p>
    </details>
    <p className="astro-meta">Guided chat uses local chart rules. The last 12 questions stay in this session for this chart. Save important answers to your journal. Chart changes cannot guarantee events. <a href="/third-party-readings.txt" target="_blank" rel="noreferrer" className="underline">Calculation credits</a></p>
  </div>;
}
