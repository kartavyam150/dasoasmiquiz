import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_THEME_CONFIG,
  isValidThemeId,
  type ThemeConfig,
  type ThemeSchedule,
} from '../types/theme';
import {
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_WHATSAPP_CONFIG,
  type CompletedQuizSummary,
  type DailySet,
  type InProgressQuizSession,
  type ParticipantDetails,
  type Question,
  type QuizConfig,
  type WhatsappConfig,
} from '../types/quiz';
import {
  getDateKeyInTimezone,
  getPreviousDateKey,
  isValidNormalizedPhone,
  normalizePhoneNumber,
  shuffleArray,
} from '../utils/quizUtils';

const DRAFT_PREFIX = 'daymark_draft_';
const SEEN_PREFIX = 'daymark_seen_';
const LAST_PHONE_KEY = 'daymark_last_phone';

function getDraftStorageKey(sessionKey: string): string {
  return `${DRAFT_PREFIX}${sessionKey}`;
}

function getSeenStorageKey(normalizedPhone: string): string {
  return `${SEEN_PREFIX}${normalizedPhone}`;
}

export function buildSessionKey(normalizedPhone: string, dateKey: string): string {
  return `${normalizedPhone}_${dateKey}`;
}

export function getSavedDraft(sessionKey: string): InProgressQuizSession | null {
  try {
    const raw = localStorage.getItem(getDraftStorageKey(sessionKey));
    if (!raw) return null;
    return JSON.parse(raw) as InProgressQuizSession;
  } catch {
    return null;
  }
}

export function saveDraft(session: InProgressQuizSession): void {
  try {
    localStorage.setItem(getDraftStorageKey(session.key), JSON.stringify(session));
    localStorage.setItem(LAST_PHONE_KEY, session.participant.normalizedPhone);
  } catch {
    // Ignore storage quota errors safely
  }
}

export function clearDraft(sessionKey: string): void {
  try {
    localStorage.removeItem(getDraftStorageKey(sessionKey));
  } catch {
    // Ignore
  }
}

export function getLastUsedPhone(): string | null {
  try {
    return localStorage.getItem(LAST_PHONE_KEY);
  } catch {
    return null;
  }
}

function getSeenQuestionHistory(normalizedPhone: string): { id: string; lastUsedDay: string }[] {
  try {
    const raw = localStorage.getItem(getSeenStorageKey(normalizedPhone));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordSeenQuestions(
  normalizedPhone: string,
  questionIds: string[],
  dateKey: string
): void {
  try {
    const existing = getSeenQuestionHistory(normalizedPhone);
    const byId = new Map<string, string>();
    for (const item of existing) {
      byId.set(item.id, item.lastUsedDay);
    }
    for (const id of questionIds) {
      byId.set(id, dateKey);
    }
    const updated = Array.from(byId.entries())
      .map(([id, lastUsedDay]) => ({ id, lastUsedDay }))
      .sort((a, b) => b.lastUsedDay.localeCompare(a.lastUsedDay))
      .slice(0, 200);
    localStorage.setItem(getSeenStorageKey(normalizedPhone), JSON.stringify(updated));
  } catch {
    // Ignore storage errors safely
  }
}

const THEME_CONFIG_CACHE_KEY = 'dasoasmi_theme_config_cache';

export function readCachedThemeConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_CONFIG_CACHE_KEY);
    if (!raw) return { ...DEFAULT_THEME_CONFIG };
    const data = JSON.parse(raw) as Partial<ThemeConfig>;
    const activeTheme = isValidThemeId(data.activeTheme)
      ? data.activeTheme
      : DEFAULT_THEME_CONFIG.activeTheme;
    const rawAllowed = Array.isArray(data.allowedThemes)
      ? data.allowedThemes.filter((id): id is typeof activeTheme => isValidThemeId(id))
      : [activeTheme];
    const allowedSet = new Set(rawAllowed);
    allowedSet.add(activeTheme);
    const rawSchedules = Array.isArray(data.schedules)
      ? data.schedules
          .filter(
            (s): s is ThemeSchedule =>
              Boolean(s) &&
              typeof s === 'object' &&
              typeof s.id === 'string' &&
              isValidThemeId(s.themeId) &&
              typeof s.startDate === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(s.startDate) &&
              typeof s.endDate === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(s.endDate) &&
              typeof s.enabled === 'boolean'
          )
          .slice(0, 20)
      : [];
    return {
      activeTheme,
      allowUserOverride:
        typeof data.allowUserOverride === 'boolean'
          ? data.allowUserOverride
          : DEFAULT_THEME_CONFIG.allowUserOverride,
      allowedThemes: Array.from(allowedSet),
      greeting: typeof data.greeting === 'string' ? data.greeting.trim() : '',
      schedules: rawSchedules,
      updatedAt: null,
    };
  } catch {
    return { ...DEFAULT_THEME_CONFIG };
  }
}

export function writeCachedThemeConfig(config: ThemeConfig): void {
  try {
    localStorage.setItem(
      THEME_CONFIG_CACHE_KEY,
      JSON.stringify({
        activeTheme: config.activeTheme,
        allowUserOverride: Boolean(config.allowUserOverride),
        allowedThemes: config.allowedThemes,
        greeting: config.greeting,
        schedules: config.schedules ?? [],
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export async function getThemeConfig(): Promise<ThemeConfig> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'themeConfig'));
    if (!snap.exists()) {
      return readCachedThemeConfig();
    }
    const data = snap.data() as Partial<ThemeConfig>;
    const activeTheme = isValidThemeId(data.activeTheme)
      ? data.activeTheme
      : DEFAULT_THEME_CONFIG.activeTheme;
    const rawAllowed = Array.isArray(data.allowedThemes)
      ? data.allowedThemes.filter((id): id is typeof activeTheme => isValidThemeId(id))
      : [activeTheme];
    const allowedSet = new Set(rawAllowed);
    allowedSet.add(activeTheme);
    const rawSchedules = Array.isArray(data.schedules)
      ? data.schedules
          .filter(
            (s): s is ThemeSchedule =>
              Boolean(s) &&
              typeof s === 'object' &&
              typeof s.id === 'string' &&
              isValidThemeId(s.themeId) &&
              typeof s.startDate === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(s.startDate) &&
              typeof s.endDate === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(s.endDate) &&
              typeof s.enabled === 'boolean'
          )
          .slice(0, 20)
      : [];
    const resolved: ThemeConfig = {
      activeTheme,
      allowUserOverride:
        typeof data.allowUserOverride === 'boolean'
          ? data.allowUserOverride
          : DEFAULT_THEME_CONFIG.allowUserOverride,
      allowedThemes: Array.from(allowedSet),
      greeting: typeof data.greeting === 'string' ? data.greeting.trim() : '',
      schedules: rawSchedules,
      updatedAt: data.updatedAt ?? null,
    };
    writeCachedThemeConfig(resolved);
    return resolved;
  } catch {
    return readCachedThemeConfig();
  }
}

const QUIZ_CONFIG_CACHE_KEY = 'dasoasmi_quiz_config_cache';
const WHATSAPP_CONFIG_CACHE_KEY = 'dasoasmi_whatsapp_config_cache';

function normalizeQuizConfigData(data: Partial<QuizConfig>): QuizConfig {
  return {
    questionCount:
      typeof data.questionCount === 'number'
        ? Math.min(20, Math.max(10, Math.round(data.questionCount)))
        : DEFAULT_QUIZ_CONFIG.questionCount,
    distributionMode:
      data.distributionMode === 'RANDOM_PER_USER'
        ? 'RANDOM_PER_USER'
        : 'SAME_FOR_ALL',
    shuffleQuestions:
      typeof data.shuffleQuestions === 'boolean'
        ? data.shuffleQuestions
        : DEFAULT_QUIZ_CONFIG.shuffleQuestions,
    shuffleOptions:
      typeof data.shuffleOptions === 'boolean'
        ? data.shuffleOptions
        : DEFAULT_QUIZ_CONFIG.shuffleOptions,
    showAnswerReview:
      typeof data.showAnswerReview === 'boolean'
        ? data.showAnswerReview
        : DEFAULT_QUIZ_CONFIG.showAnswerReview,
    timerMode:
      data.timerMode === 'PER_QUESTION' || data.timerMode === 'TOTAL'
        ? data.timerMode
        : 'OFF',
    timerSeconds:
      typeof data.timerSeconds === 'number' ? Math.max(0, data.timerSeconds) : 0,
    timezone:
      typeof data.timezone === 'string' && data.timezone.trim()
        ? data.timezone.trim()
        : DEFAULT_QUIZ_CONFIG.timezone,
    updatedAt: null,
  };
}

export function readCachedQuizConfig(): { config: QuizConfig; hasCache: boolean } {
  try {
    const raw = localStorage.getItem(QUIZ_CONFIG_CACHE_KEY);
    if (!raw) return { config: { ...DEFAULT_QUIZ_CONFIG }, hasCache: false };
    return {
      config: normalizeQuizConfigData(JSON.parse(raw) as Partial<QuizConfig>),
      hasCache: true,
    };
  } catch {
    return { config: { ...DEFAULT_QUIZ_CONFIG }, hasCache: false };
  }
}

export function readCachedWhatsappConfig(): WhatsappConfig {
  try {
    const raw = localStorage.getItem(WHATSAPP_CONFIG_CACHE_KEY);
    if (!raw) return { ...DEFAULT_WHATSAPP_CONFIG };
    const data = JSON.parse(raw) as Partial<WhatsappConfig>;
    return {
      groupUrl:
        typeof data.groupUrl === 'string'
          ? data.groupUrl.trim()
          : DEFAULT_WHATSAPP_CONFIG.groupUrl,
      enabled:
        typeof data.enabled === 'boolean'
          ? data.enabled
          : DEFAULT_WHATSAPP_CONFIG.enabled,
      updatedAt: null,
    };
  } catch {
    return { ...DEFAULT_WHATSAPP_CONFIG };
  }
}

export async function getWhatsappConfig(): Promise<WhatsappConfig> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'whatsappConfig'));
    if (!snap.exists()) {
      return readCachedWhatsappConfig();
    }
    const data = snap.data() as Partial<WhatsappConfig>;
    const resolved: WhatsappConfig = {
      groupUrl:
        typeof data.groupUrl === 'string'
          ? data.groupUrl.trim()
          : DEFAULT_WHATSAPP_CONFIG.groupUrl,
      enabled:
        typeof data.enabled === 'boolean'
          ? data.enabled
          : DEFAULT_WHATSAPP_CONFIG.enabled,
      updatedAt: data.updatedAt ?? null,
    };
    try {
      localStorage.setItem(
        WHATSAPP_CONFIG_CACHE_KEY,
        JSON.stringify({ groupUrl: resolved.groupUrl, enabled: resolved.enabled })
      );
    } catch {
      // Ignore storage errors
    }
    return resolved;
  } catch {
    return readCachedWhatsappConfig();
  }
}

export async function getQuizConfig(): Promise<QuizConfig> {
  const path = 'settings/quizConfig';
  try {
    const snap = await getDoc(doc(db, 'settings', 'quizConfig'));
    if (!snap.exists()) {
      const cached = readCachedQuizConfig();
      return cached.hasCache ? cached.config : { ...DEFAULT_QUIZ_CONFIG };
    }
    const data = snap.data() as Partial<QuizConfig>;
    const normalized = normalizeQuizConfigData(data);
    try {
      localStorage.setItem(QUIZ_CONFIG_CACHE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors
    }
    return {
      ...normalized,
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function hasAttemptedToday(
  normalizedPhone: string,
  dateKey: string
): Promise<boolean> {
  const lockId = buildSessionKey(normalizedPhone, dateKey);
  const path = `attemptLocks/${lockId}`;
  try {
    const snap = await getDoc(doc(db, 'attemptLocks', lockId));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Records participant contact details (phone + any filled fields) immediately
 * on valid phone blur or when starting today's quiz, so admins still have the
 * number even if the user leaves before submitting.
 * Never throws so quiz participation is never blocked by transient/duplicate errors.
 */
export async function recordQuizStart(
  participant: {
    normalizedPhone: string;
    displayPhone: string;
    name?: string;
    age?: number;
    gender?: ParticipantDetails['gender'] | '';
  },
  dateKey: string
): Promise<void> {
  const normalizedPhone = normalizePhoneNumber(participant.normalizedPhone);
  if (normalizedPhone.length !== 10 || !isValidNormalizedPhone(normalizedPhone)) {
    return;
  }

  const startId = buildSessionKey(normalizedPhone, dateKey);
  const payload: Record<string, unknown> = {
    normalizedPhone,
    displayPhone: (participant.displayPhone || normalizedPhone).trim().slice(0, 24),
    dateKey,
    startedAt: serverTimestamp(),
  };

  const trimmedName = (participant.name ?? '').trim().slice(0, 120);
  if (trimmedName.length >= 1) {
    payload.name = trimmedName;
  }
  if (
    typeof participant.age === 'number' &&
    Number.isInteger(participant.age) &&
    participant.age >= 5 &&
    participant.age <= 120
  ) {
    payload.age = participant.age;
  }
  if (participant.gender === 'Male' || participant.gender === 'Female') {
    payload.gender = participant.gender;
  }

  try {
    await setDoc(doc(db, 'quizStarts', startId), payload);
  } catch {
    // Ignore if already recorded today or rules are not yet published
  }
}

export async function fetchActiveQuestions(): Promise<Question[]> {
  const path = 'questions';
  try {
    const q = query(
      collection(db, 'questions'),
      where('isActive', '==', true),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Question, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchQuestionsByIds(ids: string[]): Promise<Question[]> {
  if (ids.length === 0) return [];
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'questions', id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<Question, 'id'>) };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `questions/${id}`);
      }
    })
  );
  return results.filter((q): q is Question => q !== null);
}

/**
 * Selects question IDs prioritizing unused questions first, then least-recently-used
 * questions if the active pool is smaller than needed (pool exhaustion fallback).
 */
export function selectQuestionsWithFreshness(
  activeQuestions: Question[],
  desiredCount: number,
  excludedIds: Set<string>,
  lastUsedMap: Map<string, string>
): { selectedIds: string[]; usedFallback: boolean } {
  const target = Math.min(desiredCount, activeQuestions.length);
  const unused = shuffleArray(activeQuestions.filter((q) => !excludedIds.has(q.id)));

  if (unused.length >= target) {
    return {
      selectedIds: unused.slice(0, target).map((q) => q.id),
      usedFallback: false,
    };
  }

  // Pool exhaustion fallback: fill remaining slots with least-recently-used questions
  const pickedIds = unused.map((q) => q.id);
  const pickedSet = new Set(pickedIds);
  const remainingNeeded = target - pickedIds.length;

  const fallbackCandidates = activeQuestions
    .filter((q) => !pickedSet.has(q.id))
    .sort((a, b) => {
      const aDay = lastUsedMap.get(a.id) ?? '0000-00-00';
      const bDay = lastUsedMap.get(b.id) ?? '0000-00-00';
      if (aDay !== bDay) return aDay.localeCompare(bDay);
      return Math.random() - 0.5;
    });

  for (let i = 0; i < Math.min(remainingNeeded, fallbackCandidates.length); i++) {
    pickedIds.push(fallbackCandidates[i].id);
  }

  return {
    selectedIds: pickedIds,
    usedFallback: remainingNeeded > 0,
  };
}

export async function getOrCreateDailySet(
  dateKey: string,
  config: QuizConfig,
  activeQuestions?: Question[]
): Promise<{ dailySet: DailySet; usedFallback: boolean }> {
  const path = `dailySets/${dateKey}`;
  try {
    const existingSnap = await getDoc(doc(db, 'dailySets', dateKey));
    if (existingSnap.exists()) {
      return {
        dailySet: existingSnap.data() as DailySet,
        usedFallback: false,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const pool = activeQuestions ?? (await fetchActiveQuestions());
  if (pool.length === 0) {
    throw new Error(
      'No active questions are available yet. Please ask the administrator to add questions.'
    );
  }

  // Check yesterday's locked set to guarantee day-over-day freshness
  const yesterdayKey = getPreviousDateKey(dateKey, 1);
  const excludedIds = new Set<string>();
  const lastUsedMap = new Map<string, string>();

  try {
    const prevSnap = await getDoc(doc(db, 'dailySets', yesterdayKey));
    if (prevSnap.exists()) {
      const prev = prevSnap.data() as DailySet;
      for (const qId of prev.questionIds ?? []) {
        excludedIds.add(qId);
        lastUsedMap.set(qId, yesterdayKey);
      }
    }
  } catch {
    // Non-fatal: continue without previous day exclusion if unavailable
  }

  const { selectedIds, usedFallback } = selectQuestionsWithFreshness(
    pool,
    config.questionCount,
    excludedIds,
    lastUsedMap
  );

  try {
    await setDoc(doc(db, 'dailySets', dateKey), {
      dateKey,
      questionIds: selectedIds,
      createdAt: serverTimestamp(),
      mode: 'SAME_FOR_ALL',
    });
    return {
      dailySet: {
        dateKey,
        questionIds: selectedIds,
        mode: 'SAME_FOR_ALL',
      },
      usedFallback,
    };
  } catch {
    // Handle race condition where another participant locked today's set first
    const retrySnap = await getDoc(doc(db, 'dailySets', dateKey));
    if (retrySnap.exists()) {
      return {
        dailySet: retrySnap.data() as DailySet,
        usedFallback: false,
      };
    }
    throw new Error('Unable to initialize today’s quiz set. Please try again.');
  }
}

export async function startOrResumeQuizSession(
  participant: ParticipantDetails,
  config: QuizConfig
): Promise<{
  session: InProgressQuizSession;
  questions: Question[];
  resumed: boolean;
}> {
  const dateKey = getDateKeyInTimezone(config.timezone);
  const sessionKey = buildSessionKey(participant.normalizedPhone, dateKey);

  // Resume existing draft mid-quiz so refreshing cannot swap questions
  const existingDraft = getSavedDraft(sessionKey);
  if (existingDraft && existingDraft.questionIds.length > 0) {
    const draftQuestions = await fetchQuestionsByIds(existingDraft.questionIds);
    if (draftQuestions.length === existingDraft.questionIds.length) {
      return { session: existingDraft, questions: draftQuestions, resumed: true };
    }
    clearDraft(sessionKey);
  }

  const activePool = await fetchActiveQuestions();
  if (activePool.length === 0) {
    throw new Error(
      'Today’s quiz is not ready yet because there are no active questions in the bank.'
    );
  }

  let selectedIds: string[] = [];
  let usedFallback = false;

  if (config.distributionMode === 'SAME_FOR_ALL') {
    const { dailySet, usedFallback: fallback } = await getOrCreateDailySet(
      dateKey,
      config,
      activePool
    );
    usedFallback = fallback;
    selectedIds = [...dailySet.questionIds];
    if (config.shuffleQuestions) {
      selectedIds = shuffleArray(selectedIds);
    }
  } else {
    // RANDOM_PER_USER: exclude locally recorded recent questions for this phone number
    const seenHistory = getSeenQuestionHistory(participant.normalizedPhone);
    const lastUsedMap = new Map<string, string>();
    const excludedIds = new Set<string>();
    const yesterdayKey = getPreviousDateKey(dateKey, 1);

    for (const item of seenHistory) {
      lastUsedMap.set(item.id, item.lastUsedDay);
      if (item.lastUsedDay >= yesterdayKey) {
        excludedIds.add(item.id);
      }
    }

    const picked = selectQuestionsWithFreshness(
      activePool,
      config.questionCount,
      excludedIds,
      lastUsedMap
    );
    selectedIds = picked.selectedIds;
    usedFallback = picked.usedFallback;
  }

  // Ensure every selected question exists
  const byId = new Map(activePool.map((q) => [q.id, q]));
  let orderedQuestions: Question[] = [];
  const missingIds: string[] = [];

  for (const id of selectedIds) {
    const found = byId.get(id);
    if (found) orderedQuestions.push(found);
    else missingIds.push(id);
  }

  if (missingIds.length > 0) {
    const fetchedMissing = await fetchQuestionsByIds(missingIds);
    const missingMap = new Map(fetchedMissing.map((q) => [q.id, q]));
    orderedQuestions = selectedIds
      .map((id) => byId.get(id) ?? missingMap.get(id) ?? null)
      .filter((q): q is Question => q !== null);
  }

  if (orderedQuestions.length === 0) {
    throw new Error('Could not load questions for today’s quiz. Please try again.');
  }

  const finalIds = orderedQuestions.map((q) => q.id);
  const optionOrders = orderedQuestions.map(() =>
    config.shuffleOptions ? shuffleArray([0, 1, 2, 3]) : [0, 1, 2, 3]
  );

  const now = Date.now();
  const session: InProgressQuizSession = {
    key: sessionKey,
    dateKey,
    participant,
    distributionMode: config.distributionMode,
    showAnswerReview: config.showAnswerReview,
    timerMode: config.timerMode,
    timerSeconds: config.timerSeconds,
    questionIds: finalIds,
    optionOrders,
    answers: finalIds.map(() => -1),
    currentIndex: 0,
    startedAtMs: now,
    questionStartedAtMs: now,
    usedPoolExhaustionFallback: usedFallback,
  };

  saveDraft(session);
  return { session, questions: orderedQuestions, resumed: false };
}

export async function submitQuizAttemptAtomic(
  session: InProgressQuizSession,
  questions: Question[],
  timezone: string
): Promise<CompletedQuizSummary> {
  const entryId = session.key;
  const durationSeconds = Math.max(
    1,
    Math.min(86400, Math.round((Date.now() - session.startedAtMs) / 1000))
  );

  const totalQuestions = questions.length;
  let score = 0;
  const reviewItems = questions.map((q, idx) => {
    const selectedIndex =
      typeof session.answers[idx] === 'number' ? session.answers[idx] : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score++;
    return {
      questionId: q.id,
      text: q.text,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const percentage = Number(((score / Math.max(1, totalQuestions)) * 100).toFixed(1));
  const submittedTimestamp = serverTimestamp();

  const batch = writeBatch(db);
  const entryRef = doc(db, 'entries', entryId);
  const lockRef = doc(db, 'attemptLocks', entryId);

  batch.set(entryRef, {
    name: session.participant.name,
    age: session.participant.age,
    normalizedPhone: session.participant.normalizedPhone,
    displayPhone: session.participant.displayPhone,
    gender: session.participant.gender,
    score,
    totalQuestions,
    percentage,
    durationSeconds,
    distributionMode: session.distributionMode,
    dateKey: session.dateKey,
    questionIds: questions.map((q) => q.id),
    answers: questions.map((_, idx) =>
      typeof session.answers[idx] === 'number' ? session.answers[idx] : -1
    ),
    submittedAt: submittedTimestamp,
  });

  // Zero-PII attempt lock written atomically in the exact same batch
  batch.set(lockRef, {
    dateKey: session.dateKey,
    submittedAt: submittedTimestamp,
  });

  try {
    await batch.commit();
  } catch (error) {
    // Surface friendlier message if this phone already completed today's attempt
    const alreadyLocked = await hasAttemptedToday(
      session.participant.normalizedPhone,
      session.dateKey
    ).catch(() => false);
    if (alreadyLocked) {
      clearDraft(session.key);
      throw new Error(
        'ALREADY_COMPLETED_TODAY'
      );
    }
    handleFirestoreError(error, OperationType.WRITE, `entries/${entryId}`);
  }

  clearDraft(session.key);
  recordSeenQuestions(
    session.participant.normalizedPhone,
    questions.map((q) => q.id),
    session.dateKey
  );

  return {
    entryId,
    dateKey: session.dateKey,
    timezone,
    participantName: session.participant.name,
    score,
    totalQuestions,
    percentage,
    durationSeconds,
    showAnswerReview: session.showAnswerReview,
    submittedAtIso: new Date().toISOString(),
    reviewItems: session.showAnswerReview ? reviewItems : undefined,
  };
}
