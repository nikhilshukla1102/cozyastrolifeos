import {useEffect, useRef, useState} from 'react';
import {ArrowUp, BarChart3, CircleUserRound, Download, History, MessageCirclePlus, Sparkles, ThumbsDown, ThumbsUp, Trash2} from 'lucide-react';
import type {FullChartResult, SupportedLanguage} from '../astro/types';
import {timeNote} from '../astro/reliability';
import {DateField} from '../components/ReadingDate';
import {BUSY, chat, profileKey, supabase, type Snapshot} from './client';
import {chartContext} from './chartContext';
import {Usage} from './Usage';
import './chat.css';

type Props={chart:FullChartResult; today:string; date:string; language:SupportedLanguage};
type Person={id:string;email?:string};
const suggestions=['Which strengths can I build on at work?', 'How do I approach relationships?', 'Explain my current dasha.'];
const errorText=(err:unknown)=>err instanceof Error && !(err instanceof TypeError) && !(err instanceof DOMException)?err.message:BUSY;

function Account({user,close}:{user:Person|null;close:()=>void}){
  const [signup,setSignup]=useState(false);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  return <section className="astro-card glass-panel max-w-md mx-auto w-full">
    <h2 className="text-2xl font-display font-semibold">AstroLife account</h2>
    {user?<><p className="astro-copy">{user.email}</p>
      <button className="astro-small" onClick={async()=>{
        const {error}=await supabase.auth.signOut({scope:'local'});
        if(error)setStatus('Could not sign out. Please retry.');
      }}>Sign out on this device</button>
    </>:<form className="grid gap-3" onSubmit={async event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const details={email:String(data.get('email')).trim(),password:String(data.get('password'))};
      setBusy(true);setStatus('');
      try{
        const {error,data}=signup ? await supabase.auth.signUp(details) : await supabase.auth.signInWithPassword(details);
        if(error)setStatus(signup?'Could not create the account. Please try again later.':'Check your credentials and confirm your email, then try again.');
        else if(!data.session){setSignup(false);setStatus('Check your email for a confirmation link, then sign in here.')}
        else close();
      }catch{setStatus('Unable to reach the account service.')}
      finally{setBusy(false)}
    }}>
      <label>Email<input className="ai-input" type="email" name="email" autoComplete="email" required/></label>
      <label>Password<input className="ai-input" name="password" type="password" autoComplete={signup?'new-password':'current-password'} minLength={signup?8:1} required/></label>
      <button className="astro-button ai-solid" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'}</button>
      <button type="button" className="astro-meta underline cursor-pointer" onClick={()=>{setSignup(!signup);setStatus('')}}>{signup?'Use an existing account':'Create an account'}</button>
    </form>}
    <p role="status" className="astro-meta">{status}</p>
  </section>;
}

function Workspace({chart,date,today,language,user}:Props & {user:Person|null}){
  const [profile]=useState(()=>profileKey(chart.profile.id));
  const [reading,setReading]=useState(date);
  const [data,setData]=useState<Snapshot|null>(null);
  const [thread,select]=useState<string>(()=>crypto.randomUUID());
  const [panel,show]=useState<'chat'|'account'|'usage'>('chat');
  const [draft,write]=useState('');
  const [style,pick]=useState('adaptive');
  const [pending,setPending]=useState('');
  const [status,notice]=useState('');
  const [loading,load]=useState(!!user);
  const feed=useRef<HTMLDivElement>(null);
  const turns=data?.turns.filter(t=>t.thread===thread)??[];
  const previous=turns.at(-1);
  const history=[...new Set(data?.turns.map(t=>t.thread))].reverse();
  const lastTopic=turns.filter(t=>t.feedback>=0).at(-1)?.topic;
  const isBusy=!!pending || loading;
  const [exporting,exportPDF]=useState(false);
  // Keep the original evidence for optional, user-reviewed training examples
  // only while this account and profile are open. Never reconstruct old charts.
  const evidence=useRef(new Map<string,object>());
  const approved=turns.filter(t=>t.feedback===1 && evidence.current.has(t.id));
  function exportExamples(){
    if(!approved.length || !confirm('Download reviewed examples with their questions, answers and chart facts? These may contain personal information. Review the file before sharing it.'))return;
    const lines=approved.map(t=>JSON.stringify({messages:[
      {role:'system',content:'Interpret only supplied Jyotish facts. Explain uncertainty and give a practical suggestion.'},
      {role:'user',content:JSON.stringify({question:t.question,chart:evidence.current.get(t.id),style:t.style})},
      {role:'assistant',content:t.answer},
    ]}));
    const url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'application/x-ndjson'}));
    const a=document.createElement('a');a.download='astrolife-reviewed.jsonl';a.href=url;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  useEffect(()=>{
    if(!user)return;
    let current=true;
    chat(user.id,profile,'load').then(snapshot=>{
      if(!current)return;
      setData(snapshot);
      const latest=snapshot.turns.at(-1);
      if(latest)select(latest.thread);
    }).catch(()=>{if(current)notice(BUSY)}).finally(()=>{if(current)load(false)});
    return ()=>{current=false};
  },[profile,user?.id]);
  useEffect(()=>{
    if(feed.current)feed.current.scrollTop=feed.current.scrollHeight;
  },[turns.length,thread,pending,panel]);
  useEffect(()=>{
    if(panel==='chat'&&window.innerWidth<760){
      feed.current?.parentElement?.scrollIntoView({block:'start',behavior:'instant'});
    }
  },[panel]);

  function switchChat(id:string=crypto.randomUUID()){
    select(id);notice('');write('');show('chat');
  }
  async function update(op:string,values:object={}){
    if(isBusy||!user)return;
    load(true);notice('');
    try{
      setData(await chat(user.id,profile,op,values));
      if(op==='forget'){
        turns.forEach(t=>evidence.current.delete(t.id));
        switchChat();
      }
    }catch{notice(BUSY)}
    finally{load(false)}
  }
  async function send(){
    const question=draft.trim();
    if(!question||isBusy)return;
    if(!user){notice(BUSY);return}
    notice('');
    let context;
    try{context=chartContext(chart,question,reading,today,lastTopic)}
    catch(e){notice(errorText(e));return}
    setPending(question);write('');
    try {
      const next=await chat(user.id,profile,'ask',{thread,question,style,chart:context,language});
      const saved=next.turns.at(-1);
      if(saved?.thread===thread && saved.question===question)evidence.current.set(saved.id,context);
      setData(next);
      setReading(context.date);
    }catch(err){
      notice(errorText(err));write(question);
      try{setData(await chat(user.id,profile,'load'))}catch{/* Preserve the draft for retry. */}
    }finally{setPending('')}
  }
  const tab=(name:typeof panel)=>({onClick:()=>{show(name);notice('')},'aria-pressed':name===panel,className:'astro-small'});
  return <div className="astro-ai space-y-3">
    <div className="ai-toolbar">
      <div className="flex items-center gap-3">
        <span className="ai-mark"><Sparkles size={22}/></span>
        <div><h2 className="text-2xl font-display font-semibold">AstroLife AI</h2>
          <p className="astro-meta">{chart.profile.name} · {chart.reliability.limited?'Stable signs only':'Vedic chart'}</p></div>
      </div>
      <div className="flex gap-1.5 flex-wrap">
        <button {...tab('chat')}>Chat</button>
        {data&&<button {...tab('usage')} onClick={()=>{show('usage');void update('load')}}><BarChart3 size={15}/>Usage</button>}
        <button {...tab('account')}><CircleUserRound size={15}/>Account</button>
      </div>
    </div>
    {panel==='account'?<Account user={user} close={()=>show('chat')}/>:
      panel==='usage'&&data?<><Usage data={data}/>{status&&<p className="astro-copy">{status}</p>}</>:
      <div className="ai-layout">
        <aside className="astro-card glass-panel ai-history">
          <button className="astro-small" disabled={isBusy} onClick={()=>switchChat()}><MessageCirclePlus size={16}/> New chat</button>
          <div className="ai-history-list">
            <h3 className="astro-kicker flex gap-2 items-center"><History size={14}/> Recent chats</h3>
            {history.map(id=>{
              const first=data!.turns.find(t=>t.thread===id)!;
              return <button key={id} disabled={isBusy} aria-pressed={id===thread} onClick={()=>switchChat(id)}>
                <span>{first.question}</span><small>{first.created_at.slice(0,10)}</small>
              </button>
            })}
            {!history.length&&<p className="astro-meta">{loading?'Loading…':'Your conversations will appear here.'}</p>}
          </div>
          {data&&<button className="ai-balance" onClick={()=>show('usage')}>
            <strong>{data.remaining} of {data.limit} left today</strong>
            <progress max={data.limit||1} value={data.used}/>
            <span>{data.todayTokens.toLocaleString()} tokens · View usage</span>
          </button>}
        </aside>
        <section className="glass-panel ai-conversation">
          <div className="ai-toolbar ai-options">
            <DateField label="Reading date" value={reading} change={setReading}/>
            <div className="flex gap-2">
              <button className="astro-small" disabled={!turns.length||exporting||isBusy} onClick={async()=>{
                exportPDF(true);
                try{await (await import('./pdf')).chatPDF(turns)}
                catch{notice('Unable to generate the PDF. Please retry.')}
                finally{exportPDF(false)}
              }}><Download size={15}/>{exporting?'Preparing…':'Download PDF'}</button>
              {!!turns.length&&<button className="astro-icon" aria-label="Delete chat" disabled={isBusy} onClick={()=>{
                if(confirm('Delete this conversation and its feedback from Supabase? This cannot be undone.')) void update('forget',{thread})
              }}><Trash2 size={15}/></button>}
            </div>
          </div>
          <div className="ai-feed" ref={feed} role="log" aria-label="Conversation">
            {!turns.length && !pending && <div className="ai-welcome">
              <h3 className="text-2xl font-display font-semibold">What’s on your mind?</h3>
              <p className="astro-copy">Ask about a pattern in your chart, a specific date or a decision you’re considering.</p>
              {suggestions.map(q=><button key={q} onClick={()=>{write(q);notice('')}}>{q}</button>)}
            </div>}
            {turns.map(t=><article key={t.id}>
              <p className="ai-question" dir="auto">{t.question}</p>
              <p className="astro-kicker flex gap-2 items-center"><Sparkles size={15}/> AstroLife AI · {t.reading_date}</p>
              <p className="ai-answer" dir="auto">{t.answer}</p>
              <div className="flex flex-wrap items-center gap-2">
                {[1,-1].map(v=><button className="astro-icon" aria-pressed={t.feedback===v} key={v} disabled={isBusy}
                  aria-label={v===1?'Helpful answer':'Unhelpful answer'} onClick={()=>void update('rate',{id:t.id,feedback:t.feedback===v?0:v})}>
                  {v===1?<ThumbsUp size={14}/>:<ThumbsDown size={14}/>}
                </button>)}
                <span className="astro-meta">{t.style} · {t.prompt_tokens==null?'Usage reserved':t.prompt_tokens+' in · '+t.completion_tokens+' out'}</span>
              </div>
            </article>)}
            {pending&&<><p className="ai-question">{pending}</p><p className="astro-meta" role="status">Reading your chart…</p></>}
          </div>
          <form className="ai-composer" onSubmit={e=>{e.preventDefault();void send()}}>
            {status&&<p className="ai-notice" role="status">{status}</p>}
            <div className="ai-entry">
              <textarea rows={2} maxLength={600} aria-label="Ask AstroLife AI" disabled={!!pending}
                placeholder={previous?'Ask a follow-up…':'Ask AstroLife AI…'} value={draft}
                onChange={e=>{write(e.target.value);notice('')}}
                onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
              <button className="astro-icon ai-solid" disabled={!draft.trim()||isBusy} aria-label="Send question"><ArrowUp size={20}/></button>
            </div>
            <div className="ai-toolbar">
              <select aria-label="Answer style" className="astro-small" value={style} onChange={e=>pick(e.target.value)}>
                <option value="adaptive">Adapt to feedback</option><option value="concise">Concise</option><option value="detailed">Detailed</option>
              </select>
              <span className="astro-meta">{draft.length} / 600 · For reflection only</span>
            </div>
            <details className="astro-meta">
              <summary>Chart data, privacy and feedback</summary>
              <p>Sending shares your question, calculated chart and one recent exchange with Supabase and Cloudflare. The app excludes your name, birth details, notes and journal from the chart payload. Avoid sensitive details in questions.</p>
              <p>Chat text and ratings disappear after 30 days. Supabase purges expired chats at the next request for a reading. Delete chats here before removing a local profile. Ratings guide answer length on this profile. Downvoted replies stay out of follow-ups. Chats do not train the underlying model.</p>
              <button type="button" className="underline cursor-pointer" onClick={()=>{
                try{
                  const context=chartContext(chart,draft||'My chart',reading,today,lastTopic);
                  const url=URL.createObjectURL(new Blob([JSON.stringify(context,null,2)],{type:'application/json'}));
                  const a=document.createElement('a');a.download='astrolife-chart.json';a.href=url;a.click();
                  setTimeout(()=>URL.revokeObjectURL(url),30000);
                }catch(e){notice(errorText(e))}
              }}>Download chart JSON for this question</button>
              {!!approved.length&&<p><button type="button" className="underline" onClick={exportExamples}>
                Download helpful replies for review ({approved.length} JSONL examples)
              </button> · Only replies rated helpful and generated in this open chat session are included.</p>}
            </details>
            {timeNote(chart)&&<p className="astro-meta">{timeNote(chart)}</p>}
          </form>
        </section>
      </div>}
  </div>;
}

export default function AstroLifeAI(props:Props){
  const [user,identify]=useState<Person|null>(null);
  useEffect(()=>{
    const {data}=supabase.auth.onAuthStateChange((_event,session)=>identify(session?.user??null));
    return ()=>data.subscription.unsubscribe();
  },[]);
  return <Workspace key={props.chart.profile.id+'-'+(user?.id??'guest')} {...props} user={user}/>;
}
