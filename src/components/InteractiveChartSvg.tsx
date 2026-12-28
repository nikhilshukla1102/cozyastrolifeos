import React, { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { PLANET_META, RASHIS } from '../astro/constants';
import type { ChartStyle, DivisionalChart, PlanetId, PlanetPosition } from '../astro/types';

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

const NORTH_CENTERS: Array<{ x: number; y: number }> = [
  { x: 200, y: 112 }, // H1
  { x: 110, y: 58 },  // H2
  { x: 64, y: 110 },  // H3
  { x: 112, y: 200 }, // H4
  { x: 64, y: 290 },  // H5
  { x: 110, y: 342 }, // H6
  { x: 200, y: 288 }, // H7
  { x: 290, y: 342 }, // H8
  { x: 336, y: 290 }, // H9
  { x: 288, y: 200 }, // H10
  { x: 336, y: 110 }, // H11
  { x: 290, y: 58 },  // H12
];

const NORTH_POLYS: string[] = [
  '200,20 290,110 200,200 110,110', // H1
  '20,20 200,20 110,110',          // H2
  '20,20 110,110 20,200',          // H3
  '110,110 200,200 110,290 20,200',// H4
  '20,200 110,290 20,380',         // H5
  '20,380 110,290 200,380',        // H6
  '200,200 290,290 200,380 110,290',// H7
  '200,380 290,290 380,380',       // H8
  '380,200 380,380 290,290',       // H9
  '290,110 380,200 290,290 200,200',// H10
  '380,20 380,200 290,110',        // H11
  '200,20 380,20 290,110',         // H12
];

// South Indian fixed sign grid coordinates (row, col) for Aries(0)..Pisces(11)
const SOUTH_POS: Record<number, { col: number; row: number }> = {
  11: { col: 0, row: 0 }, // Pisces
  0: { col: 1, row: 0 },  // Aries
  1: { col: 2, row: 0 },  // Taurus
  2: { col: 3, row: 0 },  // Gemini
  3: { col: 3, row: 1 },  // Cancer
  4: { col: 3, row: 2 },  // Leo
  5: { col: 3, row: 3 },  // Virgo
  6: { col: 2, row: 3 },  // Libra
  7: { col: 1, row: 3 },  // Scorpio
  8: { col: 0, row: 3 },  // Sagittarius
  9: { col: 0, row: 2 },  // Capricorn
  10: { col: 0, row: 1 }, // Aquarius
};

// East Indian fixed sign polygons (3x3 outer ring with corner diagonals)
const EAST_CENTERS: Record<number, { x: number; y: number }> = {
  0: { x: 200, y: 74 },  // Aries top center
  1: { x: 88, y: 50 },   // Taurus
  2: { x: 46, y: 92 },   // Gemini
  3: { x: 74, y: 200 },  // Cancer left center
  4: { x: 46, y: 308 },  // Leo
  5: { x: 88, y: 350 },  // Virgo
  6: { x: 200, y: 326 }, // Libra bottom center
  7: { x: 312, y: 350 }, // Scorpio
  8: { x: 354, y: 308 }, // Sagittarius
  9: { x: 326, y: 200 }, // Capricorn right center
  10: { x: 354, y: 92 }, // Aquarius
  11: { x: 312, y: 50 }, // Pisces
};

function getDisplayPlacements(chart: DivisionalChart) {
  return chart.placements.filter(
    (p) => p.id !== 'Ascendant' && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto'
  );
}

export const InteractiveChartSvg: React.FC<InteractiveChartSvgProps> = ({
  chart,
  style,
  natalPlanets,
  transitPlanets = [],
  showTransits = false,
  showAspects = false,
  selectedPlanetId,
  onSelectPlanet,
  onSelectHouse,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);

  const classicalPlacements = getDisplayPlacements(chart);

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const data = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jyotish-kendra-${chart.code}-${style}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderPlanetChip = (
    p: { id: PlanetId; isRetrograde: boolean },
    x: number,
    y: number,
    keyPrefix: string,
    isTransit = false
  ) => {
    const meta = PLANET_META[p.id];
    const selected = selectedPlanetId === p.id && !isTransit;
    return (
      <g
        key={`${keyPrefix}-${p.id}`}
        transform={`translate(${x}, ${y})`}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPlanet?.(p.id);
        }}
        className="cursor-pointer"
        role="button"
        aria-label={`${meta.name}${p.isRetrograde ? ' retrograde' : ''}`}
      >
        <rect
          x={-16}
          y={-9}
          width={32}
          height={18}
          rx={9}
          className={
            selected
              ? 'fill-[#3D325A] dark:fill-[#E0B46E] stroke-[#3D325A] dark:stroke-[#E0B46E]'
              : isTransit
                ? 'fill-[#EBF1EA] dark:fill-[#1F2926] stroke-[#5D8C7B]/50 dark:stroke-[#73B99D]/60'
                : 'fill-[#F6EDE0] dark:fill-[#282235] stroke-[#26211D]/15 dark:stroke-[#F3EEE7]/16'
          }
          strokeWidth={selected ? 1.4 : 0.9}
        />
        {!selected && (
          <circle
            cx={-9.5}
            cy={0}
            r={2.2}
            fill={isTransit ? '#5D8C7B' : meta.color}
          />
        )}
        <text
          x={selected ? 0 : 2.5}
          y={3.3}
          textAnchor="middle"
          fontSize="8.8"
          fontFamily="JetBrains Mono, monospace"
          fontWeight={600}
          className={
            selected
              ? 'fill-[#FFFDF9] dark:fill-[#16131D]'
              : isTransit
                ? 'fill-[#2E5E4E] dark:fill-[#8FD1B6]'
                : 'fill-[#26211D] dark:fill-[#F3EEE7]'
          }
        >
          {meta.short}
          {p.isRetrograde ? '*' : ''}
        </text>
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-[28px] cozy-card p-4 sm:p-6 flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 400 400"
          className="w-full max-w-[460px] h-auto select-none"
          data-testid={`chart-svg-${style}`}
        >
          <rect x="0" y="0" width="400" height="400" fill="transparent" />

          {/* NORTH INDIAN DIAMOND */}
          {style === 'north' && (
            <g>
              {NORTH_POLYS.map((points, i) => {
                const house = i + 1;
                const signIndex = (chart.ascendantSignIndex + i) % 12;
                const center = NORTH_CENTERS[i];
                const items = classicalPlacements.filter((p) => p.houseNumber === house);
                const tItems = showTransits
                  ? transitPlanets.filter(
                      (p) =>
                        p.id !== 'Uranus' &&
                        p.id !== 'Neptune' &&
                        p.id !== 'Pluto' &&
                        p.signIndex === signIndex
                    )
                  : [];

                return (
                  <g
                    key={house}
                    onMouseEnter={() => setHoveredHouse(house)}
                    onMouseLeave={() => setHoveredHouse(null)}
                    onClick={() => onSelectHouse?.(house, signIndex)}
                    className="cursor-pointer"
                  >
                    <polygon
                      points={points}
                      fill={hoveredHouse === house ? 'rgba(168,115,50,0.09)' : 'transparent'}
                      stroke="currentColor"
                      className="text-[#26211D]/18 dark:text-[#F3EEE7]/18 transition-colors"
                      strokeWidth="1.25"
                    />
                    {/* Sign number */}
                    <text
                      x={center.x}
                      y={center.y - 24}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      className="fill-[#7C7166] dark:fill-[#A1968C]"
                    >
                      {signIndex + 1} · {RASHIS[signIndex].short}
                    </text>

                    {/* House label on H1 */}
                    {house === 1 && (
                      <text
                        x={center.x}
                        y={center.y - 38}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={600}
                        className="fill-[#A87332] dark:fill-[#E0B46E]"
                      >
                        Lagna ({chart.code})
                      </text>
                    )}

                    {/* Planets in house */}
                    {items.map((p, idx) => {
                      const col = idx % 2;
                      const row = Math.floor(idx / 2);
                      const ox = items.length === 1 ? 0 : col === 0 ? -17 : 17;
                      const oy = row * 21 - 4;
                      return renderPlanetChip(
                        { id: p.id as PlanetId, isRetrograde: p.isRetrograde },
                        center.x + ox,
                        center.y + oy,
                        `n-${house}`
                      );
                    })}

                    {/* Transit overlay chips */}
                    {tItems.slice(0, 3).map((p, idx) => {
                      const ox = (idx - (Math.min(3, tItems.length) - 1) / 2) * 34;
                      return renderPlanetChip(
                        { id: p.id, isRetrograde: p.isRetrograde },
                        center.x + ox,
                        center.y + 39,
                        `t-${house}`,
                        true
                      );
                    })}
                  </g>
                );
              })}

              {/* 7th house opposition aspect lines */}
              {showAspects &&
                classicalPlacements
                  .filter((p) => !selectedPlanetId || p.id === selectedPlanetId)
                  .slice(0, selectedPlanetId ? 1 : 3)
                  .map((p) => {
                    const from = NORTH_CENTERS[p.houseNumber - 1];
                    const opp = NORTH_CENTERS[(p.houseNumber + 5) % 12];
                    return (
                      <line
                        key={`asp-${p.id}`}
                        x1={from.x}
                        y1={from.y}
                        x2={opp.x}
                        y2={opp.y}
                        stroke={PLANET_META[p.id as PlanetId].color}
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                        opacity="0.55"
                        pointerEvents="none"
                      />
                    );
                  })}
            </g>
          )}

          {/* SOUTH INDIAN GRID */}
          {style === 'south' && (
            <g>
              <rect
                x="20"
                y="20"
                width="360"
                height="360"
                fill="none"
                stroke="currentColor"
                className="text-[#26211D]/20 dark:text-[#F3EEE7]/20"
                strokeWidth="1.5"
              />
              {/* Center metadata box */}
              <rect
                x="110"
                y="110"
                width="180"
                height="180"
                fill="rgba(168,115,50,0.04)"
                stroke="currentColor"
                className="text-[#26211D]/16 dark:text-[#F3EEE7]/16"
                strokeWidth="1"
              />
              <text
                x="200"
                y="188"
                textAnchor="middle"
                fontFamily="Fraunces, Georgia, serif"
                fontSize="20"
                className="fill-[#A87332] dark:fill-[#E0B46E]"
              >
                {chart.code} · {chart.name}
              </text>
              <text
                x="200"
                y="212"
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                className="fill-[#7C7166] dark:fill-[#A1968C]"
              >
                Lagna: {RASHIS[chart.ascendantSignIndex].name}
              </text>

              {RASHIS.map((rashi) => {
                const pos = SOUTH_POS[rashi.index];
                const x = 20 + pos.col * 90;
                const y = 20 + pos.row * 90;
                const isAsc = rashi.index === chart.ascendantSignIndex;
                const house = ((rashi.index - chart.ascendantSignIndex + 12) % 12) + 1;
                const items = classicalPlacements.filter((p) => p.signIndex === rashi.index);

                return (
                  <g
                    key={rashi.index}
                    onMouseEnter={() => setHoveredHouse(house)}
                    onMouseLeave={() => setHoveredHouse(null)}
                    onClick={() => onSelectHouse?.(house, rashi.index)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width="90"
                      height="90"
                      fill={hoveredHouse === house ? 'rgba(168,115,50,0.1)' : isAsc ? 'rgba(168,115,50,0.06)' : 'transparent'}
                      stroke="currentColor"
                      className="text-[#26211D]/16 dark:text-[#F3EEE7]/16"
                      strokeWidth="1"
                    />
                    {isAsc && (
                      <g>
                        <line x1={x} y1={y + 12} x2={x + 12} y2={y} stroke="#A87332" strokeWidth="1.6" />
                        <line x1={x} y1={y + 17} x2={x + 17} y2={y} stroke="#A87332" strokeWidth="1" opacity="0.7" />
                      </g>
                    )}
                    <text
                      x={isAsc ? x + 20 : x + 6}
                      y={y + 14}
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      className={isAsc ? 'fill-[#A87332] dark:fill-[#E0B46E] font-semibold' : 'fill-[#7C7166] dark:fill-[#A1968C]'}
                    >
                      {rashi.short}
                    </text>
                    <text x={x + 84} y={y + 14} textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" className="fill-[#7C7166]/80 dark:fill-[#A1968C]/80">
                      H{house}
                    </text>

                    {items.map((p, idx) => {
                      const col = idx % 2;
                      const row = Math.floor(idx / 2);
                      return renderPlanetChip(
                        { id: p.id as PlanetId, isRetrograde: p.isRetrograde },
                        x + 25 + col * 40,
                        y + 34 + row * 22,
                        `s-${rashi.index}`
                      );
                    })}

                    {showTransits &&
                      transitPlanets
                        .filter(
                          (p) =>
                            p.id !== 'Uranus' &&
                            p.id !== 'Neptune' &&
                            p.id !== 'Pluto' &&
                            p.signIndex === rashi.index
                        )
                        .slice(0, 2)
                        .map((p, idx) =>
                          renderPlanetChip(
                            { id: p.id, isRetrograde: p.isRetrograde },
                            x + 25 + idx * 40,
                            y + 76,
                            `st-${rashi.index}`,
                            true
                          )
                        )}
                  </g>
                );
              })}
            </g>
          )}

          {/* EAST INDIAN */}
          {style === 'east' && (
            <g>
              <rect x="20" y="20" width="360" height="360" fill="none" stroke="currentColor" className="text-[#26211D]/20 dark:text-[#F3EEE7]/20" strokeWidth="1.5" />
              <line x1="140" y1="20" x2="140" y2="380" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="260" y1="20" x2="260" y2="380" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="20" y1="140" x2="380" y2="140" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="20" y1="260" x2="380" y2="260" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="20" y1="20" x2="140" y2="140" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="380" y1="20" x2="260" y2="140" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="20" y1="380" x2="140" y2="260" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <line x1="380" y1="380" x2="260" y2="260" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />

              <text x="200" y="196" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="18" className="fill-[#A87332] dark:fill-[#E0B46E]">
                {chart.code}
              </text>
              <text x="200" y="216" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" className="fill-[#7C7166] dark:fill-[#A1968C]">
                East Indian
              </text>

              {RASHIS.map((rashi) => {
                const c = EAST_CENTERS[rashi.index];
                const items = classicalPlacements.filter((p) => p.signIndex === rashi.index);
                const isAsc = rashi.index === chart.ascendantSignIndex;
                return (
                  <g key={rashi.index}>
                    <text
                      x={c.x}
                      y={c.y - 16}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      className={isAsc ? 'fill-[#A87332] dark:fill-[#E0B46E] font-semibold' : 'fill-[#7C7166] dark:fill-[#A1968C]'}
                    >
                      {rashi.short}{isAsc ? ' ★' : ''}
                    </text>
                    {items.slice(0, 4).map((p, idx) =>
                      renderPlanetChip(
                        { id: p.id as PlanetId, isRetrograde: p.isRetrograde },
                        c.x + (idx % 2 === 0 && items.length > 1 ? -19 : items.length > 1 ? 19 : 0),
                        c.y + Math.floor(idx / 2) * 21,
                        `e-${rashi.index}`
                      )
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* WESTERN CIRCULAR WHEEL */}
          {style === 'western' && (
            <g>
              <circle cx="200" cy="200" r="182" fill="none" stroke="currentColor" className="text-[#26211D]/20 dark:text-[#F3EEE7]/20" strokeWidth="1.5" />
              <circle cx="200" cy="200" r="144" fill="none" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1.2" />
              <circle cx="200" cy="200" r="76" fill="rgba(168,115,50,0.04)" stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1" />

              {RASHIS.map((rashi) => {
                const a0 = ((rashi.index * 30 - 180) * Math.PI) / 180;
                const aMid = ((rashi.index * 30 + 15 - 180) * Math.PI) / 180;
                const x1 = 200 + Math.cos(a0) * 144;
                const y1 = 200 + Math.sin(a0) * 144;
                const x2 = 200 + Math.cos(a0) * 182;
                const y2 = 200 + Math.sin(a0) * 182;
                const lx = 200 + Math.cos(aMid) * 163;
                const ly = 200 + Math.sin(aMid) * 163;
                return (
                  <g key={rashi.index}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" className="text-[#26211D]/16 dark:text-[#F3EEE7]/16" strokeWidth="1" />
                    <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" className="fill-[#A87332] dark:fill-[#E0B46E]">
                      {rashi.short}
                    </text>
                  </g>
                );
              })}

              {/* Aspect chords */}
              {showAspects &&
                natalPlanets
                  .filter((p) => p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto')
                  .map((p, i, arr) =>
                    arr.slice(i + 1).map((q) => {
                      const diff = Math.abs((p.siderealLongitude - q.siderealLongitude + 540) % 360 - 180);
                      const isMajor = Math.abs(diff - 180) < 8 || Math.abs(diff - 120) < 8 || Math.abs(diff - 90) < 8 || Math.abs(diff - 60) < 6;
                      if (!isMajor) return null;
                      const ap = ((p.siderealLongitude - 180) * Math.PI) / 180;
                      const aq = ((q.siderealLongitude - 180) * Math.PI) / 180;
                      return (
                        <line
                          key={`wasp-${p.id}-${q.id}`}
                          x1={200 + Math.cos(ap) * 76}
                          y1={200 + Math.sin(ap) * 76}
                          x2={200 + Math.cos(aq) * 76}
                          y2={200 + Math.sin(aq) * 76}
                          stroke={Math.abs(diff - 120) < 8 ? '#73B99D' : Math.abs(diff - 180) < 8 ? '#D96B4A' : '#D4A15A'}
                          strokeWidth="1"
                          opacity="0.45"
                        />
                      );
                    })
                  )}

              {/* Planets positioned at exact sidereal degree */}
              {natalPlanets
                .filter((p) => p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto')
                .map((p) => {
                  const angle = ((p.siderealLongitude - 180) * Math.PI) / 180;
                  const rx = 200 + Math.cos(angle) * 104;
                  const ry = 200 + Math.sin(angle) * 104;
                  return renderPlanetChip({ id: p.id, isRetrograde: p.isRetrograde }, rx, ry, 'w');
                })}

              {/* Outer ring live transit markers when Transits On (angularly de-collided) */}
              {showTransits &&
                (() => {
                  const list = transitPlanets
                    .filter((p) => p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto')
                    .slice()
                    .sort((a, b) => a.siderealLongitude - b.siderealLongitude);
                  const placed: number[] = [];
                  return list.map((p) => {
                    let deg = p.siderealLongitude;
                    for (const prev of placed) {
                      const diff = ((deg - prev + 540) % 360) - 180;
                      if (Math.abs(diff) < 16) {
                        deg = prev + 16;
                      }
                    }
                    placed.push(deg);
                    const angle = ((deg - 180) * Math.PI) / 180;
                    const rx = 200 + Math.cos(angle) * 133;
                    const ry = 200 + Math.sin(angle) * 133;
                    return renderPlanetChip({ id: p.id, isRetrograde: p.isRetrograde }, rx, ry, 'wt', true);
                  });
                })()}

              <text x="200" y="196" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontSize="15" className="fill-[#A87332] dark:fill-[#E0B46E]">
                Sidereal Wheel
              </text>
              <text x="200" y="214" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" className="fill-[#7C7166] dark:fill-[#A1968C]">
                {chart.code} · {RASHIS[chart.ascendantSignIndex].short} Asc
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7C7166] dark:text-[#A1968C]">
        <span>* means retrograde · Tap any planet or house to read its story</span>
        <button
          type="button"
          onClick={handleExportSvg}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#26211D]/12 dark:border-[#F3EEE7]/12 bg-[#FFFDF9] dark:bg-[#1F1B29] hover:border-[#A87332] dark:hover:border-[#E0B46E] text-[#26211D] dark:text-[#F3EEE7] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export SVG
        </button>
      </div>
    </div>
  );
};
