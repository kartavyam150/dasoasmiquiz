import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { StatusBanner } from '../StatusBanner';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import { deleteDailySet, saveScheduledDailySet } from '../../services/adminService';
import type { DailySet, Question, QuizConfig } from '../../types/quiz';
import {
  formatReadableDate,
  formatTimeFromTimestamp,
  getDateKeyInTimezone,
} from '../../utils/quizUtils';

interface DailySetsTabProps {
  dailySets: DailySet[];
  questions: Question[];
  config: QuizConfig;
  initialDateKey?: string | null;
  onRefresh: () => Promise<void>;
}

const SETS_PAGE_SIZE = 10;
const QUESTIONS_PAGE_SIZE = 5;

export function DailySetsTab({
  dailySets,
  questions,
  config,
  initialDateKey,
  onRefresh,
}: DailySetsTabProps) {
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    initialDateKey ?? dailySets[0]?.dateKey ?? null
  );
  const [page, setPage] = useState(1);
  const [questionPage, setQuestionPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<DailySet | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Pre-schedule quiz modal state
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return getDateKeyInTimezone(config.timezone, tomorrow);
  });
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [scheduleCategory, setScheduleCategory] = useState('all');
  const [scheduleSelectedIds, setScheduleSelectedIds] = useState<string[]>([]);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const activeQuestions = useMemo(
    () => questions.filter((q) => q.isActive),
    [questions]
  );

  const scheduleCategories = useMemo(() => {
    const set = new Set<string>();
    for (const q of activeQuestions) {
      if (q.category?.trim()) set.add(q.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [activeQuestions]);

  const filteredScheduleQuestions = useMemo(() => {
    const needle = scheduleSearch.trim().toLowerCase();
    return activeQuestions.filter((q) => {
      if (scheduleCategory !== 'all' && (q.category ?? '') !== scheduleCategory) {
        return false;
      }
      if (!needle) return true;
      return (
        q.text.toLowerCase().includes(needle) ||
        (q.category ?? '').toLowerCase().includes(needle)
      );
    });
  }, [activeQuestions, scheduleSearch, scheduleCategory]);

  const openScheduleModal = (presetDateKey?: string) => {
    const dateKey =
      presetDateKey ??
      getDateKeyInTimezone(config.timezone, new Date(Date.now() + 86_400_000));
    setScheduleDate(dateKey);
    const existing = dailySets.find((d) => d.dateKey === dateKey);
    setScheduleSelectedIds(existing ? [...existing.questionIds] : []);
    setScheduleSearch('');
    setScheduleCategory('all');
    setScheduleError(null);
    setScheduleOpen(true);
  };

  const toggleScheduleQuestion = (id: string) => {
    setScheduleSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 20) return prev;
      return [...prev, id];
    });
  };

  const handleSaveSchedule = async () => {
    setScheduleError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
      setScheduleError('Please select a valid date.');
      return;
    }
    if (scheduleSelectedIds.length === 0) {
      setScheduleError('Select at least 1 question (up to 20).');
      return;
    }
    setScheduleSaving(true);
    try {
      await saveScheduledDailySet(scheduleDate, scheduleSelectedIds, 'SAME_FOR_ALL');
      setScheduleOpen(false);
      setSelectedDateKey(scheduleDate);
      setFeedback({
        tone: 'success',
        message: `Scheduled ${scheduleSelectedIds.length} questions for ${scheduleDate}.`,
      });
      await onRefresh();
    } catch (error) {
      setScheduleError(getFriendlyFirebaseError(error));
    } finally {
      setScheduleSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(dailySets.length / SETS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedSets = useMemo(
    () =>
      dailySets.slice(
        (currentPage - 1) * SETS_PAGE_SIZE,
        currentPage * SETS_PAGE_SIZE
      ),
    [dailySets, currentPage]
  );

  useEffect(() => {
    if (initialDateKey) {
      setSelectedDateKey(initialDateKey);
      const idx = dailySets.findIndex((d) => d.dateKey === initialDateKey);
      if (idx >= 0) {
        setPage(Math.floor(idx / SETS_PAGE_SIZE) + 1);
      }
    } else if (
      (!selectedDateKey || !dailySets.some((d) => d.dateKey === selectedDateKey)) &&
      dailySets.length > 0
    ) {
      setSelectedDateKey(dailySets[0].dateKey);
    }
  }, [initialDateKey, dailySets, selectedDateKey]);

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const activeSet = useMemo(
    () => dailySets.find((d) => d.dateKey === selectedDateKey) ?? dailySets[0] ?? null,
    [dailySets, selectedDateKey]
  );

  const totalQuestionPages = Math.max(
    1,
    Math.ceil((activeSet?.questionIds.length ?? 0) / QUESTIONS_PAGE_SIZE)
  );
  const currentQuestionPage = Math.min(questionPage, totalQuestionPages);
  const questionStartIdx = (currentQuestionPage - 1) * QUESTIONS_PAGE_SIZE;
  const paginatedQuestionIds = useMemo(
    () =>
      (activeSet?.questionIds ?? []).slice(
        questionStartIdx,
        questionStartIdx + QUESTIONS_PAGE_SIZE
      ),
    [activeSet, questionStartIdx]
  );

  useEffect(() => {
    setQuestionPage(1);
  }, [activeSet?.dateKey]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    const targetKey = deleteTarget.dateKey;
    try {
      await deleteDailySet(targetKey);
      setDeleteTarget(null);
      if (selectedDateKey === targetKey) {
        const next = dailySets.find((d) => d.dateKey !== targetKey);
        setSelectedDateKey(next?.dateKey ?? null);
      }
      setFeedback({
        tone: 'success',
        message: `Deleted daily set for ${targetKey}.`,
      });
      await onRefresh();
    } catch (error) {
      setDeleteTarget(null);
      setFeedback({
        tone: 'error',
        message: getFriendlyFirebaseError(error),
      });
    } finally {
      setDeleting(false);
    }
  };

  const scheduleModal = scheduleOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pre-schedule daily quiz"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Pre-Schedule Quiz Set
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Pick a future or festival date and choose the exact questions to lock.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScheduleOpen(false)}
            aria-label="Close modal"
            className="rounded-md p-1 text-ink-muted hover:bg-surface-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {scheduleError && (
          <StatusBanner tone="error" message={scheduleError} className="mt-4" />
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-ink">Date</label>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => {
                const next = e.target.value;
                setScheduleDate(next);
                const existing = dailySets.find((d) => d.dateKey === next);
                if (existing) setScheduleSelectedIds([...existing.questionIds]);
              }}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
            />
          </div>
          <div className="relative sm:col-span-2">
            <label className="block text-xs font-medium text-ink">
              Filter active questions
            </label>
            <div className="mt-1 flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={scheduleSearch}
                  onChange={(e) => setScheduleSearch(e.target.value)}
                  placeholder="Search questions…"
                  className="w-full rounded-lg border border-border-strong bg-surface pl-8 pr-3 py-2 text-xs text-ink placeholder:text-ink-muted"
                />
              </div>
              <select
                value={scheduleCategory}
                onChange={(e) => setScheduleCategory(e.target.value)}
                aria-label="Filter by category"
                className="rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink"
              >
                <option value="all">All</option>
                {scheduleCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
          <span className="tabular-nums">
            Selected: <strong className="text-ink">{scheduleSelectedIds.length}</strong> / 20
            {scheduleSelectedIds.length === config.questionCount ? ' (matches Quiz Settings)' : ''}
          </span>
          {scheduleSelectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setScheduleSelectedIds([])}
              className="text-xs font-medium text-ink-secondary hover:text-ink"
            >
              Clear
            </button>
          )}
        </div>

        <ul className="mt-2 min-h-0 flex-1 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {filteredScheduleQuestions.length === 0 ? (
            <li className="px-4 py-10 text-center text-xs text-ink-muted">
              No active questions match your filter.
            </li>
          ) : (
            filteredScheduleQuestions.map((q) => {
              const checked = scheduleSelectedIds.includes(q.id);
              const disabled = !checked && scheduleSelectedIds.length >= 20;
              return (
                <li key={q.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 px-3.5 py-2.5 text-xs transition-colors ${
                      checked ? 'bg-accent-soft/60' : 'hover:bg-surface-muted/60'
                    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleScheduleQuestion(q.id)}
                      className="mt-0.5 h-4 w-4 accent-[#1E3A5F]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink leading-snug">{q.text}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {q.category?.trim() || 'Uncategorized'}
                        {q.difficulty ? ` · ${q.difficulty}` : ''}
                      </p>
                    </div>
                  </label>
                </li>
              );
            })
          )}
        </ul>

        <div className="mt-4 flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setScheduleOpen(false)}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={scheduleSaving || scheduleSelectedIds.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs sm:text-sm font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50"
          >
            {scheduleSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Scheduled Set ({scheduleSelectedIds.length})
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (dailySets.length === 0) {
    return (
      <div className="space-y-5">
        {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}
        <div className="rounded-xl border border-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-ink-muted">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-ink">
            No locked daily sets yet
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted max-w-md mx-auto">
            Daily sets are created automatically when the first participant starts a quiz in Same set for all users mode, or pre-schedule one ahead of time.
          </p>
          <button
            type="button"
            onClick={() => openScheduleModal()}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Schedule Quiz Date
          </button>
        </div>
        {scheduleModal}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left list of dateKeys */}
        <aside className="lg:col-span-4 rounded-xl border border-border bg-surface overflow-hidden h-fit">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Locked Daily Sets</h2>
              <p className="text-xs text-ink-muted tabular-nums">
                {dailySets.length} {dailySets.length === 1 ? 'day' : 'days'} recorded
              </p>
            </div>
            <button
              type="button"
              onClick={() => openScheduleModal()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-[11px] font-medium text-accent-fg hover:bg-accent-hover whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Schedule
            </button>
          </div>
          <ul className="divide-y divide-border">
            {paginatedSets.map((set) => {
              const isSelected = activeSet?.dateKey === set.dateKey;
              return (
                <li
                  key={set.dateKey}
                  className={`flex items-center justify-between gap-2 transition-colors ${
                    isSelected ? 'bg-accent-soft' : 'bg-surface hover:bg-surface-muted/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDateKey(set.dateKey)}
                    className="min-w-0 flex-1 px-4 py-3.5 text-left"
                  >
                    <p className="font-mono text-sm font-medium text-ink tabular-nums">
                      {set.dateKey}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                      {set.questionIds.length} questions
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {set.mode === 'SAME_FOR_ALL' ? 'Same for all' : 'Random'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(set)}
                    aria-label={`Delete daily set ${set.dateKey}`}
                    className="mr-3 shrink-0 rounded-md border border-transparent p-1.5 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-ink-secondary">
            <span className="tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* Right inspector */}
        <section className="lg:col-span-8 rounded-xl border border-border bg-surface p-6">
          {activeSet && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatReadableDate(activeSet.dateKey)}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Locked at {formatTimeFromTimestamp(activeSet.createdAt, config.timezone)}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {activeSet.questionIds.length} questions
                  </p>
                  <h2 className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                    dailySets/{activeSet.dateKey}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openScheduleModal(activeSet.dateKey)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                  >
                    Edit Questions
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeSet)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Set
                  </button>
                </div>
              </div>

              <div className="mt-5 divide-y divide-border">
                {paginatedQuestionIds.map((qId, idx) => {
                  const absoluteIdx = questionStartIdx + idx;
                  const q = questionMap.get(qId);
                  return (
                    <div key={`${qId}-${absoluteIdx}`} className="py-4 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-ink leading-relaxed">
                        <span className="mr-2 font-mono text-xs text-ink-muted tabular-nums">
                          {absoluteIdx + 1}.
                        </span>
                        {q ? q.text : `Question not found in current bank (${qId})`}
                      </p>
                      {q && (
                        <p className="mt-1.5 text-xs text-ink-muted">
                          {[
                            q.category,
                            q.difficulty,
                            `Correct: ${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-ink-secondary">
                <span className="tabular-nums">
                  Showing {questionStartIdx + 1}–
                  {Math.min(
                    questionStartIdx + QUESTIONS_PAGE_SIZE,
                    activeSet.questionIds.length
                  )}{' '}
                  of {activeSet.questionIds.length} · Page {currentQuestionPage} of{' '}
                  {totalQuestionPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentQuestionPage <= 1}
                    onClick={() => setQuestionPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={currentQuestionPage >= totalQuestionPages}
                    onClick={() =>
                      setQuestionPage((p) => Math.min(totalQuestionPages, p + 1))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {scheduleModal}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete daily set ${deleteTarget?.dateKey ?? ''}?`}
        description="This permanently removes the locked daily set document. Questions in the bank and past participant entries are not affected. A new set can be generated anytime."
        confirmLabel="Delete set"
        cancelLabel="Keep set"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
