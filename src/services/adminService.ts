import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SAMPLE_QUESTIONS } from '../data/sampleQuestions';
import { type ThemeConfig } from '../types/theme';
import {
  type DailySet,
  type PoolHealthInfo,
  type Question,
  type QuestionInput,
  type QuizConfig,
  type QuizEntry,
  type QuizStartRecord,
  type WhatsappConfig,
} from '../types/quiz';
import { getPreviousDateKey } from '../utils/quizUtils';
import { selectQuestionsWithFreshness } from './quizService';

function sanitizeQuestionPayload(input: QuestionInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    text: input.text.trim(),
    options: [
      input.options[0].trim(),
      input.options[1].trim(),
      input.options[2].trim(),
      input.options[3].trim(),
    ],
    correctIndex: input.correctIndex,
    isActive: Boolean(input.isActive),
  };

  if (input.category && input.category.trim()) {
    payload.category = input.category.trim();
  }
  if (input.difficulty) {
    payload.difficulty = input.difficulty;
  }
  if (input.explanation && input.explanation.trim()) {
    payload.explanation = input.explanation.trim();
  }
  return payload;
}

export async function saveQuizConfig(config: Omit<QuizConfig, 'updatedAt'>): Promise<void> {
  const path = 'settings/quizConfig';
  try {
    await setDoc(doc(db, 'settings', 'quizConfig'), {
      questionCount: Math.min(20, Math.max(10, Math.round(config.questionCount))),
      distributionMode: config.distributionMode,
      shuffleQuestions: Boolean(config.shuffleQuestions),
      shuffleOptions: Boolean(config.shuffleOptions),
      showAnswerReview: Boolean(config.showAnswerReview),
      timerMode: config.timerMode,
      timerSeconds:
        config.timerMode === 'OFF' ? 0 : Math.max(1, Math.min(7200, Math.round(config.timerSeconds))),
      timezone: config.timezone.trim() || 'Asia/Kolkata',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveThemeConfig(
  config: Omit<ThemeConfig, 'updatedAt'>
): Promise<void> {
  const path = 'settings/themeConfig';
  try {
    const allowedSet = new Set(config.allowedThemes);
    allowedSet.add(config.activeTheme);
    const schedules = Array.isArray(config.schedules)
      ? config.schedules.slice(0, 20).map((s) => ({
          id: s.id,
          themeId: s.themeId,
          startDate: s.startDate,
          endDate: s.endDate,
          enabled: Boolean(s.enabled),
          ...(s.label?.trim() ? { label: s.label.trim().slice(0, 60) } : {}),
        }))
      : [];
    await setDoc(doc(db, 'settings', 'themeConfig'), {
      activeTheme: config.activeTheme,
      allowUserOverride: Boolean(config.allowUserOverride),
      allowedThemes: Array.from(allowedSet),
      greeting: config.greeting.trim().slice(0, 120),
      schedules,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWhatsappConfig(
  config: Omit<WhatsappConfig, 'updatedAt'>
): Promise<void> {
  const path = 'settings/whatsappConfig';
  try {
    await setDoc(doc(db, 'settings', 'whatsappConfig'), {
      groupUrl: config.groupUrl.trim(),
      enabled: Boolean(config.enabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAllQuestions(): Promise<Question[]> {
  const path = 'questions';
  try {
    const q = query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(2000));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Question, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createQuestion(input: QuestionInput): Promise<string> {
  const path = 'questions';
  try {
    const payload = {
      ...sanitizeQuestionPayload(input),
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'questions'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuestion(
  questionId: string,
  input: QuestionInput,
  _existingCreatedAt?: Question['createdAt']
): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    const payload: Record<string, unknown> = {
      text: input.text.trim(),
      options: [
        input.options[0].trim(),
        input.options[1].trim(),
        input.options[2].trim(),
        input.options[3].trim(),
      ],
      correctIndex: input.correctIndex,
      isActive: Boolean(input.isActive),
      category: input.category && input.category.trim() ? input.category.trim() : deleteField(),
      difficulty: input.difficulty ? input.difficulty : deleteField(),
      explanation:
        input.explanation && input.explanation.trim()
          ? input.explanation.trim()
          : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'questions', questionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleQuestionActive(
  questionId: string,
  isActive: boolean
): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    await updateDoc(doc(db, 'questions', questionId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function bulkDeleteQuestions(questionIds: string[]): Promise<number> {
  if (questionIds.length === 0) return 0;
  const CHUNK_SIZE = 400;
  let deleted = 0;

  for (let i = 0; i < questionIds.length; i += CHUNK_SIZE) {
    const slice = questionIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const id of slice) {
      batch.delete(doc(db, 'questions', id));
    }
    try {
      await batch.commit();
      deleted += slice.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'questions');
    }
  }
  return deleted;
}

export async function bulkImportQuestions(questions: QuestionInput[]): Promise<number> {
  if (questions.length === 0) return 0;
  const CHUNK_SIZE = 400;
  let imported = 0;

  for (let i = 0; i < questions.length; i += CHUNK_SIZE) {
    const slice = questions.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const qInput of slice) {
      const ref = doc(collection(db, 'questions'));
      batch.set(ref, {
        ...sanitizeQuestionPayload(qInput),
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      imported += slice.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'questions');
    }
  }
  return imported;
}

export async function seedSampleQuestions(): Promise<number> {
  return bulkImportQuestions(SAMPLE_QUESTIONS);
}

export async function listEntries(): Promise<QuizEntry[]> {
  const path = 'entries';
  try {
    const q = query(collection(db, 'entries'), orderBy('submittedAt', 'desc'), limit(5000));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<QuizEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function countEntriesForDate(dateKey: string): Promise<number> {
  const path = 'entries';
  try {
    const q = query(collection(db, 'entries'), where('dateKey', '==', dateKey));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteEntryWithLock(entryId: string): Promise<void> {
  const path = `entries/${entryId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'entries', entryId));
    batch.delete(doc(db, 'attemptLocks', entryId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listQuizStarts(): Promise<QuizStartRecord[]> {
  const path = 'quizStarts';
  try {
    const q = query(collection(db, 'quizStarts'), orderBy('startedAt', 'desc'), limit(5000));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<QuizStartRecord, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function deleteQuizStart(startId: string): Promise<void> {
  const path = `quizStarts/${startId}`;
  try {
    await deleteDoc(doc(db, 'quizStarts', startId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listDailySets(): Promise<DailySet[]> {
  const path = 'dailySets';
  try {
    const q = query(collection(db, 'dailySets'), orderBy('dateKey', 'desc'), limit(365));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DailySet);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getDailySetByDate(dateKey: string): Promise<DailySet | null> {
  const path = `dailySets/${dateKey}`;
  try {
    const snap = await getDoc(doc(db, 'dailySets', dateKey));
    return snap.exists() ? (snap.data() as DailySet) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteDailySet(dateKey: string): Promise<void> {
  const path = `dailySets/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'dailySets', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveScheduledDailySet(
  dateKey: string,
  questionIds: string[],
  mode: QuizConfig['distributionMode'] = 'SAME_FOR_ALL'
): Promise<DailySet> {
  const path = `dailySets/${dateKey}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new Error('Please choose a valid date in YYYY-MM-DD format.');
  }
  if (questionIds.length < 1 || questionIds.length > 20) {
    throw new Error('Please select between 1 and 20 questions for the scheduled set.');
  }
  try {
    await setDoc(doc(db, 'dailySets', dateKey), {
      dateKey,
      questionIds,
      mode,
      createdAt: serverTimestamp(),
    });
    return {
      dateKey,
      questionIds,
      mode,
      createdAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function regenerateDailySet(
  dateKey: string,
  config: QuizConfig,
  allQuestions: Question[]
): Promise<{ dailySet: DailySet; usedFallback: boolean }> {
  const activeQuestions = allQuestions.filter((q) => q.isActive);
  if (activeQuestions.length === 0) {
    throw new Error('Cannot generate a daily set with zero active questions.');
  }

  const yesterdayKey = getPreviousDateKey(dateKey, 1);
  const prevSet = await getDailySetByDate(yesterdayKey).catch(() => null);
  const excludedIds = new Set<string>(prevSet?.questionIds ?? []);
  const lastUsedMap = new Map<string, string>();
  for (const id of excludedIds) {
    lastUsedMap.set(id, yesterdayKey);
  }

  const { selectedIds, usedFallback } = selectQuestionsWithFreshness(
    activeQuestions,
    config.questionCount,
    excludedIds,
    lastUsedMap
  );

  const path = `dailySets/${dateKey}`;
  try {
    const existing = await getDoc(doc(db, 'dailySets', dateKey));
    const payload = {
      dateKey,
      questionIds: selectedIds,
      mode: config.distributionMode,
      createdAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(doc(db, 'dailySets', dateKey), {
        questionIds: selectedIds,
        mode: config.distributionMode,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'dailySets', dateKey), payload);
    }
    return {
      dailySet: {
        dateKey,
        questionIds: selectedIds,
        mode: config.distributionMode,
      },
      usedFallback,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function computePoolHealth(
  questions: Question[],
  config: QuizConfig,
  yesterdaySet: DailySet | null
): PoolHealthInfo {
  const activeQuestions = questions.filter((q) => q.isActive);
  const yesterdaySetIds = new Set(yesterdaySet?.questionIds ?? []);
  const availableFreshCount = activeQuestions.filter(
    (q) => !yesterdaySetIds.has(q.id)
  ).length;

  let warningMessage: string | null = null;
  let isLowPool = false;

  if (activeQuestions.length < config.questionCount) {
    isLowPool = true;
    warningMessage = `Only ${activeQuestions.length} active questions exist, fewer than the configured ${config.questionCount} per quiz. Add more active questions immediately.`;
  } else if (availableFreshCount < config.questionCount) {
    isLowPool = true;
    warningMessage = `Pool exhaustion warning: only ${availableFreshCount} unused active questions remain after excluding yesterday's set. Least-recently-used questions will fill the remaining slots. Add at least ${Math.max(config.questionCount * 2 - activeQuestions.length, 10)} more questions for multi-day freshness.`;
  } else if (activeQuestions.length < config.questionCount * 2) {
    isLowPool = true;
    warningMessage = `Active pool (${activeQuestions.length}) is less than twice your daily quiz size (${config.questionCount * 2}). Adding more questions will keep consecutive days completely fresh.`;
  }

  return {
    activeCount: activeQuestions.length,
    totalCount: questions.length,
    questionCount: config.questionCount,
    yesterdayUsedCount: yesterdaySetIds.size,
    availableFreshCount,
    isLowPool,
    warningMessage,
  };
}
