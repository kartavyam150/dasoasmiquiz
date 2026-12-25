import type { Timestamp } from 'firebase/firestore';

export type DistributionMode = 'SAME_FOR_ALL' | 'RANDOM_PER_USER';
export type TimerMode = 'OFF' | 'PER_QUESTION' | 'TOTAL';
export type GenderOption = 'Male' | 'Female';
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export const GENDER_OPTIONS: readonly GenderOption[] = [
  'Male',
  'Female',
] as const;

export const DIFFICULTY_OPTIONS: readonly DifficultyLevel[] = [
  'Easy',
  'Medium',
  'Hard',
] as const;

export const TIMEZONE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'Asia/Kolkata', label: 'India Standard Time (Asia/Kolkata)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (America/New_York)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'London (Europe/London)' },
  { value: 'Asia/Singapore', label: 'Singapore (Asia/Singapore)' },
  { value: 'Asia/Dubai', label: 'Dubai (Asia/Dubai)' },
  { value: 'Australia/Sydney', label: 'Sydney (Australia/Sydney)' },
] as const;

/** Synchronized validation constraints matching firebase-blueprint.json */
export const VALIDATION_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  AGE_MIN: 5,
  AGE_MAX: 120,
  PHONE_DIGITS_MIN: 10,
  PHONE_DIGITS_MAX: 15,
  DISPLAY_PHONE_MIN: 7,
  DISPLAY_PHONE_MAX: 24,
  QUESTION_COUNT_MIN: 10,
  QUESTION_COUNT_MAX: 20,
  QUESTION_TEXT_MIN: 5,
  QUESTION_TEXT_MAX: 500,
  OPTION_MAX: 240,
  CATEGORY_MAX: 80,
  EXPLANATION_MAX: 500,
  TIMER_SECONDS_MAX: 7200,
  TIMEZONE_MAX: 64,
  TIMEZONE_PATTERN: /^[A-Za-z0-9_/+-]+$/,
  DATE_KEY_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  PHONE_DIGITS_PATTERN: /^[0-9]{10,15}$/,
} as const;

export interface QuizConfig {
  questionCount: number;
  distributionMode: DistributionMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showAnswerReview: boolean;
  timerMode: TimerMode;
  timerSeconds: number;
  timezone: string;
  updatedAt?: Timestamp | Date | null;
}

export const DEFAULT_WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/F8BalmaJ1FF54Uzybvrtpb';

export interface WhatsappConfig {
  groupUrl: string;
  enabled: boolean;
  updatedAt?: Timestamp | Date | null;
}

export const DEFAULT_WHATSAPP_CONFIG: WhatsappConfig = {
  groupUrl: DEFAULT_WHATSAPP_GROUP_URL,
  enabled: true,
};

export const DEFAULT_QUIZ_CONFIG: QuizConfig = {
  questionCount: 15,
  distributionMode: 'SAME_FOR_ALL',
  shuffleQuestions: true,
  shuffleOptions: true,
  showAnswerReview: false,
  timerMode: 'OFF',
  timerSeconds: 0,
  timezone: 'Asia/Kolkata',
};

export interface Question {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  category?: string;
  difficulty?: DifficultyLevel;
  explanation?: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuestionInput {
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  category?: string;
  difficulty?: DifficultyLevel;
  explanation?: string;
  isActive: boolean;
}

export interface DailySet {
  dateKey: string;
  questionIds: string[];
  createdAt?: Timestamp | null;
  mode: DistributionMode;
}

export interface AttemptLock {
  dateKey: string;
  submittedAt?: Timestamp | null;
}

export interface QuizStartRecord {
  id: string;
  name?: string;
  age?: number;
  normalizedPhone: string;
  displayPhone: string;
  gender?: GenderOption;
  dateKey: string;
  startedAt?: Timestamp | null;
}

export interface ParticipantDetails {
  name: string;
  age: number;
  displayPhone: string;
  normalizedPhone: string;
  gender: GenderOption;
}

export interface QuizEntry {
  id: string;
  name: string;
  age: number;
  normalizedPhone: string;
  displayPhone: string;
  gender: GenderOption;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  distributionMode: DistributionMode;
  dateKey: string;
  questionIds: string[];
  answers: number[];
  submittedAt?: Timestamp | null;
}

export interface AdminUser {
  uid: string;
  email: string;
  role: 'admin';
}

export interface QuizSessionQuestion {
  question: Question;
  /** Mapping from displayed option index (0-3) to canonical option index (0-3) */
  optionOrder: number[];
}

export interface InProgressQuizSession {
  key: string;
  dateKey: string;
  participant: ParticipantDetails;
  distributionMode: DistributionMode;
  showAnswerReview: boolean;
  timerMode: TimerMode;
  timerSeconds: number;
  questionIds: string[];
  optionOrders: number[][];
  /** Canonical option index selected per question (-1 means unanswered) */
  answers: number[];
  currentIndex: number;
  startedAtMs: number;
  questionStartedAtMs: number;
  usedPoolExhaustionFallback: boolean;
}

export interface CompletedQuizSummary {
  entryId: string;
  dateKey: string;
  timezone: string;
  participantName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  showAnswerReview: boolean;
  submittedAtIso: string;
  reviewItems?: Array<{
    questionId: string;
    text: string;
    options: [string, string, string, string];
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation?: string;
  }>;
}

export interface PoolHealthInfo {
  activeCount: number;
  totalCount: number;
  questionCount: number;
  yesterdayUsedCount: number;
  availableFreshCount: number;
  isLowPool: boolean;
  warningMessage: string | null;
}
