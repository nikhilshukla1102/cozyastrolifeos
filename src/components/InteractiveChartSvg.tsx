import React, { useRef } from 'react';
import { Download } from 'lucide-react';
import { PLANET_META, RASHIS } from '../astro/constants';
import type { ChartStyle, DivisionalChart, PlanetId, PlanetPosition } from '../astro/types';

import { chartAspects, chartBodies, housePolygon, packHouse, polar, type Aspect, type ChartBody } from '../astro/chartLayout';

interface InteractiveChartSvgProps {
  chart: DivisionalChart;
  style: ChartStyle;
  natalPlanets: PlanetPosition[];
  transitPlanets?: PlanetPosition[];
  showTransits?: boolean;
  showAspects?: boolean;
  selectedPlanetId?: PlanetId | null;
  onSelectPlanet?: (id: PlanetId) => void;
  onSelectHouse?: (house: number, signIndex: number) => void;
}

export const InteractiveChartSvg: React.FC<InteractiveChartSvgProps> = ({
  chart, style, natalPlanets, transitPlanets = [], showTransits, showAspects,
  selectedPlanetId, onSelectPlanet, onSelectHouse,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const bodies = chartBodies(chart, natalPlanets, showTransits ? transitPlanets : []);
  const western = style === 'western' && chart.code === 'D1';
  const aspects = showAspects ? chartAspects(bodies, western) : [];
  const transits = bodies.filter(b => b.transit).sort((a,b) => a.house - b.house);
  const cells = RASHIS.map((_, index) => {
    const house = index + 1;
    const sign = (chart.ascendantSignIndex + index) % 12;
    const poly = housePolygon(style, house, sign);
    const planets = bodies.filter(b => b.house === house);
    return { house, sign, poly, planets, ...packHouse(poly, planets.length) };
  });
  const position = (b: ChartBody) => {
    const cell = cells[b.house-1];
    return cell.slots[cell.planets.indexOf(b)];
  };
  const selectedHouse = bodies.find(b => !b.transit && b.id === selectedPlanetId)?.house;
  const incoming = (a: Aspect) => !western && a.targetHouse === selectedHouse;
  const outgoing = (a: Aspect) => a.source.id === selectedPlanetId || (western && a.target?.id === selectedPlanetId);
  const highlighted = (a: Aspect) => outgoing(a) || incoming(a);
  const received = aspects.filter(incoming);
  const describe = (a: Aspect) => {
    const occupants = cells[a.targetHouse-1].planets.filter(p => !p.transit).map(p => p.id).join(', ');
    return `${a.source.id} H${a.source.house} → H${a.targetHouse} ${a.target?.id || occupants || RASHIS[cells[a.targetHouse-1].sign].name} · ${a.label}`;
  };
  const download = () => {
    if (!svgRef.current) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svgRef.current)], { type:'image/svg+xml' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `cozyastro-${chart.code}-${style}.svg`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const comparison = (id: PlanetId) => {
    const birth = bodies.find(b => b.id === id && !b.transit)!;
    const current = transits.find(b => b.id === id);
    if (!current) return null;
    return `${id} · ${RASHIS[birth.sign].name} H${birth.house} → ${RASHIS[current.sign].name} H${current.house}${chart.code === 'D1' ? ' · ' + (current.longitude % 30).toFixed(2) + '°' : ''}${current.retrograde ? ' ℞' : ''}`;
  };

  return (
    <div className="space-y-3 min-w-0">
      <div className="glass-panel rounded-3xl p-2 sm:p-4">
        <svg xmlns="http://www.w3.org/2000/svg" ref={svgRef} viewBox="0 0 400 400" className="w-full max-w-[550px] block mx-auto select-none" data-testid={`chart-svg-${style}`}
          aria-label={`${chart.code} ${style} chart`} fontFamily="system-ui, sans-serif">
          <rect width="400" height="400" fill="#fffaf1" rx="12" className="dark:fill-[#211c2c]"/>
          {cells.map(c => (
            <polygon key={c.house} data-house={c.house} points={c.poly.map(p => p.join(',')).join(' ')}
              fill={c.house === 1 ? '#c6943b' : '#8063a8'} fillOpacity={c.house === 1 ? .12 : .012}
              stroke="#a38a70" strokeOpacity={.75} strokeWidth="0.95" strokeLinejoin="round"
              onClick={() => onSelectHouse?.(c.house,c.sign)}>
              <title>House {c.house} · {RASHIS[c.sign].name}</title>
            </polygon>
          ))}
          {aspects.map((a,i) => {
            const [x1,y1] = position(a.source);
            const dest = cells[a.targetHouse-1];
            const [x2,y2] = a.target ? position(a.target) : dest.label;
            const len = Math.hypot(x2-x1,y2-y1) || 1;
            const bend = a.targetHouse === a.source.house ? 20 : 5 + (i % 3) * 4;
            const cx = (x1+x2)/2 - (y2-y1) * bend/len;
            const cy = (y1+y2)/2 + (x2-x1) * bend/len;
            return (
              <path key={i} data-aspect={describe(a)} d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`}
                fill="none" stroke={incoming(a) ? '#258873' : highlighted(a) ? '#b55b19' : '#9174b9'}
                strokeWidth={highlighted(a) ? 2 : 1.15} strokeOpacity={highlighted(a) ? .95 : .52}
                strokeDasharray={highlighted(a) ? undefined : '3 3'} pointerEvents="none"/>
            );
          })}
          {style !== 'north' && (
            <g textAnchor="middle" fontWeight={600} fill="#554370" className="dark:fill-[#e5d0ab]">
              <rect x="153" y="179" height="42" width="94" rx="12" fill="#fff8eb" className="dark:fill-[#211c2c]" opacity=".88"/>
              <text x="200" y="196" fontSize="14">{chart.code}</text>
              <text x="200" y="211" fontSize="10">{RASHIS[chart.ascendantSignIndex].name} rising</text>
            </g>
          )}
          {western && bodies.map(b => {
            const [x1,y1] = polar(b.longitude,b.transit ? 192 : 186);
            const [x2,y2] = polar(b.longitude,b.transit ? 197 : 191);
            return <line key={b.id+String(b.transit)} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="2" stroke={b.transit ? '#27856a' : '#9c74c7'}/>;
          })}
          {cells.map(c => (
            <g key={c.house} data-cell={c.house} textAnchor="middle" fontWeight={650}>
              <text x={c.label[0]} y={c.label[1]} dy=".34em" fontSize={c.height*.53}
                fill={c.house===1 ? '#994f13' : '#66584e'} paintOrder="stroke" stroke="#fffaf1" strokeWidth="2.2" className="dark:fill-[#e3d0b9] dark:stroke-[#211c2c]">
                H{c.house} · {RASHIS[c.sign].short}
              </text>
              {c.planets.map((body,i) => {
                const [x,y] = c.slots[i];
                const selected = body.id === selectedPlanetId;
                const meta = PLANET_META[body.id];
                const title = `${body.transit ? 'Transit' : 'Natal'} ${body.id}, ${RASHIS[body.sign].name} house ${body.house}${body.retrograde ? ', retrograde' : ''}`;
                return (
                  <g key={title} transform={`translate(${x}, ${y})`} role="button" tabIndex={0}
                    aria-label={title} data-layer={body.transit ? 'transit' : 'natal'} className="cursor-pointer"
                    onClick={() => onSelectPlanet?.(body.id)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectPlanet?.(body.id); } }}>
                    <title>{title}</title>
                    <rect width={c.width} height={c.height} x={-c.width/2} y={-c.height/2} rx={body.transit ? 4 : c.height/2}
                      stroke={body.transit ? '#34856c' : '#937cb0'} strokeWidth={selected ? 1.4 : .65}
                      fill={body.transit ? selected ? '#246555' : '#d6efe3' : selected ? '#4e3976' : '#eee6f9'}/>
                    <text dy=".34em" fontSize={c.height*(body.retrograde ? .58 : .65)}
                      fill={selected ? '#fff' : body.transit ? '#184c3e' : '#402d65'}>
                      {meta.short}{body.retrograde ? '*' : ''}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1 astro-meta">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#eee6f9] text-[#402d65] rounded-full px-2">Natal</span>
            {showTransits && <span className="bg-[#d6efe3] text-[#184c3e] rounded px-2">Transit</span>}
            <span>* Retrograde</span>
          </div>
          <button className="inline-flex items-center gap-1 min-h-8" onClick={download}><Download size={14}/> SVG</button>
        </div>
      </div>
      {showTransits && (
        <div className="astro-card cozy-tone-sage">
          <strong className="text-sm">{chart.code} · Birth → current transit</strong>
          {selectedPlanetId && <p className="astro-copy">{comparison(selectedPlanetId)}</p>}
          <details className="astro-meta">
            <summary>All {transits.length} transits</summary>
            <div className="mt-2 grid gap-1">{transits.map(p => (
              <button key={p.id} className="text-left py-1" onClick={() => onSelectPlanet?.(p.id)}>{comparison(p.id)}</button>
            ))}</div>
          </details>
        </div>
      )}
      {showAspects && (
        <div className="astro-card cozy-tone-lavender">
          <strong className="text-sm">{selectedPlanetId} · {western ? 'Major natal aspects' : 'Full house aspects'}</strong>
          <div className="astro-copy space-y-1">
            {!western && <p className="text-[#8C5618] dark:text-[#E4B872] font-semibold">Cast by {selectedPlanetId}</p>}
            {aspects.filter(outgoing).map(a => <p key={describe(a)}>{describe(a)}</p>)}
            {!aspects.some(highlighted) && <p>No major aspect in the selected orbs.</p>}
          </div>
          {!western && (
            <div className="astro-copy space-y-1">
              <p className="text-[#206d5d] dark:text-[#9ED5B2] font-semibold">Received by H{selectedHouse}</p>
              {received.length ? received.map(a => <p key={describe(a)}>{describe(a)}</p>) : <p>No full natal aspects reach this house.</p>}
            </div>
          )}
          <details className="astro-meta">
            <summary>All {aspects.length} aspects</summary>
            <p className="my-2">{western ? 'D1 longitudes with an 8° orb, or 6° for sextiles. Rim marks show the exact positions.' : 'Whole-sign graha drishti. All nine bodies use the 7th, including the nodes. Mars, Jupiter and Saturn also cast their special aspects.'}</p>
            <div className="grid gap-1">{aspects.map(a => <button key={describe(a)} className="text-left py-1" onClick={() => onSelectPlanet?.(a.source.id)}>{describe(a)}</button>)}</div>
          </details>
        </div>
      )}
    </div>
  );
};
