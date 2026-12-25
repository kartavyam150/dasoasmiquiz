import { useEffect, useState } from 'react';
import { Download, Loader2, RefreshCw, Save } from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { StatusBanner } from '../StatusBanner';
import { ToggleSwitch } from '../ToggleSwitch';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import {
  countEntriesForDate,
  regenerateDailySet,
  saveQuizConfig,
} from '../../services/adminService';
import {
  TIMEZONE_OPTIONS,
  VALIDATION_LIMITS,
  type DailySet,
  type DistributionMode,
  type PoolHealthInfo,
  type Question,
  type QuizConfig,
  type QuizEntry,
  type QuizStartRecord,
  type TimerMode,
  type WhatsappConfig,
} from '../../types/quiz';
import {
  exportFullBackupJson,
  formatReadableDate,
  getDateKeyInTimezone,
} from '../../utils/quizUtils';

interface SettingsTabProps {
  config: QuizConfig;
  whatsappConfig: WhatsappConfig;
  questions: Question[];
  entries: QuizEntry[];
  quizStarts: QuizStartRecord[];
  dailySets: DailySet[];
  todaySet: DailySet | null;
  poolHealth: PoolHealthInfo;
  onConfigSaved: (next: QuizConfig) => void;
  onDailySetUpdated: (next: DailySet) => void;
  onInspectToday: () => void;
}

export function SettingsTab({
  config,
  whatsappConfig,
  questions,
  entries,
  quizStarts,
  dailySets,
  todaySet,
  poolHealth,
  onConfigSaved,
  onDailySetUpdated,
  onInspectToday,
}: SettingsTabProps) {
  const [questionCount, setQuestionCount] = useState(config.questionCount);
  const [distributionMode, setDistributionMode] = useState<DistributionMode>(
    config.distributionMode
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(config.shuffleQuestions);
  const [shuffleOptions, setShuffleOptions] = useState(config.shuffleOptions);
  const [showAnswerReview, setShowAnswerReview] = useState(config.showAnswerReview);
  const [timerMode, setTimerMode] = useState<TimerMode>(config.timerMode);
  const [timerValue, setTimerValue] = useState<number>(() => {
    if (config.timerMode === 'TOTAL') {
      return Math.max(1, Math.round(config.timerSeconds / 60));
    }
    if (config.timerMode === 'PER_QUESTION') {
      return Math.max(10, config.timerSeconds || 30);
    }
    return 30;
  });
  const [timezone, setTimezone] = useState(config.timezone);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);
  const [todayEntryCount, setTodayEntryCount] = useState<number>(0);
  const [checkingEntries, setCheckingEntries] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    setQuestionCount(config.questionCount);
    setDistributionMode(config.distributionMode);
    setShuffleQuestions(config.shuffleQuestions);
    setShuffleOptions(config.shuffleOptions);
    setShowAnswerReview(config.showAnswerReview);
    setTimerMode(config.timerMode);
    if (config.timerMode === 'TOTAL') {
      setTimerValue(Math.max(1, Math.round(config.timerSeconds / 60)));
    } else if (config.timerMode === 'PER_QUESTION') {
      setTimerValue(Math.max(10, config.timerSeconds || 30));
    }
    setTimezone(config.timezone);
  }, [config]);

  const currentDateKey = getDateKeyInTimezone(timezone);

  const handleTimerModeChange = (nextMode: TimerMode) => {
    setTimerMode(nextMode);
    if (nextMode === 'PER_QUESTION') setTimerValue(30);
    if (nextMode === 'TOTAL') setTimerValue(10);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const clampedCount = Math.min(
      VALIDATION_LIMITS.QUESTION_COUNT_MAX,
      Math.max(VALIDATION_LIMITS.QUESTION_COUNT_MIN, Math.round(questionCount))
    );
    const timerSeconds =
      timerMode === 'OFF'
        ? 0
        : timerMode === 'TOTAL'
          ? Math.max(60, Math.min(7200, Math.round(timerValue) * 60))
          : Math.max(10, Math.min(300, Math.round(timerValue)));

    const payload: Omit<QuizConfig, 'updatedAt'> = {
      questionCount: clampedCount,
      distributionMode,
      shuffleQuestions,
      shuffleOptions,
      showAnswerReview,
      timerMode,
      timerSeconds,
      timezone,
    };

    setSaving(true);
    try {
      await saveQuizConfig(payload);
      onConfigSaved({ ...payload, updatedAt: new Date() });
      setFeedback({
        tone: 'success',
        message: 'Quiz settings saved. New quiz sessions will use these rules immediately.',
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

  const requestRegenerate = async () => {
    setFeedback(null);
    setCheckingEntries(true);
    try {
      const count = await countEntriesForDate(currentDateKey);
      setTodayEntryCount(count);
      setConfirmRegenOpen(true);
    } catch {
      setTodayEntryCount(0);
      setConfirmRegenOpen(true);
    } finally {
      setCheckingEntries(false);
    }
  };

  const handleConfirmRegenerate = async () => {
    setRegenerating(true);
    setFeedback(null);
    try {
      const effectiveConfig: QuizConfig = {
        ...config,
        questionCount,
        distributionMode,
        timezone,
      };
      const result = await regenerateDailySet(
        currentDateKey,
        effectiveConfig,
        questions
      );
      onDailySetUpdated(result.dailySet);
      setConfirmRegenOpen(false);
      setFeedback({
        tone: result.usedFallback ? 'warning' : 'success',
        message: result.usedFallback
          ? `Regenerated daily set for ${currentDateKey} (${result.dailySet.questionIds.length} questions). Pool exhaustion fallback reused least-recently-used questions.`
          : `Regenerated and locked daily set for ${currentDateKey} with ${result.dailySet.questionIds.length} fresh questions.`,
      });
    } catch (err) {
      setConfirmRegenOpen(false);
      setFeedback({
        tone: 'error',
        message: getFriendlyFirebaseError(err),
      });
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {poolHealth.isLowPool && poolHealth.warningMessage && (
        <StatusBanner
          tone="warning"
          title="Question pool running low"
          message={poolHealth.warningMessage}
        />
      )}

      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      {/* Compact operational summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <p className="text-xs text-ink-muted">Current date key</p>
          <p className="mt-1 font-mono text-base font-semibold text-ink tabular-nums">
            {currentDateKey}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {formatReadableDate(currentDateKey)}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Active question pool</p>
          <p className="mt-1 font-mono text-base font-semibold text-ink tabular-nums">
            {poolHealth.activeCount}{' '}
            <span className="text-xs font-normal text-ink-muted">
              / {poolHealth.totalCount} total
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {poolHealth.availableFreshCount} fresh for next day
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Today’s locked set</p>
          <p className="mt-1 font-mono text-base font-semibold text-ink tabular-nums">
            {todaySet ? `${todaySet.questionIds.length} questions` : 'Not locked yet'}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {todaySet
              ? todaySet.mode === 'SAME_FOR_ALL'
                ? 'Same for all'
                : 'Per-user random'
              : 'Auto-locks on first start'}
          </p>
        </div>
        <div className="flex flex-col justify-center gap-2 sm:items-end">
          <button
            type="button"
            onClick={requestRegenerate}
            disabled={checkingEntries || regenerating || poolHealth.activeCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingEntries ? 'animate-spin' : ''}`} aria-hidden="true" />
            {todaySet ? 'Regenerate today’s set' : 'Generate today’s set'}
          </button>
          {todaySet && (
            <button
              type="button"
              onClick={onInspectToday}
              className="text-xs font-medium text-accent hover:underline whitespace-nowrap"
            >
              Preview locked questions
            </button>
          )}
        </div>
      </div>

      {/* Main settings form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-border bg-surface p-6 sm:p-8 space-y-8"
      >
        {/* Question count */}
        <section>
          <h2 className="text-base font-semibold text-ink">
            Questions per daily quiz
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Choose between 10 and 20 active questions per day.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <input
              type="range"
              aria-label="Question count slider"
              min={VALIDATION_LIMITS.QUESTION_COUNT_MIN}
              max={VALIDATION_LIMITS.QUESTION_COUNT_MAX}
              step={1}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="flex-1 min-w-[200px] accent-accent"
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Question count"
                min={VALIDATION_LIMITS.QUESTION_COUNT_MIN}
                max={VALIDATION_LIMITS.QUESTION_COUNT_MAX}
                value={questionCount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    setQuestionCount(val);
                  }
                }}
                onBlur={() =>
                  setQuestionCount((prev) =>
                    Math.min(
                      VALIDATION_LIMITS.QUESTION_COUNT_MAX,
                      Math.max(VALIDATION_LIMITS.QUESTION_COUNT_MIN, Math.round(prev))
                    )
                  )
                }
                className="w-20 rounded-lg border border-border-strong bg-surface px-3 py-2 text-center font-mono text-sm font-medium text-ink tabular-nums"
              />
              <span className="text-xs text-ink-muted">questions</span>
            </div>
          </div>
        </section>

        <hr className="border-border" />

        {/* Distribution Mode */}
        <section>
          <h2 className="text-base font-semibold text-ink">
            Distribution mode
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Decide whether everyone answers the same daily set or receives an individual random subset.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDistributionMode('SAME_FOR_ALL')}
              className={`rounded-lg border p-4 text-left transition-colors ${
                distributionMode === 'SAME_FOR_ALL'
                  ? 'border-accent bg-accent-soft'
                  : 'border-border bg-surface hover:border-border-strong'
              }`}
            >
              <p className="text-sm font-semibold text-ink">
                Same set for all users
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Locks one daily set excluding yesterday’s questions. Every participant receives the exact same questions.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setDistributionMode('RANDOM_PER_USER')}
              className={`rounded-lg border p-4 text-left transition-colors ${
                distributionMode === 'RANDOM_PER_USER'
                  ? 'border-accent bg-accent-soft'
                  : 'border-border bg-surface hover:border-border-strong'
              }`}
            >
              <p className="text-sm font-semibold text-ink">
                Random &amp; different per user
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Selects a unique subset per participant when they start, avoiding questions seen recently on their device.
              </p>
            </button>
          </div>
        </section>

        <hr className="border-border" />

        {/* Shuffle & Review Toggles */}
        <section>
          <h2 className="text-base font-semibold text-ink">
            Presentation &amp; review
          </h2>
          <div className="mt-2 divide-y divide-border">
            <ToggleSwitch
              id="toggle-shuffle-options"
              checked={shuffleOptions}
              onChange={setShuffleOptions}
              label="Shuffle option order"
              description="Randomizes the A–D display order of answer choices for each participant."
            />
            <ToggleSwitch
              id="toggle-shuffle-questions"
              checked={shuffleQuestions}
              onChange={setShuffleQuestions}
              label="Shuffle question order"
              description="Randomizes question order when using Same set for all users mode."
            />
            <ToggleSwitch
              id="toggle-answer-review"
              checked={showAnswerReview}
              onChange={setShowAnswerReview}
              label="Show correct answers after completion"
              description="When off (default), participants only see their final score, percentage, and time taken."
            />
          </div>
        </section>

        <hr className="border-border" />

        {/* Timer & Timezone */}
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Countdown timer
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Optional timer that auto-submits when time runs out.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5 rounded-lg bg-surface-muted p-1">
              {(
                [
                  { id: 'OFF', label: 'Off' },
                  { id: 'PER_QUESTION', label: 'Per question' },
                  { id: 'TOTAL', label: 'Total quiz' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTimerModeChange(opt.id)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    timerMode === opt.id
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {timerMode !== 'OFF' && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Timer duration"
                  min={timerMode === 'TOTAL' ? 1 : 10}
                  max={timerMode === 'TOTAL' ? 120 : 300}
                  value={timerValue}
                  onChange={(e) => setTimerValue(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-ink tabular-nums"
                />
                <span className="text-xs text-ink-secondary">
                  {timerMode === 'TOTAL' ? 'minutes total' : 'seconds per question'}
                </span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="settings-timezone"
              className="block text-base font-semibold text-ink"
            >
              Daily reset timezone
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Controls when the calendar day rolls over for attempt limits and daily sets.
            </p>
            <select
              id="settings-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-3 block w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Settings
              </>
            )}
          </button>
        </div>
      </form>

      {/* One-Click Full Database Backup (JSON) */}
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Full Data Backup (JSON)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Download all questions ({questions.length}), entries ({entries.length}),
              started leads ({quizStarts.length}), daily sets ({dailySets.length}),
              and settings as one safe local backup file.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportFullBackupJson(
                {
                  exportedAt: new Date().toISOString(),
                  config,
                  whatsappConfig,
                  questions,
                  entries,
                  quizStarts,
                  dailySets,
                },
                `dasoasmi-backup-${currentDateKey}.json`
              );
              setFeedback({
                tone: 'success',
                message: `Backup downloaded as dasoasmi-backup-${currentDateKey}.json.`,
              });
            }}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-accent" aria-hidden="true" />
            Download Backup
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmRegenOpen}
        title="Regenerate today’s daily set?"
        description={
          todayEntryCount > 0
            ? `${todayEntryCount} participant ${todayEntryCount === 1 ? 'entry has' : 'entries have'} already been submitted today (${currentDateKey}). Regenerating will replace the locked question list for future participants only; existing entries remain unchanged.`
            : `This will select and lock a fresh set of ${questionCount} active questions for ${currentDateKey}, excluding yesterday’s questions whenever possible.`
        }
        confirmLabel={todayEntryCount > 0 ? 'Regenerate anyway' : 'Generate set'}
        destructive={todayEntryCount > 0}
        busy={regenerating}
        onConfirm={handleConfirmRegenerate}
        onCancel={() => setConfirmRegenOpen(false)}
      />
    </div>
  );
}
