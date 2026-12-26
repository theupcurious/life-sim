import type { SupportedCity } from './cityProfiles';

export const CITY_VISTA_FILES: Record<SupportedCity, string> = {
  Tokyo: '/scenes/city-tokyo.jpg',
  Seoul: '/scenes/career.jpg',
  Beijing: '/scenes/city-beijing.jpg',
  Shanghai: '/scenes/city-shanghai.jpg',
  London: '/scenes/creative.jpg',
  'New York': '/scenes/city-new-york.jpg',
  'San Francisco': '/scenes/city-san-francisco.jpg',
  Toronto: '/scenes/city-toronto.jpg',
  Singapore: '/scenes/city-singapore.jpg',
};

export type CityAmbientTheme =
  | 'sakura'
  | 'lanterns'
  | 'neon-mist'
  | 'dusk-embers'
  | 'coastal-fog'
  | 'frost-glint'
  | 'fireflies';

export interface CityVisualSignature {
  vistaSrc: string;
  ambientTheme: CityAmbientTheme;
  primaryGlow: string;
  secondaryGlow: string;
  particleColors: string[];
  bokehColors: string[];
}

export const CITY_VISUAL_SIGNATURES: Record<SupportedCity, CityVisualSignature> = {
  Tokyo: {
    vistaSrc: CITY_VISTA_FILES.Tokyo,
    ambientTheme: 'sakura',
    primaryGlow: 'rgba(251, 146, 60, 0.32)',
    secondaryGlow: 'rgba(34, 211, 238, 0.24)',
    particleColors: ['#fbcfe8', '#fda4af', '#fef08a', '#bae6fd'],
    bokehColors: ['rgba(251, 191, 36, 0.22)', 'rgba(244, 114, 182, 0.18)', 'rgba(34, 211, 238, 0.16)'],
  },
  Seoul: {
    vistaSrc: CITY_VISTA_FILES.Seoul,
    ambientTheme: 'neon-mist',
    primaryGlow: 'rgba(232, 121, 249, 0.3)',
    secondaryGlow: 'rgba(56, 189, 248, 0.26)',
    particleColors: ['#f0abfc', '#7dd3fc', '#fde68a', '#c4b5fd'],
    bokehColors: ['rgba(232, 121, 249, 0.22)', 'rgba(56, 189, 248, 0.2)', 'rgba(251, 191, 36, 0.15)'],
  },
  London: {
    vistaSrc: CITY_VISTA_FILES.London,
    ambientTheme: 'coastal-fog',
    primaryGlow: 'rgba(251, 191, 36, 0.3)',
    secondaryGlow: 'rgba(96, 165, 250, 0.24)',
    particleColors: ['#fef3c7', '#93c5fd', '#fcd34d', '#e2e8f0'],
    bokehColors: ['rgba(251, 191, 36, 0.24)', 'rgba(96, 165, 250, 0.18)', 'rgba(248, 250, 252, 0.14)'],
  },
  Beijing: {
    vistaSrc: CITY_VISTA_FILES.Beijing,
    ambientTheme: 'lanterns',
    primaryGlow: 'rgba(245, 158, 11, 0.34)',
    secondaryGlow: 'rgba(239, 68, 68, 0.22)',
    particleColors: ['#fde68a', '#fbbf24', '#fb923c', '#fca5a5'],
    bokehColors: ['rgba(251, 191, 36, 0.24)', 'rgba(239, 68, 68, 0.16)', 'rgba(253, 224, 71, 0.16)'],
  },
  Shanghai: {
    vistaSrc: CITY_VISTA_FILES.Shanghai,
    ambientTheme: 'neon-mist',
    primaryGlow: 'rgba(56, 189, 248, 0.32)',
    secondaryGlow: 'rgba(168, 85, 247, 0.26)',
    particleColors: ['#7dd3fc', '#c084fc', '#fde68a', '#38bdf8'],
    bokehColors: ['rgba(56, 189, 248, 0.22)', 'rgba(168, 85, 247, 0.2)', 'rgba(251, 191, 36, 0.14)'],
  },
  'New York': {
    vistaSrc: CITY_VISTA_FILES['New York'],
    ambientTheme: 'dusk-embers',
    primaryGlow: 'rgba(249, 115, 22, 0.34)',
    secondaryGlow: 'rgba(56, 189, 248, 0.2)',
    particleColors: ['#fde047', '#fb923c', '#fef3c7', '#7dd3fc'],
    bokehColors: ['rgba(251, 191, 36, 0.24)', 'rgba(249, 115, 22, 0.2)', 'rgba(125, 211, 252, 0.14)'],
  },
  'San Francisco': {
    vistaSrc: CITY_VISTA_FILES['San Francisco'],
    ambientTheme: 'coastal-fog',
    primaryGlow: 'rgba(251, 113, 133, 0.3)',
    secondaryGlow: 'rgba(251, 191, 36, 0.24)',
    particleColors: ['#fed7aa', '#fda4af', '#fef9c3', '#e0f2fe'],
    bokehColors: ['rgba(251, 146, 60, 0.22)', 'rgba(251, 113, 133, 0.18)', 'rgba(186, 230, 253, 0.16)'],
  },
  Toronto: {
    vistaSrc: CITY_VISTA_FILES.Toronto,
    ambientTheme: 'frost-glint',
    primaryGlow: 'rgba(56, 189, 248, 0.28)',
    secondaryGlow: 'rgba(251, 191, 36, 0.2)',
    particleColors: ['#e0f2fe', '#bae6fd', '#ffffff', '#fde68a'],
    bokehColors: ['rgba(125, 211, 252, 0.2)', 'rgba(251, 191, 36, 0.16)', 'rgba(165, 180, 252, 0.18)'],
  },
  Singapore: {
    vistaSrc: CITY_VISTA_FILES.Singapore,
    ambientTheme: 'fireflies',
    primaryGlow: 'rgba(45, 212, 191, 0.3)',
    secondaryGlow: 'rgba(250, 204, 21, 0.24)',
    particleColors: ['#5eead4', '#fde047', '#6ee7b7', '#fef08a'],
    bokehColors: ['rgba(45, 212, 191, 0.22)', 'rgba(250, 204, 21, 0.18)', 'rgba(52, 211, 153, 0.16)'],
  },
};

export function getCityVisualSignature(city: string): CityVisualSignature {
  if (city in CITY_VISUAL_SIGNATURES) {
    return CITY_VISUAL_SIGNATURES[city as SupportedCity];
  }
  return CITY_VISUAL_SIGNATURES.Tokyo;
}
