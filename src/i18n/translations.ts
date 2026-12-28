import type { SupportedLanguage } from '../astro/types';

export interface Translations {
  brand: string;
  navObservatory: string;
  navCharts: string;
  navDashas: string;
  navPanchang: string;
  navMatching: string;
  newChart: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  exploreCharts: string;
  planetaryPositions: string;
  divisionalCharts: string;
  strengthsYogas: string;
  settings: string;
  documentation: string;
  savedProfiles: string;
  currentDasha: string;
  ayanamsa: string;
  ascendant: string;
  moonSign: string;
  sunSign: string;
  traditionalDisclaimer: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, Translations> = {
  en: {
    brand: 'Jyotish Kendra',
    navObservatory: 'Home',
    navCharts: 'My Chart',
    navDashas: 'Chapters',
    navPanchang: 'Today',
    navMatching: 'Match',
    newChart: 'Add Person',
    heroEyebrow: 'Calm, clear Vedic astrology · Free & private in your browser',
    heroTitle: 'Your personal sky, made warm and easy to read',
    heroSubtitle:
      'Explore your birth chart, current life chapter, daily sky timing, and compatibility with real astronomical math — explained simply, with zero clutter.',
    exploreCharts: 'Open My Chart',
    planetaryPositions: 'Planets at Birth',
    divisionalCharts: 'Divisional Charts',
    strengthsYogas: 'Insights & Yogas',
    settings: 'Preferences',
    documentation: 'How it works',
    savedProfiles: 'Your People',
    currentDasha: 'Current Chapter',
    ayanamsa: 'Ayanamsa',
    ascendant: 'Rising Sign',
    moonSign: 'Moon Sign',
    sunSign: 'Sun Sign',
    traditionalDisclaimer:
      'Planetary degrees are calculated from real astronomical ephemerides. Traditional Vedic readings are offered for reflection and cultural study, not guaranteed outcomes.',
  },
  hi: {
    brand: 'ज्योतिष केंद्र',
    navObservatory: 'वेधशाला',
    navCharts: 'कुंडली',
    navDashas: 'दशा',
    navPanchang: 'पंचांग',
    navMatching: 'मिलान',
    newChart: 'नई कुंडली',
    heroEyebrow: 'ओपन-सोर्स पंचांग गणना · निःशुल्क खगोलीय इंजन',
    heroTitle: 'सटीक वैदिक ज्योतिष वेधशाला',
    heroSubtitle:
      'वास्तविक खगोलीय ग्रह गणना, इंटरैक्टिव 3D नवग्रह मंडल, 16 षोडशवर्ग कुंडलियाँ, विंशोत्तरी और चर दशा, तथा सटीक जन्म-स्थान मानचित्रण।',
    exploreCharts: 'कुंडली देखें',
    planetaryPositions: 'ग्रह स्थिति',
    divisionalCharts: 'वर्ग कुंडलियाँ',
    strengthsYogas: 'षड्बल और योग',
    settings: 'गणना सेटिंग्स',
    documentation: 'ओपन-सोर्स एवं लाइसेंस',
    savedProfiles: 'सहेजी गई कुंडलियाँ',
    currentDasha: 'वर्तमान दशा',
    ayanamsa: 'अयनांश',
    ascendant: 'लग्न',
    moonSign: 'चंद्र राशि',
    sunSign: 'सूर्य राशि',
    traditionalDisclaimer:
      'ग्रहों के देशांतर गणितीय पंचांग से निकाले गए हैं। फलादेश पारंपरिक ज्योतिष सिद्धांतों पर आधारित हैं, न कि वैज्ञानिक रूप से सुनिश्चित भविष्यवाणियों पर।',
  },
  gu: {
    brand: 'જ્યોતિષ કેન્દ્ર',
    navObservatory: 'વેધશાળા',
    navCharts: 'કુંડળી',
    navDashas: 'દશા',
    navPanchang: 'પંચાંગ',
    navMatching: 'મેળવણી',
    newChart: 'નવી કુંડળી',
    heroEyebrow: 'ઓપન-સોર્સ ખગોળીય ગણતરી · નિઃશુલ્ક એન્જિન',
    heroTitle: 'સચોટ વૈદિક જ્યોતિષ વેધશાળા',
    heroSubtitle:
      'વાસ્તવિક ખગોળીય ગ્રહ ગણતરી, ઇન્ટરેક્ટિવ 3D નવગ્રહ મંડળ, 16 ષોડશવર્ગ કુંડળીઓ, વિંશોત્તરી અને ચર દશા, અને સચોટ જન્મ-સ્થળ નકશો.',
    exploreCharts: 'કુંડળી જુઓ',
    planetaryPositions: 'ગ્રહ સ્થિતિ',
    divisionalCharts: 'વર્ગ કુંડળીઓ',
    strengthsYogas: 'ષડ્બળ અને યોગ',
    settings: 'ગણતરી સેટિંગ્સ',
    documentation: 'ઓપન-સોર્સ અને લાયસન્સ',
    savedProfiles: 'સાચવેલી કુંડળીઓ',
    currentDasha: 'વર્તમાન દશા',
    ayanamsa: 'અયનાંશ',
    ascendant: 'લગ્ન',
    moonSign: 'ચંદ્ર રાશિ',
    sunSign: 'સૂર્ય રાશિ',
    traditionalDisclaimer:
      'ગ્રહોના અંશ ગણિતીય પંચાંગમાંથી ગણેલા છે. ફળાદેશ પરંપરાગત જ્યોતિષ સિદ્ધાંતો દર્શાવે છે, નિશ્ચિત વૈજ્ઞાનિક આગાહીઓ નથી.',
  },
};
