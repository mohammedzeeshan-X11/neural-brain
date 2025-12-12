import React, { createContext, useContext, useState, FormEvent, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthState, LoginResponse } from './types';
import { API_BASE } from './api';
import { AuthLayout } from './layout/AuthLayout';
import { Dashboard } from './pages/Dashboard';
import { EEGAnalysis } from './pages/EEGAnalysis';
import { DetailedEEG } from './pages/DetailedEEG';
import { TumorAnalysis } from './pages/TumorAnalysis';
import { Bills } from './pages/Bills';
import { PatientHistory } from './pages/PatientHistory';
import { Chatbot } from './pages/Chatbot';

// ============================================================
// Auth Context
// ============================================================
interface AuthContextType {
  auth: AuthState | null;
  login: (auth: AuthState) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// ============================================================
// Auth Helpers
// ============================================================
const loadAuth = (): AuthState | null => {
  try {
    const raw = window.localStorage.getItem('brain-twin-auth');
    if (!raw) return null;
    return JSON.parse(raw) as AuthState;
  } catch {
    return null;
  }
};

const saveAuth = (auth: AuthState | null) => {
  if (!auth) {
    window.localStorage.removeItem('brain-twin-auth');
    return;
  }
  window.localStorage.setItem('brain-twin-auth', JSON.stringify(auth));
};

// ============================================================
// Login Component
// ============================================================
interface LoginProps {
  onLogin: (auth: AuthState) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('doctor@braintwin.local');
  const [password, setPassword] = useState('braintwin123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        setError('Invalid credentials');
        setLoading(false);
        return;
      }

      const data = (await res.json()) as LoginResponse;
      const auth: AuthState = {
        token: data.token,
        email: data.user.email,
        role: data.user.role,
      };
      saveAuth(auth);
      onLogin(auth);
    } catch (err) {
      setError('Login failed. Please check your connection.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-logo">
          <span className="login-logo-icon">🧠</span>
          <span className="login-logo-text">NeuroPulse</span>
        </div>
        <h2 className="login-title">Doctor Login</h2>
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <div className="login-error">{error}</div>}
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
          <div className="login-hint">
            Demo: <strong>doctor@braintwin.local</strong> / <strong>braintwin123</strong>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================
// Protected Routes
// ============================================================
const ProtectedRoutes: React.FC = () => {
  const { auth, logout } = useAuth();

  if (!auth) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AuthLayout userEmail={auth.email} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Dashboard auth={auth} />} />
        <Route path="/eeg-analysis" element={<EEGAnalysis />} />
        <Route path="/eeg-detailed" element={<DetailedEEG />} />
        <Route path="/tumor-analysis" element={<TumorAnalysis />} />
        <Route path="/bills" element={<Bills />} />
        <Route path="/patient-history" element={<PatientHistory />} />
        <Route path="/chatbot" element={<Chatbot />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthLayout>
  );
};

// ============================================================
// App Router
// ============================================================
export const AppRouter: React.FC = () => {
  const [auth, setAuth] = useState<AuthState | null>(() => loadAuth());

  const login = useCallback((next: AuthState) => {
    saveAuth(next);
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    saveAuth(null);
    setAuth(null);
  }, []);

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={auth ? <Navigate to="/" replace /> : <Login onLogin={login} />}
          />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};
