import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getThemeConfig,
  readCachedThemeConfig,
  writeCachedThemeConfig,
} from '../services/quizService';
import { getDateKeyInTimezone } from '../utils/quizUtils';
import {
  THEME_LIST,
  THEME_MAP,
  isValidThemeId,
  type ThemeConfig,
  type ThemeId,
  type ThemeMeta,
} from '../types/theme';

const USER_THEME_STORAGE_KEY = 'dasoasmi_user_theme';

interface ThemeContextValue {
  /** Global config saved in Firestore by admin */
  globalConfig: ThemeConfig;
  /** Currently displayed theme (preview > allowed user override > global) */
  effectiveTheme: ThemeId;
  /** Full metadata object for the active theme */
  themeMeta: ThemeMeta;
  /** Themes the admin has allowed participants to see and choose from */
  visibleThemes: ThemeMeta[];
  /** Effective greeting (live preview or global greeting) */
  effectiveGreeting: string;
  /** Whether a preview override is currently active */
  isPreviewing: boolean;
  /** Whether users may switch themes themselves (and have >1 option) */
  canUserSwitch: boolean;
  /** Save user-selected theme in localStorage */
  setUserTheme: (theme: ThemeId) => void;
  /** Reset user override back to admin global theme */
  clearUserTheme: () => void;
  /** Live preview override for Admin Themes tab (does not save to Firestore) */
  setPreview: (preview: { theme: ThemeId; greeting?: string } | null) => void;
  /** Update globalConfig state after admin publishes to Firestore */
  applyPublishedConfig: (next: ThemeConfig) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredUserTheme(): ThemeId | null {
  try {
    const val = localStorage.getItem(USER_THEME_STORAGE_KEY);
    return isValidThemeId(val) ? val : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [globalConfig, setGlobalConfig] = useState<ThemeConfig>(readCachedThemeConfig);
  const [userTheme, setUserThemeState] = useState<ThemeId | null>(readStoredUserTheme);
  const [preview, setPreview] = useState<{ theme: ThemeId; greeting?: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    const refreshTheme = () => {
      getThemeConfig().then((cfg) => {
        if (active) setGlobalConfig(cfg);
      });
    };
    refreshTheme();
    window.addEventListener('online', refreshTheme);
    return () => {
      active = false;
      window.removeEventListener('online', refreshTheme);
    };
  }, []);

  const activeSchedule = useMemo(() => {
    const today = getDateKeyInTimezone('Asia/Kolkata');
    return (
      (globalConfig.schedules ?? []).find(
        (s) => s.enabled && s.startDate <= today && today <= s.endDate
      ) ?? null
    );
  }, [globalConfig.schedules]);

  const scheduledBaseTheme: ThemeId = activeSchedule
    ? activeSchedule.themeId
    : globalConfig.activeTheme;

  const visibleThemes = useMemo(() => {
    const allowed = new Set<ThemeId>(globalConfig.allowedThemes);
    allowed.add(scheduledBaseTheme);
    return THEME_LIST.filter((t) => allowed.has(t.id));
  }, [globalConfig.allowedThemes, scheduledBaseTheme]);

  const effectiveTheme: ThemeId = useMemo(() => {
    if (preview) return preview.theme;
    if (
      globalConfig.allowUserOverride &&
      userTheme &&
      visibleThemes.some((t) => t.id === userTheme)
    ) {
      return userTheme;
    }
    return scheduledBaseTheme;
  }, [preview, globalConfig.allowUserOverride, scheduledBaseTheme, userTheme, visibleThemes]);

  const effectiveGreeting = useMemo(() => {
    if (preview && preview.greeting !== undefined) return preview.greeting.trim();
    if (activeSchedule && !globalConfig.greeting.trim()) {
      return activeSchedule.label?.trim() || THEME_MAP[activeSchedule.themeId].defaultGreeting;
    }
    return globalConfig.greeting.trim();
  }, [preview, activeSchedule, globalConfig.greeting]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', effectiveTheme);
    const mode = THEME_MAP[effectiveTheme].mode;
    root.style.colorScheme = mode;
  }, [effectiveTheme]);

  const setUserTheme = useCallback((theme: ThemeId) => {
    setUserThemeState(theme);
    try {
      localStorage.setItem(USER_THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearUserTheme = useCallback(() => {
    setUserThemeState(null);
    try {
      localStorage.removeItem(USER_THEME_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const applyPublishedConfig = useCallback((next: ThemeConfig) => {
    const allowedSet = new Set<ThemeId>(next.allowedThemes);
    allowedSet.add(next.activeTheme);
    const normalized: ThemeConfig = {
      ...next,
      allowedThemes: Array.from(allowedSet),
    };
    setGlobalConfig(normalized);
    writeCachedThemeConfig(normalized);
    setPreview(null);
    if (
      !normalized.allowUserOverride ||
      (userTheme && !allowedSet.has(userTheme))
    ) {
      setUserThemeState(null);
      try {
        localStorage.removeItem(USER_THEME_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  }, [userTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      globalConfig,
      effectiveTheme,
      themeMeta: THEME_MAP[effectiveTheme],
      visibleThemes,
      effectiveGreeting,
      isPreviewing: preview !== null,
      canUserSwitch: globalConfig.allowUserOverride && visibleThemes.length > 1,
      setUserTheme,
      clearUserTheme,
      setPreview,
      applyPublishedConfig,
    }),
    [
      globalConfig,
      effectiveTheme,
      visibleThemes,
      effectiveGreeting,
      preview,
      setUserTheme,
      clearUserTheme,
      applyPublishedConfig,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}
