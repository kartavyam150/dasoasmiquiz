import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { StatusBanner } from '../StatusBanner';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import { deleteDailySet } from '../../services/adminService';
import type { DailySet, Question, QuizConfig } from '../../types/quiz';
import { formatReadableDate, formatTimeFromTimestamp } from '../../utils/quizUtils';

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
            Daily sets are created automatically when the first participant starts a quiz in Same set for all users mode, or you can generate one from Quiz Settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left list of dateKeys */}
        <aside className="lg:col-span-4 rounded-xl border border-border bg-surface overflow-hidden h-fit">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">Locked Daily Sets</h2>
            <p className="text-xs text-ink-muted tabular-nums">
              {dailySets.length} {dailySets.length === 1 ? 'day' : 'days'} recorded
            </p>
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

                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeSet)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete Set
                </button>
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
