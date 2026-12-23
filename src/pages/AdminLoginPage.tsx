import { useState } from 'react';
import { Check, Copy, Loader2, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { StatusBanner } from '../components/StatusBanner';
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

  const signedInNotAdmin =
    authState.user && !authState.isAdmin && !authState.checkingAdmin;

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <AppHeader activeRoute="login" />

      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          {signedInNotAdmin ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-7 sm:p-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#92400E]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-[#111827]">
                Admin record not found
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                You are signed in as{' '}
                <span className="font-medium text-[#111827]">
                  {authState.user?.email}
                </span>
                , but no matching document exists in{' '}
                <code className="rounded bg-[#F0F2F5] px-1.5 py-0.5 font-mono text-xs text-[#111827]">
                  admins/{'{uid}'}
                </code>
                .
              </p>

              <div className="mt-5 rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] p-3.5">
                <p className="text-xs text-[#6B7280]">Your Firebase Auth UID</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-xs text-[#111827]">
                    {authState.user?.uid}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#CBD2DB] bg-white px-2.5 py-1 text-xs font-medium text-[#111827] hover:bg-[#F0F2F5]"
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

              <p className="mt-4 text-xs leading-relaxed text-[#6B7280]">
                In Firebase Console → Firestore, create collection{' '}
                <code className="font-mono text-[#111827]">admins</code>, add a document using the UID above as the Document ID, and set fields{' '}
                <code className="font-mono text-[#111827]">email</code> (string) and{' '}
                <code className="font-mono text-[#111827]">role: "admin"</code>.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={authState.refreshAdminCheck}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#162C47] transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Re-check Access
                </button>
                <button
                  type="button"
                  onClick={authState.logOut}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E4E7EC] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F0F2F5] transition-colors whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-7 sm:p-8">
              <p className="text-xs font-medium text-[#6B7280]">Dasoasmi Administration</p>
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#111827]">
                Admin Sign In
              </h1>
              <p className="mt-2 text-sm text-[#4B5563]">
                Sign in with your administrator email and password to manage quiz settings, questions, and participant entries.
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
                    className="block text-sm font-medium text-[#111827]"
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
                    className="mt-1.5 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-[#111827]"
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
                    className="mt-1.5 block w-full rounded-lg border border-[#CBD2DB] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || authState.checkingAdmin}
                  className="mt-2 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C47] disabled:opacity-60"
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
