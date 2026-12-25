import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  MessageCircle,
  Repeat,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  PoolHealthInfo,
  Question,
  QuizConfig,
  QuizEntry,
  QuizStartRecord,
} from '../../types/quiz';
import {
  exportEntriesToCsv,
  formatDuration,
  formatReadableDate,
  getDateKeyInTimezone,
} from '../../utils/quizUtils';

interface DashboardTabProps {
  entries: QuizEntry[];
  quizStarts: QuizStartRecord[];
  questions: Question[];
  config: QuizConfig;
  poolHealth: PoolHealthInfo;
  sampleQuestionCount: number;
  onGoToQuestions: () => void;
}

const LEADERBOARD_PAGE_SIZE = 10;

type DashboardView = 'leaderboard' | 'engagement' | 'questions';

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
  quizStarts,
  questions,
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

  const [activeView, setActiveView] = useState<DashboardView>('leaderboard');
  const [copiedSummary, setCopiedSummary] = useState(false);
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
    const avgDurationSeconds =
      totalEntries > 0
        ? Math.round(
            entries.reduce((sum, e) => sum + e.durationSeconds, 0) / totalEntries
          )
        : null;
    const fastestDurationSeconds =
      totalEntries > 0
        ? entries.reduce(
            (min, e) => (e.durationSeconds < min ? e.durationSeconds : min),
            entries[0].durationSeconds
          )
        : null;

    return {
      totalEntries,
      daysRecorded: availableDates.length,
      todayCount: todayEntries.length,
      overallAvg,
      todayAvg,
      allTimeToppers,
      allTimeHighPct,
      avgDurationSeconds,
      fastestDurationSeconds,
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

  // Conversion rate (Start -> Submit) using union of quizStarts and entries
  const conversion = useMemo(() => {
    const todayEntries = entries.filter((e) => e.dateKey === todayKey);
    const todayEntryIds = new Set(todayEntries.map((e) => e.id));
    const todayStartedIds = new Set<string>(todayEntryIds);
    for (const s of quizStarts) {
      if (s.dateKey === todayKey) todayStartedIds.add(s.id);
    }

    const allEntryIds = new Set(entries.map((e) => e.id));
    const allStartedIds = new Set<string>(allEntryIds);
    for (const s of quizStarts) {
      allStartedIds.add(s.id);
    }

    const todayStarted = todayStartedIds.size;
    const todaySubmitted = todayEntryIds.size;
    const allStarted = allStartedIds.size;
    const allSubmitted = allEntryIds.size;

    return {
      todayStarted,
      todaySubmitted,
      todayIncomplete: Math.max(0, todayStarted - todaySubmitted),
      todayRate: todayStarted > 0 ? (todaySubmitted / todayStarted) * 100 : null,
      allStarted,
      allSubmitted,
      allIncomplete: Math.max(0, allStarted - allSubmitted),
      allRate: allStarted > 0 ? (allSubmitted / allStarted) * 100 : null,
    };
  }, [entries, quizStarts, todayKey]);

  // Repeat vs new participants
  const retention = useMemo(() => {
    const datesByPhone = new Map<string, Set<string>>();
    for (const e of entries) {
      const dates = datesByPhone.get(e.normalizedPhone) ?? new Set<string>();
      dates.add(e.dateKey);
      datesByPhone.set(e.normalizedPhone, dates);
    }

    const uniqueParticipants = datesByPhone.size;
    let repeatParticipants = 0;
    for (const dates of datesByPhone.values()) {
      if (dates.size >= 2) repeatParticipants++;
    }

    const todayPhones = new Set(
      entries.filter((e) => e.dateKey === todayKey).map((e) => e.normalizedPhone)
    );
    let returningToday = 0;
    let newToday = 0;
    for (const phone of todayPhones) {
      const dates = datesByPhone.get(phone);
      const playedBeforeToday = dates
        ? Array.from(dates).some((d) => d < todayKey)
        : false;
      if (playedBeforeToday) returningToday++;
      else newToday++;
    }

    return {
      uniqueParticipants,
      repeatParticipants,
      repeatRate:
        uniqueParticipants > 0 ? (repeatParticipants / uniqueParticipants) * 100 : null,
      returningToday,
      newToday,
      todayUnique: todayPhones.size,
    };
  }, [entries, todayKey]);

  // Question accuracy (hardest & easiest) + category accuracy
  const questionInsights = useMemo(() => {
    const questionMap = new Map(questions.map((q) => [q.id, q]));
    const stats = new Map<
      string,
      { question: Question; correct: number; wrong: number; total: number }
    >();
    const categoryStats = new Map<string, { correct: number; total: number }>();

    for (const entry of entries) {
      entry.questionIds.forEach((qId, idx) => {
        const q = questionMap.get(qId);
        if (!q) return;
        const chosen = entry.answers[idx] ?? -1;
        const isCorrect = chosen === q.correctIndex;

        const curr = stats.get(qId) ?? {
          question: q,
          correct: 0,
          wrong: 0,
          total: 0,
        };
        curr.total += 1;
        if (isCorrect) curr.correct += 1;
        else curr.wrong += 1;
        stats.set(qId, curr);

        const catKey = q.category?.trim() || 'Uncategorized';
        const cat = categoryStats.get(catKey) ?? { correct: 0, total: 0 };
        cat.total += 1;
        if (isCorrect) cat.correct += 1;
        categoryStats.set(catKey, cat);
      });
    }

    const allStats = Array.from(stats.values()).map((item) => ({
      ...item,
      accuracy: item.total > 0 ? (item.correct / item.total) * 100 : 0,
    }));

    const hardest = allStats
      .filter((item) => item.wrong > 0)
      .sort((a, b) => {
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        if (b.wrong !== a.wrong) return b.wrong - a.wrong;
        return b.total - a.total;
      })
      .slice(0, 5);

    const easiest = allStats
      .filter((item) => item.correct > 0)
      .sort((a, b) => {
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        if (b.total !== a.total) return b.total - a.total;
        return a.wrong - b.wrong;
      })
      .slice(0, 5);

    const categories = Array.from(categoryStats.entries())
      .map(([name, c]) => ({
        name,
        correct: c.correct,
        total: c.total,
        accuracy: c.total > 0 ? (c.correct / c.total) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { hardest, easiest, categories };
  }, [entries, questions]);

  // Demographics snapshot across unique participants (latest entry per phone)
  const demographics = useMemo(() => {
    const latestByPhone = new Map<string, QuizEntry>();
    for (const e of entries) {
      const prev = latestByPhone.get(e.normalizedPhone);
      if (!prev || e.dateKey >= prev.dateKey) {
        latestByPhone.set(e.normalizedPhone, e);
      }
    }

    const unique = Array.from(latestByPhone.values());
    let male = 0;
    let female = 0;
    const ageBuckets = [
      { label: 'Under 18', count: 0 },
      { label: '18–25', count: 0 },
      { label: '26–40', count: 0 },
      { label: '41–60', count: 0 },
      { label: '60+', count: 0 },
    ];

    for (const p of unique) {
      if (p.gender === 'Male') male++;
      else if (p.gender === 'Female') female++;

      if (p.age < 18) ageBuckets[0].count++;
      else if (p.age <= 25) ageBuckets[1].count++;
      else if (p.age <= 40) ageBuckets[2].count++;
      else if (p.age <= 60) ageBuckets[3].count++;
      else ageBuckets[4].count++;
    }

    const total = unique.length;
    const maxBucket = Math.max(1, ...ageBuckets.map((b) => b.count));

    return {
      total,
      male,
      female,
      malePct: total > 0 ? (male / total) * 100 : 0,
      femalePct: total > 0 ? (female / total) * 100 : 0,
      ageBuckets,
      maxBucket,
    };
  }, [entries]);

  // Privacy-safe formatted WhatsApp report for the selected date (default: today)
  const dailySummaryText = useMemo(() => {
    const label = selectedDate === todayKey ? "Today's Report" : 'Daily Report';
    const dayEntryIds = new Set(dayEntries.map((e) => e.id));
    const dayStartedIds = new Set<string>(dayEntryIds);
    for (const s of quizStarts) {
      if (s.dateKey === selectedDate) dayStartedIds.add(s.id);
    }

    const lines: string[] = [
      `*Hare Krishna! Dasoasmi Daily Quiz — ${label}*`,
      `Date: ${formatReadableDate(selectedDate)}`,
      '',
    ];

    if (dayEntries.length === 0) {
      lines.push(
        dayStartedIds.size > 0
          ? `*Today's attempts:* 0 submitted (${dayStartedIds.size} started)`
          : 'No submissions recorded yet.'
      );
      return lines.join('\n');
    }

    const convPct =
      dayStartedIds.size > 0 ? (dayEntries.length / dayStartedIds.size) * 100 : 100;

    // Repeat vs new on selectedDate
    const priorPhones = new Set(
      entries.filter((e) => e.dateKey < selectedDate).map((e) => e.normalizedPhone)
    );
    const dayPhones = new Set(dayEntries.map((e) => e.normalizedPhone));
    let repeatCount = 0;
    let newCount = 0;
    for (const phone of dayPhones) {
      if (priorPhones.has(phone)) repeatCount++;
      else newCount++;
    }

    const attemptsLabel =
      selectedDate === todayKey ? "Today's attempts" : 'Attempts';
    lines.push(`*${attemptsLabel}:* ${dayEntries.length} submitted`);
    if (dayStartedIds.size > dayEntries.length) {
      lines.push(
        `*Conversion:* ${dayEntries.length}/${dayStartedIds.size} (${formatPct(convPct)})`
      );
    }
    lines.push(`*Players:* ${repeatCount} repeat · ${newCount} new`);

    if (dayToppers.length > 0) {
      const top = dayToppers[0];
      const shown = dayToppers.slice(0, 10).map((t) => t.name);
      const extra = dayToppers.length > 10 ? ` +${dayToppers.length - 10} more` : '';
      lines.push('');
      lines.push(
        `*Top Scorer${dayToppers.length > 1 ? 's' : ''} (${top.score}/${top.totalQuestions}, ${formatPct(top.percentage)}):*`
      );
      lines.push(`${shown.join(', ')}${extra}`);
    }

    // Per-question accuracy for selectedDate
    const questionMap = new Map(questions.map((q) => [q.id, q]));
    const dayQStats = new Map<
      string,
      { text: string; correct: number; wrong: number; total: number }
    >();
    for (const entry of dayEntries) {
      entry.questionIds.forEach((qId, idx) => {
        const q = questionMap.get(qId);
        if (!q) return;
        const curr = dayQStats.get(qId) ?? {
          text: q.text,
          correct: 0,
          wrong: 0,
          total: 0,
        };
        curr.total += 1;
        if ((entry.answers[idx] ?? -1) === q.correctIndex) curr.correct += 1;
        else curr.wrong += 1;
        dayQStats.set(qId, curr);
      });
    }

    const qList = Array.from(dayQStats.values()).map((q) => ({
      ...q,
      accuracy: q.total > 0 ? (q.correct / q.total) * 100 : 0,
    }));

    const hardestDay = qList
      .filter((q) => q.wrong > 0)
      .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong)[0];

    const easiestDay = qList
      .filter((q) => q.correct > 0)
      .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)[0];

    if (hardestDay) {
      lines.push('');
      lines.push(`*Most-Missed (${formatPct(hardestDay.accuracy)} right):* ${hardestDay.text}`);
    }
    if (easiestDay && easiestDay.text !== hardestDay?.text) {
      lines.push('');
      lines.push(
        `*Most Simple (${formatPct(easiestDay.accuracy)} right):* ${easiestDay.text}`
      );
    }

    return lines.join('\n');
  }, [dayEntries, dayToppers, entries, questions, quizStarts, selectedDate, todayKey]);

  const dailySummaryWhatsAppUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(dailySummaryText)}`,
    [dailySummaryText]
  );

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(dailySummaryText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Fallback ignored safely
    }
  };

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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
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

        <div className="col-span-2 lg:col-span-1 rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Avg time taken</p>
            <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums">
            {metrics.avgDurationSeconds !== null
              ? formatDuration(metrics.avgDurationSeconds)
              : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {metrics.fastestDurationSeconds !== null
              ? `Fastest: ${formatDuration(metrics.fastestDurationSeconds)}`
              : 'No attempts yet'}
          </p>
        </div>
      </div>

      {/* Sub-tab Switcher (Tab Pill Glide + Badge Pop) + WhatsApp Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5"
        >
        {(
          [
            {
              id: 'leaderboard' as const,
              label: 'Leaderboard',
              badge: dayEntries.length > 0 ? String(dayEntries.length) : undefined,
            },
            {
              id: 'engagement' as const,
              label: 'Engagement',
              badge:
                conversion.todayRate !== null
                  ? formatPct(conversion.todayRate)
                  : undefined,
            },
            {
              id: 'questions' as const,
              label: 'Questions',
              badge:
                questionInsights.hardest.length > 0
                  ? `${questionInsights.hardest.length} missed`
                  : undefined,
            },
          ] satisfies { id: DashboardView; label: string; badge?: string }[]
        ).map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveView(item.id)}
              className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active ? 'text-accent-fg' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dashboard-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-accent"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.label}</span>
              {item.badge && (
                <motion.span
                  key={`${item.id}-${item.badge}`}
                  initial={{ scale: 0.78, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                  className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-accent-fg'
                      : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  {item.badge}
                </motion.span>
              )}
            </button>
          );
        })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={dailySummaryWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Send ${selectedDate} insights on WhatsApp`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#166534]/35 bg-[#166534] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#14532D] whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {selectedDate === todayKey ? "Today's WhatsApp Summary" : `WhatsApp Summary (${selectedDate})`}
            </span>
          </a>
          <button
            type="button"
            onClick={handleCopySummary}
            aria-label="Copy formatted daily summary"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-[#166534]" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'leaderboard' && (
          <motion.div
            key="dashboard-view-leaderboard"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-6"
          >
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
          </motion.div>
        )}

        {activeView === 'engagement' && (
          <motion.div
            key="dashboard-view-engagement"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-5"
          >
      {/* Conversion Rate & Repeat vs New Participants */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 border-b border-border pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Start → Submit Conversion
              </h2>
              <p className="text-xs text-ink-muted">
                Share of participants who finished after entering a valid number
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <p className="text-xs text-ink-muted">Today</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                {conversion.todayRate !== null ? formatPct(conversion.todayRate) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary tabular-nums">
                {conversion.todaySubmitted} / {conversion.todayStarted} submitted
                {conversion.todayIncomplete > 0 && (
                  <>
                    <span className="mx-1" aria-hidden="true">·</span>
                    {conversion.todayIncomplete} left
                  </>
                )}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <p className="text-xs text-ink-muted">All-time</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                {conversion.allRate !== null ? formatPct(conversion.allRate) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary tabular-nums">
                {conversion.allSubmitted} / {conversion.allStarted} submitted
                {conversion.allIncomplete > 0 && (
                  <>
                    <span className="mx-1" aria-hidden="true">·</span>
                    {conversion.allIncomplete} left
                  </>
                )}
              </p>
            </div>
          </div>
          {conversion.allRate !== null && (
            <div className="mt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${Math.min(100, Math.round(conversion.allRate))}%` }}
                />
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 border-b border-border pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Repeat className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Repeat vs New Participants
              </h2>
              <p className="text-xs text-ink-muted">
                Tracked by unique phone number across recorded days
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <p className="text-xs text-ink-muted">Today’s players</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                {retention.todayUnique}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary tabular-nums">
                {retention.returningToday} returning · {retention.newToday} new
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <p className="text-xs text-ink-muted">All-time repeat rate</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                {retention.repeatRate !== null ? formatPct(retention.repeatRate) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-secondary tabular-nums">
                {retention.repeatParticipants} of {retention.uniqueParticipants} played 2+ days
              </p>
            </div>
          </div>
          {retention.todayUnique > 0 && (
            <div className="mt-4">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full bg-accent"
                  style={{
                    width: `${Math.round(
                      (retention.returningToday / retention.todayUnique) * 100
                    )}%`,
                  }}
                />
                <div
                  className="h-full bg-border-strong"
                  style={{
                    width: `${Math.round(
                      (retention.newToday / retention.todayUnique) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-accent" />
                  Returning ({retention.returningToday})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-border-strong" />
                  New ({retention.newToday})
                </span>
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Demographics Snapshot */}
      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center gap-2 border-b border-border pb-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Demographics Snapshot
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              Based on {demographics.total} unique{' '}
              {demographics.total === 1 ? 'participant' : 'participants'}
            </p>
          </div>
        </div>

        {demographics.total === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            Demographics will appear once participants submit quizzes.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-medium text-ink-secondary">Gender split</p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-ink">
                  Male: {demographics.male} ({formatPct(demographics.malePct)})
                </span>
                <span className="font-medium text-ink">
                  Female: {demographics.female} ({formatPct(demographics.femalePct)})
                </span>
              </div>
              <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full bg-accent"
                  style={{ width: `${Math.round(demographics.malePct)}%` }}
                />
                <div
                  className="h-full bg-border-strong"
                  style={{ width: `${Math.round(demographics.femalePct)}%` }}
                />
              </div>
            </div>

            <div className="space-y-2.5 md:border-l md:border-border md:pl-6">
              <p className="text-xs font-medium text-ink-secondary">Age groups</p>
              {demographics.ageBuckets.map((bucket) => (
                <div key={bucket.label} className="flex items-center gap-3 text-xs">
                  <span className="w-16 shrink-0 text-ink-muted tabular-nums">
                    {bucket.label}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{
                        width: `${
                          bucket.count > 0
                            ? Math.max(6, Math.round((bucket.count / demographics.maxBucket) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="w-7 shrink-0 text-right font-mono text-ink-secondary tabular-nums">
                    {bucket.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
          </motion.div>
        )}

        {activeView === 'questions' && (
          <motion.div
            key="dashboard-view-questions"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-5"
          >
      {/* Hardest (Most-Missed) & Easiest (Most Simple) Questions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 border-b border-border pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#991B1B]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Most-Missed Questions
              </h2>
              <p className="text-xs text-ink-muted">
                Lowest accuracy — great topics to revisit in the group
              </p>
            </div>
          </div>

          {questionInsights.hardest.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              No missed questions yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {questionInsights.hardest.map((item, idx) => (
                <li key={item.question.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-medium text-ink leading-snug">
                        <span className="mr-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                          {idx + 1}.
                        </span>
                        {item.question.text}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        {item.question.category?.trim() || 'Uncategorized'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {item.wrong} wrong of {item.total} attempts
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#991B1B] tabular-nums">
                      {formatPct(item.accuracy)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 border-b border-border pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#166534]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Most Simple Questions
              </h2>
              <p className="text-xs text-ink-muted">
                Highest accuracy — never missed or fewest mistakes so far
              </p>
            </div>
          </div>

          {questionInsights.easiest.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              Question accuracy will appear once participants submit quizzes.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {questionInsights.easiest.map((item, idx) => (
                <li key={item.question.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-medium text-ink leading-snug">
                        <span className="mr-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                          {idx + 1}.
                        </span>
                        {item.question.text}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        {item.question.category?.trim() || 'Uncategorized'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {item.wrong === 0
                          ? `Never missed (${item.correct}/${item.total})`
                          : `${item.correct} right of ${item.total} (${item.wrong} missed)`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#166534] tabular-nums">
                      {formatPct(item.accuracy)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Category Accuracy */}
      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center gap-2 border-b border-border pb-3.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Category-wise Accuracy
            </h2>
            <p className="text-xs text-ink-muted">
              Average % answered correctly per topic
            </p>
          </div>
        </div>

        {questionInsights.categories.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            No category stats yet.
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {questionInsights.categories.map((cat) => (
              <li key={cat.name}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-ink">{cat.name}</span>
                  <span className="shrink-0 font-mono text-ink-secondary tabular-nums">
                    {formatPct(cat.accuracy)} ({cat.correct}/{cat.total})
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, Math.round(cat.accuracy))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
