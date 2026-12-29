import { RASHIS } from './constants';
import type {
  DashaNode,
  InterpretationItem,
  FullChartResult,
  PlanetPosition,
  ShadbalaEntry,
  YogaRuleResult,
} from './types';

/**
 * Free, deterministic rule-based interpretation engine.
 * Explicitly separates astronomical facts from traditional Jyotish synthesis.
 */
export function buildInterpretations(
  ascSignIndex: number,
  planets: PlanetPosition[],
  shadbala: ShadbalaEntry[],
  yogas: YogaRuleResult[],
  vimshottari: DashaNode[],
  divisions: FullChartResult['divisionalCharts']
): InterpretationItem[] {
  const byId = new Map<string, PlanetPosition>();
  for (const p of planets) byId.set(p.id, p);
  const sun = byId.get('Sun')!;
  const moon = byId.get('Moon')!;
  const jupiter = byId.get('Jupiter')!;
  const saturn = byId.get('Saturn')!;
  const venus = byId.get('Venus')!;
  const ascRashi = RASHIS[ascSignIndex];
  const lagnaLord = byId.get(ascRashi.lord);
  const currentMaha = vimshottari.find((d) => d.isCurrent);
  const currentAntar = currentMaha?.children?.find((d) => d.isCurrent);
  const strongPlanets = shadbala.filter((s) => s.status === 'Strong').map((s) => s.planet);

  const items: InterpretationItem[] = [];
  const placement = (code: 'D10' | 'D9', id: PlanetPosition['id']) => {
    const p = divisions[code].placements.find(entry => entry.id === id)!;
    return `${code} · ${id} in ${p.signName}, H${p.houseNumber}`;
  };

  // 1. Personality & Lagna synthesis
  items.push({
    id: 'personality-lagna',
    domain: 'Personality',
    title: `${ascRashi.name} Ascendant (${ascRashi.sanskrit}) & Lunar Disposition`,
    summary: `A ${ascRashi.element.toLowerCase()}, ${ascRashi.modality.toLowerCase()} rising sign ruled by ${ascRashi.lord} combines with Moon in ${moon.signName} (${moon.nakshatra.name}, Pada ${moon.nakshatra.pada}). ${
      lagnaLord
        ? `Because the Lagna lord ${lagnaLord.name} resides in house ${lagnaLord.houseNumber} (${lagnaLord.signName}), personal expression tends to channel toward ${lagnaLord.houseNumber === 10 ? 'visible achievement and responsibility' : lagnaLord.houseNumber === 9 ? 'learning, philosophy, and mentorship' : lagnaLord.houseNumber === 4 ? 'roots, inner poise, and home foundations' : `the life themes of house ${lagnaLord.houseNumber}`}.`
        : ''
    }`,
    triggeredBy: [
      `Ascendant: ${ascRashi.name} (${ascRashi.lord})`,
      `Moon: ${moon.signName} · ${moon.nakshatra.name}`,
      ...(lagnaLord ? [`Lagna lord ${lagnaLord.name} in H${lagnaLord.houseNumber}`] : []),
    ],
    supportingFactors: [
      ...(lagnaLord && (lagnaLord.dignity === 'Exalted' || lagnaLord.dignity === 'Own Sign' || lagnaLord.dignity === 'Friendly')
        ? [`Lagna lord ${lagnaLord.name} holds ${lagnaLord.dignity} dignity.`]
        : []),
      ...(strongPlanets.length > 0 ? [`Strong Shadbala: ${strongPlanets.join(', ')}.`] : []),
    ],
    conflictingFactors: [
      ...(moon.isCombust ? ['Moon is close to Sun (dark lunar phase), emphasizing introspective energy.'] : []),
      ...(lagnaLord?.dignity === 'Debilitated' ? [`Lagna lord ${lagnaLord.name} is debilitated; verify cancellation rules.`] : []),
    ],
    traditionalRule: 'BPHS Ch. 11–12 (Tanu Bhava & Lagnesha placement)',
  });

  // 2. Career & Vocation (10th House)
  const tenthSign = RASHIS[(ascSignIndex + 9) % 12];
  const tenthLord = byId.get(tenthSign.lord);
  const tenthOccupants = planets.filter((p) => p.houseNumber === 10 && p.id !== 'Uranus' && p.id !== 'Neptune' && p.id !== 'Pluto');
  items.push({
    id: 'career-10th',
    domain: 'Career',
    title: `Professional Direction via ${tenthSign.name} 10th House`,
    summary: `The 10th house falls in ${tenthSign.name} (${tenthSign.element}), ruled by ${tenthSign.lord}. ${
      tenthOccupants.length > 0
        ? `Planets placed in the 10th house (${tenthOccupants.map((p) => p.name).join(', ')}) add direct emphasis to public contribution and leadership style.`
        : tenthLord
          ? `Its lord ${tenthLord.name} occupies house ${tenthLord.houseNumber} (${tenthLord.signName}), linking career growth to ${tenthLord.nakshatra.name} Nakshatra qualities.`
          : ''
    }`,
    triggeredBy: [
      placement('D10', tenthSign.lord),
      `10th Sign: ${tenthSign.name} (${tenthSign.lord})`,
      ...(tenthLord ? [`10th lord ${tenthLord.name} in H${tenthLord.houseNumber}`] : []),
      ...tenthOccupants.map((p) => `${p.name} in H10`),
    ],
    supportingFactors: [
      ...(yogas.some((y) => y.present && y.strength !== 'Cancelled' && y.id === 'dharma-karmadhipati') ? ['Dharma-Karmadhipati Raja Yoga active.'] : []),
      ...(yogas.some((y) => y.present && y.strength !== 'Cancelled' && y.category === 'Mahapurusha') ? ['Pancha Mahapurusha Yoga strengthens vocational visibility.'] : []),
      ...(saturn.houseNumber === 10 || sun.houseNumber === 10 ? ['Classical Dig Bala / career karaka occupies 10th.'] : []),
    ],
    conflictingFactors: [
      ...(tenthLord?.isCombust ? [`10th lord ${tenthLord.name} is combust.`] : []),
      ...(tenthLord && [6, 8, 12].includes(tenthLord.houseNumber) ? [`10th lord in Dusthana H${tenthLord.houseNumber} may bring non-linear transitions.`] : []),
    ],
    traditionalRule: 'BPHS Ch. 21 (Karma Bhava) & Dashamsha (D10) synthesis',
  });

  // 3. Relationships & Partnership (7th House)
  const seventhSign = RASHIS[(ascSignIndex + 6) % 12];
  const seventhLord = byId.get(seventhSign.lord);
  items.push({
    id: 'relationships-7th',
    domain: 'Relationships',
    title: `Partnership Themes in ${seventhSign.name} (${seventhSign.sanskrit})`,
    summary: `The 7th house axis is governed by ${seventhSign.lord} with Venus placed in ${venus.signName} (house ${venus.houseNumber}). Mutual respect, communication, and balance between independence and commitment shape long-term partnerships.`,
    triggeredBy: [
      placement('D9','Venus'),
      `7th Sign: ${seventhSign.name} (${seventhSign.lord})`,
      ...(seventhLord ? [`7th lord ${seventhLord.name} in H${seventhLord.houseNumber}`] : []),
      `Venus in ${venus.signName} (H${venus.houseNumber})`,
    ],
    supportingFactors: [
      ...(venus.dignity === 'Exalted' || venus.dignity === 'Own Sign' ? [`Venus holds ${venus.dignity} dignity.`] : []),
      ...(jupiter.houseNumber === 7 ? ['Jupiter’s placement supports wisdom and generosity in partnership.'] : []),
    ],
    conflictingFactors: [
      ...(yogas.some((y) => y.present && y.strength !== 'Cancelled' && y.id === 'manglik-dosha')
        ? ['Manglik Dosha flag warrants balanced mutual chart evaluation (never fatalistic).']
        : []),
    ],
    traditionalRule: 'BPHS Ch. 18 (Jaya Bhava) & Navamsha (D9) context',
  });

  // 4. Current Dasha Period Focus
  if (currentMaha) {
    items.push({
      id: 'dasha-current',
      domain: 'Spirituality',
      title: `Active Vimshottari Cycle: ${currentMaha.lord}${currentAntar ? ` / ${currentAntar.lord}` : ''}`,
      summary: `The chart is currently transiting the ${currentMaha.lord} Mahadasha${
        currentAntar ? ` and ${currentAntar.lord} Antardasha` : ''
      }. Traditional Jyotish interprets this window by prioritizing the natal houses ruled and occupied by ${currentMaha.lord} alongside current Saturn and Jupiter transits.`,
      triggeredBy: [
        `Mahadasha: ${currentMaha.lord} (until ${currentMaha.endDate.slice(0, 10)})`,
        ...(currentAntar ? [`Antardasha: ${currentAntar.lord} (until ${currentAntar.endDate.slice(0, 10)})`] : []),
      ],
      supportingFactors: [
        ...(strongPlanets.includes(currentMaha.lord as never) ? [`${currentMaha.lord} shows Strong Shadbala ratio.`] : []),
      ],
      conflictingFactors: ['Interpretive timing should always be paired with transit overlays and personal agency.'],
      traditionalRule: 'Vimshottari Dasha Phala (Parashara / Phaladeepika)',
    });
  }

  // 5. Wealth & Resources (2nd & 11th)
  const secondLord = byId.get(RASHIS[(ascSignIndex + 1) % 12].lord);
  const eleventhLord = byId.get(RASHIS[(ascSignIndex + 10) % 12].lord);
  items.push({
    id: 'wealth-dhana',
    domain: 'Wealth',
    title: 'Resource & Stewardship Balance (2nd & 11th Axis)',
    summary: `Steady value creation is assessed through the 2nd lord (${secondLord?.name ?? '—'} in H${secondLord?.houseNumber ?? '—'}) and 11th lord (${eleventhLord?.name ?? '—'} in H${eleventhLord?.houseNumber ?? '—'}), weighed against Jupiter’s dignity (${jupiter.dignity}).`,
    triggeredBy: [
      `2nd lord: ${secondLord?.name ?? '—'}`,
      `11th lord: ${eleventhLord?.name ?? '—'}`,
      `Jupiter: ${jupiter.signName} (${jupiter.dignity})`,
    ],
    supportingFactors: [
      ...(yogas.some((y) => y.present && y.strength !== 'Cancelled' && y.category === 'Dhana') ? ['Dhana combination present (Chandra-Mangala / wealth yoga).'] : []),
    ],
    conflictingFactors: ['Traditional wealth combinations do not constitute financial advice or guaranteed outcomes.'],
    traditionalRule: 'BPHS Ch. 42 (Dhana Yogas)',
  });

  return items;
}
