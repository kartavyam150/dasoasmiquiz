import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Trophy,
  Users,
} from 'lucide-react';
import type { PoolHealthInfo, QuizConfig, QuizEntry } from '../../types/quiz';
import {
  exportEntriesToCsv,
  formatDuration,
  formatReadableDate,
  getDateKeyInTimezone,
} from '../../utils/quizUtils';

interface DashboardTabProps {
  entries: QuizEntry[];
  config: QuizConfig;
  poolHealth: PoolHealthInfo;
  sampleQuestionCount: number;
  onGoToQuestions: () => void;
}

const LEADERBOARD_PAGE_SIZE = 10;

interface RankedEntry {
  rank: number;
  tied: boolean;
  entry: QuizEntry;
}

function sortLeaderboard(list: QuizEntry[]): QuizEntry[] {
  return [...list].sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (b.score !== a.score) return b.score - a.score;
    return a.durationSeconds - b.durationSeconds;
  });
}

function buildRankedList(sorted: QuizEntry[]): RankedEntry[] {
  const counts = new Map<number, number>();
  for (const e of sorted) {
    const key = Number(e.percentage.toFixed(2));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const ranked: RankedEntry[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i];
    const key = Number(entry.percentage.toFixed(2));
    const prevKey = i > 0 ? Number(sorted[i - 1].percentage.toFixed(2)) : null;
    const rank = prevKey === key ? ranked[i - 1].rank : i + 1;
    ranked.push({
      rank,
      tied: (counts.get(key) ?? 0) > 1,
      entry,
    });
  }
  return ranked;
}

function getToppers(list: QuizEntry[]): QuizEntry[] {
  if (list.length === 0) return [];
  const sorted = sortLeaderboard(list);
  const topPct = Number(sorted[0].percentage.toFixed(2));
  return sorted.filter((e) => Number(e.percentage.toFixed(2)) === topPct);
}

function formatPct(value: number): string {
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`;
}

export function DashboardTab({
  entries,
  config,
  poolHealth,
  sampleQuestionCount,
  onGoToQuestions,
}: DashboardTabProps) {
  const todayKey = getDateKeyInTimezone(config.timezone);

  const availableDates = useMemo(() => {
    const set = new Set<string>(entries.map((e) => e.dateKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    availableDates.includes(todayKey) ? todayKey : availableDates[0] ?? todayKey
  );
  const [lbPage, setLbPage] = useState(1);

  useEffect(() => {
    if (availableDates.length === 0) return;
    if (!availableDates.includes(selectedDate)) {
      setSelectedDate(
        availableDates.includes(todayKey) ? todayKey : availableDates[0]
      );
    }
  }, [availableDates, selectedDate, todayKey]);

  useEffect(() => {
    setLbPage(1);
  }, [selectedDate]);

  // Overall & today KPIs
  const metrics = useMemo(() => {
    const totalEntries = entries.length;
    const todayEntries = entries.filter((e) => e.dateKey === todayKey);
    const overallAvg =
      totalEntries > 0
        ? entries.reduce((sum, e) => sum + e.percentage, 0) / totalEntries
        : 0;
    const todayAvg =
      todayEntries.length > 0
        ? todayEntries.reduce((sum, e) => sum + e.percentage, 0) / todayEntries.length
        : 0;
    const allTimeToppers = getToppers(entries);
    const allTimeHighPct =
      allTimeToppers.length > 0 ? allTimeToppers[0].percentage : null;

    return {
      totalEntries,
      daysRecorded: availableDates.length,
      todayCount: todayEntries.length,
      overallAvg,
      todayAvg,
      allTimeToppers,
      allTimeHighPct,
    };
  }, [entries, todayKey, availableDates.length]);

  // Selected day leaderboard & toppers (supports multiple tied toppers)
  const dayEntries = useMemo(
    () => sortLeaderboard(entries.filter((e) => e.dateKey === selectedDate)),
    [entries, selectedDate]
  );

  const dayToppers = useMemo(() => getToppers(dayEntries), [dayEntries]);
  const rankedDayEntries = useMemo(() => buildRankedList(dayEntries), [dayEntries]);

  const totalLbPages = Math.max(
    1,
    Math.ceil(rankedDayEntries.length / LEADERBOARD_PAGE_SIZE)
  );
  const currentLbPage = Math.min(lbPage, totalLbPages);
  const lbStart = (currentLbPage - 1) * LEADERBOARD_PAGE_SIZE;
  const paginatedLeaderboard = rankedDayEntries.slice(
    lbStart,
    lbStart + LEADERBOARD_PAGE_SIZE
  );

  // Recent 7 recorded days activity
  const recentDays = useMemo(() => {
    const grouped = new Map<string, QuizEntry[]>();
    for (const e of entries) {
      const bucket = grouped.get(e.dateKey) ?? [];
      bucket.push(e);
      grouped.set(e.dateKey, bucket);
    }
    const items = availableDates.slice(0, 7).map((dateKey) => {
      const list = grouped.get(dateKey) ?? [];
      const avg =
        list.length > 0
          ? list.reduce((sum, e) => sum + e.percentage, 0) / list.length
          : 0;
      const toppers = getToppers(list);
      return {
        dateKey,
        count: list.length,
        avg,
        topPct: toppers[0]?.percentage ?? 0,
        topperCount: toppers.length,
      };
    });
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return { items, maxCount };
  }, [entries, availableDates]);

  return (
    <div className="space-y-6">
      {sampleQuestionCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <span>
            <strong>{sampleQuestionCount}</strong> sample{' '}
            {sampleQuestionCount === 1 ? 'question is' : 'questions are'} still in the bank.
            Remove <code className="font-mono">[Sample]</code> questions before your event goes live.
          </span>
          <button
            type="button"
            onClick={onGoToQuestions}
            className="shrink-0 rounded-md border border-[#FCD34D] bg-surface px-3 py-1.5 text-xs font-medium text-[#92400E] hover:bg-[#FEF3C7] whitespace-nowrap"
          >
            Manage Questions
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Total attempts</p>
            <Users className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {metrics.totalEntries}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            Across {metrics.daysRecorded} {metrics.daysRecorded === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Today’s attempts</p>
            <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {metrics.todayCount}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {metrics.todayCount > 0
              ? `Avg ${formatPct(metrics.todayAvg)} today`
              : formatReadableDate(todayKey)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Average score</p>
            <Award className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {metrics.totalEntries > 0 ? formatPct(metrics.overallAvg) : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {metrics.allTimeHighPct !== null
              ? `Highest: ${formatPct(metrics.allTimeHighPct)}`
              : 'No attempts yet'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Active questions</p>
            <Trophy className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {poolHealth.activeCount}
          </p>
          <p
            className={`mt-1 text-xs tabular-nums ${
              poolHealth.isLowPool ? 'font-medium text-[#92400E]' : 'text-ink-muted'
            }`}
          >
            {poolHealth.isLowPool
              ? 'Low pool — add more'
              : `${poolHealth.totalCount} total in bank`}
          </p>
        </div>
      </div>

      {/* Top Scorer(s) of Selected Day & All-Time Top Scorer(s) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Daily Topper(s) */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#92400E]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Top Scorer{dayToppers.length > 1 ? 's' : ''} of the Day
                </h2>
                <p className="text-xs text-ink-muted">
                  {formatReadableDate(selectedDate)}
                  {dayToppers.length > 1 && ` · ${dayToppers.length} tied`}
                </p>
              </div>
            </div>
            {dayToppers.length > 1 && (
              <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#92400E]">
                {dayToppers.length} Toppers
              </span>
            )}
          </div>

          {dayToppers.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              No submissions recorded for this date yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border max-h-60 overflow-y-auto">
              {dayToppers.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {entry.name}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      Time: {formatDuration(entry.durationSeconds)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {entry.score}/{entry.totalQuestions}
                    </p>
                    <p className="font-mono text-xs text-[#166534] tabular-nums">
                      {formatPct(entry.percentage)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* All-Time Topper(s) */}
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Award className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  All-Time Top Scorer{metrics.allTimeToppers.length > 1 ? 's' : ''}
                </h2>
                <p className="text-xs text-ink-muted">
                  Highest score across all recorded days
                  {metrics.allTimeToppers.length > 1 &&
                    ` · ${metrics.allTimeToppers.length} tied`}
                </p>
              </div>
            </div>
            {metrics.allTimeToppers.length > 1 && (
              <span className="rounded-full border border-border-strong bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
                {metrics.allTimeToppers.length} Toppers
              </span>
            )}
          </div>

          {metrics.allTimeToppers.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              All-time toppers will appear once participants submit quizzes.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border max-h-60 overflow-y-auto">
              {metrics.allTimeToppers.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {entry.name}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatReadableDate(entry.dateKey)}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {formatDuration(entry.durationSeconds)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {entry.score}/{entry.totalQuestions}
                    </p>
                    <p className="font-mono text-xs text-accent tabular-nums">
                      {formatPct(entry.percentage)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Daily Leaderboard + Recent Days */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-8 rounded-xl border border-border bg-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Daily Leaderboard
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                Ranked by highest score %, then fastest time. Tied scores share a rank.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {availableDates.length > 0 && (
                <select
                  aria-label="Select leaderboard date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink tabular-nums"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                      {d === todayKey ? ' (Today)' : ''}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={dayEntries.length === 0}
                onClick={() =>
                  exportEntriesToCsv(
                    dayEntries,
                    config.timezone,
                    `dasoasmi-leaderboard-${selectedDate}.csv`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Day CSV
              </button>
            </div>
          </div>

          {rankedDayEntries.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-ink">
                No entries for {formatReadableDate(selectedDate)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Participant rankings will appear here automatically once submissions arrive.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile stacked card rows */}
              <ul className="divide-y divide-border sm:hidden">
                {paginatedLeaderboard.map(({ rank, tied, entry }) => (
                  <li
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      rank === 1 ? 'bg-accent-soft/45' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold tabular-nums w-10 ${
                          rank === 1 ? 'text-[#92400E]' : 'text-ink-muted'
                        }`}
                      >
                        {rank === 1 && (
                          <Trophy className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        {tied ? `T${rank}` : `#${rank}`}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {entry.name}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {formatDuration(entry.durationSeconds)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-semibold text-ink tabular-nums">
                        {entry.score}/{entry.totalQuestions}
                      </p>
                      <p className="font-mono text-[11px] text-ink-secondary tabular-nums">
                        {formatPct(entry.percentage)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Desktop table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full min-w-[480px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/60 text-xs font-medium text-ink-secondary">
                      <th className="px-4 py-2.5 w-20">Rank</th>
                      <th className="px-4 py-2.5">Participant</th>
                      <th className="px-4 py-2.5 text-right">Score</th>
                      <th className="px-4 py-2.5 text-right">%</th>
                      <th className="px-4 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {paginatedLeaderboard.map(({ rank, tied, entry }) => (
                      <tr
                        key={entry.id}
                        className={`h-11 ${
                          rank === 1 ? 'bg-accent-soft/45' : 'hover:bg-surface-muted/60'
                        }`}
                      >
                        <td className="px-4 py-2 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              rank === 1 ? 'text-[#92400E]' : 'text-ink-secondary'
                            }`}
                          >
                            {rank === 1 && (
                              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {tied ? `T-${rank}` : `#${rank}`}
                          </span>
                        </td>
                        <td className="px-4 py-2 font-medium text-ink whitespace-nowrap">
                          {entry.name}
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-xs font-medium text-ink tabular-nums whitespace-nowrap">
                          {entry.score}/{entry.totalQuestions}
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                          {formatPct(entry.percentage)}
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                          {formatDuration(entry.durationSeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-ink-secondary">
                <span className="tabular-nums">
                  Showing {lbStart + 1}–
                  {Math.min(lbStart + LEADERBOARD_PAGE_SIZE, rankedDayEntries.length)} of{' '}
                  {rankedDayEntries.length} · Page {currentLbPage} of {totalLbPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentLbPage <= 1}
                    onClick={() => setLbPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={currentLbPage >= totalLbPages}
                    onClick={() => setLbPage((p) => Math.min(totalLbPages, p + 1))}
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

        {/* Recent 7 Recorded Days */}
        <aside className="lg:col-span-4 rounded-xl border border-border bg-surface p-5 h-fit">
          <h2 className="text-sm font-semibold text-ink">Recent Days</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Click any day to view its leaderboard
          </p>

          {recentDays.items.length === 0 ? (
            <p className="py-10 text-center text-xs text-ink-muted">
              No activity recorded yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {recentDays.items.map((day) => {
                const active = day.dateKey === selectedDate;
                const widthPct = Math.max(
                  8,
                  Math.round((day.count / recentDays.maxCount) * 100)
                );
                return (
                  <li key={day.dateKey}>
                    <button
                      type="button"
                      onClick={() => setSelectedDate(day.dateKey)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft'
                          : 'border-border bg-surface hover:bg-surface-muted/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-medium text-ink tabular-nums">
                          {day.dateKey}
                          {day.dateKey === todayKey ? ' · Today' : ''}
                        </span>
                        <span className="font-mono font-semibold text-accent tabular-nums">
                          {day.count}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC]">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-ink-muted tabular-nums">
                        Avg {formatPct(day.avg)}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        Top {formatPct(day.topPct)}
                        {day.topperCount > 1 ? ` (${day.topperCount} tied)` : ''}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
