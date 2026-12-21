import {
  DIFFICULTY_OPTIONS,
  VALIDATION_LIMITS,
  type DifficultyLevel,
  type QuestionInput,
  type QuizEntry,
} from '../types/quiz';

/**
 * Normalizes a phone number so formatting differences (+91, spaces, hyphens, leading 0)
 * resolve to the exact same canonical digit key.
 */
export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  let digits = trimmed.replace(/\D/g, '');

  // Strip explicit international 00 prefix
  if (digits.startsWith('00') && digits.length > 12) {
    digits = digits.slice(2);
  }

  // Strip Indian +91 / 91 country code when 12 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return digits;
}

export function isValidNormalizedPhone(digits: string): boolean {
  return (
    digits.length >= VALIDATION_LIMITS.PHONE_DIGITS_MIN &&
    digits.length <= VALIDATION_LIMITS.PHONE_DIGITS_MAX &&
    VALIDATION_LIMITS.PHONE_DIGITS_PATTERN.test(digits)
  );
}

/**
 * Returns YYYY-MM-DD in the specified IANA timezone (default: Asia/Kolkata).
 */
export function getDateKeyInTimezone(
  timezone: string = 'Asia/Kolkata',
  date: Date = new Date()
): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }
}

export function getPreviousDateKey(dateKey: string, daysBack: number = 1): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  utcDate.setUTCDate(utcDate.getUTCDate() - daysBack);
  const year = utcDate.getUTCFullYear();
  const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatTimeFromTimestamp(
  value: { toDate?: () => Date } | Date | null | undefined,
  timezone: string = 'Asia/Kolkata'
): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : value.toDate?.();
  if (!date || Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone,
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportEntriesToCsv(
  entries: QuizEntry[],
  timezone: string,
  filename: string = 'daily-quiz-entries.csv'
): void {
  const headers = [
    'Date',
    'Submitted Time',
    'Full Name',
    'Age',
    'Display Phone',
    'Normalized Phone',
    'Gender',
    'Score',
    'Total Questions',
    'Percentage',
    'Duration (seconds)',
    'Duration',
    'Distribution Mode',
  ];

  const rows = entries.map((entry) => [
    entry.dateKey,
    formatTimeFromTimestamp(entry.submittedAt, timezone),
    entry.name,
    entry.age,
    entry.displayPhone,
    entry.normalizedPhone,
    entry.gender,
    entry.score,
    entry.totalQuestions,
    `${entry.percentage.toFixed(1)}%`,
    entry.durationSeconds,
    formatDuration(entry.durationSeconds),
    entry.distributionMode,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Validates a single question input and returns an error string or null. */
export function validateQuestionInput(input: Partial<QuestionInput>): string | null {
  const text = (input.text ?? '').trim();
  if (text.length < VALIDATION_LIMITS.QUESTION_TEXT_MIN) {
    return `Question text must be at least ${VALIDATION_LIMITS.QUESTION_TEXT_MIN} characters.`;
  }
  if (text.length > VALIDATION_LIMITS.QUESTION_TEXT_MAX) {
    return `Question text cannot exceed ${VALIDATION_LIMITS.QUESTION_TEXT_MAX} characters.`;
  }
  if (!Array.isArray(input.options) || input.options.length !== 4) {
    return 'Exactly 4 options are required.';
  }
  for (let i = 0; i < 4; i++) {
    const opt = String(input.options[i] ?? '').trim();
    if (!opt) return `Option ${String.fromCharCode(65 + i)} cannot be empty.`;
    if (opt.length > VALIDATION_LIMITS.OPTION_MAX) {
      return `Option ${String.fromCharCode(65 + i)} exceeds ${VALIDATION_LIMITS.OPTION_MAX} characters.`;
    }
  }
  if (
    typeof input.correctIndex !== 'number' ||
    !Number.isInteger(input.correctIndex) ||
    input.correctIndex < 0 ||
    input.correctIndex > 3
  ) {
    return 'Correct option index must be an integer between 0 and 3.';
  }
  if (input.category && input.category.trim().length > VALIDATION_LIMITS.CATEGORY_MAX) {
    return `Category cannot exceed ${VALIDATION_LIMITS.CATEGORY_MAX} characters.`;
  }
  if (
    input.difficulty &&
    !DIFFICULTY_OPTIONS.includes(input.difficulty as DifficultyLevel)
  ) {
    return 'Difficulty must be Easy, Medium, or Hard.';
  }
  if (
    input.explanation &&
    input.explanation.trim().length > VALIDATION_LIMITS.EXPLANATION_MAX
  ) {
    return `Explanation cannot exceed ${VALIDATION_LIMITS.EXPLANATION_MAX} characters.`;
  }
  return null;
}

export interface BulkImportParseResult {
  questions: QuestionInput[];
  errors: string[];
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseQuestionsImport(
  content: string,
  fileName: string
): BulkImportParseResult {
  const errors: string[] = [];
  const questions: QuestionInput[] = [];
  const trimmed = content.trim();

  if (!trimmed) {
    return { questions: [], errors: ['The uploaded file is empty.'] };
  }

  const isJson = fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[');

  if (isJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        questions: [],
        errors: ['Invalid JSON syntax. Provide an array of question objects.'],
      };
    }
    if (!Array.isArray(parsed)) {
      return {
        questions: [],
        errors: ['JSON root must be an array of question objects.'],
      };
    }
    parsed.forEach((rawItem, idx) => {
      const rowNum = idx + 1;
      if (!rawItem || typeof rawItem !== 'object') {
        errors.push(`Item #${rowNum}: must be an object.`);
        return;
      }
      const item = rawItem as Record<string, unknown>;
      const rawOptions = Array.isArray(item.options)
        ? item.options.map((o) => String(o ?? '').trim())
        : [
            String(item.optionA ?? '').trim(),
            String(item.optionB ?? '').trim(),
            String(item.optionC ?? '').trim(),
            String(item.optionD ?? '').trim(),
          ];
      const correctIndex = Number(item.correctIndex);
      const difficultyRaw =
        typeof item.difficulty === 'string' && item.difficulty.trim()
          ? (item.difficulty.trim() as DifficultyLevel)
          : undefined;
      const candidate: QuestionInput = {
        text: String(item.text ?? '').trim(),
        options: [
          rawOptions[0] ?? '',
          rawOptions[1] ?? '',
          rawOptions[2] ?? '',
          rawOptions[3] ?? '',
        ],
        correctIndex,
        category:
          typeof item.category === 'string' && item.category.trim()
            ? item.category.trim()
            : undefined,
        difficulty: difficultyRaw,
        explanation:
          typeof item.explanation === 'string' && item.explanation.trim()
            ? item.explanation.trim()
            : undefined,
        isActive: item.isActive === undefined ? true : Boolean(item.isActive),
      };
      const err = validateQuestionInput(candidate);
      if (err) {
        errors.push(`Item #${rowNum}: ${err}`);
      } else {
        questions.push(candidate);
      }
    });
    return { questions, errors };
  }

  // CSV format: text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      questions: [],
      errors: [
        'CSV must include a header row and at least one data row (text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive).',
      ],
    };
  }

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const colIndex = (name: string) => header.indexOf(name.toLowerCase());

  const requiredCols = [
    'text',
    'optiona',
    'optionb',
    'optionc',
    'optiond',
    'correctindex',
  ];
  const missing = requiredCols.filter((c) => colIndex(c) === -1);
  if (missing.length > 0) {
    return {
      questions: [],
      errors: [
        `Missing required CSV columns: ${missing.join(', ')}. Expected: text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive.`,
      ],
    };
  }

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const rowNum = i + 1;
    const rawDiff =
      colIndex('difficulty') !== -1 ? row[colIndex('difficulty')]?.trim() : '';
    const rawActive =
      colIndex('isactive') !== -1
        ? row[colIndex('isactive')]?.trim().toLowerCase()
        : '';

    const candidate: QuestionInput = {
      text: (row[colIndex('text')] ?? '').trim(),
      options: [
        (row[colIndex('optiona')] ?? '').trim(),
        (row[colIndex('optionb')] ?? '').trim(),
        (row[colIndex('optionc')] ?? '').trim(),
        (row[colIndex('optiond')] ?? '').trim(),
      ],
      correctIndex: Number(row[colIndex('correctindex')]),
      category:
        colIndex('category') !== -1 && row[colIndex('category')]?.trim()
          ? row[colIndex('category')].trim()
          : undefined,
      difficulty: rawDiff ? (rawDiff as DifficultyLevel) : undefined,
      explanation:
        colIndex('explanation') !== -1 && row[colIndex('explanation')]?.trim()
          ? row[colIndex('explanation')].trim()
          : undefined,
      isActive: rawActive === 'false' || rawActive === '0' ? false : true,
    };

    const err = validateQuestionInput(candidate);
    if (err) {
      errors.push(`Row ${rowNum}: ${err}`);
    } else {
      questions.push(candidate);
    }
  }

  return { questions, errors };
}
