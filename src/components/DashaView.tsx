import { planningClock } from '../astro/chartGuidance';
import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { CalculationSettings, DashaNode, FullChartResult } from '../astro/types';

interface DashaViewProps {
  chart: FullChartResult;
  day:string;
  settings: CalculationSettings;
  onUpdateSettings: (patch: Partial<CalculationSettings>) => void;
}



export const DashaView: React.FC<DashaViewProps> = ({ chart,day, settings, onUpdateSettings }) => {
  const clock=planningClock(chart.profile);
  const asOf=clock.noon(day).toISOString();
  const includes=(d:DashaNode)=>d.startDate<=asOf&&asOf<d.endDate;
  const fmtDate = (iso:string)=>clock.localDate(new Date(iso));
  const [system, setSystem] = useState<'vimshottari' | 'yogini' | 'chara'>('vimshottari');
  const [expandedL1, setExpandedL1] = useState<string | null>(() => {
    const active = chart.vimshottariDashas.find(includes);
    return active ? `${active.system}-${active.lord}-${active.startDate}` : null;
  });
  const [expandedL2, setExpandedL2] = useState<string | null>(null);

  const list: DashaNode[] =
    system === 'vimshottari'
      ? chart.vimshottariDashas
      : system === 'yogini'
        ? chart.yoginiDashas
        : chart.charaDashas;

  const currentMaha = list.find(includes);
  const currentAntar = currentMaha?.children?.find(includes);
  const currentPratyantar = currentAntar?.children?.find(includes);

  const progressPct = (node: DashaNode) => {
    const now = Date.parse(asOf);
    const s = new Date(node.startDate).getTime();
    const e = new Date(node.endDate).getTime();
    if (now <= s) return 0;
    if (now >= e) return 100;
    return Math.round(((now - s) / Math.max(1, e - s)) * 100);
  };

  if(chart.reliability.approximate)return <div className="astro-card glass-panel">A recorded birth time is needed for dasha boundaries. Update Birth time in Preferences.</div>;
  return (
    <div className="space-y-6">
      {!currentMaha&&<p className="astro-card glass-panel">This date is outside the calculated {system} periods.</p>}
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h2 className="text-3xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Your Life Chapters (Dashas)
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Tap any chapter below to unfold its smaller sub-seasons and dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center p-1 rounded-2xl bg-[#EFEAE0] dark:bg-[#282235] border border-[var(--border-hairline)]">
            {([
              { id: 'vimshottari', label: 'Vimshottari (120y)' },
              { id: 'chara', label: 'Jaimini Chara' },
              { id: 'yogini', label: 'Yogini (36y)' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSystem(tab.id);
                  setExpandedL1(null);
                  setExpandedL2(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  system === tab.id
                    ? 'bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D] shadow-sm'
                    : 'text-[#584E45] dark:text-[#CEC5BB] hover:text-[#26211D] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Year length convention"
            value={settings.yearLength}
            onChange={(e) =>
              onUpdateSettings({ yearLength: Number(e.target.value) as CalculationSettings['yearLength'] })
            }
            className="px-3 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] text-xs font-mono text-[#584E45] dark:text-[#CEC5BB] cursor-pointer"
          >
            <option value={365.2425}>365.2425 d (Gregorian)</option>
            <option value={365.25}>365.25 d (Julian)</option>
            <option value={360}>360 d (Savana)</option>
          </select>

          {system === 'chara' && (
            <select
              aria-label="Chara Dasha tradition"
              value={settings.charaTradition}
              onChange={(e) =>
                onUpdateSettings({ charaTradition: e.target.value as CalculationSettings['charaTradition'] })
              }
              className="px-3 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] text-xs font-mono text-[#584E45] dark:text-[#CEC5BB] cursor-pointer"
            >
              <option value="kn_rao">Tradition: K.N. Rao</option>
              <option value="parashara">Tradition: Parashara</option>
            </select>
          )}
        </div>
      </div>

      {/* Active Chapter Cozy Lavender Highlight */}
      {currentMaha && (
        <div className="rounded-[26px] cozy-tone-lavender p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-medium text-[#5A4B85] dark:text-[#C5B6ED]">
                {day} · {system === 'vimshottari' ? 'Vimshottari' : system === 'yogini' ? 'Yogini' : 'Chara'} Chapter
              </p>
              <p className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7] mt-0.5">
                {currentMaha.lord}
                {currentAntar ? ` / ${currentAntar.lord}` : ''}
                {currentPratyantar ? ` / ${currentPratyantar.lord}` : ''}
              </p>
            </div>
            <div className="text-xs font-mono text-[#584E45] dark:text-[#CEC5BB]">
              {fmtDate(currentMaha.startDate)} → {fmtDate(currentMaha.endDate)} · {progressPct(currentMaha)}% elapsed
            </div>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/70 dark:bg-black/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3D325A] dark:bg-[#C5B6ED] transition-all duration-500"
              style={{ width: `${progressPct(currentMaha)}%` }}
            />
          </div>
        </div>
      )}

      {/* Expandable Accordion Timeline */}
      <div className="divide-y divide-[var(--border-hairline)] rounded-[24px] cozy-card overflow-hidden">
        {list.map((maha) => {
          const key1 = `${maha.system}-${maha.lord}-${maha.startDate}`;
          const isOpen = expandedL1 === key1;
          const pct = progressPct(maha);

          return (
            <div key={key1}>
              <button
                type="button"
                onClick={() => setExpandedL1(isOpen ? null : key1)}
                aria-expanded={isOpen}
                className={`w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F7F4EE]/80 dark:hover:bg-white/5 transition-colors cursor-pointer ${
                  includes(maha) ? 'bg-[#F0ECF5]/70 dark:bg-[#272038]/70' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-[#3D325A] dark:text-[#E0B46E] shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#7C7166] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="font-semibold text-sm text-[#26211D] dark:text-[#F3EEE7]">
                      {maha.lord} Chapter
                    </span>
                    {includes(maha) && (
                      <span className="ml-2 text-xs font-medium text-[#5A4B85] dark:text-[#C5B6ED]">
                        · On this date
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-xs font-mono text-[#7C7166] dark:text-[#A1968C]">
                  <span className="hidden sm:inline">{maha.durationYears.toFixed(1)} yrs</span>
                  <span>
                    {fmtDate(maha.startDate)} – {fmtDate(maha.endDate)}
                  </span>
                </div>
              </button>

              {includes(maha) && (
                <div className="h-1 bg-black/5 dark:bg-white/5">
                  <div className="h-full bg-[#3D325A] dark:bg-[#C5B6ED]" style={{ width: `${pct}%` }} />
                </div>
              )}

              {isOpen && maha.children && (
                <div className="bg-[#F7F4EE]/60 dark:bg-[#16131D]/60 px-6 sm:px-10 py-3 divide-y divide-[var(--border-hairline)]">
                  {maha.children.map((antar) => {
                    const key2 = `${key1}-${antar.lord}-${antar.startDate}`;
                    const openL2 = expandedL2 === key2;
                    return (
                      <div key={key2} className="py-2.5">
                        <button
                          type="button"
                          onClick={() => setExpandedL2(openL2 ? null : key2)}
                          className="w-full flex items-center justify-between gap-3 text-left text-xs hover:text-[#3D325A] dark:hover:text-[#E0B46E] transition-colors cursor-pointer"
                        >
                          <span className={`font-medium ${includes(antar) ? 'text-[#5A4B85] dark:text-[#E0B46E]' : 'text-[#584E45] dark:text-[#CEC5BB]'}`}>
                            {antar.children && antar.children.length > 0 ? (openL2 ? '▾ ' : '▸ ') : ''}
                            {antar.lord} Sub-chapter{includes(antar) ? ' · Selected' : ''}
                          </span>
                          <span className="font-mono text-[#7C7166] dark:text-[#A1968C]">
                            {fmtDate(antar.startDate)} – {fmtDate(antar.endDate)}
                          </span>
                        </button>

                        {openL2 && antar.children && (
                          <div className="mt-2.5 ml-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {antar.children.map((p) => (
                              <div
                                key={`${key2}-${p.lord}`}
                                className={`px-3 py-2 rounded-2xl border text-[11px] font-mono ${
                                  includes(p)
                                    ? 'border-[#3D325A]/40 dark:border-[#E0B46E]/60 bg-[#F0ECF5] dark:bg-[#2A231E] text-[#3D325A] dark:text-[#E0B46E]'
                                    : 'border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] text-[#584E45] dark:text-[#CEC5BB]'
                                }`}
                              >
                                <div className="font-sans font-semibold">{p.lord}</div>
                                <div>
                                  {fmtDate(p.startDate)} → {fmtDate(p.endDate)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
