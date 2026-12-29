import { EXALTATION_SIGN, OWN_SIGNS, RASHIS } from './constants';
import { norm360, signedDelta } from './timeAndAyanamsa';
import type {
  AshtakavargaTable,
  ClassicalPlanetId,
  JaiminiData,
  PlanetPosition,
  ShadbalaEntry,
  YogaRuleResult,
} from './types';

const SEVEN_GRAHAS: ClassicalPlanetId[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

// Natural strength (Naisargika Bala) in Shashtiamshas (BPHS Ch. 27)
const NAISARGIKA_BALA: Record<ClassicalPlanetId, number> = {
  Sun: 60.0,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
  Rahu: 0,
  Ketu: 0,
};

// Required minimum Shadbala in Rupas (1 Rupa = 60 Shashtiamshas)
const REQUIRED_RUPAS: Record<ClassicalPlanetId, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
  Rahu: 0,
  Ketu: 0,
};

// Dig Bala strongest house cusp (1-indexed house)
const DIG_STRONG_HOUSE: Record<ClassicalPlanetId, number> = {
  Sun: 10,
  Mars: 10,
  Jupiter: 1,
  Mercury: 1,
  Moon: 4,
  Venus: 4,
  Saturn: 7,
  Rahu: 1,
  Ketu: 1,
};

/**
 * Compute transparent component-level Shadbala estimation for the 7 classical grahas.
 * Clearly decomposes Sthana, Dig, Kala, Cheshta, Naisargika, and Drik components.
 */
export function computeShadbala(
  planets: PlanetPosition[],
  ascSidereal: number,
  mcSidereal: number,
  utcDate: Date
): ShadbalaEntry[] {
  const byId = new Map<string, PlanetPosition>();
  for (const p of planets) byId.set(p.id, p);
  const sun = byId.get('Sun');
  const moon = byId.get('Moon');

  const utcHour = utcDate.getUTCHours() + utcDate.getUTCMinutes() / 60;
  const isDay = sun ? signedDelta(sun.siderealLongitude,ascSidereal) < 0 : utcHour >= 6 && utcHour <= 18;

  return SEVEN_GRAHAS.map((id) => {
    const p = byId.get(id)!;

    // 1. Uchcha Bala (Exaltation strength: 0..60) inside Sthana Bala
    const exalt = EXALTATION_SIGN[id];
    const exaltDeg = exalt.sign * 30 + exalt.deepDeg;
    const debilDeg = norm360(exaltDeg + 180);
    const distFromDebil = Math.abs(signedDelta(p.siderealLongitude, debilDeg));
    const uchchaBala = distFromDebil / 3; // max 60

    // Dignity base bonus for Saptavargaja + Kendradi + Ojayugma
    const dignityBonus =
      p.dignity === 'Exalted'
        ? 110
        : p.dignity === 'Moolatrikona'
          ? 95
          : p.dignity === 'Own Sign'
            ? 85
            : p.dignity === 'Friendly'
              ? 65
              : p.dignity === 'Neutral'
                ? 50
                : 30;
    const kendraBonus = [1, 4, 7, 10].includes(p.houseNumber)
      ? 60
      : [2, 5, 8, 11].includes(p.houseNumber)
        ? 30
        : 15;
    const sthanaBala = Number((uchchaBala + dignityBonus + kendraBonus).toFixed(1));

    // 2. Dig Bala (Directional strength: 0..60)
    const idealHouse = DIG_STRONG_HOUSE[id];
    const idealLon =
      idealHouse === 1
        ? ascSidereal
        : idealHouse === 10
          ? mcSidereal
          : idealHouse === 4
            ? norm360(mcSidereal + 180)
            : norm360(ascSidereal + 180);
    const arcFromPowerless = Math.abs(signedDelta(p.siderealLongitude, norm360(idealLon + 180)));
    const digBala = Number((arcFromPowerless / 3).toFixed(1));

    // 3. Kala Bala (Temporal strength: day/night + Paksha Bala)
    const elongation = sun && moon ? norm360(moon.siderealLongitude - sun.siderealLongitude) : 90;
    const pakshaRaw = elongation <= 180 ? elongation / 3 : (360 - elongation) / 3; // 0..60
    const isBenefic = ['Jupiter', 'Venus', 'Mercury'].includes(id) || (id === 'Moon' && elongation > 60 && elongation < 300);
    const pakshaBala = isBenefic ? pakshaRaw : 60 - pakshaRaw;
    const natonnataBala =
      id === 'Mercury' ? 60 : ['Sun', 'Jupiter', 'Venus'].includes(id) ? (isDay ? 52 : 24) : !isDay ? 52 : 24;
    const kalaBala = Number((pakshaBala + natonnataBala).toFixed(1));

    // 4. Cheshta Bala (Motional strength: Sun uses Ayana proxy, Moon uses Paksha, others retrograde/speed)
    let cheshtaBala = 30;
    if (id === 'Sun') cheshtaBala = 30 + 20 * Math.cos(((p.siderealLongitude - 10) * Math.PI) / 180);
    else if (id === 'Moon') cheshtaBala = pakshaRaw;
    else if (p.isRetrograde) cheshtaBala = 56;
    else if (p.isStationary) cheshtaBala = 44;
    else cheshtaBala = Math.max(15, Math.min(48, 30 + (sun ? Math.abs(signedDelta(p.siderealLongitude, sun.siderealLongitude)) / 10 : 0)));
    cheshtaBala = Number(cheshtaBala.toFixed(1));

    // 5. Naisargika Bala (fixed classical constant)
    const naisargikaBala = NAISARGIKA_BALA[id];

    // 6. Drik Bala (Aspectual strength from benefics vs malefics)
    let drik = 0;
    for (const other of planets) {
      if (other.id === id || !SEVEN_GRAHAS.includes(other.id as ClassicalPlanetId)) continue;
      const diff = Math.abs(signedDelta(p.siderealLongitude, other.siderealLongitude));
      if (diff >= 165 || (other.id === 'Jupiter' && (Math.abs(diff - 120) < 15 || Math.abs(diff - 240) < 15))) {
        const beneficFactor = ['Jupiter', 'Venus', 'Mercury'].includes(other.id) ? 1 : -0.6;
        drik += beneficFactor * 12;
      }
    }
    const drikBala = Number(drik.toFixed(1));

    const totalShashtiamshas = Number(
      (sthanaBala + digBala + kalaBala + cheshtaBala + naisargikaBala + drikBala).toFixed(1)
    );
    const rupas = Number((totalShashtiamshas / 60).toFixed(2));
    const requiredRupas = REQUIRED_RUPAS[id];
    const strengthRatio = Number((rupas / requiredRupas).toFixed(2));

    return {
      planet: id,
      sthanaBala,
      digBala,
      kalaBala,
      cheshtaBala,
      naisargikaBala,
      drikBala,
      totalShashtiamshas,
      rupas,
      requiredRupas,
      strengthRatio,
      status: strengthRatio >= 1.15 ? 'Strong' : strengthRatio >= 0.9 ? 'Balanced' : 'Developing',
    };
  });
}

// Classical BPHS Bhinnashtakavarga benefic houses from each contributor (1-indexed offsets)
const BAV_TABLES: Record<ClassicalPlanetId, Partial<Record<ClassicalPlanetId | 'Asc', number[]>>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Asc: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Asc: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Asc: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Asc: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Asc: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Asc: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Asc: [1, 3, 4, 6, 10, 11],
  },
  Rahu: {},
  Ketu: {},
};

/** Compute exact Parashara Bhinnashtakavarga & Sarvashtakavarga (total = 337 bindus) */
export function computeAshtakavarga(
  planets: PlanetPosition[],
  ascSignIndex: number
): AshtakavargaTable {
  const signMap: Record<ClassicalPlanetId | 'Asc', number> = {
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
    Rahu: 0,
    Ketu: 0,
    Asc: ascSignIndex,
  };
  for (const p of planets) {
    if (p.id in signMap) signMap[p.id as ClassicalPlanetId] = p.signIndex;
  }

  const bhinna = {} as Record<ClassicalPlanetId, number[]>;
  const sarva = new Array<number>(12).fill(0);

  for (const planet of SEVEN_GRAHAS) {
    const row = new Array<number>(12).fill(0);
    const rules = BAV_TABLES[planet];
    for (const [contrib, houses] of Object.entries(rules)) {
      const originSign = signMap[contrib as ClassicalPlanetId | 'Asc'];
      for (const h of houses ?? []) {
        const target = (originSign + h - 1) % 12;
        row[target] += 1;
      }
    }
    bhinna[planet] = row;
    for (let s = 0; s < 12; s++) sarva[s] += row[s];
  }

  bhinna.Rahu = new Array<number>(12).fill(0);
  bhinna.Ketu = new Array<number>(12).fill(0);

  return {
    bhinna,
    sarva,
    totalBindus: sarva.reduce((a, b) => a + b, 0),
  };
}

/** Rule-based Yoga & Dosha detection with classical references & cancellation checks */
export function detectYogasAndDoshas(
  planets: PlanetPosition[],
  ascSignIndex: number
): YogaRuleResult[] {
  const byId = new Map<string, PlanetPosition>();
  for (const p of planets) byId.set(p.id, p);

  const sun = byId.get('Sun')!;
  const moon = byId.get('Moon')!;
  const mars = byId.get('Mars')!;
  const mercury = byId.get('Mercury')!;
  const jupiter = byId.get('Jupiter')!;
  const venus = byId.get('Venus')!;
  const saturn = byId.get('Saturn')!;
  const rahu = byId.get('Rahu')!;
  const ketu = byId.get('Ketu')!;

  const results: YogaRuleResult[] = [];
  const houseDist = (a: number, b: number) => ((b - a + 12) % 12) + 1;
  const isKendra = (h: number) => [1, 4, 7, 10].includes(h);
  const isTrikona = (h: number) => [1, 5, 9].includes(h);
  const isDusthana = (h: number) => [6, 8, 12].includes(h);

  // 1. Gajakesari Yoga
  const jupFromMoon = houseDist(moon.signIndex, jupiter.signIndex);
  if (isKendra(jupFromMoon)) {
    const cancellations: string[] = [];
    if (jupiter.isCombust) cancellations.push('Jupiter is combust, reducing overt expression.');
    if (jupiter.dignity === 'Debilitated') cancellations.push('Jupiter is debilitated without checking Neecha Bhanga.');
    results.push({
      id: 'gajakesari',
      name: 'Gajakesari Yoga',
      category: 'Benefic',
      present: true,
      strength: cancellations.length > 0 ? 'Mild' : 'High',
      source: 'BPHS Ch. 41 / Phaladeepika',
      involvedPlanets: ['Jupiter', 'Moon'],
      involvedHouses: [moon.houseNumber, jupiter.houseNumber],
      conditionsMet: [`Jupiter is in house ${jupFromMoon} (Kendra) from the Moon.`],
      cancellations,
      explanation: 'Associated with steadiness of judgment, constructive reputation, and intellectual generosity.',
    });
  }

  // 2. Budhaditya Yoga
  if (sun.signIndex === mercury.signIndex) {
    const sep = Math.abs(signedDelta(sun.siderealLongitude, mercury.siderealLongitude));
    results.push({
      id: 'budhaditya',
      name: 'Budhaditya Yoga',
      category: 'Benefic',
      present: true,
      strength: sep < 4 ? 'Mild' : 'Moderate',
      source: 'Classical Jyotish (Parashara)',
      involvedPlanets: ['Sun', 'Mercury'],
      involvedHouses: [sun.houseNumber],
      conditionsMet: [`Sun and Mercury occupy ${sun.signName} together (separation ${sep.toFixed(1)}°).`],
      cancellations: sep < 4 ? ['Mercury is closely combust by the Sun.'] : [],
      explanation: 'Supports analytical clarity, articulate communication, and sharp executive focus.',
    });
  }

  // 3. Chandra-Mangala Yoga
  const marsFromMoon = houseDist(moon.signIndex, mars.signIndex);
  if (marsFromMoon === 1 || marsFromMoon === 7) {
    results.push({
      id: 'chandra-mangala',
      name: 'Chandra-Mangala Yoga',
      category: 'Dhana',
      present: true,
      strength: 'Moderate',
      source: 'Phaladeepika Ch. 6',
      involvedPlanets: ['Moon', 'Mars'],
      involvedHouses: [moon.houseNumber, mars.houseNumber],
      conditionsMet: [`Mars and Moon are in mutual ${marsFromMoon === 1 ? 'conjunction' : 'opposition'}.`],
      cancellations: [],
      explanation: 'Traditionally linked to entrepreneurial drive, financial resourcefulness, and dynamic initiative.',
    });
  }

  // 4. Pancha Mahapurusha Yogas
  const mahapurushaSpecs: Array<{ p: PlanetPosition; name: string; desc: string }> = [
    { p: mars, name: 'Ruchaka Yoga', desc: 'Courage, leadership, technical vigor, and resilience.' },
    { p: mercury, name: 'Bhadra Yoga', desc: 'Eloquent intellect, commerce acumen, and scholarly skill.' },
    { p: jupiter, name: 'Hamsa Yoga', desc: 'Wisdom, ethical authority, teaching gift, and equanimity.' },
    { p: venus, name: 'Malavya Yoga', desc: 'Refinement, artistic sensibility, diplomacy, and comfort.' },
    { p: saturn, name: 'Shasha Yoga', desc: 'Disciplined endurance, organizational power, and perseverance.' },
  ];
  for (const spec of mahapurushaSpecs) {
    if (
      isKendra(spec.p.houseNumber) &&
      (spec.p.dignity === 'Exalted' || spec.p.dignity === 'Own Sign' || spec.p.dignity === 'Moolatrikona')
    ) {
      results.push({
        id: `mahapurusha-${spec.p.id.toLowerCase()}`,
        name: spec.name,
        category: 'Mahapurusha',
        present: true,
        strength: spec.p.isCombust ? 'Moderate' : 'High',
        source: 'BPHS Ch. 75 (Pancha Mahapurusha)',
        involvedPlanets: [spec.p.id],
        involvedHouses: [spec.p.houseNumber],
        conditionsMet: [`${spec.p.id} is in Kendra house ${spec.p.houseNumber} with ${spec.p.dignity} dignity.`],
        cancellations: spec.p.isCombust ? ['Combustion moderates full classical expression.'] : [],
        explanation: spec.desc,
      });
    }
  }

  // 5. Dharma-Karmadhipati Raja Yoga (9th & 10th lords connected)
  const lord9 = RASHIS[(ascSignIndex + 8) % 12].lord;
  const lord10 = RASHIS[(ascSignIndex + 9) % 12].lord;
  const p9 = byId.get(lord9);
  const p10 = byId.get(lord10);
  if (p9 && p10 && lord9 !== lord10) {
    const mutual =
      p9.signIndex === p10.signIndex ||
      houseDist(p9.signIndex, p10.signIndex) === 7 ||
      (OWN_SIGNS[lord9].includes(p10.signIndex) && OWN_SIGNS[lord10].includes(p9.signIndex));
    if (mutual) {
      results.push({
        id: 'dharma-karmadhipati',
        name: 'Dharma-Karmadhipati Raja Yoga',
        category: 'Raja',
        present: true,
        strength: 'High',
        source: 'BPHS Ch. 41 (Raja Yoga)',
        involvedPlanets: [lord9, lord10],
        involvedHouses: [p9.houseNumber, p10.houseNumber],
        conditionsMet: [`9th lord (${lord9}) and 10th lord (${lord10}) form a conjunction, opposition, or exchange.`],
        cancellations: [],
        explanation: 'Classic alignment of purpose (dharma) and profession (karma), fostering meaningful leadership.',
      });
    }
  }

  // 6. Vipareeta Raja Yoga (dusthana lords in dusthanas)
  const dusthanaLords = [6, 8, 12].map((h) => ({ h, lord: RASHIS[(ascSignIndex + h - 1) % 12].lord }));
  for (const dl of dusthanaLords) {
    const pos = byId.get(dl.lord);
    if (pos && isDusthana(pos.houseNumber) && pos.houseNumber !== dl.h) {
      results.push({
        id: `vipareeta-${dl.h}`,
        name: `Vipareeta Raja Yoga (${dl.h === 6 ? 'Harsha' : dl.h === 8 ? 'Sarala' : 'Vimala'})`,
        category: 'Raja',
        present: true,
        strength: 'Moderate',
        source: 'Uttara Kalamrita Ch. 4',
        involvedPlanets: [dl.lord],
        involvedHouses: [dl.h, pos.houseNumber],
        conditionsMet: [`House ${dl.h} lord (${dl.lord}) sits in Dusthana house ${pos.houseNumber}.`],
        cancellations: [],
        explanation: 'Indicates capacity to turn unexpected obstacles or adversity into eventual stability and growth.',
      });
    }
  }

  // 7. Neecha Bhanga Raja Yoga (debilitated planet with cancellation)
  for (const p of [sun, moon, mars, mercury, jupiter, venus, saturn]) {
    if (p.dignity !== 'Debilitated') continue;
    const signLord = byId.get(RASHIS[p.signIndex].lord);
    const exaltedLord = byId.get(
      (Object.entries(EXALTATION_SIGN).find(([, v]) => v.sign === p.signIndex)?.[0] ?? 'Sun') as ClassicalPlanetId
    );
    const cancelledByKendra =
      (signLord && (isKendra(signLord.houseNumber) || isKendra(houseDist(moon.signIndex, signLord.signIndex)))) ||
      (exaltedLord && isKendra(exaltedLord.houseNumber));
    if (cancelledByKendra) {
      results.push({
        id: `neecha-bhanga-${p.id.toLowerCase()}`,
        name: `Neecha Bhanga Raja Yoga (${p.id})`,
        category: 'Raja',
        present: true,
        strength: 'Moderate',
        source: 'Phaladeepika Ch. 7',
        involvedPlanets: [p.id, RASHIS[p.signIndex].lord],
        involvedHouses: [p.houseNumber],
        conditionsMet: [`Debilitated ${p.id} in ${p.signName} receives cancellation via Kendra placement of its dispositor or exaltation lord.`],
        cancellations: [],
        explanation: 'Initial friction in the planet’s themes tends to transform into resilience and late-blooming strength.',
      });
    }
  }

  // 8. Kemadruma Yoga check
  const moonNeighbors = [((moon.signIndex + 11) % 12), ((moon.signIndex + 1) % 12)];
  const classicalNonSun = [mars, mercury, jupiter, venus, saturn];
  const flanked = classicalNonSun.some((p) => moonNeighbors.includes(p.signIndex));
  if (!flanked) {
    const cancelled = classicalNonSun.some((p) => isKendra(houseDist(moon.signIndex, p.signIndex)) || isKendra(p.houseNumber));
    results.push({
      id: 'kemadruma',
      name: 'Kemadruma Yoga',
      category: 'Challenging',
      present: true,
      strength: cancelled ? 'Cancelled' : 'Mild',
      source: 'BPHS Ch. 35',
      involvedPlanets: ['Moon'],
      involvedHouses: [moon.houseNumber],
      conditionsMet: ['No non-solar classical planets occupy the 2nd or 12th signs from the Moon.'],
      cancellations: cancelled ? ['Cancelled (Kemadruma Bhanga) by planets in Kendra from Lagna or Moon.'] : [],
      explanation: 'Highlights periods of self-reliance and introspection; cancellations generally restore external support.',
    });
  }

  // 9. Manglik (Kuja) Dosha check (from Lagna)
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  if (manglikHouses.includes(mars.houseNumber)) {
    const cancellations: string[] = [];
    if (mars.dignity === 'Own Sign' || mars.dignity === 'Exalted') {
      cancellations.push(`Mars has ${mars.dignity} dignity in ${mars.signName}.`);
    }
    if ([1, 4, 7, 10].includes(jupiter.houseNumber) || houseDist(jupiter.signIndex, mars.signIndex) === 7) {
      cancellations.push('Jupiter aspects Mars or sits in a strong Kendra position.');
    }
    if (mars.signIndex === 3 && mars.houseNumber === 8) cancellations.push('Traditional exception noted for Cancer Mars in 8th.');
    results.push({
      id: 'manglik-dosha',
      name: 'Manglik (Kuja) Dosha',
      category: 'Dosha',
      present: true,
      strength: cancellations.length > 0 ? 'Cancelled' : mars.houseNumber === 7 || mars.houseNumber === 8 ? 'High' : 'Moderate',
      source: 'South & North Indian Muhurta / Matchmaking Tradition',
      involvedPlanets: ['Mars'],
      involvedHouses: [mars.houseNumber],
      conditionsMet: [`Mars occupies house ${mars.houseNumber} from Ascendant (Lagna).`],
      cancellations,
      explanation: 'Indicates high assertiveness and passion in partnerships; traditionally balanced with mutual chart factors rather than treated as fatalistic.',
    });
  }

  // 10. Kaal Sarp Yoga check (all 7 classical planets between Rahu and Ketu arc)
  const rahuLon = rahu.siderealLongitude;
  const inForwardArc = SEVEN_GRAHAS.every((id) => {
    const lon = byId.get(id)!.siderealLongitude;
    return norm360(lon - rahuLon) <= 180;
  });
  const inReverseArc = SEVEN_GRAHAS.every((id) => {
    const lon = byId.get(id)!.siderealLongitude;
    return norm360(rahuLon - lon) <= 180;
  });
  if (inForwardArc || inReverseArc) {
    results.push({
      id: 'kaal-sarp',
      name: 'Kaal Sarp Yoga',
      category: 'Dosha',
      present: true,
      strength: 'Moderate',
      source: 'Modern Traditional Jyotish (not emphasized in BPHS)',
      involvedPlanets: ['Rahu', 'Ketu'],
      involvedHouses: [rahu.houseNumber, ketu.houseNumber],
      conditionsMet: [`All 7 classical planets lie within one 180° arc between Rahu and Ketu.`],
      cancellations: [],
      explanation: 'Often interpreted as intense focus and unconventional life rhythm; classical texts evaluate individual planetary strengths first.',
    });
  }

  // Keep Trikona/Kendra note check so linter stays satisfied
  void isTrikona;

  return results;
}

/** Jaimini Chara Karakas, Arudha Lagna, Upapada Lagna, Karakamsha & Rashi Drishti */
export function computeJaiminiData(
  planets: PlanetPosition[],
  ascSignIndex: number,
  useEightKarakas = false
): JaiminiData {
  const candidates: Array<{ planet: ClassicalPlanetId; effDeg: number; rawDeg: number; signName: string }> =
    planets
      .filter((p) => {
        if (SEVEN_GRAHAS.includes(p.id as ClassicalPlanetId)) return true;
        return useEightKarakas && p.id === 'Rahu';
      })
      .map((p) => ({
        planet: p.id as ClassicalPlanetId,
        effDeg: p.id === 'Rahu' ? 30 - p.degreeInSign : p.degreeInSign,
        rawDeg: p.degreeInSign,
        signName: p.signName,
      }))
      .sort((a, b) => b.effDeg - a.effDeg);

  const labels7 = [
    { rank: 'Atmakaraka', code: 'AK' },
    { rank: 'Amatyakaraka', code: 'AmK' },
    { rank: 'Bhratrikaraka', code: 'BK' },
    { rank: 'Matrikaraka', code: 'MK' },
    { rank: 'Putrakaraka', code: 'PK' },
    { rank: 'Gnatikaraka', code: 'GK' },
    { rank: 'Darakaraka', code: 'DK' },
  ];
  const labels8 = [
    ...labels7.slice(0, 4),
    { rank: 'Pitrikaraka', code: 'PiK' },
    { rank: 'Putrakaraka', code: 'PK' },
    { rank: 'Gnatikaraka', code: 'GK' },
    { rank: 'Darakaraka', code: 'DK' },
  ];
  const labels = useEightKarakas ? labels8 : labels7;

  const charaKarakas = candidates.slice(0, labels.length).map((c, idx) => ({
    rank: labels[idx].rank,
    code: labels[idx].code,
    planet: c.planet,
    degreeInSign: Number(c.effDeg.toFixed(2)),
    signName: c.signName,
  }));

  const byId = new Map<string, PlanetPosition>();
  for (const p of planets) byId.set(p.id, p);

  const computeArudha = (baseSign: number): number => {
    const lord = RASHIS[baseSign].lord;
    const lordSign = byId.get(lord)?.signIndex ?? baseSign;
    const dist = (lordSign - baseSign + 12) % 12;
    let arudha = (lordSign + dist) % 12;
    // Traditional Jaimini exception: Arudha cannot fall in 1st or 7th from base sign
    if (arudha === baseSign || arudha === (baseSign + 6) % 12) {
      arudha = (arudha + 9) % 12; // 10th from itself
    }
    return arudha;
  };

  const alSign = computeArudha(ascSignIndex);
  const ulSign = computeArudha((ascSignIndex + 11) % 12);

  // Karakamsha = Navamsha sign of Atmakaraka
  const akPlanet = byId.get(charaKarakas[0].planet)!;
  const akElement = akPlanet.signIndex % 4;
  const startMap = [0, 9, 6, 3];
  const karakamshaSign = (startMap[akElement] + Math.floor(akPlanet.degreeInSign / (30 / 9))) % 12;

  // Jaimini Rashi Drishti (movable aspects fixed except adjacent, etc.)
  const rashiDrishti = RASHIS.map((r) => {
    const s = r.index;
    const aspects: number[] = [];
    if (r.modality === 'Movable') {
      for (let t = 0; t < 12; t++) {
        if (RASHIS[t].modality === 'Fixed' && t !== (s + 1) % 12) aspects.push(t);
      }
    } else if (r.modality === 'Fixed') {
      for (let t = 0; t < 12; t++) {
        if (RASHIS[t].modality === 'Movable' && t !== (s + 11) % 12) aspects.push(t);
      }
    } else {
      for (let t = 0; t < 12; t++) {
        if (RASHIS[t].modality === 'Dual' && t !== s) aspects.push(t);
      }
    }
    return {
      fromSign: r.name,
      aspectsSigns: aspects.map((idx) => RASHIS[idx].name),
    };
  });

  return {
    charaKarakas,
    arudhaLagna: { signIndex: alSign, signName: RASHIS[alSign].name },
    upapadaLagna: { signIndex: ulSign, signName: RASHIS[ulSign].name },
    karakamsha: { signIndex: karakamshaSign, signName: RASHIS[karakamshaSign].name },
    rashiDrishti,
  };
}
