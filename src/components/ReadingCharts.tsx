import {RASHIS} from '../astro/constants';
import {chartGuide,chartKey,diagramCells,type Diagram} from '../astro/reportCharts';
import type {MonthReading} from '../astro/reportMonths';
import {shortDate} from '../astro/reportYears';

export function ReadingChart({chart}:{chart:Diagram}){
  const label=chart.name+' · '+RASHIS[chart.asc].name+' rising';
  return <figure className="kundli-diagram">
    <svg role="img" aria-label={label} viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
      <title>{label}</title>
      <desc>{chart.bodies.map(b=>b.id+' in '+RASHIS[b.sign].name+' house '+b.house).join(', ')}</desc>
      {diagramCells(chart).map(({h,points,pack,highlight,sign,labels})=>
        <g key={h} textAnchor="middle" dominantBaseline="central">
          <polygon points={points.map(p=>p.join(',')).join(' ')} fill={highlight?'#ffe1a3':h===1?'#e8dff7':h%3===1?'#f5f0fa':'#fffaf2'} stroke="#a99477" strokeWidth={1.3}/>
          <text x={pack.label[0]} y={pack.label[1]} fontSize={pack.height*.71} fill="#775530" fontWeight="600">{h} {sign}</text>
          {labels.map(p=><text key={p.name} x={p.xy[0]} y={p.xy[1]} fontSize={pack.height*.77} fontWeight="700" fill="#34284d">{p.name}</text>)}
        </g>)}
    </svg>
    <figcaption>{chart.name} · {RASHIS[chart.asc].name} rising</figcaption>
  </figure>;
}
export function ChartGallery({charts}:{charts:Diagram[]}){
  if(!charts.length)return null;
  return <div className="kundli-gallery">
    <div>{charts.map(d=><ReadingChart chart={d} key={d.name}/>)}</div>
    <p className="astro-meta">{chartGuide} {chartKey}</p>
  </div>;
}
export function MonthPanel({item,openDate}:{item:MonthReading;openDate?:(v:string)=>void}){
  const lead=item.lead;
  return <section className="report-month">
    <div className="month-heading">
      <div>
        <p className="astro-kicker">{shortDate(lead.date)} {item.year} · {lead.time} local time</p>
        <h3 className="font-display text-xl font-semibold">{lead.headline}</h3>
        <p className="astro-copy">{lead.reading}</p>
        <p className="astro-meta">{item.basis} {item.balance}</p>
      </div>
      {item.chart&&<div><ReadingChart chart={item.chart}/><p className="astro-meta text-center">Natal houses · gold marks {lead.planet} in transit</p></div>}
    </div>
    <div className="phase-ledger">
      <h4 className="astro-kicker">Dasha at the start and each change</h4>
      {item.periods.map(v=><p className="astro-copy" key={v}>{v}</p>)}
    </div>
    {item.highlights.map(e=><div className="month-entry" key={e.iso+e.planet}>
      <p className="astro-kicker">{shortDate(e.date)} · {e.time} · {e.period}</p>
      <h4 className="font-semibold text-sm">{e.iso===lead.iso?e.detail:e.headline}</h4>
      {e.iso!==lead.iso&&<p className="astro-copy">{e.reading}</p>}
      {e.iso!==lead.iso&&<p className="astro-meta">{e.detail}</p>}
      {openDate&&<button className="astro-small" onClick={()=>openDate(e.date)}>Open week · {e.date}</button>}
    </div>)}
    {item.step&&<p className="astro-copy"><strong>One step for {item.name}</strong> · {item.step}</p>}
  </section>;
}
