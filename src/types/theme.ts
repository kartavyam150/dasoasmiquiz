import type { Timestamp } from 'firebase/firestore';

export type ThemeId =
  | 'classic'
  | 'mandalaArt'
  | 'templeGold'
  | 'lotusIvory'
  | 'indigoVeda'
  | 'gita'
  | 'rathYatra'
  | 'janmashtami'
  | 'kartik'
  | 'neoYouth'
  | 'royalGlass';

export interface ThemeSchedule {
  id: string;
  themeId: ThemeId;
  startDate: string;
  endDate: string;
  enabled: boolean;
  label?: string;
}

export interface ThemeConfig {
  activeTheme: ThemeId;
  allowUserOverride: boolean;
  /** Exact subset of themes participants are allowed to pick in the header switcher */
  allowedThemes: ThemeId[];
  greeting: string;
  /** Optional date-range auto-overrides for festivals (YYYY-MM-DD in Asia/Kolkata) */
  schedules?: ThemeSchedule[];
  updatedAt?: Timestamp | Date | null;
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  mode: 'light' | 'dark';
  defaultGreeting: string;
  /** Preview swatch hex values [canvas, surface, accent, secondary] */
  swatches: [string, string, string, string];
  confettiColors: string[];
  badgeLabel: string;
  fontLabel: string;
  shapeLabel: string;
  bannerImage?: string;
}

export const THEME_LIST: readonly ThemeMeta[] = [
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Clean white & deep navy editorial minimalism',
    mode: 'light',
    defaultGreeting: '',
    swatches: ['#F6F7F9', '#FFFFFF', '#1E3A5F', '#CBD2DB'],
    confettiColors: ['#1E3A5F', '#3B82F6', '#166534', '#D97706'],
    badgeLabel: 'Default',
    fontLabel: 'Lora + Jakarta',
    shapeLabel: 'Rounded',
  },
  {
    id: 'mandalaArt',
    name: 'Vedic Manuscript',
    tagline: 'Sharp classic corners, maroon & gold filigree frame',
    mode: 'light',
    defaultGreeting: 'Shastra Wisdom · Daily Reflection',
    swatches: ['#F6EDE0', '#FFFCF6', '#6B1D2A', '#B08328'],
    confettiColors: ['#6B1D2A', '#B08328', '#D97706', '#2B2118', '#FDE68A'],
    badgeLabel: 'Heritage',
    fontLabel: 'Cormorant Serif',
    shapeLabel: 'Sharp Frame',
  },
  {
    id: 'templeGold',
    name: 'Temple Brass',
    tagline: 'Sacred sandstone, deep peacock-teal & antique brass',
    mode: 'light',
    defaultGreeting: 'Hare Krishna · Daily Sadhana',
    swatches: ['#F4EDE2', '#FFFDFA', '#14453D', '#B8860B'],
    confettiColors: ['#14453D', '#B8860B', '#D4AF37', '#2B2118', '#FDE68A'],
    badgeLabel: 'Heritage',
    fontLabel: 'Cinzel + Lora',
    shapeLabel: 'Arch Frame',
  },
  {
    id: 'lotusIvory',
    name: 'Vrindavan Lotus',
    tagline: 'Soft rose-ivory, deep rosewood & muted lotus gold',
    mode: 'light',
    defaultGreeting: 'Radhe Krishna · Daily Reflection',
    swatches: ['#FBF3F2', '#FFFCFB', '#682339', '#C48B7B'],
    confettiColors: ['#682339', '#C48B7B', '#D97706', '#FBCFE8', '#FFF1F2'],
    badgeLabel: 'Heritage',
    fontLabel: 'Cormorant Serif',
    shapeLabel: 'Fine Double',
  },
  {
    id: 'indigoVeda',
    name: 'Royal Manuscript',
    tagline: 'Night navy-indigo illuminated with antique gold leaf',
    mode: 'dark',
    defaultGreeting: 'Illuminated Wisdom · Daily Quiz',
    swatches: ['#0E1729', '#142138', '#DFB15B', '#F5EFE2'],
    confettiColors: ['#DFB15B', '#FDE68A', '#93C5FD', '#FFFFFF'],
    badgeLabel: 'Dark · Heritage',
    fontLabel: 'Cinzel + Lora',
    shapeLabel: 'Gold Frame',
  },
  {
    id: 'gita',
    name: 'Bhagavad Gita',
    tagline: 'Sacred scripture & peacock feather art, warm ivory & saffron',
    mode: 'light',
    defaultGreeting: 'Hare Krishna — Gita Wisdom',
    swatches: ['#FBF6EC', '#FFFDF7', '#9A5418', '#1F3A52'],
    confettiColors: ['#B45309', '#D97706', '#F59E0B', '#1F3A52', '#FDE68A'],
    badgeLabel: 'Scripture · Art',
    fontLabel: 'Yatra One + Lora',
    shapeLabel: 'Soft Vellum',
    bannerImage: '/themes/gita.jpg',
  },
  {
    id: 'rathYatra',
    name: 'Ratha Yatra',
    tagline: 'Jagannath chariot artwork, crimson, turmeric gold & ivory',
    mode: 'light',
    defaultGreeting: 'Jai Jagannath!',
    swatches: ['#FCF5EC', '#FFFDF9', '#A82424', '#C88A04'],
    confettiColors: ['#B91C1C', '#EAB308', '#F59E0B', '#111827', '#FDE047'],
    badgeLabel: 'Festival · Art',
    fontLabel: 'Rozha One + DM Sans',
    shapeLabel: 'Festive Arch',
    bannerImage: '/themes/rathyatra.jpg',
  },
  {
    id: 'janmashtami',
    name: 'Janmashtami',
    tagline: 'Moonlit Vrindavan flute & peacock feather on midnight blue',
    mode: 'dark',
    defaultGreeting: 'Radhe Radhe — Happy Janmashtami!',
    swatches: ['#091326', '#101F3A', '#38BDF8', '#EAB308'],
    confettiColors: ['#38BDF8', '#818CF8', '#FACC15', '#2DD4BF', '#FFFFFF'],
    badgeLabel: 'Dark · Art',
    fontLabel: 'Playfair + Jakarta',
    shapeLabel: 'Moonlight Glass',
    bannerImage: '/themes/janmashtami.jpg',
  },
  {
    id: 'kartik',
    name: 'Kartik Deepotsav',
    tagline: 'Glowing earthen diyas, twilight plum & warm amber flames',
    mode: 'dark',
    defaultGreeting: 'Damodara Ashtakam — Festival of Lamps',
    swatches: ['#180F19', '#251727', '#F59E0B', '#FB7185'],
    confettiColors: ['#F59E0B', '#FBBF24', '#FDE68A', '#FB7185', '#FFFFFF'],
    badgeLabel: 'Dark · Art',
    fontLabel: 'Merriweather + Sans',
    shapeLabel: 'Candlelight Glass',
    bannerImage: '/themes/kartik.jpg',
  },
  {
    id: 'neoYouth',
    name: 'Neo Youth Pop',
    tagline: 'Bold geometric stickers, hard shadows & energetic cobalt',
    mode: 'light',
    defaultGreeting: 'Ready to test your wisdom?',
    swatches: ['#FEF9E7', '#FFFFFF', '#2563EB', '#111827'],
    confettiColors: ['#2563EB', '#F59E0B', '#EF4444', '#10B981', '#111827'],
    badgeLabel: 'Bold · Sticker',
    fontLabel: 'Space Grotesk',
    shapeLabel: 'Chunky 2px',
  },
  {
    id: 'royalGlass',
    name: 'Royal Glass',
    tagline: 'Frosted glass cards, soft aurora mesh & full pill buttons',
    mode: 'light',
    defaultGreeting: 'Serene learning, every day',
    swatches: ['#EEF2FF', '#FFFFFFCC', '#6D28D9', '#EC4899'],
    confettiColors: ['#6D28D9', '#8B5CF6', '#EC4899', '#38BDF8', '#FFFFFF'],
    badgeLabel: 'Frosted Glass',
    fontLabel: 'Playfair Display',
    shapeLabel: 'Ultra Pill',
  },
] as const;

export const THEME_MAP: Record<ThemeId, ThemeMeta> = Object.fromEntries(
  THEME_LIST.map((t) => [t.id, t])
) as Record<ThemeId, ThemeMeta>;

export const VALID_THEME_IDS: readonly ThemeId[] = THEME_LIST.map((t) => t.id);

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  activeTheme: 'classic',
  allowUserOverride: true,
  allowedThemes: ['classic', 'mandalaArt', 'gita', 'rathYatra', 'janmashtami', 'kartik'],
  greeting: '',
  schedules: [],
};

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && VALID_THEME_IDS.includes(value as ThemeId);
}
