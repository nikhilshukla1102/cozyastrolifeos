import { planningClock } from '../astro/chartGuidance';
import { birthplaceTimezone } from '../astro/birthplace';
import React, { useMemo, useState } from 'react';
import { computePanchang } from '../astro/panchang';
import { computeTransits } from '../astro/engine';
import { DEFAULT_CITIES, RASHIS } from '../astro/constants';
import { formatDms } from '../astro/timeAndAyanamsa';
import type { BirthProfile, CalculationSettings } from '../astro/types';
import { PlanetEmblem } from './PlanetEmblem';

interface PanchangViewProps {
  activeProfile: BirthProfile;
  settings: CalculationSettings;
}

export const PanchangView: React.FC<PanchangViewProps> = ({ activeProfile, settings }) => {
  const [dateYmd, setDateYmd] = useState(() => planningClock(activeProfile).localDate(new Date()));
  const [selectedCityIdx, setSelectedCityIdx] = useState(-1);
  const planningPlace = activeProfile.planningPlace ?? activeProfile;
  const city = DEFAULT_CITIES[selectedCityIdx];
  const place = city ? {...city,placeName:city.name} : planningPlace;
  const zone = city ? birthplaceTimezone(place,dateYmd,'12:00') : planningPlace;
  const clock = planningClock({...activeProfile, planningPlace:{...place,...zone}});
  const loc = {...place,utcOffsetMinutes:clock.offsetAt(clock.noon(dateYmd))};

  const panchang = useMemo(
    () =>
      computePanchang(
        dateYmd,
        loc.latitude,
        loc.longitude,
        loc.utcOffsetMinutes,
        loc.placeName,
        settings.ayanamsa
      ),
    [dateYmd, loc.latitude, loc.longitude, loc.utcOffsetMinutes, loc.placeName, settings.ayanamsa]
  );

  const transits = useMemo(
    () => computeTransits(clock.noon(dateYmd), settings, 0),
    [dateYmd, settings, loc.utcOffsetMinutes]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h2 className="text-3xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Today’s Sky Almanac (Panchang)
          </h2>
          <p className="text-sm text-[#584E45] dark:text-[#CEC5BB] mt-1">
            Sunrise, lunar phase, auspicious hours, and local noon planetary positions for {loc.placeName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Select Panchang date"
            value={dateYmd}
            onChange={(e) => e.target.value && setDateYmd(e.target.value)}
            className="px-3.5 py-2 rounded-full border border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] text-xs font-mono text-[#26211D] dark:text-[#F3EEE7]"
          />
          <select
            aria-label="Select Panchang location"
            value={selectedCityIdx}
            onChange={(e) => setSelectedCityIdx(Number(e.target.value))}
            className="px-3.5 py-2 rounded-full border border-[var(--border-hairline)] bg-[#FFFDF9] dark:bg-[#1F1B29] text-xs text-[#26211D] dark:text-[#F3EEE7] cursor-pointer"
          >
            <option value={-1}>Planning city · {planningPlace.placeName.split(',')[0]}</option>
            {DEFAULT_CITIES.map((c, idx) => (
              <option key={c.name} value={idx}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Five Limbs (Pancha-Anga) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Weekday (Vara)', value: panchang.vara.name, sub: `${panchang.vara.sanskrit} · ${panchang.vara.lord}`, tone: 'cozy-tone-honey' },
          { label: 'Lunar Day (Tithi)', value: panchang.tithi.name, sub: `${panchang.tithi.paksha} · ${panchang.tithi.percentElapsed}%`, tone: 'cozy-tone-lavender' },
          { label: 'Moon Star (Nakshatra)', value: panchang.nakshatra.name, sub: `Pada ${panchang.nakshatra.pada} · ${panchang.nakshatra.lord}`, tone: 'cozy-tone-sage' },
          { label: 'Yoga', value: panchang.yoga.name, sub: `${panchang.yoga.percentElapsed}% elapsed`, tone: 'cozy-card' },
          { label: 'Karana', value: panchang.karana.name, sub: panchang.karana.isVishti ? 'Bhadra / Vishti note' : 'Active half-tithi', tone: 'cozy-tone-rose' },
        ].map((item) => (
          <div key={item.label} className={`rounded-[22px] p-5 ${item.tone}`}>
            <p className="text-xs font-medium text-[#7C7166] dark:text-[#A1968C]">{item.label}</p>
            <p className="text-xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7] mt-1">{item.value}</p>
            <p className="text-xs text-[#584E45] dark:text-[#CEC5BB] mt-1 font-mono">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Muhurat & Sun Timings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-[24px] cozy-card p-6 space-y-3">
          <h3 className="text-xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Sun Windows &amp; Key Hours
          </h3>
          <dl className="divide-y divide-[var(--border-hairline)] text-sm">
            {[
              ['Sunrise', panchang.sunriseLocal],
              ['Sunset', panchang.sunsetLocal],
              ['Abhijit Muhurat', panchang.abhijitMuhurat],
              ['Rahu Kaal (Rest / Reflect)', panchang.rahuKaal],
              ['Yamaganda', panchang.yamaganda],
              ['Gulika Kaal', panchang.gulikaKaal],
            ].map(([k, v]) => (
              <div key={k} className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[#584E45] dark:text-[#CEC5BB]">{k}</dt>
                <dd className="font-mono text-[#26211D] dark:text-[#F3EEE7]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-[24px] cozy-card p-6 space-y-3">
          <h3 className="text-xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Daytime Choghadiya
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {panchang.choghadiyaDay.map((slot, i) => (
              <div
                key={`${slot.name}-${i}`}
                className={`px-3.5 py-2.5 rounded-2xl border border-[var(--border-hairline)] flex flex-col gap-0.5 ${
                  slot.quality === 'Auspicious'
                    ? 'bg-[#EBF1EA]/80 dark:bg-[#1F2926]'
                    : slot.quality === 'Cautious'
                      ? 'bg-[#F6EDE0]/80 dark:bg-[#2A231E]'
                      : 'bg-[#F7F4EE]/70 dark:bg-[#282235]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#26211D] dark:text-[#F3EEE7]">{slot.name}</span>
                  <span
                    className={`text-[10px] font-medium ${
                      slot.quality === 'Auspicious'
                        ? 'text-[#3F6E50] dark:text-[#8ECBA4]'
                        : slot.quality === 'Cautious'
                          ? 'text-[#A87332] dark:text-[#E0B46E]'
                          : 'text-[#7C7166]'
                    }`}
                  >
                    {slot.quality}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#584E45] dark:text-[#CEC5BB]">{slot.timeRange}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gochara (Transit Positions) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
            Where Planets Are Today · {dateYmd}
          </h3>
          <span className="text-xs font-mono text-[#7C7166] dark:text-[#A1968C]">
            Ayanamsa: {formatDms(transits.ayanamsaDegrees)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {transits.planets.slice(0, 9).map((p) => (
            <div key={p.id} className="rounded-[22px] cozy-card p-4 flex items-center gap-3">
              <PlanetEmblem planetId={p.id} size={42} animated={false} />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#26211D] dark:text-[#F3EEE7] truncate">
                  {p.name}
                  {p.isRetrograde ? ' (R)' : ''}
                </div>
                <div className="text-xs text-[#584E45] dark:text-[#CEC5BB]">
                  {RASHIS[p.signIndex].name}
                </div>
                <div className="text-[11px] font-mono text-[#A87332] dark:text-[#E0B46E]">
                  {formatDms(p.degreeInSign)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
