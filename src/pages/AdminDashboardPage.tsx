import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { QrCode, RefreshCw } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { AdminLoadingSkeleton } from '../components/Skeleton';
import { StatusBanner } from '../components/StatusBanner';
import { DailySetsTab } from '../components/admin/DailySetsTab';
import { DashboardTab } from '../components/admin/DashboardTab';
import { EntriesTab } from '../components/admin/EntriesTab';
import { QuestionBankTab } from '../components/admin/QuestionBankTab';
import { SettingsTab } from '../components/admin/SettingsTab';
import { ThemesTab } from '../components/admin/ThemesTab';
import { WhatsAppTab } from '../components/admin/WhatsAppTab';
import type { AuthState } from '../hooks/useAuth';
import { getFriendlyFirebaseError } from '../lib/firebase';
import {
  computePoolHealth,
  listAllQuestions,
  listDailySets,
  listEntries,
  listQuizStarts,
} from '../services/adminService';
import { getQuizConfig, getWhatsappConfig } from '../services/quizService';
import {
  DEFAULT_QUIZ_CONFIG,
  DEFAULT_WHATSAPP_CONFIG,
  type DailySet,
  type Question,
  type QuizConfig,
  type QuizEntry,
  type QuizStartRecord,
  type WhatsappConfig,
} from '../types/quiz';
import { getDateKeyInTimezone, getPreviousDateKey } from '../utils/quizUtils';

type AdminTab =
  | 'dashboard'
  | 'settings'
  | 'questions'
  | 'entries'
  | 'dailySets'
  | 'themes'
  | 'whatsapp';

interface AdminDashboardPageProps {
  authState: AuthState;
}

export function AdminDashboardPage({ authState }: AdminDashboardPageProps) {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [config, setConfig] = useState<QuizConfig>(DEFAULT_QUIZ_CONFIG);
  const [whatsappConfig, setWhatsappConfig] = useState<WhatsappConfig>(
    DEFAULT_WHATSAPP_CONFIG
  );
  const [questions, setQuestions] = useState<Question[]>([]);
  const [entries, setEntries] = useState<QuizEntry[]>([]);
  const [quizStarts, setQuizStarts] = useState<QuizStartRecord[]>([]);
  const [dailySets, setDailySets] = useState<DailySet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inspectDateKey, setInspectDateKey] = useState<string | null>(null);

  const loadAll = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const [cfg, waCfg, qs, ents, sets, starts] = await Promise.all([
        getQuizConfig(),
        getWhatsappConfig(),
        listAllQuestions(),
        listEntries(),
        listDailySets(),
        listQuizStarts(),
      ]);
      setConfig(cfg);
      setWhatsappConfig(waCfg);
      setQuestions(qs);
      setEntries(ents);
      setDailySets(sets);
      setQuizStarts(starts);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authState.isAdmin) {
      loadAll(true);
    }
  }, [authState.isAdmin, loadAll]);

  // Silently re-fetch admin data when connection returns after a load error
  useEffect(() => {
    if (!authState.isAdmin || !error) return;
    const handleOnline = () => {
      void loadAll(false);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authState.isAdmin, error, loadAll]);

  const todayKey = getDateKeyInTimezone(config.timezone);
  const yesterdayKey = getPreviousDateKey(todayKey, 1);

  const todaySet = useMemo(
    () => dailySets.find((d) => d.dateKey === todayKey) ?? null,
    [dailySets, todayKey]
  );

  const yesterdaySet = useMemo(
    () => dailySets.find((d) => d.dateKey === yesterdayKey) ?? null,
    [dailySets, yesterdayKey]
  );

  const poolHealth = useMemo(
    () => computePoolHealth(questions, config, yesterdaySet),
    [questions, config, yesterdaySet]
  );

  const sampleQuestionCount = useMemo(
    () => questions.filter((q) => q.text.trim().startsWith('[Sample]')).length,
    [questions]
  );

  const handleDailySetUpdated = (updated: DailySet) => {
    setDailySets((prev) => {
      const rest = prev.filter((d) => d.dateKey !== updated.dateKey);
      return [updated, ...rest].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    });
  };

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'settings', label: 'Quiz Settings' },
    { id: 'questions', label: 'Question Bank', count: questions.length },
    { id: 'entries', label: 'Participant Entries', count: entries.length },
    { id: 'dailySets', label: 'Daily Sets', count: dailySets.length },
    { id: 'themes', label: 'Themes' },
    { id: 'whatsapp', label: 'WhatsApp Settings' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader
        activeRoute="admin"
        actionLabel="Sign Out"
        onAction={authState.logOut}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <p className="text-xs text-ink-muted">
              Signed in as {authState.adminProfile?.email || authState.user?.email}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/poster"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              QR Poster
            </Link>
            <button
              type="button"
              onClick={() => loadAll(false)}
              disabled={loading || refreshing}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh Data
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="mb-6 flex items-center gap-1 overflow-x-auto border-b border-border"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`relative px-4 py-3 text-sm transition-colors whitespace-nowrap shrink-0 -mb-px ${
                  active
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {typeof item.count === 'number' && (
                  <motion.span
                    key={`${item.id}-${item.count}`}
                    initial={{ scale: 0.75, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                    className="ml-1.5 inline-block rounded-full bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted tabular-nums"
                  >
                    {item.count}
                  </motion.span>
                )}
                {active && (
                  <motion.span
                    layoutId="admin-tab-underline"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-accent"
                  />
                )}
              </button>
            );
          })}
        </div>

        {error && <StatusBanner tone="error" message={error} className="mb-6" />}

        {loading ? (
          <AdminLoadingSkeleton />
        ) : (
          <>
            {tab === 'dashboard' && (
              <DashboardTab
                entries={entries}
                quizStarts={quizStarts}
                questions={questions}
                config={config}
                poolHealth={poolHealth}
                sampleQuestionCount={sampleQuestionCount}
                onGoToQuestions={() => setTab('questions')}
              />
            )}
            {tab === 'settings' && (
              <SettingsTab
                config={config}
                whatsappConfig={whatsappConfig}
                questions={questions}
                entries={entries}
                quizStarts={quizStarts}
                dailySets={dailySets}
                todaySet={todaySet}
                poolHealth={poolHealth}
                onConfigSaved={setConfig}
                onDailySetUpdated={handleDailySetUpdated}
                onInspectToday={() => {
                  setInspectDateKey(todayKey);
                  setTab('dailySets');
                }}
              />
            )}
            {tab === 'questions' && (
              <QuestionBankTab
                questions={questions}
                onRefresh={() => loadAll(false)}
              />
            )}
            {tab === 'entries' && (
              <EntriesTab
                entries={entries}
                quizStarts={quizStarts}
                questions={questions}
                config={config}
                onRefresh={() => loadAll(false)}
              />
            )}
            {tab === 'dailySets' && (
              <DailySetsTab
                dailySets={dailySets}
                questions={questions}
                config={config}
                initialDateKey={inspectDateKey}
                onRefresh={() => loadAll(false)}
              />
            )}
            {tab === 'themes' && <ThemesTab />}
            {tab === 'whatsapp' && (
              <WhatsAppTab
                config={whatsappConfig}
                onConfigSaved={setWhatsappConfig}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
