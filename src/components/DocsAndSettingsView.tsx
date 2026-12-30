import React from 'react';
import type { CalculationSettings, SupportedLanguage } from '../astro/types';

interface DocsAndSettingsViewProps {
  settings: CalculationSettings;
  onUpdateSettings: (patch: Partial<CalculationSettings>) => void;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const OSS_MATRIX = [
  {
    name: 'Astronomy Engine',
    repo: 'cosinekitty/astronomy',
    license: 'MIT',
    commercial: 'Permissive (Commercial Safe)',
    decision: 'Active Core Engine',
    notes: 'High-precision VSOP87 + ELP2000-82 ephemeris in pure TypeScript; zero server dependency or copyleft obligation.',
  },
  {
    name: 'PyJHora',
    repo: 'ArkOne-Softwares/pyjhora',
    license: 'GPL / Copyleft review',
    commercial: 'Option A (Open-Source) only',
    decision: 'Reference Benchmark',
    notes: 'Rich Vedic algorithms including many Dashas; requires copyleft review before proprietary bundling.',
  },
  {
    name: 'Swiss Ephemeris',
    repo: 'astro.com/swisseph',
    license: 'AGPLv3 / Commercial Dual',
    commercial: 'Paid license or AGPL disclosure',
    decision: 'Optional Server Adapter',
    notes: 'Industry gold standard DE431 ephemeris; REST wrapping does NOT remove AGPL obligations.',
  },
  {
    name: 'Skyfield / Astropy',
    repo: 'skyfielders/python-skyfield',
    license: 'MIT / BSD-3',
    commercial: 'Permissive (Commercial Safe)',
    decision: 'Future Python Verification',
    notes: 'Excellent JPL ephemeris cross-verification harness for reference accuracy audits.',
  },
];

const FEATURE_REGISTRY = [
  { id: 'CALC-01', module: 'Birth & Timezone', feature: 'Gregorian ↔ JD, UTC, Historical Offset, Birthplace Map', status: 'Tested & Live' },
  { id: 'CALC-02', module: 'Ephemeris', feature: 'Geocentric Sun–Pluto + True/Mean Nodes + Retrograde/Combust', status: 'Tested & Live' },
  { id: 'CALC-03', module: 'Ayanamsa', feature: 'Lahiri (Chitrapaksha), Raman, KP, Fagan-Bradley', status: 'Tested & Live' },
  { id: 'CALC-04', module: 'Divisional', feature: 'All 16 Shodashavarga Charts (D1–D60) + Sensitivity Flags', status: 'Tested & Live' },
  { id: 'CALC-05', module: 'Dashas', feature: 'Vimshottari (3-level), Yogini, Jaimini Chara (K.N. Rao/Parashara)', status: 'Tested & Live' },
  { id: 'CALC-06', module: 'Strengths', feature: 'Shadbala 6-component table & 337-bindu Sarvashtakavarga', status: 'Tested & Live' },
  { id: 'CALC-07', module: 'Yogas & Jaimini', feature: 'Gajakesari, Raja, Mahapurusha, Manglik, Kaal Sarp, Karakas, AL/UL', status: 'Tested & Live' },
  { id: 'CALC-08', module: 'Panchang', feature: 'Sunrise/Sunset, Tithi, Vara, Nakshatra, Yoga, Karana, Choghadiya', status: 'Tested & Live' },
  { id: 'CALC-09', module: 'Matching', feature: 'Ashtakoota 36 Guna Milan + Manglik Cancellation Notes', status: 'Tested & Live' },
  { id: 'UI-01', module: 'Visualization', feature: 'Three.js 3D Navagraha Orrery + North/South/East/Western SVG Charts', status: 'Tested & Live' },
];

export const DocsAndSettingsView: React.FC<DocsAndSettingsViewProps> = ({
  settings,
  onUpdateSettings,
  language,
  onChangeLanguage,
  isDark,
  onToggleTheme,
}) => {
  return (
    <div className="space-y-10">
      {/* Calculation & Interface Settings */}
      <section className="space-y-5">
        <div className="border-b border-[var(--border-hairline)] pb-4">
          <h2 className="text-3xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Preferences &amp; Appearance
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Adjust how your sky is calculated, switch languages, or flip between Morning Linen and Candlelit Dark.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block rounded-[24px] cozy-card p-5">
            <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">Ayanamsa System</span>
            <select
              value={settings.ayanamsa}
              onChange={(e) => onUpdateSettings({ ayanamsa: e.target.value as CalculationSettings['ayanamsa'] })}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
            >
              <option value="lahiri">Lahiri (Chitrapaksha)</option>
              <option value="raman">B.V. Raman</option>
              <option value="kp">KP (Krishnamurti)</option>
              <option value="fagan_bradley">Fagan-Bradley</option>
            </select>
          </label>

          <label className="block rounded-[24px] cozy-card p-5">
            <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">Lunar Node Type (Rahu/Ketu)</span>
            <select
              value={settings.nodeType}
              onChange={(e) => onUpdateSettings({ nodeType: e.target.value as CalculationSettings['nodeType'] })}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
            >
              <option value="mean">Mean Node (Standard BPHS)</option>
              <option value="true">True (Osculating) Node</option>
            </select>
          </label>

          <label className="block rounded-[24px] cozy-card p-5">
            <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">House System</span>
            <select
              value={settings.houseSystem}
              onChange={(e) => onUpdateSettings({ houseSystem: e.target.value as CalculationSettings['houseSystem'] })}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
            >
              <option value="whole_sign">Whole Sign (Rashi Bhava)</option>
              <option value="equal">Equal Houses</option>
              <option value="sripati">Sripati (Quadrant Trisection)</option>
            </select>
          </label>

          <label className="block rounded-[24px] cozy-card p-5">
            <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">Dasha Year Length</span>
            <select
              value={settings.yearLength}
              onChange={(e) =>
                onUpdateSettings({ yearLength: Number(e.target.value) as CalculationSettings['yearLength'] })
              }
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
            >
              <option value={365.2425}>365.2425 days (Gregorian)</option>
              <option value={365.25}>365.25 days (Julian)</option>
              <option value={360}>360 days (Savana)</option>
            </select>
          </label>

          <label className="block rounded-[24px] cozy-card p-5">
            <span className="block text-xs font-medium text-[#7C7166] dark:text-[#A1968C] mb-2">Language</span>
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE] dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="gu">ગુજરાતી (Gujarati)</option>
            </select>
          </label>

          <div className="rounded-[24px] cozy-tone-honey p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#8C5B20] dark:text-[#E0B46E]">Mood &amp; Lighting</p>
              <p className="text-sm font-semibold text-[#26211D] dark:text-[#F3EEE7] mt-0.5">
                {isDark ? 'Candlelit Dark' : 'Morning Linen'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-4 py-2 rounded-full bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D] text-xs font-semibold hover:opacity-92 transition-opacity cursor-pointer"
            >
              Switch to {isDark ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </section>

      {/* Open-Source Licensing Audit */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            How It Works &amp; Open-Source Engine
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Your chart is calculated in your browser with the MIT-licensed Astronomy Engine.
            Optional AstroLife AI chat sends your question and calculated chart facts to Supabase and Cloudflare.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[24px] cozy-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[#7C7166] dark:text-[#A1968C]">
                <th className="py-3.5 px-5 font-medium">Library</th>
                <th className="py-3.5 px-4 font-medium">License</th>
                <th className="py-3.5 px-4 font-medium">Commercial Fit</th>
                <th className="py-3.5 px-4 font-medium">Role</th>
                <th className="py-3.5 px-5 font-medium">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
              {OSS_MATRIX.map((row) => (
                <tr key={row.name}>
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-[#26211D] dark:text-[#F3EEE7]">{row.name}</div>
                    <div className="font-mono text-[#7C7166] dark:text-[#A1968C]">{row.repo}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#584E45] dark:text-[#CEC5BB]">{row.license}</td>
                  <td className="py-3.5 px-4 text-[#584E45] dark:text-[#CEC5BB]">{row.commercial}</td>
                  <td className="py-3.5 px-4 text-[#A87332] dark:text-[#E0B46E] font-medium">{row.decision}</td>
                  <td className="py-3.5 px-5 text-[#7C7166] dark:text-[#A1968C] max-w-sm leading-relaxed">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Feature Registry */}
      <section className="space-y-4">
        <h2 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
          Included Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {FEATURE_REGISTRY.map((f) => (
            <div key={f.id} className="rounded-[20px] cozy-card p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono text-[#7C7166] dark:text-[#A1968C]">
                  {f.id} · {f.module}
                </p>
                <p className="text-sm text-[#26211D] dark:text-[#F3EEE7] mt-0.5">{f.feature}</p>
              </div>
              <span className="text-[11px] font-medium text-[#3F6E50] dark:text-[#8ECBA4] whitespace-nowrap">
                {f.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
