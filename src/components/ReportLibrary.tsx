import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,ArrowRight,Download,FileText,Printer} from 'lucide-react';
import {catalogue,fiveYears,groupIndex,groups,makeBook,type Book,type BookInput,type ReportId} from '../astro/reportBook';
import type {ReportProps} from './LifeReportView';
import {YearInput} from './ReadingDate';

type Props=Pick<ReportProps,'chart'|'work'|'date'|'openDate'>&{start?:number;auto:boolean;focus?:string};
const all=catalogue.map(r=>r[0]);

export function ReportLibrary({chart,work,date,openDate,start,auto,focus}:Props){
  const [ids,choose]=useState<ReportId[]>(['five']);
  const [year,change]=useState(start??+date.slice(0,4));
  const [result,show]=useState<{chart:typeof chart;book:Book}>();
  const book=result?.chart===chart?result.book:undefined;
  const [status,notify]=useState('');
  const [failed,error]=useState('');
  const [saving,save]=useState(false);
  const [page,go]=useState(0);
  const root=useRef<HTMLDivElement>(null);
  const generation=useRef<AbortController|null>(null);
  const scroll=()=>requestAnimationFrame(()=>root.current?.scrollIntoView({block:'start'}));
  const end=year+(fiveYears(ids)?4:0);
  function stop(){generation.current?.abort();notify('')}
  function generate(){
    stop();error('');notify('Reading the birth chart…');
    const ctl=new AbortController();
    generation.current=ctl;
    const input:BookInput={chart,year,ids,work,focus:ids.includes('five')?focus:undefined};
    function finish(res:{book?:Book;error?:string;progress?:string}){
      if(ctl.signal.aborted)return;
      if(res.progress){notify(res.progress);return}
      stop();
      if(res.book){show({chart,book:res.book});go(0);scroll()}
      else error(res.error||'Unable to create the report.');
    }
    function local(){
      if(ctl.signal.aborted)return;
      try{finish({book:makeBook(input)})}catch(e){finish({error:e instanceof Error?e.message:'The calculation failed.'})}
    }
    try{
      const worker=new Worker(new URL('../astro/report.worker.ts',import.meta.url),{type:'module'});
      ctl.signal.addEventListener('abort',()=>worker.terminate(),{once:true});
      worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();worker.terminate();local()};
      worker.postMessage(input);
    }catch{local()}
  }
  useEffect(()=>{
    show(undefined);notify('');error('');
    if(auto)generate();
    return ()=>generation.current?.abort();
  },[chart]);
  async function download(){
    if(!book)return;
    error('');save(true);
    try{const pdf=await import('../astro/reportPdf');await pdf.downloadBook(book)}
    catch(e){error(e instanceof Error?e.message:'PDF generation failed. Try Print.')}
    finally{save(false)}
  }
  function jump(index:number){go(index);scroll()}
  const chosen=book?.sections[page];
  const action=<div className="flex flex-wrap gap-2 items-center">
    <button className="astro-button" disabled={saving} onClick={download}><Download size={15}/>{saving?'Creating PDF…':'Download PDF'}</button>
    <button className="astro-small" onClick={()=>window.print()}><Printer size={14}/>Print</button>
  </div>;
  return <div ref={root} className="space-y-4 scroll-mt-24 report-library">
    {book&&chosen?<><section className="astro-card glass-panel">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <button className="astro-small" onClick={()=>{show(undefined);error('')}}><ArrowLeft size={14}/>Change reports</button>
        <p className="astro-kicker">{book.span} · {book.sections.length} chapters</p>
      </div>
      <h2 className="text-2xl font-display font-semibold">{book.title}</h2>
      <p className="astro-meta">{book.identity.join(' · ')}</p>
      {action}
      {failed&&<p role="alert" className="astro-copy">{failed}</p>}
      <label className="astro-kicker">Jump to a chapter
        <select className="reading-field mt-1" value={page} onChange={e=>jump(+e.target.value)}>
          {book.sections.map((s,i)=><option key={i} value={i}>{i+1}. {s.title==='Seven areas of life'?s.label.slice(-4)+' · ':''}{s.title}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-5 gap-1 max-w-sm [&_button]:px-1">{book.sections.map((s,i)=>/^\d{4} · /.test(s.title)?
        <button className="astro-small" key={i} aria-pressed={i===page||i+1===page&&chosen.title==='Seven areas of life'} onClick={()=>jump(i)}>{s.title.slice(0,4)}</button>:null)}</div>
    </section>
    <section className="astro-card glass-panel">
      <p className="astro-kicker">{chosen.label}</p>
      <h3 className="text-2xl font-display font-semibold">{chosen.title}</h3>
      <p className="astro-copy">{chosen.intro}</p>
      {chosen.blocks.map((b,i)=><div className="border-t pt-3 border-[var(--border-hairline)] space-y-2" key={i}>
        <h4 className="font-semibold text-base">{b.title}</h4>
        {b.lines.map((s,k)=><p className={k?'astro-meta':'astro-copy'} key={k}>{s}</p>)}
        {b.date&&<button className="astro-small" onClick={()=>openDate(b.date!)}>Open week · {b.date} <ArrowRight size={13}/></button>}
      </div>)}
      <div className="flex gap-2 justify-between items-center">
        <button disabled={!page} className="astro-small" onClick={()=>jump(page-1)}>Previous</button>
        <span className="astro-meta">{page+1} / {book.sections.length}</span>
        <button disabled={page===book.sections.length-1} className="astro-small" onClick={()=>jump(page+1)}>Next</button>
      </div>
      {book.method.map(v=><p key={v} className="astro-meta">{v}</p>)}
    </section>
    {createPortal(<section className="print-life report-print">
      <header><h1>CozyAstro · {book.title} · {book.span}</h1>{[...book.identity,...book.method].map((s,i)=><p key={i}>{s}</p>)}</header>
      {book.sections.map((s,i)=><article key={i}><p>{s.label}</p><h2>{s.title}</h2><p>{s.intro}</p>
        {s.blocks.map((b,j)=><section key={j}><strong>{b.title}</strong>{b.lines.map((t,k)=><p key={k}>{t}</p>)}</section>)}</article>)}
    </section>,document.body)}
    </>:<>
      <section className="astro-card glass-panel">
        <div className="flex items-center gap-2"><FileText size={20}/><h2 className="font-display text-2xl font-semibold">Kundli reports</h2></div>
        <p className="astro-copy">Choose one report or combine several in a single PDF. All calculations stay on this device.</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="astro-kicker">Starting year</label><YearInput year={year} change={y=>{stop();change(y);error('')}} label="Starting year"/>
        </div>
        <p className="astro-meta">{chart.profile.name} · {year}{end!==year?' – '+end:''} · {chart.reliability.approximate?'Limited timing. Precise birth time needed for full reports.':'Calendar years, January to December.'}</p>
        <div className="flex flex-wrap gap-2">
          <button className="astro-small" disabled={!!status} onClick={()=>choose(all)}>Select all</button>
          <button className="astro-small" disabled={!!status} onClick={()=>choose([])}>Clear</button>
          <button className="astro-small" disabled={!!status} onClick={()=>choose(['five'])}>Five years only</button>
        </div>
      </section>
      <div className="report-action glass-panel" role="region" aria-label="Report selection">
        {status?<><span className="astro-meta" role="status">{status}</span><button className="astro-small" onClick={stop}>Stop</button></>:
          <><span className="astro-meta">{ids.length} selected</span><button disabled={!ids.length} onClick={generate} className="astro-button">Create report <ArrowRight size={14}/></button></>}
        {failed&&<p role="alert" className="astro-copy w-full">{failed}</p>}
      </div>
      {groups.map((name,g)=><fieldset key={name} disabled={!!status} className="astro-card glass-panel">
        <h3 className="font-display text-lg font-semibold">{name}</h3>
        <div className="grid sm:grid-cols-2 gap-2">{catalogue.map(([id,title,desc],index)=>groupIndex(index)!==g?null:
          <label className="report-option" key={id}>
            <input type="checkbox" aria-label={title} checked={ids.includes(id)} onChange={e=>{error('');choose(e.target.checked?[...ids,id]:ids.filter(v=>v!==id))}}/>
            <span><strong>{title}</strong><span className="astro-meta block">{desc}</span></span>
          </label>)}</div>
      </fieldset>)}
      <p className="astro-meta">The five-year forecast includes the first annual reading. Overlapping chapters appear once. Astrology cannot guarantee outcomes. <a className="underline" target="_blank" rel="noreferrer" href="/third-party-readings.txt">Calculation credits</a></p>
    </>}
  </div>;
}
