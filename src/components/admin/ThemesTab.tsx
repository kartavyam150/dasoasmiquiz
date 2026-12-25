import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  Eye,
  Loader2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { StatusBanner } from '../StatusBanner';
import { ToggleSwitch } from '../ToggleSwitch';
import { useTheme } from '../../context/ThemeContext';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import { saveThemeConfig } from '../../services/adminService';
import {
  THEME_LIST,
  THEME_MAP,
  type ThemeId,
  type ThemeSchedule,
} from '../../types/theme';
import { getDateKeyInTimezone } from '../../utils/quizUtils';

export function ThemesTab() {
  const { globalConfig, setPreview, applyPublishedConfig } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(
    globalConfig.activeTheme
  );
  const [allowUserOverride, setAllowUserOverride] = useState<boolean>(
    globalConfig.allowUserOverride
  );
  const [allowedThemes, setAllowedThemes] = useState<ThemeId[]>(
    globalConfig.allowedThemes
  );
  const [greeting, setGreeting] = useState<string>(globalConfig.greeting);
  const [schedules, setSchedules] = useState<ThemeSchedule[]>(
    globalConfig.schedules ?? []
  );
  const [newSchedTheme, setNewSchedTheme] = useState<ThemeId>('janmashtami');
  const [newSchedLabel, setNewSchedLabel] = useState('');
  const [newSchedStart, setNewSchedStart] = useState(() =>
    getDateKeyInTimezone('Asia/Kolkata')
  );
  const [newSchedEnd, setNewSchedEnd] = useState(() =>
    getDateKeyInTimezone('Asia/Kolkata')
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setSelectedTheme(globalConfig.activeTheme);
    setAllowUserOverride(globalConfig.allowUserOverride);
    setAllowedThemes(globalConfig.allowedThemes);
    setGreeting(globalConfig.greeting);
    setSchedules(globalConfig.schedules ?? []);
  }, [
    globalConfig.activeTheme,
    globalConfig.allowUserOverride,
    globalConfig.allowedThemes,
    globalConfig.greeting,
    globalConfig.schedules,
  ]);

  useEffect(() => {
    return () => {
      setPreview(null);
    };
  }, [setPreview]);

  const handleSelectPreview = (themeId: ThemeId) => {
    setSelectedTheme(themeId);
    // Ensure the active/selected default theme is always included in allowed list
    setAllowedThemes((prev) =>
      prev.includes(themeId) ? prev : [...prev, themeId]
    );
    setFeedback(null);
    const meta = THEME_MAP[themeId];
    const nextGreeting =
      greeting === '' ||
      THEME_LIST.some((t) => t.defaultGreeting === greeting)
        ? meta.defaultGreeting
        : greeting;
    setGreeting(nextGreeting);
    setPreview({ theme: themeId, greeting: nextGreeting });
  };

  const toggleAllowedTheme = (themeId: ThemeId) => {
    if (themeId === selectedTheme) return; // Default active theme must remain allowed
    setAllowedThemes((prev) =>
      prev.includes(themeId)
        ? prev.filter((id) => id !== themeId)
        : [...prev, themeId]
    );
    setFeedback(null);
  };

  const handleGreetingChange = (next: string) => {
    setGreeting(next);
    setPreview({ theme: selectedTheme, greeting: next });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const normalizedAllowed = Array.from(
        new Set<ThemeId>([...allowedThemes, selectedTheme])
      );
      const payload = {
        activeTheme: selectedTheme,
        allowUserOverride,
        allowedThemes: normalizedAllowed,
        greeting: greeting.trim(),
        schedules,
      };
      await saveThemeConfig(payload);
      applyPublishedConfig(payload);
      setFeedback({
        tone: 'success',
        message: `Published "${THEME_MAP[selectedTheme].name}" theme (${normalizedAllowed.length} ${
          normalizedAllowed.length === 1 ? 'theme' : 'themes'
        } visible to users).`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: getFriendlyFirebaseError(err),
      });
    } finally {
      setSaving(false);
    }
  };

  const allowedChanged = (() => {
    const a = new Set(allowedThemes);
    const b = new Set(globalConfig.allowedThemes);
    if (a.size !== b.size) return true;
    for (const id of a) {
      if (!b.has(id)) return true;
    }
    return false;
  })();

  const hasUnsaved =
    selectedTheme !== globalConfig.activeTheme ||
    allowUserOverride !== globalConfig.allowUserOverride ||
    greeting.trim() !== globalConfig.greeting.trim() ||
    allowedChanged;

  return (
    <form onSubmit={handlePublish} className="space-y-6">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      {hasUnsaved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-ink">
          <span className="inline-flex items-center gap-2 font-medium">
            <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Unsaved preview — active: <strong>{THEME_MAP[selectedTheme].name}</strong> ·{' '}
            {allowedThemes.length} allowed for users.
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedTheme(globalConfig.activeTheme);
              setAllowUserOverride(globalConfig.allowUserOverride);
              setAllowedThemes(globalConfig.allowedThemes);
              setGreeting(globalConfig.greeting);
              setPreview(null);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Revert
          </button>
        </div>
      )}

      {/* Theme Picker Grid */}
      <section className="theme-card rounded-2xl border p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Palette className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Themes &amp; User Visibility
              </h2>
              <p className="text-xs text-ink-muted">
                Click a card to preview &amp; set as default. Use checkboxes to choose exactly which themes participants can see.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAllowedThemes(THEME_LIST.map((t) => t.id))}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              Allow All ({THEME_LIST.length})
            </button>
            <button
              type="button"
              onClick={() => setAllowedThemes([selectedTheme])}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              Only Active (1)
            </button>
            <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-[11px] font-medium text-ink-secondary tabular-nums">
              {allowedThemes.length} visible
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_LIST.map((theme) => {
            const isSelected = selectedTheme === theme.id;
            const isLive = globalConfig.activeTheme === theme.id;
            const isAllowed = allowedThemes.includes(theme.id) || isSelected;
            const [canvas, surface, accent, secondary] = theme.swatches;

            return (
              <div
                key={theme.id}
                className={`overflow-hidden rounded-xl border transition-all bg-surface ${
                  isSelected
                    ? 'border-accent ring-2 ring-accent/25'
                    : 'border-border hover:border-border-strong'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectPreview(theme.id)}
                  className="block w-full text-left"
                >
                  {/* Mini visual preview banner */}
                  <div
                    className="relative h-24 w-full overflow-hidden border-b border-black/10 p-3 flex flex-col justify-between"
                    style={{ backgroundColor: canvas }}
                  >
                    {theme.bannerImage && (
                      <img
                        src={theme.bannerImage}
                        alt=""
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs"
                        style={{
                          backgroundColor: accent,
                          color: theme.mode === 'dark' ? '#091326' : '#FFFFFF',
                        }}
                      >
                        {theme.badgeLabel}
                      </span>
                      {isLive && (
                        <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
                          Live Default
                        </span>
                      )}
                    </div>

                    {/* Mini mock card (shown when no artwork banner) */}
                    {!theme.bannerImage && (
                      <div
                        className="relative z-10 flex items-center justify-between rounded-md border px-2.5 py-2"
                        style={{
                          backgroundColor: surface,
                          borderColor:
                            theme.mode === 'dark'
                              ? 'rgba(223,177,91,0.35)'
                              : 'rgba(0,0,0,0.1)',
                        }}
                      >
                        <div className="space-y-1">
                          <div
                            className="h-1.5 w-16 rounded-full"
                            style={{ backgroundColor: accent }}
                          />
                          <div
                            className="h-1.5 w-24 rounded-full opacity-45"
                            style={{ backgroundColor: secondary }}
                          />
                        </div>
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Card details */}
                  <div className="flex items-start justify-between gap-2 px-3.5 pt-3.5 pb-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{theme.name}</p>
                      <p className="mt-0.5 text-xs text-ink-muted leading-snug">
                        {theme.tagline}
                      </p>
                      <p className="mt-1.5 font-mono text-[10px] text-ink-muted">
                        {theme.fontLabel} · {theme.shapeLabel}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-accent bg-accent text-accent-fg'
                          : 'border-border-strong bg-transparent'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </div>
                </button>

                {/* Per-theme user visibility toggle */}
                <div className="flex items-center justify-between border-t border-border bg-surface-muted/50 px-3.5 py-2">
                  <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isAllowed}
                      disabled={isSelected}
                      onChange={() => toggleAllowedTheme(theme.id)}
                      className="h-3.5 w-3.5 rounded border-border-strong accent-accent disabled:opacity-60"
                    />
                    <span>
                      {isSelected
                        ? 'Always shown (default)'
                        : 'Show to participants'}
                    </span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Greeting & User Override */}
      <section className="theme-card rounded-2xl border p-6 space-y-5 max-w-3xl">
        <div>
          <label
            htmlFor="theme-festival-greeting"
            className="flex items-center gap-1.5 text-sm font-medium text-ink"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Festival greeting (optional)
          </label>
          <input
            id="theme-festival-greeting"
            type="text"
            maxLength={120}
            value={greeting}
            onChange={(e) => handleGreetingChange(e.target.value)}
            placeholder="e.g., Jai Jagannath! or Shastra Wisdom · Daily Reflection"
            className="mt-1.5 block w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted"
          />
            <p className="mt-1.5 text-xs text-ink-muted">
            Optional. Shown above the quiz title. Leave empty to hide.
          </p>
        </div>

        <div className="border-t border-border pt-5">
          <ToggleSwitch
            id="allow-user-theme-override"
            label="Allow participants to switch themes"
            description="When ON, participants see a Theme button in the header listing ONLY the themes checked above. When OFF, everyone sees only the active default theme."
            checked={allowUserOverride}
            onChange={setAllowUserOverride}
          />
        </div>

        <div className="border-t border-border pt-5">
          <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Festival Auto-Schedule</span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Automatically switch to a festival theme between two dates (IST), then return to your default theme afterward.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <select
              value={newSchedTheme}
              onChange={(e) => setNewSchedTheme(e.target.value as ThemeId)}
              aria-label="Scheduled festival theme"
              className="sm:col-span-3 rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink"
            >
              {THEME_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              maxLength={60}
              value={newSchedLabel}
              onChange={(e) => setNewSchedLabel(e.target.value)}
              placeholder="Label (optional, e.g. Janmashtami)"
              className="sm:col-span-3 rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink placeholder:text-ink-muted"
            />
            <input
              type="date"
              aria-label="Start date"
              value={newSchedStart}
              onChange={(e) => setNewSchedStart(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-border-strong bg-surface px-2 py-2 text-xs text-ink"
            />
            <input
              type="date"
              aria-label="End date"
              value={newSchedEnd}
              onChange={(e) => setNewSchedEnd(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-border-strong bg-surface px-2 py-2 text-xs text-ink"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSchedStart || !newSchedEnd || newSchedEnd < newSchedStart) {
                  setFeedback({
                    tone: 'error',
                    message: 'End date must be on or after the start date.',
                  });
                  return;
                }
                const entry: ThemeSchedule = {
                  id: `${Date.now()}`,
                  themeId: newSchedTheme,
                  startDate: newSchedStart,
                  endDate: newSchedEnd,
                  enabled: true,
                  ...(newSchedLabel.trim() ? { label: newSchedLabel.trim() } : {}),
                };
                setSchedules((prev) => [...prev, entry].slice(0, 20));
                setNewSchedLabel('');
                setFeedback(null);
              }}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>

          {schedules.length > 0 && (
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
              {schedules.map((s) => {
                const today = getDateKeyInTimezone('Asia/Kolkata');
                const isLiveToday = s.enabled && s.startDate <= today && today <= s.endDate;
                return (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-ink">
                        {THEME_MAP[s.themeId].name}
                      </span>
                      {s.label && (
                        <span className="ml-1.5 text-ink-secondary">· {s.label}</span>
                      )}
                      {isLiveToday && (
                        <span className="ml-2 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                          Active today
                        </span>
                      )}
                      <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                        {s.startDate} → {s.endDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-ink-secondary">
                        <input
                          type="checkbox"
                          checked={s.enabled}
                          onChange={() =>
                            setSchedules((prev) =>
                              prev.map((item) =>
                                item.id === s.id
                                  ? { ...item, enabled: !item.enabled }
                                  : item
                              )
                            )
                          }
                          className="accent-accent"
                        />
                        On
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSchedules((prev) => prev.filter((item) => item.id !== s.id))
                        }
                        aria-label="Remove schedule"
                        className="rounded-md p-1 text-ink-muted hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="submit"
            disabled={saving}
            className="theme-btn inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Publish Theme Settings
          </button>
        </div>
      </section>
    </form>
  );
}
