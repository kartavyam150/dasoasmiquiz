import { useState } from 'react';
import { Check, Copy, Loader2, LogOut, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { StatusBanner } from '../components/StatusBanner';
import { ThemeCardCorners } from '../components/theme/ThemeDecor';
import type { AuthState } from '../hooks/useAuth';

interface AdminLoginPageProps {
  authState: AuthState;
}

export function AdminLoginPage({ authState }: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await authState.signIn(email, password);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUid = async () => {
    if (!authState.user?.uid) return;
    try {
      await navigator.clipboard.writeText(authState.user.uid);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const offlineVerificationFailed =
    authState.user && !authState.isAdmin && !authState.checkingAdmin && authState.adminCheckFailed;

  const signedInNotAdmin =
    authState.user && !authState.isAdmin && !authState.checkingAdmin && !authState.adminCheckFailed;

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader activeRoute="login" />

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          {offlineVerificationFailed ? (
            <div className="theme-card rounded-2xl border p-7 sm:p-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#92400E]">
                <WifiOff className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-ink">
                Unable to verify access offline
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                You are signed in as{' '}
                <span className="font-medium text-ink">
                  {authState.user?.email}
                </span>
                , but we couldn’t reach the database to confirm admin permissions while offline. Access will re-check automatically when you’re back online.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={authState.refreshAdminCheck}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg hover:bg-accent-hover transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry Check
                </button>
                <button
                  type="button"
                  onClick={authState.logOut}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : signedInNotAdmin ? (
            <div className="theme-card rounded-2xl border p-7 sm:p-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#92400E]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-ink">
                Admin record not found
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                You are signed in as{' '}
                <span className="font-medium text-ink">
                  {authState.user?.email}
                </span>
                , but no matching document exists in{' '}
                <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-ink">
                  admins/{'{uid}'}
                </code>
                .
              </p>

              <div className="mt-5 rounded-lg border border-border bg-surface-muted/60 p-3.5">
                <p className="text-xs text-ink-muted">Your Firebase Auth UID</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-xs text-ink">
                    {authState.user?.uid}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#166534]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                In Firebase Console → Firestore, create collection{' '}
                <code className="font-mono text-ink">admins</code>, add a document using the UID above as the Document ID, and set fields{' '}
                <code className="font-mono text-ink">email</code> (string) and{' '}
                <code className="font-mono text-ink">role: "admin"</code>.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={authState.refreshAdminCheck}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg hover:bg-accent-hover transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Re-check Access
                </button>
                <button
                  type="button"
                  onClick={authState.logOut}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="theme-card rounded-2xl border p-7 sm:p-8">
              <ThemeCardCorners />
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Dasoasmi Administration
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
                Admin Sign In
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Sign in with your administrator email and password to manage quiz settings, questions, themes, and participant entries.
              </p>

              {(formError || authState.error) && (
                <StatusBanner
                  tone="error"
                  message={formError || authState.error || ''}
                  className="mt-5"
                />
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-ink"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="mt-1.5 block w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-ink"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 block w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || authState.checkingAdmin}
                  className="theme-btn mt-2 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting || authState.checkingAdmin ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Verifying…
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>

              {/* <p className="mt-5 text-xs leading-relaxed text-[#6B7280]">
                Access requires Email/Password authentication enabled in Firebase Console and an authorized{' '}
                <code className="font-mono text-[#111827]">admins/{'{uid}'}</code> document.
              </p> */}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
