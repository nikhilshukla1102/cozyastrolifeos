import type {Snapshot} from './client';

export function Usage({data}:{data:Snapshot}){
  const rows=data.report;
  const budget=data.budget??0;
  const used=data.reserved??0;
  const answers=rows?.reduce((sum,d)=>sum+d.answers,0)??0;
  const combined=rows?.reduce((sum,d)=>sum+d.neurons,0)??0;
  const avg=answers?combined/answers:0;
  return <section className="astro-card glass-panel ai-report">
    <h2 className="font-display text-2xl font-semibold">AI usage</h2>
    <p className="astro-meta">{data.day} UTC · Your account across all profiles</p>
    <div className="ai-metrics">
      <div><b>{data.used} / {data.limit}</b>Attempts today</div>
      <div><b>{data.todayTokens.toLocaleString()}</b>Measured tokens</div>
      <div><b>{data.remaining}</b>Questions left</div>
    </div>
    {rows && <>
      <h3 className="font-semibold">App usage · last 30 days</h3>
      <p className="astro-copy">Today’s estimated usage and reservations</p>
      <progress max={budget||1} value={used} className="w-full"/>
      <p className="astro-meta">{used.toLocaleString()} of {budget.toLocaleString()} neurons · 145 must be available to start a reply.</p>
      <div className="ai-metrics">
        <div><b>{answers}</b>Replies</div>
        <div><b>{avg?avg.toFixed(1):'—'}</b>Neurons per reply</div>
        <div><b>{avg?Math.floor(Math.max(0,budget-145)/avg):'—'}</b>Estimated replies per day</div>
      </div>
      {rows.length?<div className="overflow-x-auto"><table>
        <thead><tr>{['UTC day','Model','Users','Attempts','Replies','Failed','Input','Output','Unmetered','Neurons'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={r.day+r.model}>
          <td>{r.day}</td><td>{r.model.split('/').pop()}</td><td>{r.people}</td><td>{r.attempts}</td>
          <td>{r.answers}</td><td>{r.failures}</td><td>{r.input}</td><td>{r.output}</td><td>{r.unmetered}</td><td>{r.neurons}</td>
        </tr>)}</tbody>
      </table></div>:<p className="astro-meta">Daily totals appear after the first request.</p>}
      <p className="astro-meta">Each row covers one active day and model. Unmetered or unfinished attempts hold a full reservation. Estimates use measured tokens and include failed attempts. Capacity depends on message length. Compare with the <a href="https://dash.cloudflare.com/?to=/:account/ai/workers-ai" className="underline" target="_blank" rel="noreferrer">Cloudflare dashboard</a> for other account usage.</p>
    </>}
    <p className="astro-meta">Limits reset at 00:00 UTC. Wait 15 seconds between questions. Each reply can use up to 450 output tokens. Deleting a chat keeps its usage count.</p>
  </section>;
}
