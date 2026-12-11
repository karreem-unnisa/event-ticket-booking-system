import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ApiError } from './api/client';
import { AuthForm } from './components/AuthForm';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { EventsDashboardPage } from './pages/EventsDashboardPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

function AppShell() {
  const { user, initializing, login, register } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        Loading StagePass...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthForm
        error={authError}
        loading={authLoading}
        onLogin={async (email, password) => {
          setAuthLoading(true);
          setAuthError(null);
          try {
            await login(email, password);
          } catch (err) {
            setAuthError(err instanceof ApiError ? err.message : 'Unable to sign in');
          } finally {
            setAuthLoading(false);
          }
        }}
        onRegister={async (name, email, password) => {
          setAuthLoading(true);
          setAuthError(null);
          try {
            await register(name, email, password);
          } catch (err) {
            setAuthError(err instanceof ApiError ? err.message : 'Unable to register');
          } finally {
            setAuthLoading(false);
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <Routes>
        <Route path="/" element={<EventsDashboardPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route
          path="/admin"
          element={user.role === 'admin' ? <AdminPage /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
