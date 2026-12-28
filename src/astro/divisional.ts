import { DIVISIONAL_METADATA, RASHIS } from './constants';
import { norm360 } from './timeAndAyanamsa';
import type { DivisionalChart, DivisionalCode, DivisionalPlacement, PlanetPosition } from './types';

/**
 * Compute Parashara divisional sign index (0..11) from a sidereal longitude [0, 360).
 * Every formula follows Brihat Parashara Hora Shastra (BPHS), Ch. 6 (Shodashavarga).
 */
export function computeDivisionalSign(siderealLon: number, code: DivisionalCode): number {
  const lon = norm360(siderealLon);
  const sign = Math.floor(lon / 30); // 0..11 (Aries=0)
  const deg = lon % 30; // 0..30
  const isOdd = sign % 2 === 0; // Aries(0), Gemini(2), ... are odd signs (1,3,5...)
  const mod = sign % 3; // 0=Movable(Chara), 1=Fixed(Sthira), 2=Dual(Dwiswabhava)

  switch (code) {
    case 'D1':
      return sign;

    case 'D2': {
      // Parashara Hora: Odd sign 0-15 Sun(Leo=4), 15-30 Moon(Cancer=3)
      // Even sign 0-15 Moon(Cancer=3), 15-30 Sun(Leo=4)
      const firstHalf = deg < 15;
      if (isOdd) return firstHalf ? 4 : 3;
      return firstHalf ? 3 : 4;
    }

    case 'D3': {
      // Drekkana: 1st 10° same sign, 2nd 10° 5th from it, 3rd 10° 9th from it
      const part = Math.floor(deg / 10);
      return (sign + part * 4) % 12;
    }

    case 'D4': {
      // Chaturthamsha: 7°30' divisions -> 1st, 4th, 7th, 10th from sign
      const part = Math.floor(deg / 7.5);
      return (sign + part * 3) % 12;
    }

    case 'D7': {
      // Saptamsha: Odd starts from same sign; Even starts from 7th sign
      const part = Math.floor(deg / (30 / 7));
      const start = isOdd ? sign : (sign + 6) % 12;
      return (start + part) % 12;
    }

    case 'D9': {
      // Navamsha: Fire(0,4,8)->Aries(0), Earth(1,5,9)->Capricorn(9),
      // Air(2,6,10)->Libra(6), Water(3,7,11)->Cancer(3)
      const part = Math.floor(deg / (30 / 9));
      const element = sign % 4; // 0=Fire,1=Earth,2=Air,3=Water
      const startMap = [0, 9, 6, 3];
      return (startMap[element] + part) % 12;
    }

    case 'D10': {
      // Dashamsha: Odd starts from same sign; Even starts from 9th sign
      const part = Math.floor(deg / 3);
      const start = isOdd ? sign : (sign + 8) % 12;
      return (start + part) % 12;
    }

    case 'D12': {
      // Dwadashamsha: 2°30' divisions starting from the same sign
      const part = Math.floor(deg / 2.5);
      return (sign + part) % 12;
    }

    case 'D16': {
      // Shodashamsha: Movable->Aries(0), Fixed->Leo(4), Dual->Sagittarius(8)
      const part = Math.floor(deg / (30 / 16));
      const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
      return (start + part) % 12;
    }

    case 'D20': {
      // Vimshamsha: Movable->Aries(0), Fixed->Sagittarius(8), Dual->Leo(4)
      const part = Math.floor(deg / 1.5);
      const start = mod === 0 ? 0 : mod === 1 ? 8 : 4;
      return (start + part) % 12;
    }

    case 'D24': {
      // Chaturvimshamsha (Siddhamsha): Odd->Leo(4), Even->Cancer(3)
      const part = Math.floor(deg / 1.25);
      const start = isOdd ? 4 : 3;
      return (start + part) % 12;
    }

    case 'D27': {
      // Saptavimshamsha (Bhamsha): Fire->Aries(0), Earth->Cancer(3), Air->Libra(6), Water->Capricorn(9)
      const part = Math.floor(deg / (30 / 27));
      const element = sign % 4;
      const startMap = [0, 3, 6, 9];
      return (startMap[element] + part) % 12;
    }

    case 'D30': {
      // Trimshamsha (Parashara unequal degree divisions)
      if (isOdd) {
        if (deg < 5) return 0; // Aries (Mars)
        if (deg < 10) return 10; // Aquarius (Saturn)
        if (deg < 18) return 8; // Sagittarius (Jupiter)
        if (deg < 25) return 2; // Gemini (Mercury)
        return 6; // Libra (Venus)
      } else {
        if (deg < 5) return 1; // Taurus (Venus)
        if (deg < 12) return 5; // Virgo (Mercury)
        if (deg < 20) return 11; // Pisces (Jupiter)
        if (deg < 25) return 9; // Capricorn (Saturn)
        return 7; // Scorpio (Mars)
      }
    }

    case 'D40': {
      // Khavedamsha: Odd->Aries(0), Even->Libra(6)
      const part = Math.floor(deg / 0.75);
      const start = isOdd ? 0 : 6;
      return (start + part) % 12;
    }

    case 'D45': {
      // Akshavedamsha: Movable->Aries(0), Fixed->Leo(4), Dual->Sagittarius(8)
      const part = Math.floor(deg / (30 / 45));
      const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
      return (start + part) % 12;
    }

    case 'D60': {
      // Shashtiamsha: 0.5° divisions starting from the same sign
      const part = Math.floor(deg / 0.5);
      return (sign + part) % 12;
    }

    default:
      return sign;
  }
}

export function computeAllDivisionalCharts(
  ascSidereal: number,
  planets: PlanetPosition[]
): Record<DivisionalCode, DivisionalChart> {
  const result = {} as Record<DivisionalCode, DivisionalChart>;

  for (const meta of DIVISIONAL_METADATA) {
    const ascSign = computeDivisionalSign(ascSidereal, meta.code);
    const placements: DivisionalPlacement[] = [
      {
        id: 'Ascendant',
        signIndex: ascSign,
        signName: RASHIS[ascSign].name,
        houseNumber: 1,
        degreeInSign: norm360(ascSidereal) % 30,
        isRetrograde: false,
      },
      ...planets.map((p) => {
        const sIdx = computeDivisionalSign(p.siderealLongitude, meta.code);
        return {
          id: p.id,
          signIndex: sIdx,
          signName: RASHIS[sIdx].name,
          houseNumber: ((sIdx - ascSign + 12) % 12) + 1,
          degreeInSign: p.degreeInSign,
          isRetrograde: p.isRetrograde,
        };
      }),
    ];

    result[meta.code] = {
      code: meta.code,
      name: meta.name,
      sanskrit: meta.sanskrit,
      purpose: meta.purpose,
      sensitivity: meta.sensitivity,
      ascendantSignIndex: ascSign,
      placements,
    };
  }

  return result;
}
