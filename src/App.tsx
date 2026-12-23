import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAuth } from './hooks/useAuth';
import { testConnection } from './lib/firebase';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { PosterPage } from './pages/PosterPage';
import { QuizPage } from './pages/QuizPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const authState = useAuth();

  if (!authState.authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center text-[#6B7280]">
        <Loader2 className="h-6 w-6 animate-spin text-[#1E3A5F]" aria-hidden="true" />
        <p className="mt-3 text-sm">Checking administrator session…</p>
      </div>
    );
  }

  if (!authState.isAdmin) {
    return <AdminLoginPage authState={authState} />;
  }

  return <>{children}</>;
}

function AdminRoute() {
  const authState = useAuth();

  if (!authState.authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center text-[#6B7280]">
        <Loader2 className="h-6 w-6 animate-spin text-[#1E3A5F]" aria-hidden="true" />
        <p className="mt-3 text-sm">Checking administrator session…</p>
      </div>
    );
  }

  if (!authState.isAdmin) {
    return <AdminLoginPage authState={authState} />;
  }

  return <AdminDashboardPage authState={authState} />;
}

export default function App() {
  useEffect(() => {
    testConnection();
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<QuizPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/poster"
            element={
              <ProtectedRoute>
                <PosterPage />
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
