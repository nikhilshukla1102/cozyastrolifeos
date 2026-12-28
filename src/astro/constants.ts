import type { ClassicalPlanetId, DivisionalCode, PlanetId } from './types';

export const RASHIS: Array<{
  index: number;
  name: string;
  sanskrit: string;
  hindi: string;
  gujarati: string;
  short: string;
  symbol: string;
  lord: ClassicalPlanetId;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality: 'Movable' | 'Fixed' | 'Dual';
}> = [
  { index: 0, name: 'Aries', sanskrit: 'Mesha', hindi: 'मेष', gujarati: 'મેષ', short: 'Ar', symbol: '♈', lord: 'Mars', element: 'Fire', modality: 'Movable' },
  { index: 1, name: 'Taurus', sanskrit: 'Vrishabha', hindi: 'वृषभ', gujarati: 'વૃષભ', short: 'Ta', symbol: '♉', lord: 'Venus', element: 'Earth', modality: 'Fixed' },
  { index: 2, name: 'Gemini', sanskrit: 'Mithuna', hindi: 'मिथुन', gujarati: 'મિથુન', short: 'Ge', symbol: '♊', lord: 'Mercury', element: 'Air', modality: 'Dual' },
  { index: 3, name: 'Cancer', sanskrit: 'Karka', hindi: 'कर्क', gujarati: 'કર્ક', short: 'Cn', symbol: '♋', lord: 'Moon', element: 'Water', modality: 'Movable' },
  { index: 4, name: 'Leo', sanskrit: 'Simha', hindi: 'सिंह', gujarati: 'સિંહ', short: 'Le', symbol: '♌', lord: 'Sun', element: 'Fire', modality: 'Fixed' },
  { index: 5, name: 'Virgo', sanskrit: 'Kanya', hindi: 'कन्या', gujarati: 'કન્યા', short: 'Vi', symbol: '♍', lord: 'Mercury', element: 'Earth', modality: 'Dual' },
  { index: 6, name: 'Libra', sanskrit: 'Tula', hindi: 'तुला', gujarati: 'તુલા', short: 'Li', symbol: '♎', lord: 'Venus', element: 'Air', modality: 'Movable' },
  { index: 7, name: 'Scorpio', sanskrit: 'Vrishchika', hindi: 'वृश्चिक', gujarati: 'વૃશ્ચિક', short: 'Sc', symbol: '♏', lord: 'Mars', element: 'Water', modality: 'Fixed' },
  { index: 8, name: 'Sagittarius', sanskrit: 'Dhanu', hindi: 'धनु', gujarati: 'ધન', short: 'Sg', symbol: '♐', lord: 'Jupiter', element: 'Fire', modality: 'Dual' },
  { index: 9, name: 'Capricorn', sanskrit: 'Makara', hindi: 'मकर', gujarati: 'મકર', short: 'Cp', symbol: '♑', lord: 'Saturn', element: 'Earth', modality: 'Movable' },
  { index: 10, name: 'Aquarius', sanskrit: 'Kumbha', hindi: 'कुम्भ', gujarati: 'કુંભ', short: 'Aq', symbol: '♒', lord: 'Saturn', element: 'Air', modality: 'Fixed' },
  { index: 11, name: 'Pisces', sanskrit: 'Meena', hindi: 'मीन', gujarati: 'મીન', short: 'Pi', symbol: '♓', lord: 'Jupiter', element: 'Water', modality: 'Dual' },
];

export const PLANET_META: Record<
  PlanetId,
  {
    name: string;
    sanskrit: string;
    short: string;
    hindi: string;
    gujarati: string;
    symbol: string;
    color: string;
    imagePath?: string;
    summary: string;
  }
> = {
  Sun: {
    name: 'Sun',
    sanskrit: 'Surya',
    short: 'Su',
    hindi: 'सूर्य',
    gujarati: 'સૂર્ય',
    symbol: '☉',
    color: '#E5A94C',
    imagePath: '/src/assets/images/planet_sun_surya_1798484962743.jpg',
    summary: 'Solar vitality, selfhood, authority, dharma, and constitutional strength.',
  },
  Moon: {
    name: 'Moon',
    sanskrit: 'Chandra',
    short: 'Mo',
    hindi: 'चन्द्र',
    gujarati: 'ચંદ્ર',
    symbol: '☽',
    color: '#CBD5E1',
    imagePath: '/src/assets/images/planet_moon_chandra_1798484962741.jpg',
    summary: 'Mind, emotional rhythm, nourishment, memory, and anchor of Vimshottari Dasha.',
  },
  Mars: {
    name: 'Mars',
    sanskrit: 'Mangala',
    short: 'Ma',
    hindi: 'मंगल',
    gujarati: 'મંગળ',
    symbol: '♂',
    color: '#D96B4A',
    imagePath: '/src/assets/images/planet_mars_mangala_1798484964354.jpg',
    summary: 'Drive, courage, technical precision, land, stamina, and decisive action.',
  },
  Mercury: {
    name: 'Mercury',
    sanskrit: 'Budha',
    short: 'Me',
    hindi: 'बुध',
    gujarati: 'બુધ',
    symbol: '☿',
    color: '#73B99D',
    summary: 'Intellect, speech, commerce, calculation, adaptability, and discernment.',
  },
  Jupiter: {
    name: 'Jupiter',
    sanskrit: 'Guru',
    short: 'Ju',
    hindi: 'बृहस्पति',
    gujarati: 'ગુરુ',
    symbol: '♃',
    color: '#E6BE73',
    imagePath: '/src/assets/images/planet_jupiter_guru_1798484964559.jpg',
    summary: 'Wisdom, ethics, expansion, teaching, fortune, and higher counsel.',
  },
  Venus: {
    name: 'Venus',
    sanskrit: 'Shukra',
    short: 'Ve',
    hindi: 'शुक्र',
    gujarati: 'શુક્ર',
    symbol: '♀',
    color: '#D9A7C7',
    summary: 'Harmony, aesthetics, partnership, refinement, diplomacy, and creativity.',
  },
  Saturn: {
    name: 'Saturn',
    sanskrit: 'Shani',
    short: 'Sa',
    hindi: 'शनि',
    gujarati: 'શનિ',
    symbol: '♄',
    color: '#94A3B8',
    imagePath: '/src/assets/images/planet_saturn_shani_1798484964366.jpg',
    summary: 'Discipline, endurance, time, structure, karma, and long-term mastery.',
  },
  Rahu: {
    name: 'Rahu',
    sanskrit: 'Rahu',
    short: 'Ra',
    hindi: 'राहु',
    gujarati: 'રાહુ',
    symbol: '☊',
    color: '#818CF8',
    summary: 'Ascending lunar node — ambition, innovation, unconventional paths, and eclipse axis.',
  },
  Ketu: {
    name: 'Ketu',
    sanskrit: 'Ketu',
    short: 'Ke',
    hindi: 'केतु',
    gujarati: 'કેતુ',
    symbol: '☋',
    color: '#A78B71',
    summary: 'Descending lunar node — insight, detachment, research, and contemplative depth.',
  },
  Uranus: {
    name: 'Uranus',
    sanskrit: 'Aruna',
    short: 'Ur',
    hindi: 'अरुण',
    gujarati: 'અરુણ',
    symbol: '♅',
    color: '#67E8F9',
    summary: 'Outer planet — tracked astronomically for modern ephemeris reference.',
  },
  Neptune: {
    name: 'Neptune',
    sanskrit: 'Varuna',
    short: 'Ne',
    hindi: 'वरुण',
    gujarati: 'વરુણ',
    symbol: '♆',
    color: '#60A5FA',
    summary: 'Outer planet — tracked astronomically for modern ephemeris reference.',
  },
  Pluto: {
    name: 'Pluto',
    sanskrit: 'Yama',
    short: 'Pl',
    hindi: 'यम',
    gujarati: 'યમ',
    symbol: '♇',
    color: '#9CA3AF',
    summary: 'Outer body — tracked astronomically for modern ephemeris reference.',
  },
};

export const VIMSHOTTARI_ORDER: ClassicalPlanetId[] = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
];

export const VIMSHOTTARI_YEARS: Record<ClassicalPlanetId, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

export const YOGINI_ORDER: Array<{ name: string; lord: ClassicalPlanetId; years: number }> = [
  { name: 'Mangala', lord: 'Moon', years: 1 },
  { name: 'Pingala', lord: 'Sun', years: 2 },
  { name: 'Dhanya', lord: 'Jupiter', years: 3 },
  { name: 'Bhramari', lord: 'Mars', years: 4 },
  { name: 'Bhadrika', lord: 'Mercury', years: 5 },
  { name: 'Ulka', lord: 'Saturn', years: 6 },
  { name: 'Siddha', lord: 'Venus', years: 7 },
  { name: 'Sankata', lord: 'Rahu', years: 8 },
];

export const NAKSHATRAS: Array<{
  name: string;
  sanskrit: string;
  lord: ClassicalPlanetId;
  deity: string;
  symbol: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  yoni: string;
  nadi: 'Adi' | 'Madhya' | 'Antya';
}> = [
  { name: 'Ashwini', sanskrit: 'अश्विनी', lord: 'Ketu', deity: 'Ashwini Kumaras', symbol: 'Horse head', gana: 'Deva', yoni: 'Horse', nadi: 'Adi' },
  { name: 'Bharani', sanskrit: 'भरणी', lord: 'Venus', deity: 'Yama', symbol: 'Yoni', gana: 'Manushya', yoni: 'Elephant', nadi: 'Madhya' },
  { name: 'Krittika', sanskrit: 'कृत्तिका', lord: 'Sun', deity: 'Agni', symbol: 'Flame / Razor', gana: 'Rakshasa', yoni: 'Sheep', nadi: 'Antya' },
  { name: 'Rohini', sanskrit: 'रोहिणी', lord: 'Moon', deity: 'Brahma', symbol: 'Chariot', gana: 'Manushya', yoni: 'Serpent', nadi: 'Antya' },
  { name: 'Mrigashira', sanskrit: 'मृगशिरा', lord: 'Mars', deity: 'Soma', symbol: 'Deer head', gana: 'Deva', yoni: 'Serpent', nadi: 'Madhya' },
  { name: 'Ardra', sanskrit: 'आर्द्रा', lord: 'Rahu', deity: 'Rudra', symbol: 'Teardrop', gana: 'Manushya', yoni: 'Dog', nadi: 'Adi' },
  { name: 'Punarvasu', sanskrit: 'पुनर्वसु', lord: 'Jupiter', deity: 'Aditi', symbol: 'Quiver of arrows', gana: 'Deva', yoni: 'Cat', nadi: 'Adi' },
  { name: 'Pushya', sanskrit: 'पुष्य', lord: 'Saturn', deity: 'Brihaspati', symbol: 'Lotus / Udder', gana: 'Deva', yoni: 'Sheep', nadi: 'Madhya' },
  { name: 'Ashlesha', sanskrit: 'आश्लेषा', lord: 'Mercury', deity: 'Nagas', symbol: 'Coiled serpent', gana: 'Rakshasa', yoni: 'Cat', nadi: 'Antya' },
  { name: 'Magha', sanskrit: 'मघा', lord: 'Ketu', deity: 'Pitris', symbol: 'Royal throne', gana: 'Rakshasa', yoni: 'Rat', nadi: 'Antya' },
  { name: 'Purva Phalguni', sanskrit: 'पूर्व फाल्गुनी', lord: 'Venus', deity: 'Bhaga', symbol: 'Hammock', gana: 'Manushya', yoni: 'Rat', nadi: 'Madhya' },
  { name: 'Uttara Phalguni', sanskrit: 'उत्तर फाल्गुनी', lord: 'Sun', deity: 'Aryaman', symbol: 'Bedstead', gana: 'Manushya', yoni: 'Cow', nadi: 'Adi' },
  { name: 'Hasta', sanskrit: 'हस्त', lord: 'Moon', deity: 'Savitar', symbol: 'Open hand', gana: 'Deva', yoni: 'Buffalo', nadi: 'Adi' },
  { name: 'Chitra', sanskrit: 'चित्रा', lord: 'Mars', deity: 'Tvashtar', symbol: 'Bright jewel', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Madhya' },
  { name: 'Swati', sanskrit: 'स्वाति', lord: 'Rahu', deity: 'Vayu', symbol: 'Coral / Shoot', gana: 'Deva', yoni: 'Buffalo', nadi: 'Antya' },
  { name: 'Vishakha', sanskrit: 'विशाखा', lord: 'Jupiter', deity: 'Indra-Agni', symbol: 'Triumphal arch', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Antya' },
  { name: 'Anuradha', sanskrit: 'अनुराधा', lord: 'Saturn', deity: 'Mitra', symbol: 'Lotus staff', gana: 'Deva', yoni: 'Deer', nadi: 'Madhya' },
  { name: 'Jyeshtha', sanskrit: 'ज्येष्ठा', lord: 'Mercury', deity: 'Indra', symbol: 'Circular amulet', gana: 'Rakshasa', yoni: 'Deer', nadi: 'Adi' },
  { name: 'Mula', sanskrit: 'मूल', lord: 'Ketu', deity: 'Nirriti', symbol: 'Tied roots', gana: 'Rakshasa', yoni: 'Dog', nadi: 'Adi' },
  { name: 'Purva Ashadha', sanskrit: 'पूर्वाषाढ़ा', lord: 'Venus', deity: 'Apas', symbol: 'Elephant tusk', gana: 'Manushya', yoni: 'Monkey', nadi: 'Madhya' },
  { name: 'Uttara Ashadha', sanskrit: 'उत्तराषाढ़ा', lord: 'Sun', deity: 'Vishvadevas', symbol: 'Small bed', gana: 'Manushya', yoni: 'Mongoose', nadi: 'Antya' },
  { name: 'Shravana', sanskrit: 'श्रवण', lord: 'Moon', deity: 'Vishnu', symbol: 'Three footprints', gana: 'Deva', yoni: 'Monkey', nadi: 'Antya' },
  { name: 'Dhanishta', sanskrit: 'धनिष्ठा', lord: 'Mars', deity: 'Vasus', symbol: 'Drum', gana: 'Rakshasa', yoni: 'Lion', nadi: 'Madhya' },
  { name: 'Shatabhisha', sanskrit: 'शतभिषा', lord: 'Rahu', deity: 'Varuna', symbol: 'Empty circle', gana: 'Rakshasa', yoni: 'Horse', nadi: 'Adi' },
  { name: 'Purva Bhadrapada', sanskrit: 'पूर्व भाद्रपद', lord: 'Jupiter', deity: 'Aja Ekapada', symbol: 'Two-faced man', gana: 'Manushya', yoni: 'Lion', nadi: 'Adi' },
  { name: 'Uttara Bhadrapada', sanskrit: 'उत्तर भाद्रपद', lord: 'Saturn', deity: 'Ahir Budhnya', symbol: 'Twins / Serpent', gana: 'Manushya', yoni: 'Cow', nadi: 'Madhya' },
  { name: 'Revati', sanskrit: 'रेवती', lord: 'Mercury', deity: 'Pushan', symbol: 'Fish pair', gana: 'Deva', yoni: 'Elephant', nadi: 'Antya' },
];

export const DIVISIONAL_METADATA: Array<{
  code: DivisionalCode;
  name: string;
  sanskrit: string;
  purpose: string;
  sensitivity: 'Low' | 'Moderate' | 'High' | 'Very High';
}> = [
  { code: 'D1', name: 'Rashi', sanskrit: 'राशि चक्र', purpose: 'Core natal chart, body, temperament, and life domains', sensitivity: 'Low' },
  { code: 'D9', name: 'Navamsha', sanskrit: 'नवांश', purpose: 'Dharma, marriage, partnership, and inner planetary strength', sensitivity: 'Moderate' },
  { code: 'D10', name: 'Dashamsha', sanskrit: 'दशांश', purpose: 'Career, vocation, leadership, and public contribution', sensitivity: 'Moderate' },
  { code: 'D2', name: 'Hora', sanskrit: 'होरा', purpose: 'Wealth orientation and solar/lunar vitality balance', sensitivity: 'Low' },
  { code: 'D3', name: 'Drekkana', sanskrit: 'द्रेष्काण', purpose: 'Siblings, initiative, courage, and co-born', sensitivity: 'Low' },
  { code: 'D4', name: 'Chaturthamsha', sanskrit: 'चतुर्थांश', purpose: 'Home, property, contentment, and fortune foundations', sensitivity: 'Moderate' },
  { code: 'D7', name: 'Saptamsha', sanskrit: 'सप्तांश', purpose: 'Children, creative lineage, and generative legacy', sensitivity: 'Moderate' },
  { code: 'D12', name: 'Dwadashamsha', sanskrit: 'द्वादशांश', purpose: 'Parents, ancestry, and inherited tendencies', sensitivity: 'High' },
  { code: 'D16', name: 'Shodashamsha', sanskrit: 'षोडशांश', purpose: 'Vehicles, comforts, and inner equanimity', sensitivity: 'High' },
  { code: 'D20', name: 'Vimshamsha', sanskrit: 'विंशांश', purpose: 'Spiritual practice, devotion, and contemplative focus', sensitivity: 'High' },
  { code: 'D24', name: 'Chaturvimshamsha', sanskrit: 'चतुर्विंशांश', purpose: 'Higher learning, scholarship, and intellectual mastery', sensitivity: 'High' },
  { code: 'D27', name: 'Saptavimshamsha', sanskrit: 'सप्तविंशांश', purpose: 'Stamina, resilience, and subtle vitality', sensitivity: 'High' },
  { code: 'D30', name: 'Trimshamsha', sanskrit: 'त्रिंशांश', purpose: 'Vulnerabilities, challenges, and corrective resilience', sensitivity: 'Very High' },
  { code: 'D40', name: 'Khavedamsha', sanskrit: 'खवेदांश', purpose: 'Subtle maternal lineage and auspicious traits', sensitivity: 'Very High' },
  { code: 'D45', name: 'Akshavedamsha', sanskrit: 'अक्षवेदांश', purpose: 'Character integrity and paternal lineage factors', sensitivity: 'Very High' },
  { code: 'D60', name: 'Shashtiamsha', sanskrit: 'षष्ट्यंश', purpose: 'Fine karmic nuances — highly sensitive to birth time', sensitivity: 'Very High' },
];

export const EXALTATION_SIGN: Record<ClassicalPlanetId, { sign: number; deepDeg: number }> = {
  Sun: { sign: 0, deepDeg: 10 },
  Moon: { sign: 1, deepDeg: 3 },
  Mars: { sign: 9, deepDeg: 28 },
  Mercury: { sign: 5, deepDeg: 15 },
  Jupiter: { sign: 3, deepDeg: 5 },
  Venus: { sign: 11, deepDeg: 27 },
  Saturn: { sign: 6, deepDeg: 20 },
  Rahu: { sign: 1, deepDeg: 20 },
  Ketu: { sign: 7, deepDeg: 20 },
};

export const OWN_SIGNS: Record<ClassicalPlanetId, number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
  Rahu: [10],
  Ketu: [7],
};

export const MOOLATRIKONA: Partial<Record<ClassicalPlanetId, { sign: number; start: number; end: number }>> = {
  Sun: { sign: 4, start: 0, end: 20 },
  Moon: { sign: 1, start: 4, end: 30 },
  Mars: { sign: 0, start: 0, end: 12 },
  Mercury: { sign: 5, start: 16, end: 20 },
  Jupiter: { sign: 8, start: 0, end: 10 },
  Venus: { sign: 6, start: 0, end: 15 },
  Saturn: { sign: 10, start: 0, end: 20 },
};

export const NATURAL_FRIENDS: Record<ClassicalPlanetId, { friends: ClassicalPlanetId[]; enemies: ClassicalPlanetId[] }> = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], enemies: ['Sun', 'Moon', 'Mars'] },
  Rahu: { friends: ['Mercury', 'Venus', 'Saturn'], enemies: ['Sun', 'Moon', 'Mars'] },
  Ketu: { friends: ['Mars', 'Jupiter'], enemies: ['Sun', 'Moon', 'Venus'] },
};

export const COMBUSTION_ORBS: Partial<Record<ClassicalPlanetId, { direct: number; retro: number }>> = {
  Moon: { direct: 12, retro: 12 },
  Mars: { direct: 17, retro: 17 },
  Mercury: { direct: 14, retro: 12 },
  Jupiter: { direct: 11, retro: 11 },
  Venus: { direct: 10, retro: 8 },
  Saturn: { direct: 15, retro: 15 },
};

export const DEFAULT_CITIES: Array<{
  name: string;
  latitude: number;
  longitude: number;
  utcOffsetMinutes: number;
  timezoneId: string;
  timezoneLabel: string;
}> = [
  { name: 'Varanasi, Uttar Pradesh, India', latitude: 25.3176, longitude: 82.9739, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'Mumbai, Maharashtra, India', latitude: 19.076, longitude: 72.8777, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'Ahmedabad, Gujarat, India', latitude: 23.0225, longitude: 72.5714, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'Bengaluru, Karnataka, India', latitude: 12.9716, longitude: 77.5946, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'Ujjain, Madhya Pradesh, India', latitude: 23.1765, longitude: 75.7885, utcOffsetMinutes: 330, timezoneId: 'Asia/Kolkata', timezoneLabel: 'IST (UTC+05:30)' },
  { name: 'London, United Kingdom', latitude: 51.5072, longitude: -0.1276, utcOffsetMinutes: 0, timezoneId: 'Europe/London', timezoneLabel: 'GMT (UTC+00:00)' },
  { name: 'New York, United States', latitude: 40.7128, longitude: -74.006, utcOffsetMinutes: -300, timezoneId: 'America/New_York', timezoneLabel: 'EST (UTC-05:00)' },
  { name: 'San Francisco, United States', latitude: 37.7749, longitude: -122.4194, utcOffsetMinutes: -480, timezoneId: 'America/Los_Angeles', timezoneLabel: 'PST (UTC-08:00)' },
  { name: 'Tokyo, Japan', latitude: 35.6762, longitude: 139.6503, utcOffsetMinutes: 540, timezoneId: 'Asia/Tokyo', timezoneLabel: 'JST (UTC+09:00)' },
];
