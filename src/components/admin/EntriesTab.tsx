import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { StatusBanner } from '../StatusBanner';
import { getFriendlyFirebaseError } from '../../lib/firebase';
import { deleteEntryWithLock, deleteQuizStart } from '../../services/adminService';
import {
  GENDER_OPTIONS,
  type Question,
  type QuizConfig,
  type QuizEntry,
  type QuizStartRecord,
} from '../../types/quiz';
import {
  exportEntriesToCsv,
  exportQuizStartsToCsv,
  formatDuration,
  formatReadableDate,
  formatTimeFromTimestamp,
  getDateKeyInTimezone,
} from '../../utils/quizUtils';

interface EntriesTabProps {
  entries: QuizEntry[];
  quizStarts: QuizStartRecord[];
  questions: Question[];
  config: QuizConfig;
  onRefresh: () => Promise<void>;
}

type SortKey = 'date' | 'score' | 'duration';
type EntriesViewMode = 'completed' | 'incomplete';

const PAGE_SIZE = 15;

function buildFollowUpWhatsAppUrl(start: QuizStartRecord): string {
  const digits = start.normalizedPhone.replace(/\D/g, '');
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const greeting = start.name?.trim()
    ? `Hare Krishna ${start.name.trim()}!`
    : 'Hare Krishna!';
  const message = `${greeting} We noticed you started today's Dasoasmi Daily Quiz. Whenever you're ready, you can complete it here: https://dasoasmiquiz.vercel.app/`;
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
}

export function EntriesTab({
  entries,
  quizStarts,
  questions,
  config,
  onRefresh,
}: EntriesTabProps) {
  const [viewMode, setViewMode] = useState<EntriesViewMode>('completed');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [ageMin, setAgeMin] = useState('');
  const [ageMax, setAgeMax] = useState('');
  const [scoreMin, setScoreMin] = useState('');
  const [scoreMax, setScoreMax] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<QuizEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuizEntry | null>(null);
  const [deleteStartTarget, setDeleteStartTarget] = useState<QuizStartRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleConfirmDeleteEntry = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteEntryWithLock(deleteTarget.id);
      if (selectedEntry?.id === deleteTarget.id) {
        setSelectedEntry(null);
      }
      setFeedback({
        tone: 'success',
        message: `Deleted entry for ${deleteTarget.name} (${deleteTarget.dateKey}) and cleared that day's attempt lock.`,
      });
      setDeleteTarget(null);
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

  const handleConfirmDeleteStart = async () => {
    if (!deleteStartTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteQuizStart(deleteStartTarget.id);
      setFeedback({
        tone: 'success',
        message: `Deleted started record for ${deleteStartTarget.name || deleteStartTarget.displayPhone} (${deleteStartTarget.dateKey}).`,
      });
      setDeleteStartTarget(null);
      await onRefresh();
    } catch (error) {
      setDeleteStartTarget(null);
      setFeedback({
        tone: 'error',
        message: getFriendlyFirebaseError(error),
      });
    } finally {
      setDeleting(false);
    }
  };

  const todayKey = getDateKeyInTimezone(config.timezone);

  const completedEntryIds = useMemo(
    () => new Set(entries.map((e) => e.id)),
    [entries]
  );

  const incompleteStarts = useMemo(
    () => quizStarts.filter((s) => !completedEntryIds.has(s.id)),
    [quizStarts, completedEntryIds]
  );

  const todayIncompleteCount = useMemo(
    () => incompleteStarts.filter((s) => s.dateKey === todayKey).length,
    [incompleteStarts, todayKey]
  );

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  // KPI metrics across all fetched entries
  const kpis = useMemo(() => {
    const total = entries.length;
    const today = entries.filter((e) => e.dateKey === todayKey).length;
    if (total === 0) {
      return { total: 0, today: 0, avgPercent: 0, highest: null as QuizEntry | null };
    }
    const sumPercent = entries.reduce((acc, e) => acc + e.percentage, 0);
    const highest = entries.reduce((best, curr) =>
      curr.percentage > best.percentage ||
      (curr.percentage === best.percentage && curr.durationSeconds < best.durationSeconds)
        ? curr
        : best
    );
    return {
      total,
      today,
      avgPercent: sumPercent / total,
      highest,
    };
  }, [entries, todayKey]);

  const filteredEntries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const minAge = ageMin ? Number(ageMin) : null;
    const maxAge = ageMax ? Number(ageMax) : null;
    const minScore = scoreMin ? Number(scoreMin) : null;
    const maxScore = scoreMax ? Number(scoreMax) : null;

    const list = entries.filter((e) => {
      if (needle) {
        const hitName = e.name.toLowerCase().includes(needle);
        const hitPhone =
          e.displayPhone.toLowerCase().includes(needle) ||
          e.normalizedPhone.includes(needle);
        if (!hitName && !hitPhone) return false;
      }
      if (dateFrom && e.dateKey < dateFrom) return false;
      if (dateTo && e.dateKey > dateTo) return false;
      if (genderFilter !== 'all' && e.gender !== genderFilter) return false;
      if (minAge !== null && !Number.isNaN(minAge) && e.age < minAge) return false;
      if (maxAge !== null && !Number.isNaN(maxAge) && e.age > maxAge) return false;
      if (minScore !== null && !Number.isNaN(minScore) && e.percentage < minScore) return false;
      if (maxScore !== null && !Number.isNaN(maxScore) && e.percentage > maxScore) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'date') {
        const aTime = a.submittedAt?.toMillis?.() ?? 0;
        const bTime = b.submittedAt?.toMillis?.() ?? 0;
        cmp = aTime !== bTime ? aTime - bTime : a.dateKey.localeCompare(b.dateKey);
      } else if (sortBy === 'score') {
        cmp = a.percentage !== b.percentage ? a.percentage - b.percentage : a.score - b.score;
      } else {
        cmp = a.durationSeconds - b.durationSeconds;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [entries, search, dateFrom, dateTo, genderFilter, ageMin, ageMax, scoreMin, scoreMax, sortBy, sortDir]);

  const filteredStarts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const minAge = ageMin ? Number(ageMin) : null;
    const maxAge = ageMax ? Number(ageMax) : null;

    return incompleteStarts.filter((s) => {
      if (needle) {
        const hitName = (s.name ?? '').toLowerCase().includes(needle);
        const hitPhone =
          s.displayPhone.toLowerCase().includes(needle) ||
          s.normalizedPhone.includes(needle);
        if (!hitName && !hitPhone) return false;
      }
      if (dateFrom && s.dateKey < dateFrom) return false;
      if (dateTo && s.dateKey > dateTo) return false;
      if (genderFilter !== 'all' && s.gender !== genderFilter) return false;
      if (minAge !== null && !Number.isNaN(minAge) && (s.age === undefined || s.age < minAge)) return false;
      if (maxAge !== null && !Number.isNaN(maxAge) && (s.age === undefined || s.age > maxAge)) return false;
      return true;
    });
  }, [incompleteStarts, search, dateFrom, dateTo, genderFilter, ageMin, ageMax]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRows = filteredEntries.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const totalStartPages = Math.max(1, Math.ceil(filteredStarts.length / PAGE_SIZE));
  const currentStartPage = Math.min(page, totalStartPages);
  const paginatedStarts = filteredStarts.slice(
    (currentStartPage - 1) * PAGE_SIZE,
    currentStartPage * PAGE_SIZE
  );

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'duration' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setGenderFilter('all');
    setAgeMin('');
    setAgeMax('');
    setScoreMin('');
    setScoreMax('');
    setPage(1);
  };

  const hasFilters = Boolean(
    search || dateFrom || dateTo || genderFilter !== 'all' || ageMin || ageMax || scoreMin || scoreMax
  );

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortBy !== col) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 inline ml-1" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 inline ml-1" aria-hidden="true" />
    );
  };

  return (
    <div className="space-y-5">
      {feedback && <StatusBanner tone={feedback.tone} message={feedback.message} />}

      {/* View mode switcher */}
      <div
        role="tablist"
        aria-label="Entry status view"
        className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'completed'}
          onClick={() => {
            setViewMode('completed');
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            viewMode === 'completed'
              ? 'bg-accent text-accent-fg'
              : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
          }`}
        >
          Completed
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
              viewMode === 'completed'
                ? 'bg-white/20 text-accent-fg'
                : 'bg-surface-muted text-ink-muted'
            }`}
          >
            {entries.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'incomplete'}
          onClick={() => {
            setViewMode('incomplete');
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            viewMode === 'incomplete'
              ? 'bg-accent text-accent-fg'
              : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
          }`}
        >
          Started / Not Submitted
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
              viewMode === 'incomplete'
                ? 'bg-white/20 text-accent-fg'
                : 'bg-surface-muted text-ink-muted'
            }`}
          >
            {incompleteStarts.length}
          </span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      {viewMode === 'completed' ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 rounded-xl border border-border bg-surface p-5">
          <div>
            <p className="text-xs text-ink-muted">Total entries</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {kpis.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Today’s entries</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {kpis.today}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Average score</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {kpis.total > 0 ? `${kpis.avgPercent.toFixed(1)}%` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Highest score</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {kpis.highest
                ? `${kpis.highest.score}/${kpis.highest.totalQuestions}`
                : '—'}
            </p>
            {kpis.highest && (
              <p className="mt-0.5 truncate text-xs text-ink-muted">
                {kpis.highest.percentage.toFixed(1)}% · {kpis.highest.name}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 rounded-xl border border-border bg-surface p-5">
          <div>
            <p className="text-xs text-ink-muted">Started, not submitted</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {incompleteStarts.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Today’s incomplete</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {todayIncompleteCount}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-ink-muted">Total starts recorded</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
              {quizStarts.length}
            </p>
          </div>
        </div>
      )}

      {/* Filters & Export */}
      <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              {viewMode === 'completed'
                ? 'Participant Entries & Scores'
                : 'Started / Not Submitted Leads'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {viewMode === 'completed'
                ? `Showing ${filteredEntries.length} of ${entries.length} entries. Click any row to inspect answers.`
                : `Showing ${filteredStarts.length} of ${incompleteStarts.length} participants who started the quiz without submitting.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted"
              >
                Reset filters
              </button>
            )}
            {viewMode === 'completed' ? (
              <button
                type="button"
                onClick={() =>
                  exportEntriesToCsv(
                    filteredEntries,
                    config.timezone,
                    `dasoasmi-entries-${todayKey}.csv`
                  )
                }
                disabled={filteredEntries.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  exportQuizStartsToCsv(
                    filteredStarts,
                    completedEntryIds,
                    config.timezone,
                    `dasoasmi-incomplete-leads-${todayKey}.csv`
                  )
                }
                disabled={filteredStarts.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 pt-3 border-t border-border">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or phone…"
              className="w-full rounded-lg border border-border-strong bg-surface pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted"
            />
          </div>

          <input
            type="date"
            aria-label="Date from"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
          />

          <input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
          />

          <select
            aria-label="Filter by gender"
            value={genderFilter}
            onChange={(e) => {
              setGenderFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink"
          >
            <option value="all">All genders</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="number"
              aria-label="Minimum age"
              placeholder="Age ≥"
              value={ageMin}
              onChange={(e) => {
                setAgeMin(e.target.value);
                setPage(1);
              }}
              className="w-1/2 rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink"
            />
            <input
              type="number"
              aria-label="Maximum age"
              placeholder="≤"
              value={ageMax}
              onChange={(e) => {
                setAgeMax(e.target.value);
                setPage(1);
              }}
              className="w-1/2 rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs tabular-nums text-ink"
            />
          </div>
        </div>

        {viewMode === 'completed' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <span>Score %:</span>
              <input
                type="number"
                aria-label="Minimum score percentage"
                placeholder="Min"
                min={0}
                max={100}
                value={scoreMin}
                onChange={(e) => {
                  setScoreMin(e.target.value);
                  setPage(1);
                }}
                className="w-20 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs tabular-nums text-ink"
              />
              <span>to</span>
              <input
                type="number"
                aria-label="Maximum score percentage"
                placeholder="Max"
                min={0}
                max={100}
                value={scoreMax}
                onChange={(e) => {
                  setScoreMax(e.target.value);
                  setPage(1);
                }}
                className="w-20 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs tabular-nums text-ink"
              />
            </div>
          </div>
        )}
      </div>

      {/* Data Table */}
      {viewMode === 'completed' ? (
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        {paginatedRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-ink">
              {entries.length === 0 ? 'No participant entries yet' : 'No matching entries'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {entries.length === 0
                ? 'Entries will appear here as soon as participants submit the daily quiz.'
                : 'Adjust or clear your filters to view other submissions.'}
            </p>
          </div>
        ) : (
          <div>
            {/* Mobile card list */}
            <ul className="divide-y divide-border sm:hidden">
              {paginatedRows.map((entry) => (
                <li
                  key={entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 active:bg-surface-muted/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-ink">
                        {entry.name}
                      </p>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-accent tabular-nums">
                        {entry.score}/{entry.totalQuestions}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                      {entry.dateKey} · {entry.percentage.toFixed(1)}% · {formatDuration(entry.durationSeconds)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-secondary tabular-nums">
                      {entry.displayPhone} · {entry.age} · {entry.gender}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(entry);
                    }}
                    aria-label={`Delete entry for ${entry.name}`}
                    className="shrink-0 rounded-md border border-border bg-surface p-2 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[920px] text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60 text-xs font-medium text-ink-secondary">
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="hover:text-ink whitespace-nowrap"
                    >
                      Date <SortIcon col="date" />
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Time</th>
                  <th className="px-4 py-3 whitespace-nowrap">Name</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Age</th>
                  <th className="px-4 py-3 whitespace-nowrap">Phone</th>
                  <th className="px-4 py-3 whitespace-nowrap">Gender</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('score')}
                      className="hover:text-ink whitespace-nowrap"
                    >
                      Score <SortIcon col="score" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">%</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('duration')}
                      className="hover:text-ink whitespace-nowrap"
                    >
                      Time taken <SortIcon col="duration" />
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Mode</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {paginatedRows.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className="h-11 cursor-pointer transition-colors hover:bg-surface-muted/60"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {entry.dateKey}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                      {formatTimeFromTimestamp(entry.submittedAt, config.timezone)}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-ink whitespace-nowrap">
                      {entry.name}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums">
                      {entry.age}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {entry.displayPhone}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-secondary whitespace-nowrap">
                      {entry.gender}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-ink tabular-nums whitespace-nowrap">
                      {entry.score} / {entry.totalQuestions}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {entry.percentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {formatDuration(entry.durationSeconds)}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted whitespace-nowrap">
                      {entry.distributionMode === 'SAME_FOR_ALL' ? 'Same set' : 'Random'}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(entry);
                        }}
                        aria-label={`Delete entry for ${entry.name}`}
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        )}

        {/* Pagination */}
        {filteredEntries.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-ink-secondary">
            <span className="tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
      ) : (
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        {paginatedStarts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-ink">
              {incompleteStarts.length === 0
                ? 'No incomplete quiz starts'
                : 'No matching started records'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {incompleteStarts.length === 0
                ? 'Participants who enter their details and click Start without submitting will appear here.'
                : 'Adjust or clear your filters to view other started records.'}
            </p>
          </div>
        ) : (
          <div>
            {/* Mobile card list */}
            <ul className="divide-y divide-border sm:hidden">
              {paginatedStarts.map((start) => (
                <li
                  key={start.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-ink">
                        {start.name || 'Unnamed'}
                      </p>
                      <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                        Not submitted
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                      {start.dateKey} · Started {formatTimeFromTimestamp(start.startedAt, config.timezone)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-secondary tabular-nums">
                      {start.displayPhone} · {start.age ?? '—'} · {start.gender || '—'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={buildFollowUpWhatsAppUrl(start)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Send WhatsApp reminder to ${start.name || start.displayPhone}`}
                      title="Follow up on WhatsApp"
                      className="rounded-md border border-border bg-surface p-2 text-ink-muted hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#166534]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteStartTarget(start)}
                      aria-label={`Delete started record for ${start.name || start.displayPhone}`}
                      className="rounded-md border border-border bg-surface p-2 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/60 text-xs font-medium text-ink-secondary">
                    <th className="px-4 py-3 whitespace-nowrap">Date</th>
                    <th className="px-4 py-3 whitespace-nowrap">Started Time</th>
                    <th className="px-4 py-3 whitespace-nowrap">Name</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Age</th>
                    <th className="px-4 py-3 whitespace-nowrap">Phone</th>
                    <th className="px-4 py-3 whitespace-nowrap">Gender</th>
                    <th className="px-4 py-3 whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {paginatedStarts.map((start) => (
                    <tr
                      key={start.id}
                      className="h-11 transition-colors hover:bg-surface-muted/60"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        {start.dateKey}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                        {formatTimeFromTimestamp(start.startedAt, config.timezone)}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-ink whitespace-nowrap">
                        {start.name || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums">
                        {start.age ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        {start.displayPhone}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-ink-secondary whitespace-nowrap">
                        {start.gender || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                        <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                          Not submitted
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <a
                            href={buildFollowUpWhatsAppUrl(start)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Send WhatsApp reminder to ${start.name || start.displayPhone}`}
                            title="Follow up on WhatsApp"
                            className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#166534]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setDeleteStartTarget(start)}
                            aria-label={`Delete started record for ${start.name || start.displayPhone}`}
                            className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {filteredStarts.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-ink-secondary">
            <span className="tabular-nums">
              Page {currentStartPage} of {totalStartPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentStartPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={currentStartPage >= totalStartPages}
                onClick={() => setPage((p) => Math.min(totalStartPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 hover:bg-surface-muted disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Entry Detail Drawer (Bottom sheet on mobile, side drawer on desktop) */}
      <AnimatePresence>
      {selectedEntry && (
        <motion.div
          key="entry-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setSelectedEntry(null)}
          className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch bg-black/30 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Participant entry details"
        >
          <motion.div
            key={selectedEntry.id}
            initial={{ y: 40, opacity: 0.85 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] sm:max-h-full sm:h-full w-full sm:max-w-xl overflow-y-auto rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-border bg-surface p-5 sm:p-6 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs text-ink-muted tabular-nums">
                  {formatReadableDate(selectedEntry.dateKey)}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {formatTimeFromTimestamp(selectedEntry.submittedAt, config.timezone)}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-ink">
                  {selectedEntry.name}
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                  Age {selectedEntry.age}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {selectedEntry.gender}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono">{selectedEntry.displayPhone}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedEntry)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEntry(null)}
                  aria-label="Close drawer"
                  className="rounded-md p-1.5 text-ink-muted hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-b border-border py-5">
              <div>
                <p className="text-xs text-ink-muted">Score</p>
                <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {selectedEntry.score} / {selectedEntry.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Percentage</p>
                <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {selectedEntry.percentage.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Duration</p>
                <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {formatDuration(selectedEntry.durationSeconds)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <h4 className="text-sm font-semibold text-ink">
                Assigned questions &amp; answers
              </h4>
              <div className="mt-4 divide-y divide-border">
                {selectedEntry.questionIds.map((qId, idx) => {
                  const q = questionMap.get(qId);
                  const chosen = selectedEntry.answers[idx] ?? -1;
                  const isCorrect = q ? chosen === q.correctIndex : false;

                  return (
                    <div key={`${qId}-${idx}`} className="py-4 first:pt-0">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-ink leading-snug">
                          <span className="mr-1.5 font-mono text-xs text-ink-muted tabular-nums">
                            {idx + 1}.
                          </span>
                          {q ? q.text : `Question removed (${qId})`}
                        </p>
                        {q && (
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${
                              isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Right
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                Wrong
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      {q && (
                        <div className="mt-2 space-y-1 text-xs">
                          <p className="text-ink-secondary">
                            Selected:{' '}
                            <span className="font-medium text-ink">
                              {chosen >= 0 ? q.options[chosen] : 'Unanswered'}
                            </span>
                          </p>
                          {!isCorrect && (
                            <p className="text-[#166534]">
                              Correct: <span className="font-medium">{q.options[q.correctIndex]}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete entry for ${deleteTarget?.name ?? ''}?`}
        description="This permanently removes the participant's submission and clears their attempt lock for that day, allowing that phone number to retake the quiz if needed."
        confirmLabel="Delete entry"
        cancelLabel="Keep entry"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDeleteEntry}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteStartTarget)}
        title={`Delete started record for ${deleteStartTarget?.name || deleteStartTarget?.displayPhone || ''}?`}
        description="This permanently removes the pre-submission lead record for that day."
        confirmLabel="Delete record"
        cancelLabel="Keep record"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDeleteStart}
        onCancel={() => setDeleteStartTarget(null)}
      />
    </div>
  );
}
