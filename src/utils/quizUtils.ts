import {
  DIFFICULTY_OPTIONS,
  VALIDATION_LIMITS,
  type DifficultyLevel,
  type Question,
  type QuestionInput,
  type QuizEntry,
  type QuizStartRecord,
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
  // Exactly 10 digits starting with 6, 7, 8, or 9
  if (!/^[6-9][0-9]{9}$/.test(digits)) {
    return false;
  }
  // Reject repeated-digit dummy numbers (e.g., 6666666666, 9999999999)
  if (/^(\d)\1{9}$/.test(digits)) {
    return false;
  }
  // Reject obvious sequential dummy numbers
  if (digits === '0123456789' || digits === '1234567890') {
    return false;
  }
  return true;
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

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportQuizStartsToCsv(
  starts: QuizStartRecord[],
  completedIds: Set<string>,
  timezone: string,
  filename: string = 'dasoasmi-started-participants.csv'
): void {
  const headers = [
    'Date',
    'Started Time',
    'Full Name',
    'Age',
    'Display Phone',
    'Normalized Phone',
    'Gender',
    'Status',
  ];

  const rows = starts.map((s) => [
    s.dateKey,
    formatTimeFromTimestamp(s.startedAt, timezone),
    s.name ?? '',
    s.age ?? '',
    s.displayPhone,
    s.normalizedPhone,
    s.gender ?? '',
    completedIds.has(s.id) ? 'Completed' : 'Not Submitted',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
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

export function normalizeQuestionText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[?.!,;:]+$/g, '');
}

export function exportFullBackupJson(
  payload: {
    exportedAt: string;
    config: unknown;
    whatsappConfig: unknown;
    questions: unknown[];
    entries: unknown[];
    quizStarts: unknown[];
    dailySets: unknown[];
  },
  filename: string
): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  downloadBlobFile(blob, filename);
}

export interface BulkImportParseResult {
  questions: QuestionInput[];
  rowNumbers: number[];
  errors: string[];
  totalRows: number;
}

function parseBooleanActive(raw: unknown): boolean {
  if (raw === false || raw === 0) return false;
  const str = String(raw ?? '').trim().toLowerCase();
  if (str === 'false' || str === '0' || str === 'no') return false;
  return true;
}

function parseCorrectIndex(raw: unknown): number {
  const str = String(raw ?? '').trim();
  if (!str) return Number.NaN;
  const num = Number(str);
  return Number.isInteger(num) ? num : Number.NaN;
}

function parseTabularQuestions(
  headerRow: unknown[],
  dataRows: unknown[][],
  sourceLabel: string
): BulkImportParseResult {
  const errors: string[] = [];
  const questions: QuestionInput[] = [];
  const rowNumbers: number[] = [];
  const header = headerRow.map((h) => String(h ?? '').toLowerCase().trim());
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
      rowNumbers: [],
      totalRows: dataRows.length,
      errors: [
        `Missing required ${sourceLabel} columns: ${missing.join(', ')}. Expected: text, optionA, optionB, optionC, optionD, correctIndex, category, difficulty, explanation, isActive.`,
      ],
    };
  }

  dataRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const rawDiff =
      colIndex('difficulty') !== -1
        ? String(row[colIndex('difficulty')] ?? '').trim()
        : '';
    const rawCategory =
      colIndex('category') !== -1
        ? String(row[colIndex('category')] ?? '').trim()
        : '';
    const rawExplanation =
      colIndex('explanation') !== -1
        ? String(row[colIndex('explanation')] ?? '').trim()
        : '';
    const rawActive =
      colIndex('isactive') !== -1 ? row[colIndex('isactive')] : undefined;

    const candidate: QuestionInput = {
      text: String(row[colIndex('text')] ?? '').trim(),
      options: [
        String(row[colIndex('optiona')] ?? '').trim(),
        String(row[colIndex('optionb')] ?? '').trim(),
        String(row[colIndex('optionc')] ?? '').trim(),
        String(row[colIndex('optiond')] ?? '').trim(),
      ],
      correctIndex: parseCorrectIndex(row[colIndex('correctindex')]),
      category: rawCategory || undefined,
      difficulty: rawDiff ? (rawDiff as DifficultyLevel) : undefined,
      explanation: rawExplanation || undefined,
      isActive: rawActive === undefined ? true : parseBooleanActive(rawActive),
    };

    const err = validateQuestionInput(candidate);
    if (err) {
      errors.push(`Row ${rowNum}: ${err}`);
    } else {
      questions.push(candidate);
      rowNumbers.push(rowNum);
    }
  });

  return { questions, rowNumbers, errors, totalRows: dataRows.length };
}

function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function unwrapExcelCellValue(value: unknown): unknown {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if ('richText' in value && Array.isArray((value as { richText?: { text?: string }[] }).richText)) {
      return (value as { richText: { text?: string }[] }).richText
        .map((part) => part.text ?? '')
        .join('');
    }
    if ('result' in value) {
      return unwrapExcelCellValue((value as { result: unknown }).result);
    }
    if ('text' in value && typeof (value as { text?: unknown }).text === 'string') {
      return (value as { text: string }).text;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
  }
  return value;
}

async function createExcelWorkbook() {
  const ExcelJS = await import('exceljs');
  const WorkbookClass =
    (ExcelJS as unknown as { Workbook?: typeof ExcelJS.Workbook }).Workbook ??
    (ExcelJS as unknown as { default?: { Workbook?: typeof ExcelJS.Workbook } }).default?.Workbook;
  if (!WorkbookClass) {
    throw new Error('Unable to initialize Excel workbook engine.');
  }
  return new WorkbookClass();
}

export async function parseQuestionsExcel(buffer: ArrayBuffer): Promise<BulkImportParseResult> {
  const workbook = await createExcelWorkbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    return {
      questions: [],
      rowNumbers: [],
      totalRows: 0,
      errors: [
        'Unable to read the Excel file. Please upload a valid .xlsx file (save legacy .xls files as .xlsx first).',
      ],
    };
  }

  const targetSheet =
    workbook.worksheets.find((ws) => ws.name.trim().toLowerCase() === 'questions') ??
    workbook.worksheets[0];

  if (!targetSheet) {
    return {
      questions: [],
      rowNumbers: [],
      totalRows: 0,
      errors: ['The Excel workbook does not contain any sheets.'],
    };
  }

  const rows: unknown[][] = [];
  let maxCols = 0;
  targetSheet.eachRow({ includeEmpty: false }, (row) => {
    const colCount = Math.max(row.cellCount, row.actualCellCount, maxCols);
    if (colCount > maxCols) maxCols = colCount;
    const values: unknown[] = [];
    for (let c = 1; c <= colCount; c++) {
      values.push(unwrapExcelCellValue(row.getCell(c).value));
    }
    rows.push(values);
  });

  const nonEmptyRows = rows.filter(
    (r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== '')
  );

  if (nonEmptyRows.length < 2) {
    return {
      questions: [],
      rowNumbers: [],
      totalRows: 0,
      errors: [
        'Excel sheet must include a header row and at least one question row. Download the template to see the required format.',
      ],
    };
  }

  return parseTabularQuestions(nonEmptyRows[0], nonEmptyRows.slice(1), 'Excel');
}

export async function downloadQuestionImportTemplate(): Promise<void> {
  const wb = await createExcelWorkbook();

  const questionHeaders = [
    'text',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctIndex',
    'category',
    'difficulty',
    'explanation',
    'isActive',
  ];

  const exampleRow = [
    'Which river is considered the holiest in Vedic tradition?',
    'Ganga',
    'Nile',
    'Amazon',
    'Thames',
    0,
    'General Knowledge',
    'Easy',
    'The Ganga holds deep spiritual significance in Vedic tradition.',
    true,
  ];

  const questionsSheet = wb.addWorksheet('Questions');
  questionsSheet.columns = [
    { width: 48 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 14 },
    { width: 20 },
    { width: 12 },
    { width: 48 },
    { width: 10 },
  ];
  const qHeaderRow = questionsSheet.addRow(questionHeaders);
  qHeaderRow.font = { bold: true };
  questionsSheet.addRow(exampleRow);

  const instructionsRows = [
    ['Column', 'Required', 'Allowed Values / Format', 'Details & Limits', 'Example'],
    ['text', 'Yes', 'Plain text', '5 to 500 characters. The question prompt.', exampleRow[0]],
    ['optionA', 'Yes', 'Plain text', '1 to 240 characters. Choice A (index 0).', exampleRow[1]],
    ['optionB', 'Yes', 'Plain text', '1 to 240 characters. Choice B (index 1).', exampleRow[2]],
    ['optionC', 'Yes', 'Plain text', '1 to 240 characters. Choice C (index 2).', exampleRow[3]],
    ['optionD', 'Yes', 'Plain text', '1 to 240 characters. Choice D (index 3).', exampleRow[4]],
    ['correctIndex', 'Yes', '0, 1, 2, or 3', '0 = optionA, 1 = optionB, 2 = optionC, 3 = optionD.', 0],
    ['category', 'No', 'Plain text', 'Max 80 characters. Topic grouping.', exampleRow[6]],
    ['difficulty', 'No', 'Easy, Medium, or Hard', 'Optional difficulty label.', exampleRow[7]],
    ['explanation', 'No', 'Plain text', 'Max 500 characters. Shown when answer review is enabled.', exampleRow[8]],
    ['isActive', 'No', 'true or false (or 1 / 0)', 'Optional. Defaults to true if left blank.', true],
  ];

  const instructionsSheet = wb.addWorksheet('Instructions');
  instructionsSheet.columns = [
    { width: 14 },
    { width: 10 },
    { width: 24 },
    { width: 52 },
    { width: 44 },
  ];
  instructionsRows.forEach((row, idx) => {
    const added = instructionsSheet.addRow(row);
    if (idx === 0) added.font = { bold: true };
  });

  const buffer = await wb.xlsx.writeBuffer();
  downloadBlobFile(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    'dasoasmi-questions-template.xlsx'
  );
}

export async function exportQuestionsToExcel(
  questions: Question[],
  filename: string = 'dasoasmi-question-bank.xlsx'
): Promise<void> {
  const wb = await createExcelWorkbook();

  const headers = [
    'text',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctIndex',
    'category',
    'difficulty',
    'explanation',
    'isActive',
  ];

  const ws = wb.addWorksheet('Questions');
  ws.columns = [
    { width: 48 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 14 },
    { width: 20 },
    { width: 12 },
    { width: 48 },
    { width: 10 },
  ];
  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true };

  questions.forEach((q) => {
    ws.addRow([
      q.text,
      q.options[0] ?? '',
      q.options[1] ?? '',
      q.options[2] ?? '',
      q.options[3] ?? '',
      q.correctIndex,
      q.category ?? '',
      q.difficulty ?? '',
      q.explanation ?? '',
      q.isActive,
    ]);
  });

  const buffer = await wb.xlsx.writeBuffer();
  downloadBlobFile(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    filename
  );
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
  const rowNumbers: number[] = [];
  const trimmed = content.trim();

  if (!trimmed) {
    return { questions: [], rowNumbers: [], totalRows: 0, errors: ['The uploaded file is empty.'] };
  }

  const isJson = fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[');

  if (isJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        questions: [],
        rowNumbers: [],
        totalRows: 0,
        errors: ['Invalid JSON syntax. Provide an array of question objects.'],
      };
    }
    if (!Array.isArray(parsed)) {
      return {
        questions: [],
        rowNumbers: [],
        totalRows: 0,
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
      const correctIndex = parseCorrectIndex(item.correctIndex);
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
        isActive: item.isActive === undefined ? true : parseBooleanActive(item.isActive),
      };
      const err = validateQuestionInput(candidate);
      if (err) {
        errors.push(`Item #${rowNum}: ${err}`);
      } else {
        questions.push(candidate);
        rowNumbers.push(rowNum);
      }
    });
    return { questions, rowNumbers, errors, totalRows: parsed.length };
  }

  // CSV format: text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      questions: [],
      rowNumbers: [],
      totalRows: 0,
      errors: [
        'CSV must include a header row and at least one data row (text,optionA,optionB,optionC,optionD,correctIndex,category,difficulty,explanation,isActive).',
      ],
    };
  }

  const headerRow = parseCsvLine(lines[0]);
  const dataRows = lines.slice(1).map((line) => parseCsvLine(line));
  return parseTabularQuestions(headerRow, dataRows, 'CSV');
}
