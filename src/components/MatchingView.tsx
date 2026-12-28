import React, { useMemo, useState } from 'react';
import { computeFullChart } from '../astro/engine';
import { computeAshtakoota } from '../astro/matching';
import type { BirthProfile, CalculationSettings } from '../astro/types';

interface MatchingViewProps {
  profiles: BirthProfile[];
  settings: CalculationSettings;
}

export const MatchingView: React.FC<MatchingViewProps> = ({ profiles, settings }) => {
  const [id1, setId1] = useState(profiles[0]?.id || '');
  const [id2, setId2] = useState(profiles[1]?.id || profiles[0]?.id || '');

  const p1 = profiles.find((p) => p.id === id1) || profiles[0];
  const p2 = profiles.find((p) => p.id === id2) || profiles[1] || profiles[0];

  const { c1, c2, match } = useMemo(() => {
    const ch1 = computeFullChart(p1, settings);
    const ch2 = computeFullChart(p2, settings);
    return { c1: ch1, c2: ch2, match: computeAshtakoota(ch1, ch2) };
  }, [p1, p2, settings]);

  const pct = Math.round((match.totalEarned / match.totalMax) * 100);

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h2 className="text-3xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
          Compatibility Match (36 Guna Milan)
        </h2>
        <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
          A gentle look at how two charts harmonize across all eight classical Kootas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block rounded-[24px] cozy-card p-5">
          <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">First person</span>
          <select
            value={p1.id}
            onChange={(e) => setId1(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.date})
              </option>
            ))}
          </select>
          <p className="text-xs font-mono text-[#7C7166] dark:text-[#A1968C] mt-2.5">
            Moon: {c1.planets.find((x) => x.id === 'Moon')?.signName} · {c1.planets.find((x) => x.id === 'Moon')?.nakshatra.name}
          </p>
        </label>

        <label className="block rounded-[24px] cozy-card p-5">
          <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">Second person</span>
          <select
            value={p2.id}
            onChange={(e) => setId2(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.date})
              </option>
            ))}
          </select>
          <p className="text-xs font-mono text-[#7C7166] dark:text-[#A1968C] mt-2.5">
            Moon: {c2.planets.find((x) => x.id === 'Moon')?.signName} · {c2.planets.find((x) => x.id === 'Moon')?.nakshatra.name}
          </p>
        </label>
      </div>

      {/* Warm Rose Score Summary */}
      <div className="rounded-[26px] cozy-tone-rose p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#9C5250] dark:text-[#E5A09E]">Overall Harmony Score</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-5xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
              {match.totalEarned}
            </span>
            <span className="text-lg font-mono text-[#7C7166] dark:text-[#A1968C]">/ {match.totalMax}</span>
          </div>
          <p className="text-sm font-medium text-[#9C5250] dark:text-[#E5A09E] mt-1">{match.verdict}</p>
        </div>
        <div className="w-full sm:w-72 space-y-2.5">
          <div className="h-3 rounded-full bg-white/70 dark:bg-black/25 overflow-hidden">
            <div className="h-full rounded-full bg-[#9C5250] dark:bg-[#E5A09E] transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-[#584E45] dark:text-[#CEC5BB] leading-relaxed">{match.manglik.note}</p>
        </div>
      </div>

      {/* Koota Breakdown Table */}
      <div className="overflow-x-auto rounded-[24px] cozy-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[#7C7166] dark:text-[#A1968C]">
              <th className="py-3.5 px-5 font-medium">Harmony Factor</th>
              <th className="py-3.5 px-4 font-medium">{p1.name}</th>
              <th className="py-3.5 px-4 font-medium">{p2.name}</th>
              <th className="py-3.5 px-4 font-medium text-right">Score</th>
              <th className="py-3.5 px-5 font-medium">What it means</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {match.kootas.map((k) => (
              <tr key={k.name} className="align-top hover:bg-[#F7F4EE]/60 dark:hover:bg-white/5">
                <td className="py-3.5 px-5">
                  <div className="font-semibold text-[#26211D] dark:text-[#F3EEE7]">{k.name}</div>
                  <div className="text-xs text-[#7C7166] dark:text-[#A1968C]">{k.sanskrit}</div>
                </td>
                <td className="py-3.5 px-4 text-xs font-mono text-[#584E45] dark:text-[#CEC5BB]">{k.boyValue}</td>
                <td className="py-3.5 px-4 text-xs font-mono text-[#584E45] dark:text-[#CEC5BB]">{k.girlValue}</td>
                <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#26211D] dark:text-[#F3EEE7]">
                  {k.earnedPoints} / {k.maxPoints}
                </td>
                <td className="py-3.5 px-5 text-xs text-[#584E45] dark:text-[#CEC5BB] max-w-md leading-relaxed">
                  <div>{k.explanation}</div>
                  {k.doshaNote && <div className="mt-1 text-[#9C5250] dark:text-[#E5A09E]">{k.doshaNote}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
