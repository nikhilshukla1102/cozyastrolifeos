import React from 'react';
import { RASHIS } from '../astro/constants';
import type { FullChartResult } from '../astro/types';

interface StrengthsYogasViewProps {
  chart: FullChartResult;
}

export const StrengthsYogasView: React.FC<StrengthsYogasViewProps> = ({ chart }) => {
  const maxBindu = Math.max(...chart.ashtakavarga.sarva, 1);

  return (
    <div className="space-y-9">
      {/* Shadbala Component Table */}
      <section className="space-y-4">
        <div>
          <h2 className="text-3xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Estimated planetary strengths (Shadbala)
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Six-fold classical planetary balance measured in Rupas (60 Shashtiamshas = 1 Rupa).
          </p>
        </div>

        <div className="overflow-x-auto rounded-[24px] cozy-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[#7C7166] dark:text-[#A1968C]">
                <th className="py-3.5 px-5 font-medium">Planet</th>
                <th className="py-3.5 px-3 font-medium text-right">Sthana</th>
                <th className="py-3.5 px-3 font-medium text-right">Dig</th>
                <th className="py-3.5 px-3 font-medium text-right">Kala</th>
                <th className="py-3.5 px-3 font-medium text-right">Cheshta</th>
                <th className="py-3.5 px-3 font-medium text-right">Naisargika</th>
                <th className="py-3.5 px-3 font-medium text-right">Drik</th>
                <th className="py-3.5 px-4 font-medium text-right">Rupas / Req</th>
                <th className="py-3.5 px-5 font-medium">Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] font-mono text-xs">
              {chart.shadbala.map((row) => (
                <tr key={row.planet} className="hover:bg-[#F7F4EE]/60 dark:hover:bg-white/5">
                  <td className="py-3 px-5 font-sans font-semibold text-sm text-[#26211D] dark:text-[#F3EEE7]">
                    {row.planet}
                  </td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.sthanaBala.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.digBala.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.kalaBala.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.cheshtaBala.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.naisargikaBala.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-[#584E45] dark:text-[#CEC5BB]">{row.drikBala.toFixed(1)}</td>
                  <td className="py-3 px-4 text-right font-semibold text-[#26211D] dark:text-[#F3EEE7]">
                    {row.rupas.toFixed(2)} / {row.requiredRupas.toFixed(1)}
                  </td>
                  <td className="py-3 px-5 font-sans text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-20 h-2 rounded-full bg-[#EFEAE0] dark:bg-[#282235] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#A87332] dark:bg-[#E0B46E]"
                          style={{ width: `${Math.min(100, (row.rupas / (row.requiredRupas * 1.4)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[#584E45] dark:text-[#CEC5BB]">{row.status}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sarvashtakavarga 12-Sign Matrix */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
              Support Across the 12 Signs (Ashtakavarga)
            </h2>
            <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
              Aggregate benefic bindus across every zodiac sign (classical total: 337 bindus).
            </p>
          </div>
          <span className="text-xs font-mono text-[#A87332] dark:text-[#E0B46E]">
            Total: {chart.ashtakavarga.totalBindus} bindus
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {RASHIS.map((r) => {
            const val = chart.ashtakavarga.sarva[r.index];
            const ratio = val / maxBindu;
            return (
              <div
                key={r.index}
                className="rounded-[20px] cozy-card p-4"
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(168,115,50,${(ratio * 0.14).toFixed(3)}) 0%, transparent 100%)`,
                }}
              >
                <div className="flex items-center justify-between text-xs text-[#7C7166] dark:text-[#A1968C]">
                  <span>{r.name}</span>
                  <span className="font-mono">{r.short}</span>
                </div>
                <div className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7] mt-1">
                  {val}
                </div>
                <div className="text-[11px] text-[#584E45] dark:text-[#CEC5BB] mt-0.5">
                  {val >= 30 ? 'High support' : val >= 25 ? 'Balanced' : 'Selective'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Yogas & Doshas Rule Inspector */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Special Patterns (Yogas &amp; Doshas)
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Classical planetary patterns found in this chart, with clear explanations.
          </p>
        </div>

        {chart.yogas.length === 0 ? (
          <p className="text-sm text-[#7C7166] dark:text-[#A1968C]">
            No highlighted classical yoga rules matched this configuration.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chart.yogas.map((y) => (
              <div
                key={y.id}
                className={`rounded-[24px] p-6 space-y-2.5 ${
                  y.category === 'Benefic' ? 'cozy-tone-sage' : 'cozy-tone-honey'
                }`}
              >
                <p className="text-[11px] font-mono text-[#584E45] dark:text-[#CEC5BB]">
                  {y.category} · {y.strength} · {y.source}
                </p>
                <h3 className="text-xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
                  {y.name}
                </h3>
                <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] leading-relaxed">
                  {y.explanation}
                </p>
                <div className="text-xs text-[#7C7166] dark:text-[#A1968C] space-y-1 pt-2 border-t border-[var(--border-hairline)]">
                  {y.conditionsMet.map((c, idx) => (
                    <div key={idx}>Why: {c}</div>
                  ))}
                  {y.cancellations.map((c, idx) => (
                    <div key={idx} className="text-[#A87332] dark:text-[#E0B46E]">
                      Note: {c}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {!!chart.interpretations.length && <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Personal Reading Summary
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Based on natal positions, estimated strengths and the current period. Open Life report for the full reading.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {chart.interpretations.map((item) => (
            <article key={item.id} className="rounded-[24px] cozy-card p-6 space-y-3">
              <p className="text-xs font-medium text-[#A87332] dark:text-[#E0B46E]">
                {item.domain} · {item.traditionalRule}
              </p>
              <h3 className="text-xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
                {item.title}
              </h3>
              <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] leading-relaxed">
                {item.summary}
              </p>
              <div className="pt-3 border-t border-[var(--border-hairline)] text-xs text-[#7C7166] dark:text-[#A1968C] space-y-1">
                {!!item.conflictingFactors.length && <div>Consider · {item.conflictingFactors.join(' · ')}</div>}
                <div>From: {item.triggeredBy.join(' · ')}</div>
                {item.supportingFactors.length > 0 && (
                  <div>Supporting: {item.supportingFactors.join(' · ')}</div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>}
    </div>
  );
};
