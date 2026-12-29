export type PlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu'
  | 'Uranus'
  | 'Neptune'
  | 'Pluto';

export type ClassicalPlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type AyanamsaSystem = 'lahiri' | 'raman' | 'kp' | 'fagan_bradley';
export type NodeType = 'true' | 'mean';
export type HouseSystem = 'whole_sign' | 'equal' | 'sripati';
export type DashaYearConvention = 365.2425 | 365.25 | 360;
export type CharaTradition = 'kn_rao' | 'parashara';
export type ChartStyle = 'north' | 'south' | 'east' | 'western';
export type SupportedLanguage = 'en' | 'hi' | 'gu';

export type DivisionalCode =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60';

export type ProfileGender = 'female' | 'male' | 'non_binary' | 'prefer_not_to_say';

export interface BirthProfile {
  id: string;
  name: string;
  /** Optional gender specification */
  gender?: ProfileGender;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM or HH:MM:SS (24-hour local civil time at birthplace) */
  time: string;
  placeName: string;
  latitude: number;
  longitude: number;
  /** Explicit historical UTC offset in minutes (e.g. +330 for IST, -480 for PST, -420 for PDT) */
  utcOffsetMinutes: number;
  timezoneId: string;
  timezoneLabel?: string;
  unknownBirthTime?: boolean;
  uncertaintyMinutes?: number;
  planningPlace?: Pick<BirthProfile, 'latitude'|'longitude'|'timezoneId'|'utcOffsetMinutes'|'placeName'>;
  notes?: string;
  createdAt: string;
}

export interface CalculationSettings {
  ayanamsa: AyanamsaSystem;
  nodeType: NodeType;
  houseSystem: HouseSystem;
  yearLength: DashaYearConvention;
  charaTradition: CharaTradition;
  useEightKarakas: boolean;
}

export interface NakshatraInfo {
  index: number; // 0..26
  name: string;
  sanskrit: string;
  pada: number; // 1..4
  lord: ClassicalPlanetId;
  deity: string;
  symbol: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  yoni: string;
  nadi: 'Adi' | 'Madhya' | 'Antya';
  degreeInNakshatra: number;
  fractionElapsed: number; // 0..1
}

export interface KpLords {
  starLord: ClassicalPlanetId;
  subLord: ClassicalPlanetId;
  subSubLord: ClassicalPlanetId;
}

export interface PlanetPosition {
  id: PlanetId;
  name: string;
  sanskrit: string;
  tropicalLongitude: number; // 0..360
  siderealLongitude: number; // 0..360
  latitude: number;
  speedDegPerDay: number;
  isRetrograde: boolean;
  isStationary: boolean;
  isCombust: boolean;
  signIndex: number; // 0..11 (Aries=0)
  signName: string;
  signSanskrit: string;
  degreeInSign: number; // 0..30
  houseNumber: number; // 1..12
  dignity:
    | 'Exalted'
    | 'Moolatrikona'
    | 'Own Sign'
    | 'Friendly'
    | 'Neutral'
    | 'Enemy'
    | 'Debilitated'
    | 'Node'
    | 'Outer';
  nakshatra: NakshatraInfo;
  kp: KpLords;
  distanceAU: number;
}

export interface HouseCusp {
  house: number; // 1..12
  signIndex: number;
  signName: string;
  degreeInSign: number;
  siderealLongitude: number;
  midLongitude: number;
  lord: ClassicalPlanetId;
}

export interface DivisionalPlacement {
  id: PlanetId | 'Ascendant';
  signIndex: number;
  signName: string;
  houseNumber: number; // relative to divisional Ascendant
  degreeInSign: number;
  isRetrograde: boolean;
}

export interface DivisionalChart {
  code: DivisionalCode;
  name: string;
  sanskrit: string;
  purpose: string;
  sensitivity: 'Low' | 'Moderate' | 'High' | 'Very High';
  ascendantSignIndex: number;
  placements: DivisionalPlacement[];
}

export interface DashaNode {
  system: 'vimshottari' | 'yogini' | 'chara';
  level: 1 | 2 | 3; // 1=Maha, 2=Antar, 3=Pratyantar
  lord: string;
  signIndex?: number;
  startDate: string; // ISO string
  endDate: string; // ISO string
  durationYears: number;
  isCurrent: boolean;
  children?: DashaNode[];
}

export interface ShadbalaEntry {
  planet: ClassicalPlanetId;
  sthanaBala: number;
  digBala: number;
  kalaBala: number;
  cheshtaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalShashtiamshas: number;
  rupas: number;
  requiredRupas: number;
  strengthRatio: number;
  status: 'Strong' | 'Balanced' | 'Developing';
}

export interface AshtakavargaTable {
  bhinna: Record<ClassicalPlanetId, number[]>; // 12 signs each (0..8)
  sarva: number[]; // 12 signs sum (typically total 337)
  totalBindus: number;
}

export interface YogaRuleResult {
  id: string;
  name: string;
  category: 'Raja' | 'Dhana' | 'Mahapurusha' | 'Benefic' | 'Dosha' | 'Challenging';
  present: boolean;
  strength: 'High' | 'Moderate' | 'Mild' | 'Cancelled';
  source: string;
  involvedPlanets: string[];
  involvedHouses: number[];
  conditionsMet: string[];
  cancellations: string[];
  explanation: string;
}

export interface JaiminiData {
  charaKarakas: Array<{
    rank: string;
    code: string;
    planet: ClassicalPlanetId;
    degreeInSign: number;
    signName: string;
  }>;
  arudhaLagna: { signIndex: number; signName: string };
  upapadaLagna: { signIndex: number; signName: string };
  karakamsha: { signIndex: number; signName: string };
  rashiDrishti: Array<{ fromSign: string; aspectsSigns: string[] }>;
}

export interface InterpretationItem {
  id: string;
  domain: 'Personality' | 'Career' | 'Wealth' | 'Relationships' | 'Education' | 'Spirituality';
  title: string;
  summary: string;
  triggeredBy: string[];
  supportingFactors: string[];
  conflictingFactors: string[];
  traditionalRule: string;
}

export interface FullChartResult {
  reliability: { approximate: boolean; limited: boolean; stableSigns: PlanetId[]; stableDivisions: DivisionalCode[] };
  engineVersion: string;
  ephemerisSource: string;
  profile: BirthProfile;
  settings: CalculationSettings;
  utcIso: string;
  julianDay: number;
  gmstHours: number;
  lstHours: number;
  ayanamsaDegrees: number;
  ascendantSidereal: number;
  ascendantTropical: number;
  ascendantSignIndex: number;
  ascendantDegreeInSign: number;
  ascendantNakshatra: NakshatraInfo;
  ascendantKp: KpLords;
  midheavenSidereal: number;
  houses: HouseCusp[];
  planets: PlanetPosition[];
  divisionalCharts: Record<DivisionalCode, DivisionalChart>;
  vimshottariDashas: DashaNode[];
  yoginiDashas: DashaNode[];
  charaDashas: DashaNode[];
  shadbala: ShadbalaEntry[];
  ashtakavarga: AshtakavargaTable;
  yogas: YogaRuleResult[];
  jaimini: JaiminiData;
  interpretations: InterpretationItem[];
}

export interface PanchangResult {
  dateLabel: string;
  placeName: string;
  latitude: number;
  longitude: number;
  ayanamsaDegrees: number;
  vara: { index: number; name: string; sanskrit: string; lord: ClassicalPlanetId };
  tithi: {
    index: number; // 1..30
    name: string;
    paksha: 'Shukla Paksha' | 'Krishna Paksha';
    percentElapsed: number;
  };
  nakshatra: NakshatraInfo;
  yoga: { index: number; name: string; percentElapsed: number };
  karana: { index: number; name: string; isVishti: boolean };
  sunriseIso: string | null;
  sunsetIso: string | null;
  sunriseLocal: string;
  sunsetLocal: string;
  rahuKaal: string;
  yamaganda: string;
  gulikaKaal: string;
  abhijitMuhurat: string;
  choghadiyaDay: Array<{ name: string; quality: 'Auspicious' | 'Neutral' | 'Cautious'; timeRange: string }>;
  sunSidereal: number;
  moonSidereal: number;
}

export interface KootaScore {
  name: string;
  sanskrit: string;
  maxPoints: number;
  earnedPoints: number;
  boyValue: string;
  girlValue: string;
  explanation: string;
  doshaNote?: string;
}

export interface MatchingResult {
  totalEarned: number;
  totalMax: number;
  verdict: string;
  kootas: KootaScore[];
  manglik: {
    profile1Manglik: boolean;
    profile2Manglik: boolean;
    note: string;
  };
}
