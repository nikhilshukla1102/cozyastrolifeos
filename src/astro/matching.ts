import { NATURAL_FRIENDS, RASHIS } from './constants';
import type { ClassicalPlanetId, FullChartResult, KootaScore, MatchingResult } from './types';

// Standard North Indian Ashtakoota lookup tables
const RASHI_VARNA: Record<number, { rank: number; name: string }> = {
  3: { rank: 4, name: 'Brahmin' },
  7: { rank: 4, name: 'Brahmin' },
  11: { rank: 4, name: 'Brahmin' },
  0: { rank: 3, name: 'Kshatriya' },
  4: { rank: 3, name: 'Kshatriya' },
  8: { rank: 3, name: 'Kshatriya' },
  1: { rank: 2, name: 'Vaishya' },
  5: { rank: 2, name: 'Vaishya' },
  9: { rank: 2, name: 'Vaishya' },
  2: { rank: 1, name: 'Shudra' },
  6: { rank: 1, name: 'Shudra' },
  10: { rank: 1, name: 'Shudra' },
};

const RASHI_VASHYA = [
  'Chatushpada', // Ar
  'Chatushpada', // Ta
  'Manava',      // Ge
  'Jalachara',   // Cn
  'Vanachara',   // Le
  'Manava',      // Vi
  'Manava',      // Li
  'Keeta',       // Sc
  'Manava',      // Sg (proxy)
  'Jalachara',   // Cp
  'Manava',      // Aq
  'Jalachara',   // Pi
];

const YONI_ORDER = [
  'Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat',
  'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion',
];
const YONI_ENEMIES: Record<string, string> = {
  Horse: 'Buffalo',
  Buffalo: 'Horse',
  Elephant: 'Lion',
  Lion: 'Elephant',
  Sheep: 'Monkey',
  Monkey: 'Sheep',
  Serpent: 'Mongoose',
  Mongoose: 'Serpent',
  Dog: 'Deer',
  Deer: 'Dog',
  Cat: 'Rat',
  Rat: 'Cat',
  Cow: 'Tiger',
  Tiger: 'Cow',
};

function friendshipScore(p1: ClassicalPlanetId, p2: ClassicalPlanetId): number {
  if (p1 === p2) return 5;
  const f1 = NATURAL_FRIENDS[p1].friends.includes(p2);
  const e1 = NATURAL_FRIENDS[p1].enemies.includes(p2);
  const f2 = NATURAL_FRIENDS[p2].friends.includes(p1);
  const e2 = NATURAL_FRIENDS[p2].enemies.includes(p1);
  if (f1 && f2) return 5;
  if ((f1 && !e2) || (f2 && !e1)) return 4;
  if (!f1 && !e1 && !f2 && !e2) return 3;
  if ((f1 && e2) || (f2 && e1)) return 1;
  if ((e1 && !f2) || (e2 && !f1)) return 0.5;
  return 0;
}

/**
 * Compute Ashtakoota 36 Guna Milan between two real calculated charts.
 */
export function computeAshtakoota(profile1: FullChartResult, profile2: FullChartResult): MatchingResult {
  const m1 = profile1.planets.find((p) => p.id === 'Moon')!;
  const m2 = profile2.planets.find((p) => p.id === 'Moon')!;
  const mars1 = profile1.planets.find((p) => p.id === 'Mars')!;
  const mars2 = profile2.planets.find((p) => p.id === 'Mars')!;

  const kootas: KootaScore[] = [];

  // 1. Varna (max 1)
  const v1 = RASHI_VARNA[m1.signIndex];
  const v2 = RASHI_VARNA[m2.signIndex];
  const varnaPts = v1.rank >= v2.rank ? 1 : 0;
  kootas.push({
    name: 'Varna',
    sanskrit: 'वर्ण',
    maxPoints: 1,
    earnedPoints: varnaPts,
    boyValue: v1.name,
    girlValue: v2.name,
    explanation: 'Compares traditional temperament and work-orientation harmony.',
  });

  // 2. Vashya (max 2)
  const vs1 = RASHI_VASHYA[m1.signIndex];
  const vs2 = RASHI_VASHYA[m2.signIndex];
  const vashyaPts = vs1 === vs2 ? 2 : (vs1 === 'Manava' && vs2 === 'Jalachara') || (vs2 === 'Manava' && vs1 === 'Jalachara') ? 0.5 : 1;
  kootas.push({
    name: 'Vashya',
    sanskrit: 'वश्य',
    maxPoints: 2,
    earnedPoints: vashyaPts,
    boyValue: vs1,
    girlValue: vs2,
    explanation: 'Reflects mutual adaptability and interpersonal rapport.',
  });

  // 3. Tara (max 3)
  const t1 = ((m2.nakshatra.index - m1.nakshatra.index + 27) % 27) % 9;
  const t2 = ((m1.nakshatra.index - m2.nakshatra.index + 27) % 27) % 9;
  const auspiciousTaras = [0, 1, 3, 5, 7]; // Janma/Sampat/Kshema/Sadhana/Mitra proxies (0-indexed: 0,1,3,5,7,8)
  const ok1 = auspiciousTaras.includes(t1) || t1 === 8;
  const ok2 = auspiciousTaras.includes(t2) || t2 === 8;
  const taraPts = ok1 && ok2 ? 3 : ok1 || ok2 ? 1.5 : 0;
  kootas.push({
    name: 'Tara',
    sanskrit: 'तारा',
    maxPoints: 3,
    earnedPoints: taraPts,
    boyValue: m1.nakshatra.name,
    girlValue: m2.nakshatra.name,
    explanation: 'Evaluates mutual rhythm across Nakshatra cycles.',
  });

  // 4. Yoni (max 4)
  const y1 = m1.nakshatra.yoni;
  const y2 = m2.nakshatra.yoni;
  let yoniPts = 2;
  if (y1 === y2) yoniPts = 4;
  else if (YONI_ENEMIES[y1] === y2) yoniPts = 0;
  else if (Math.abs(YONI_ORDER.indexOf(y1) - YONI_ORDER.indexOf(y2)) <= 2) yoniPts = 3;
  kootas.push({
    name: 'Yoni',
    sanskrit: 'योनि',
    maxPoints: 4,
    earnedPoints: yoniPts,
    boyValue: y1,
    girlValue: y2,
    explanation: 'Measures instinctual chemistry and physical comfort.',
  });

  // 5. Graha Maitri (max 5)
  const l1 = RASHIS[m1.signIndex].lord;
  const l2 = RASHIS[m2.signIndex].lord;
  const maitriPts = friendshipScore(l1, l2);
  kootas.push({
    name: 'Graha Maitri',
    sanskrit: 'ग्रह मैत्री',
    maxPoints: 5,
    earnedPoints: maitriPts,
    boyValue: `${m1.signName} (${l1})`,
    girlValue: `${m2.signName} (${l2})`,
    explanation: 'Mental compatibility derived from the friendship between Moon-sign lords.',
  });

  // 6. Gana (max 6)
  const g1 = m1.nakshatra.gana;
  const g2 = m2.nakshatra.gana;
  let ganaPts = 6;
  if (g1 === g2) ganaPts = 6;
  else if ((g1 === 'Deva' && g2 === 'Manushya') || (g1 === 'Manushya' && g2 === 'Deva')) ganaPts = 5;
  else if ((g1 === 'Rakshasa' && g2 === 'Manushya') || (g1 === 'Manushya' && g2 === 'Rakshasa')) ganaPts = 1;
  else ganaPts = 0;
  kootas.push({
    name: 'Gana',
    sanskrit: 'गण',
    maxPoints: 6,
    earnedPoints: ganaPts,
    boyValue: g1,
    girlValue: g2,
    explanation: 'Assesses core temperament style (Deva, Manushya, Rakshasa).',
  });

  // 7. Bhakoot (max 7)
  const dist12 = ((m2.signIndex - m1.signIndex + 12) % 12) + 1;
  const bhakootBad = [2, 12, 5, 9, 6, 8].includes(dist12);
  const sameLordCancel = l1 === l2 || maitriPts >= 4;
  const bhakootPts = !bhakootBad ? 7 : sameLordCancel ? 7 : 0;
  kootas.push({
    name: 'Bhakoot',
    sanskrit: 'भकूट',
    maxPoints: 7,
    earnedPoints: bhakootPts,
    boyValue: m1.signName,
    girlValue: m2.signName,
    explanation: 'Checks the angular relationship between the two Moon signs.',
    doshaNote:
      bhakootBad && sameLordCancel
        ? 'Traditional Bhakoot exception applies due to friendly/identical Moon-sign lords.'
        : bhakootBad
          ? `Moon signs are in ${dist12}/${((14 - dist12) % 12) || 12} axis — reviewed alongside D9 & planetary strength.`
          : undefined,
  });

  // 8. Nadi (max 8)
  const n1 = m1.nakshatra.nadi;
  const n2 = m2.nakshatra.nadi;
  const nadiDifferent = n1 !== n2;
  const nadiPts = nadiDifferent ? 8 : m1.signIndex !== m2.signIndex && m1.nakshatra.pada !== m2.nakshatra.pada ? 4 : 0;
  kootas.push({
    name: 'Nadi',
    sanskrit: 'नाड़ी',
    maxPoints: 8,
    earnedPoints: nadiPts,
    boyValue: n1,
    girlValue: n2,
    explanation: 'Traditional vitality and constitutional balance comparison.',
    doshaNote: !nadiDifferent
      ? 'Same Nadi detected — classical texts evaluate cancellation via differing sign/Nakshatra/Pada and D9.'
      : undefined,
  });

  const totalEarned = Number(kootas.reduce((sum, k) => sum + k.earnedPoints, 0).toFixed(1));
  const totalMax = 36;

  let verdict = 'Balanced — Review Individual Factors';
  if (totalEarned >= 28) verdict = 'Strong Traditional Harmony';
  else if (totalEarned >= 21) verdict = 'Favorable Traditional Alignment';
  else if (totalEarned >= 18) verdict = 'Moderate Alignment — Review Cancellations';
  else verdict = 'Requires Detailed Chart & D9 Review';

  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const p1M = manglikHouses.includes(mars1.houseNumber);
  const p2M = manglikHouses.includes(mars2.houseNumber);
  const note =
    p1M && p2M
      ? 'Both charts place Mars in a traditional Manglik house — classically considered mutually balanced.'
      : !p1M && !p2M
        ? 'Neither chart shows Lagna Manglik Dosha.'
        : 'One chart shows Lagna Manglik placement; review Jupiter aspects, Mars dignity, and Navamsha (D9) context.';

  return {
    totalEarned,
    totalMax,
    verdict,
    kootas,
    manglik: {
      profile1Manglik: p1M,
      profile2Manglik: p2M,
      note,
    },
  };
}
