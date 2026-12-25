import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthCheckSkeleton } from './components/Skeleton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeBackdrop } from './components/theme/ThemeDecor';
import { ThemeProvider } from './context/ThemeContext';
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
    return <AuthCheckSkeleton />;
  }

  if (!authState.isAdmin) {
    return <AdminLoginPage authState={authState} />;
  }

  return <>{children}</>;
}

function AdminRoute() {
  const authState = useAuth();

  if (!authState.authReady) {
    return <AuthCheckSkeleton />;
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
      <ThemeProvider>
        <ThemeBackdrop />
        <div className="relative z-10">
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
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
