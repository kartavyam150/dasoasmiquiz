import { useEffect, useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { DailySet, Question, QuizConfig } from '../../types/quiz';
import { formatReadableDate, formatTimeFromTimestamp } from '../../utils/quizUtils';

interface DailySetsTabProps {
  dailySets: DailySet[];
  questions: Question[];
  config: QuizConfig;
  initialDateKey?: string | null;
}

export function DailySetsTab({
  dailySets,
  questions,
  config,
  initialDateKey,
}: DailySetsTabProps) {
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    initialDateKey ?? dailySets[0]?.dateKey ?? null
  );

  useEffect(() => {
    if (initialDateKey) {
      setSelectedDateKey(initialDateKey);
    } else if (!selectedDateKey && dailySets.length > 0) {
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

  if (dailySets.length === 0) {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-16 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0F2F5] text-[#6B7280]">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-[#111827]">
          No locked daily sets yet
        </h2>
        <p className="mt-1.5 text-xs text-[#6B7280] max-w-md mx-auto">
          Daily sets are created automatically when the first participant starts a quiz in Same set for all users mode, or you can generate one from Quiz Settings.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left list of dateKeys */}
      <aside className="lg:col-span-4 rounded-xl border border-[#E4E7EC] bg-white overflow-hidden h-fit">
        <div className="border-b border-[#E4E7EC] px-4 py-3">
          <h2 className="text-sm font-semibold text-[#111827]">Locked Daily Sets</h2>
          <p className="text-xs text-[#6B7280] tabular-nums">
            {dailySets.length} {dailySets.length === 1 ? 'day' : 'days'} recorded
          </p>
        </div>
        <ul className="divide-y divide-[#E4E7EC] max-h-[520px] overflow-y-auto">
          {dailySets.map((set) => {
            const isSelected = activeSet?.dateKey === set.dateKey;
            return (
              <li key={set.dateKey}>
                <button
                  type="button"
                  onClick={() => setSelectedDateKey(set.dateKey)}
                  className={`w-full px-4 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-[#EEF2F7]' : 'bg-white hover:bg-[#F9FAFB]'
                  }`}
                >
                  <p className="font-mono text-sm font-medium text-[#111827] tabular-nums">
                    {set.dateKey}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
                    {set.questionIds.length} questions
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {set.mode === 'SAME_FOR_ALL' ? 'Same for all' : 'Random'}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Right inspector */}
      <section className="lg:col-span-8 rounded-xl border border-[#E4E7EC] bg-white p-6">
        {activeSet && (
          <>
            <div className="border-b border-[#E4E7EC] pb-4">
              <p className="text-xs text-[#6B7280] tabular-nums">
                {formatReadableDate(activeSet.dateKey)}
                <span className="mx-1.5" aria-hidden="true">·</span>
                Locked at {formatTimeFromTimestamp(activeSet.createdAt, config.timezone)}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {activeSet.questionIds.length} questions
              </p>
              <h2 className="mt-1 font-mono text-lg font-semibold text-[#111827] tabular-nums">
                dailySets/{activeSet.dateKey}
              </h2>
            </div>

            <div className="mt-5 divide-y divide-[#E4E7EC]">
              {activeSet.questionIds.map((qId, idx) => {
                const q = questionMap.get(qId);
                return (
                  <div key={`${qId}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-[#111827] leading-snug">
                      <span className="mr-2 font-mono text-xs text-[#6B7280] tabular-nums">
                        {idx + 1}.
                      </span>
                      {q ? q.text : `Question not found in current bank (${qId})`}
                    </p>
                    {q && (
                      <p className="mt-1.5 text-xs text-[#6B7280]">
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
          </>
        )}
      </section>
    </div>
  );
}
