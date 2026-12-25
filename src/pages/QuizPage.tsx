import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Share2,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { InstallAppButton } from '../components/InstallAppButton';
import { QuizLoadingSkeleton } from '../components/Skeleton';
import { StatusBanner } from '../components/StatusBanner';
import { ThemeCardCorners, ThemeDivider, ThemeHeroBanner } from '../components/theme/ThemeDecor';
import { useTheme } from '../context/ThemeContext';
import { getFriendlyFirebaseError } from '../lib/firebase';
import {
  buildSessionKey,
  getLastUsedPhone,
  getQuizConfig,
  getSavedDraft,
  getWhatsappConfig,
  hasAttemptedToday,
  readCachedQuizConfig,
  readCachedWhatsappConfig,
  recordQuizStart,
  saveDraft,
  startOrResumeQuizSession,
  submitQuizAttemptAtomic,
} from '../services/quizService';
import {
  GENDER_OPTIONS,
  VALIDATION_LIMITS,
  type CompletedQuizSummary,
  type GenderOption,
  type InProgressQuizSession,
  type ParticipantDetails,
  type Question,
  type QuizConfig,
  type WhatsappConfig,
} from '../types/quiz';
import {
  formatCountdown,
  formatDuration,
  formatReadableDate,
  getDateKeyInTimezone,
  isValidNormalizedPhone,
  normalizePhoneNumber,
} from '../utils/quizUtils';

type Stage = 'loading' | 'register' | 'blocked' | 'quiz' | 'submitting' | 'complete';

interface FormErrors {
  name?: string;
  age?: string;
  phone?: string;
  gender?: string;
}

export function QuizPage() {
  const { effectiveGreeting, themeMeta } = useTheme();
  const initialCachedConfig = useMemo(() => readCachedQuizConfig(), []);
  const [config, setConfig] = useState<QuizConfig>(initialCachedConfig.config);
  const [hasRealConfig, setHasRealConfig] = useState<boolean>(
    initialCachedConfig.hasCache
  );
  const [whatsappConfig, setWhatsappConfig] = useState<WhatsappConfig>(
    readCachedWhatsappConfig
  );
  const [stage, setStage] = useState<Stage>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Registration form fields
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<GenderOption | ''>('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  // Active session state
  const [session, setSession] = useState<InProgressQuizSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [resumedNotice, setResumedNotice] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // Completion / blocked info
  const [completedSummary, setCompletedSummary] =
    useState<CompletedQuizSummary | null>(null);
  const [blockedPhone, setBlockedPhone] = useState<string>('');
  const [copiedScore, setCopiedScore] = useState(false);
  const [openReviewId, setOpenReviewId] = useState<string | null>(null);

  const isFullScore =
    completedSummary !== null &&
    completedSummary.totalQuestions > 0 &&
    completedSummary.score === completedSummary.totalQuestions;

  // Theme-matched celebration confetti for 100% Leaderboard Topper
  useEffect(() => {
    if (stage !== 'complete' || !isFullScore) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try {
      const colors = themeMeta.confettiColors;
      confetti({
        particleCount: 70,
        spread: 68,
        origin: { y: 0.55 },
        colors,
      });
      const t = window.setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.05, y: 0.65 },
          colors,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.95, y: 0.65 },
          colors,
        });
      }, 240);
      return () => window.clearTimeout(t);
    } catch {
      // Ignore confetti errors safely
    }
  }, [stage, isFullScore, themeMeta.confettiColors]);

  const shareText = useMemo(() => {
    if (!completedSummary) return '';
    const pct = Number.isInteger(completedSummary.percentage)
      ? `${completedSummary.percentage}`
      : completedSummary.percentage.toFixed(1);
    const body = isFullScore
      ? `I just completed today's Dasoasmi Daily Quiz with a perfect score of ${completedSummary.score}/${completedSummary.totalQuestions} (${pct}%) and earned the Leaderboard Topper badge!`
      : `I just completed today's Dasoasmi Daily Quiz and scored ${completedSummary.score}/${completedSummary.totalQuestions} (${pct}%).`;
    return `Hare Krishna!\n${body}\n\nTry today's quiz here:\nhttps://dasoasmiquiz.vercel.app/`;
  }, [completedSummary, isFullScore]);

  const handleCopyScore = async () => {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedScore(true);
      window.setTimeout(() => setCopiedScore(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const autoSubmittingRef = useRef(false);
  const capturedStartsRef = useRef<Set<string>>(new Set());
  const sessionRef = useRef<InProgressQuizSession | null>(null);
  const questionsRef = useRef<Question[]>([]);
  const configRef = useRef<QuizConfig>(initialCachedConfig.config);

  sessionRef.current = session;
  questionsRef.current = questions;
  configRef.current = config;

  const dateKey = useMemo(
    () => getDateKeyInTimezone(config.timezone),
    [config.timezone]
  );

  const normalizedPhonePreview = useMemo(
    () => normalizePhoneNumber(phone),
    [phone]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [cfg, waCfg] = await Promise.all([
          getQuizConfig(),
          getWhatsappConfig(),
        ]);
        if (!active) return;
        setConfig(cfg);
        setHasRealConfig(true);
        setWhatsappConfig(waCfg);
        const today = getDateKeyInTimezone(cfg.timezone);
        const lastPhone = getLastUsedPhone();
        if (lastPhone) {
          const draft = getSavedDraft(buildSessionKey(lastPhone, today));
          if (draft) {
            setName(draft.participant.name);
            setAge(String(draft.participant.age));
            setPhone(draft.participant.displayPhone);
            setGender(
              GENDER_OPTIONS.includes(draft.participant.gender)
                ? draft.participant.gender
                : ''
            );
          }
        }
        setStage('register');
      } catch (err) {
        if (!active) return;
        setLoadError(getFriendlyFirebaseError(err));
        setStage('register');
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Silently re-fetch config when connection returns after an offline load error
  useEffect(() => {
    if (!loadError) return;
    let active = true;
    const handleOnline = async () => {
      try {
        const [cfg, waCfg] = await Promise.all([
          getQuizConfig(),
          getWhatsappConfig(),
        ]);
        if (!active) return;
        setConfig(cfg);
        setHasRealConfig(true);
        setWhatsappConfig(waCfg);
        setLoadError(null);
      } catch {
        // Still unable to reach DB; keep banner visible
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
    };
  }, [loadError]);

  const handleSubmitQuiz = useCallback(async () => {
    const activeSession = sessionRef.current;
    const activeQuestions = questionsRef.current;
    if (!activeSession || activeQuestions.length === 0) return;
    if (autoSubmittingRef.current) return;
    autoSubmittingRef.current = true;
    setActionError(null);
    setStage('submitting');

    try {
      const summary = await submitQuizAttemptAtomic(
        activeSession,
        activeQuestions,
        configRef.current.timezone
      );
      setCompletedSummary(summary);
      setSession(null);
      setRemainingSeconds(null);
      setStage('complete');
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_COMPLETED_TODAY') {
        setBlockedPhone(activeSession.participant.displayPhone);
        setSession(null);
        setStage('blocked');
      } else {
        setActionError(getFriendlyFirebaseError(err));
        setStage('quiz');
      }
    } finally {
      autoSubmittingRef.current = false;
    }
  }, []);

  const moveToQuestion = useCallback((nextIdx: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const clamped = Math.max(0, Math.min(prev.questionIds.length - 1, nextIdx));
      const updated: InProgressQuizSession = {
        ...prev,
        currentIndex: clamped,
        questionStartedAtMs: Date.now(),
      };
      saveDraft(updated);
      return updated;
    });
  }, []);

  // Countdown timer effect (supports TOTAL and PER_QUESTION)
  useEffect(() => {
    if (stage !== 'quiz' || !session || session.timerMode === 'OFF' || session.timerSeconds <= 0) {
      setRemainingSeconds(null);
      return;
    }

    const computeRemaining = (): number => {
      const now = Date.now();
      if (session.timerMode === 'TOTAL') {
        const elapsed = Math.floor((now - session.startedAtMs) / 1000);
        return Math.max(0, session.timerSeconds - elapsed);
      }
      const elapsedQ = Math.floor((now - session.questionStartedAtMs) / 1000);
      return Math.max(0, session.timerSeconds - elapsedQ);
    };

    const initial = computeRemaining();
    setRemainingSeconds(initial);

    if (initial <= 0) {
      if (session.timerMode === 'TOTAL') {
        handleSubmitQuiz();
      } else if (session.currentIndex < questions.length - 1) {
        moveToQuestion(session.currentIndex + 1);
      } else {
        handleSubmitQuiz();
      }
      return;
    }

    const timer = window.setInterval(() => {
      const left = computeRemaining();
      setRemainingSeconds(left);
      if (left <= 0) {
        window.clearInterval(timer);
        if (session.timerMode === 'TOTAL') {
          handleSubmitQuiz();
        } else if (session.currentIndex < questions.length - 1) {
          moveToQuestion(session.currentIndex + 1);
        } else {
          handleSubmitQuiz();
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    stage,
    session?.timerMode,
    session?.timerSeconds,
    session?.startedAtMs,
    session?.questionStartedAtMs,
    session?.currentIndex,
    questions.length,
    handleSubmitQuiz,
    moveToQuestion,
  ]);

  const validateRegistration = (): ParticipantDetails | null => {
    const errors: FormErrors = {};
    const trimmedName = name.trim();
    const parsedAge = Number(age);
    const trimmedPhone = phone.trim();
    const normalizedPhone = normalizePhoneNumber(trimmedPhone);

    if (trimmedName.length < VALIDATION_LIMITS.NAME_MIN) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    } else if (trimmedName.length > VALIDATION_LIMITS.NAME_MAX) {
      errors.name = `Name cannot exceed ${VALIDATION_LIMITS.NAME_MAX} characters.`;
    }

    if (
      !age.trim() ||
      !Number.isInteger(parsedAge) ||
      parsedAge < VALIDATION_LIMITS.AGE_MIN ||
      parsedAge > VALIDATION_LIMITS.AGE_MAX
    ) {
      errors.age = `Enter a whole number between ${VALIDATION_LIMITS.AGE_MIN} and ${VALIDATION_LIMITS.AGE_MAX}.`;
    }

    if (!trimmedPhone) {
      errors.phone = 'Please enter your phone number.';
    } else if (!isValidNormalizedPhone(normalizedPhone)) {
      errors.phone = 'Please use a valid 10-digit phone number (starting with 6–9).';
    }

    if (!gender) {
      errors.gender = 'Please select an option.';
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0 || !gender) {
      return null;
    }

    return {
      name: trimmedName,
      age: parsedAge,
      displayPhone: trimmedPhone.slice(0, VALIDATION_LIMITS.DISPLAY_PHONE_MAX),
      normalizedPhone,
      gender,
    };
  };

  const handlePhoneBlur = async () => {
    const normalized = normalizePhoneNumber(phone);
    if (!normalized) return;

    if (normalized.length !== 10 || !isValidNormalizedPhone(normalized)) {
      setFormErrors((prev) => ({
        ...prev,
        phone: 'Please use a valid 10-digit phone number (starting with 6–9).',
      }));
      return;
    }

    setFormErrors((prev) => (prev.phone ? { ...prev, phone: undefined } : prev));

    const startKey = buildSessionKey(normalized, dateKey);
    if (capturedStartsRef.current.has(startKey)) return;
    capturedStartsRef.current.add(startKey);

    const parsedAge = Number(age);
    const validAge =
      Number.isInteger(parsedAge) &&
      parsedAge >= VALIDATION_LIMITS.AGE_MIN &&
      parsedAge <= VALIDATION_LIMITS.AGE_MAX
        ? parsedAge
        : undefined;

    await recordQuizStart(
      {
        normalizedPhone: normalized,
        displayPhone: normalized,
        name: name.trim(),
        age: validAge,
        gender,
      },
      dateKey
    );
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const participant = validateRegistration();
    if (!participant) return;

    setStarting(true);
    try {
      const freshConfig = await getQuizConfig();
      setConfig(freshConfig);
      const todayKey = getDateKeyInTimezone(freshConfig.timezone);

      // Step 1: check non-PII attempt lock before starting
      const locked = await hasAttemptedToday(participant.normalizedPhone, todayKey);
      if (locked) {
        setBlockedPhone(participant.displayPhone);
        setStage('blocked');
        return;
      }

      // Step 1b: capture participant details immediately (write-once, non-blocking)
      // so contact details are retained even if the user closes before submitting.
      // Does NOT create an attemptLock, so resuming/retaking before submission stays allowed.
      void recordQuizStart(participant, todayKey);

      // Step 2: start fresh or resume local draft for exact same questions
      const result = await startOrResumeQuizSession(participant, freshConfig);
      setSession(result.session);
      setQuestions(result.questions);
      setResumedNotice(result.resumed);
      setStage('quiz');
    } catch (err) {
      setActionError(getFriendlyFirebaseError(err));
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (canonicalOptionIndex: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextAnswers = [...prev.answers];
      nextAnswers[prev.currentIndex] = canonicalOptionIndex;
      const updated: InProgressQuizSession = {
        ...prev,
        answers: nextAnswers,
      };
      saveDraft(updated);
      return updated;
    });
  };

  const currentQuestion = session ? questions[session.currentIndex] : undefined;
  const currentOptionOrder = session
    ? session.optionOrders[session.currentIndex] ?? [0, 1, 2, 3]
    : [0, 1, 2, 3];
  const currentSelectedCanonical = session
    ? session.answers[session.currentIndex] ?? -1
    : -1;
  const answeredCount = session
    ? session.answers.filter((a) => a >= 0).length
    : 0;
  const totalCount = questions.length;
  const progressPercent =
    session && totalCount > 0
      ? ((session.currentIndex + 1) / totalCount) * 100
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader activeRoute="quiz" />

      <main
        className={`flex-1 mx-auto w-full max-w-2xl px-4 sm:px-6 ${
          stage === 'complete' ? 'py-5 sm:py-10' : 'py-8 sm:py-12'
        }`}
      >
        {stage === 'loading' && <QuizLoadingSkeleton />}

        {stage === 'register' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <div className="mb-7">
              <ThemeHeroBanner />
              {effectiveGreeting && !themeMeta.bannerImage && (
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{effectiveGreeting}</span>
                </div>
              )}
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                {formatReadableDate(dateKey)}
                {hasRealConfig && (
                  <>
                    <span className="mx-2" aria-hidden="true">·</span>
                    {config.questionCount} questions
                    {config.timerMode !== 'OFF' && config.timerSeconds > 0 && (
                      <>
                        <span className="mx-2" aria-hidden="true">·</span>
                        {config.timerMode === 'PER_QUESTION'
                          ? `${config.timerSeconds}s per question`
                          : `${Math.round(config.timerSeconds / 60)} min total`}
                      </>
                    )}
                  </>
                )}
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink [text-wrap:balance]">
                Today’s Daily Quiz
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-ink-secondary leading-relaxed max-w-[60ch]">
                Enter your details below to begin. One completed attempt is recorded per phone number each day.
              </p>
              <ThemeDivider className="mt-5" />
            </div>

            {(loadError || actionError) && (
              <StatusBanner
                tone="error"
                message={actionError || loadError || ''}
                className="mb-6"
              />
            )}

            <form
              onSubmit={handleStart}
              autoComplete="on"
              noValidate
              className="theme-card rounded-2xl border p-5 sm:p-8"
            >
              <ThemeCardCorners />
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="participant-name"
                    className="block text-sm font-medium text-ink"
                  >
                    Full name
                  </label>
                  <input
                    id="participant-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (formErrors.name) setFormErrors((f) => ({ ...f, name: undefined }));
                    }}
                    placeholder="e.g., Aarav Sharma"
                    className={`mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors ${
                      formErrors.name ? 'border-[#DC2626]' : 'border-border-strong'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="mt-1.5 text-xs text-[#991B1B]">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="participant-phone"
                    className="block text-sm font-medium text-ink"
                  >
                    Phone number
                  </label>
                  <input
                    id="participant-phone"
                    name="tel"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      const digitsOnly = normalizePhoneNumber(e.target.value).slice(0, 10);
                      setPhone(digitsOnly);
                      if (formErrors.phone) setFormErrors((f) => ({ ...f, phone: undefined }));
                    }}
                    onBlur={handlePhoneBlur}
                    placeholder="e.g., 9876543210"
                    className={`mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink font-mono tabular-nums placeholder:font-sans placeholder:text-ink-muted transition-colors ${
                      formErrors.phone ? 'border-[#DC2626]' : 'border-border-strong'
                    }`}
                  />
                  {formErrors.phone ? (
                    <p className="mt-1.5 text-xs text-[#991B1B]">{formErrors.phone}</p>
                  ) : normalizedPhonePreview.length === 10 &&
                    !isValidNormalizedPhone(normalizedPhonePreview) ? (
                    <p className="mt-1.5 text-xs text-[#991B1B]">
                      Please use a valid 10-digit phone number (starting with 6–9).
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="participant-age"
                      className="block text-sm font-medium text-ink"
                    >
                      Age
                    </label>
                    <input
                      id="participant-age"
                      name="age"
                      type="number"
                      inputMode="numeric"
                      min={VALIDATION_LIMITS.AGE_MIN}
                      max={VALIDATION_LIMITS.AGE_MAX}
                      step={1}
                      value={age}
                      onChange={(e) => {
                        setAge(e.target.value);
                        if (formErrors.age) setFormErrors((f) => ({ ...f, age: undefined }));
                      }}
                      placeholder="e.g., 28"
                      className={`mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink tabular-nums placeholder:text-ink-muted transition-colors ${
                        formErrors.age ? 'border-[#DC2626]' : 'border-border-strong'
                      }`}
                    />
                    {formErrors.age && (
                      <p className="mt-1.5 text-xs text-[#991B1B]">{formErrors.age}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="participant-gender"
                      className="block text-sm font-medium text-ink"
                    >
                      Gender
                    </label>
                    <select
                      id="participant-gender"
                      name="gender"
                      value={gender}
                      onChange={(e) => {
                        setGender(e.target.value as GenderOption);
                        if (formErrors.gender) setFormErrors((f) => ({ ...f, gender: undefined }));
                      }}
                      className={`mt-1.5 block w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors ${
                        formErrors.gender ? 'border-[#DC2626]' : 'border-border-strong'
                      }`}
                    >
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {formErrors.gender && (
                      <p className="mt-1.5 text-xs text-[#991B1B]">{formErrors.gender}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-7 pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-xs text-ink-muted">
                  Your score is shown immediately upon submission.
                </p>
                <button
                  type="submit"
                  disabled={starting}
                  className="theme-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
                >
                  {starting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Checking…
                    </>
                  ) : (
                    <>
                      Start Daily Quiz
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <InstallAppButton className="mt-5" label="Install App on Home Screen" />
          </motion.div>
        )}

        {stage === 'blocked' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="theme-card rounded-2xl border p-8 sm:p-10 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-serif text-2xl sm:text-3xl font-medium text-ink [text-wrap:balance]">
              You have already completed today’s quiz
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-secondary max-w-md mx-auto">
              An attempt for{' '}
              <span className="font-mono tabular-nums text-ink">
                {blockedPhone || 'this phone number'}
              </span>{' '}
              has already been recorded for{' '}
              <span className="font-medium text-ink">{formatReadableDate(dateKey)}</span>.
              Please come back tomorrow for a fresh set of questions.
            </p>
            <p className="mt-2 text-xs text-ink-muted">
              Daily reset follows {config.timezone}.
            </p>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setStage('register');
              }}
              className="mt-7 inline-flex min-h-[42px] items-center justify-center rounded-lg border border-border-strong bg-surface px-5 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              Use a different phone number
            </button>
          </motion.div>
        )}

        {(stage === 'quiz' || stage === 'submitting') && session && currentQuestion && (
          <div>
            {resumedNotice && (
              <StatusBanner
                tone="info"
                message="Resumed your in-progress quiz session with the same questions and saved answers."
                className="mb-5"
              />
            )}

            {actionError && (
              <StatusBanner tone="error" message={actionError} className="mb-5" />
            )}

            {/* Progress Header */}
            <div className="mb-5 flex items-center justify-between gap-4">
              <div className="text-sm font-medium text-ink tabular-nums">
                Question {session.currentIndex + 1} of {totalCount}
                <span className="mx-2 text-border-strong" aria-hidden="true">·</span>
                <span className="font-normal text-ink-muted">
                  {answeredCount} answered
                </span>
              </div>

              {remainingSeconds !== null && (
                <div
                  className={`inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums ${
                    remainingSeconds <= 15 ? 'text-[#991B1B]' : 'text-accent'
                  }`}
                  aria-live="polite"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span>{formatCountdown(remainingSeconds)}</span>
                </div>
              )}
            </div>

            <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </div>

            {/* Question Card with smooth transition */}
            <div className="overflow-x-clip -mx-1.5 px-1.5 py-2">
            <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="theme-card rounded-2xl border p-5 sm:p-8"
            >
              <ThemeCardCorners />
              {(currentQuestion.category || currentQuestion.difficulty) && (
                <p className="mb-3 inline-flex items-center rounded-full border border-border bg-surface-muted/70 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                  {[currentQuestion.category, currentQuestion.difficulty]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}

              <h2 className="font-serif text-xl sm:text-2xl font-medium leading-relaxed text-ink">
                {currentQuestion.text}
              </h2>

              <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
                {currentOptionOrder.map((canonicalIdx, displayIdx) => {
                  const optionText = currentQuestion.options[canonicalIdx];
                  const isSelected = currentSelectedCanonical === canonicalIdx;
                  const letter = String.fromCharCode(65 + displayIdx);

                  return (
                    <motion.button
                      key={`${currentQuestion.id}-${canonicalIdx}`}
                      whileTap={{ scale: 0.99 }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={stage === 'submitting'}
                      onClick={() => handleSelectOption(canonicalIdx)}
                      className={`theme-option w-full min-h-[52px] flex items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-accent bg-accent-soft text-ink shadow-xs'
                          : 'border-border bg-surface text-ink hover:border-border-strong hover:bg-surface-muted/60'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-medium ${
                          isSelected
                            ? 'border-accent bg-accent text-accent-fg'
                            : 'border-border-strong bg-surface text-ink-secondary'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm sm:text-[15px] leading-relaxed">
                        {optionText}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Navigation Footer */}
              <div className="mt-8 pt-5 border-t border-border flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => moveToQuestion(session.currentIndex - 1)}
                  disabled={session.currentIndex === 0 || stage === 'submitting'}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </button>

                {session.currentIndex < totalCount - 1 ? (
                  <button
                    type="button"
                    onClick={() => moveToQuestion(session.currentIndex + 1)}
                    disabled={stage === 'submitting'}
                    className="theme-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    disabled={stage === 'submitting'}
                    className="theme-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
                  >
                    {stage === 'submitting' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Submitting…
                      </>
                    ) : (
                      'Submit Quiz'
                    )}
                  </button>
                )}
              </div>
            </motion.div>
            </AnimatePresence>
            </div>

            {/* Subtle Question Jumper */}
            <div className="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Question navigator">
              {questions.map((q, idx) => {
                const answered = (session.answers[idx] ?? -1) >= 0;
                const isCurrent = idx === session.currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => moveToQuestion(idx)}
                    disabled={stage === 'submitting'}
                    aria-label={`Go to question ${idx + 1}${answered ? ' (answered)' : ''}`}
                    className={`h-8 w-8 rounded-md font-mono text-xs tabular-nums transition-colors border ${
                      isCurrent
                        ? 'border-accent bg-accent text-accent-fg'
                        : answered
                          ? 'border-border-strong bg-accent-soft text-accent'
                          : 'border-border bg-surface text-ink-muted hover:border-border-strong'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {stage === 'complete' && completedSummary && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="space-y-5"
          >
            <div className="theme-card rounded-2xl border p-5 sm:p-8 text-center">
              <ThemeCardCorners />
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#166534]">
                <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-xs text-ink-muted">
                {formatReadableDate(completedSummary.dateKey)}
                <span className="mx-1.5" aria-hidden="true">·</span>
                Quiz completed
              </p>
              <h1 className="mt-0.5 font-serif text-2xl sm:text-3xl font-medium text-ink leading-tight">
                Thank you, {completedSummary.participantName}
              </h1>

              {isFullScore && (
                <motion.div
                  initial={{ scale: 0.65, opacity: 0, y: 6 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 18, delay: 0.15 }}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-0.5 text-xs font-semibold text-[#92400E]"
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Leaderboard Topper
                </motion.div>
              )}

              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-6 border-t border-b border-border py-3.5 sm:py-5">
                <div>
                  <p className="text-[11px] sm:text-xs text-ink-muted">Score</p>
                  <p className="mt-0.5 font-mono text-lg sm:text-2xl font-semibold text-ink tabular-nums whitespace-nowrap">
                    {completedSummary.score}/{completedSummary.totalQuestions}
                  </p>
                </div>
                <div className="border-x border-border px-1">
                  <p className="text-[11px] sm:text-xs text-ink-muted">Percentage</p>
                  <p className="mt-0.5 font-mono text-lg sm:text-2xl font-semibold text-ink tabular-nums whitespace-nowrap">
                    {Number.isInteger(completedSummary.percentage)
                      ? `${completedSummary.percentage}%`
                      : `${completedSummary.percentage.toFixed(1)}%`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-ink-muted">Time taken</p>
                  <p className="mt-0.5 font-mono text-lg sm:text-2xl font-semibold text-ink tabular-nums whitespace-nowrap">
                    {formatDuration(completedSummary.durationSeconds)}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs sm:text-sm text-ink-secondary">
                Response recorded. Come back tomorrow ({completedSummary.timezone}) for the next daily quiz.
              </p>

              {/* Highlighted WhatsApp Group CTA */}
              {whatsappConfig.enabled && whatsappConfig.groupUrl && (
                <div className="mt-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 sm:p-4">
                  <p className="text-xs font-medium text-[#166534]">
                    Join our WhatsApp group for daily quiz reminders &amp; updates
                  </p>
                  <a
                    href={whatsappConfig.groupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#14532D] text-center"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Join Our WhatsApp Group</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}

              {/* Share Score buttons side-by-side */}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs sm:text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Share Score</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyScore}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs sm:text-sm font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap"
                >
                  {copiedScore ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#166534]" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Copy Score</span>
                    </>
                  )}
                </button>
              </div>

              <InstallAppButton className="mt-3" label="Install App for Daily Quiz" />
            </div>

            {completedSummary.showAnswerReview &&
              completedSummary.reviewItems &&
              completedSummary.reviewItems.length > 0 && (
                <section className="theme-card rounded-2xl border p-5 sm:p-8">
                  <h2 className="text-base font-semibold text-ink">
                    Answer review
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Tap any question to view your answer, the correct answer, and explanation.
                  </p>

                  <div className="mt-5 divide-y divide-border">
                    {completedSummary.reviewItems.map((item, idx) => {
                      const isExpanded = openReviewId === item.questionId;
                      return (
                        <div key={item.questionId} className="py-3.5 first:pt-0 last:pb-0">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReviewId((prev) =>
                                prev === item.questionId ? null : item.questionId
                              )
                            }
                            aria-expanded={isExpanded}
                            className="flex w-full items-start justify-between gap-3 text-left"
                          >
                            <p className="font-serif text-sm sm:text-base text-ink leading-relaxed">
                              <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">
                                {idx + 1}.
                              </span>
                              {item.text}
                            </p>
                            <span className="flex shrink-0 items-center gap-2 pt-0.5">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-medium ${
                                  item.isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                                }`}
                              >
                                {item.isCorrect ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Correct</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Incorrect</span>
                                  </>
                                )}
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.22, ease: 'easeOut' }}
                                className="overflow-hidden"
                              >
                                <div className="mt-2.5 space-y-1 pl-6 text-sm pb-1">
                                  <p className="text-ink-secondary">
                                    Your answer:{' '}
                                    <span className="font-medium text-ink">
                                      {item.selectedIndex >= 0
                                        ? item.options[item.selectedIndex]
                                        : 'Unanswered'}
                                    </span>
                                  </p>
                                  {!item.isCorrect && (
                                    <p className="text-[#166534]">
                                      Correct answer:{' '}
                                      <span className="font-medium">
                                        {item.options[item.correctIndex]}
                                      </span>
                                    </p>
                                  )}
                                  {item.explanation && (
                                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                                      {item.explanation}
                                    </p>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
          </motion.div>
        )}
      </main>
    </div>
  );
}
