import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { CookieConsent } from './components/CookieConsent';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import PrivacidadePage from './pages/PrivacidadePage';
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AceitarConvitePage from './pages/AceitarConvitePage';

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen bg-gray-100">Carregando...</div>;
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        <Router>
          <Routes>
            {/* ============ ROTAS PÚBLICAS ============ */}
            <Route path="/login" element={<LoginPage setToken={setToken} />} />
            <Route path="/privacidade" element={<PrivacidadePage />} />
            <Route path="/primeiro-acesso" element={<PrimeiroAcessoPage setToken={setToken} />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/aceitar-convite" element={<AceitarConvitePage setToken={setToken} />} />

            {/* ============ ROTAS PROTEGIDAS ============ */}
            {token ? (
              <>
                {/* Layout com Sidebar + Header */}
                <Route
                  element={
                    <div className="flex h-screen bg-gray-50 dark:bg-slate-900">
                      <Sidebar onLogout={handleLogout} />
                      <div className="flex-1 flex flex-col overflow-hidden">
                        <Header />
                        <main className="flex-1 overflow-auto">
                          <Routes>
                            {/* Dashboard do Cliente */}
                            <Route path="/dashboard" element={<DashboardPage token={token} />} />

                            {/* ✅ ADMIN: Única página com abas internas */}
                            {/* Removidas rotas duplicadas: /admin/clientes, /admin/auditoria, /admin/desativados, /admin/servicos */}
                            <Route path="/admin/*" element={<AdminPage token={token} />} />

                            {/* Redirect padrão */}
                            <Route path="/" element={<Navigate to="/dashboard" replace />} />
                            <Route path="*" element={<Navigate to="/dashboard" replace />} />
                          </Routes>
                        </main>
                      </div>
                    </div>
                  }
                />
              </>
            ) : (
              <>
                {/* Sem token: redireciona pra login */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </>
            )}
          </Routes>

          {/* Cookie Consent Global */}
          <CookieConsent />
        </Router>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
