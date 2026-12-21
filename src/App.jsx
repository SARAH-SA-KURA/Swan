import './styles/study.css';
import { lazy, Suspense, useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './components/shared/Toast';
import ErrorBoundary from './components/shared/ErrorBoundary';
import AuthPage from './components/Auth/AuthPage';
import Navbar from './components/Layout/Navbar';
import InfoStrip from './components/shared/InfoStrip';
import CommandPalette from './components/shared/CommandPalette';
import Dashboard from './components/Dashboard/Dashboard';
import FloatingTimer from './components/shared/FloatingTimer';
import MusicPlayer from './components/Music/MusicPlayer';
import MiniTimerBridge from './components/mini/MiniTimerBridge';
import FocusSoundsBridge from './components/Music/FocusSoundsBridge';
import { useTelegramBot } from './hooks/useTelegramBot';

const Goals = lazy(() => import('./components/Goals'));
const Habits = lazy(() => import('./components/Habits/Habits'));
const Focus = lazy(() => import('./components/Focus/Focus'));
const Sleep = lazy(() => import('./components/Sleep/Sleep'));
const Prayers = lazy(() => import('./components/Prayers/Prayers'));
const Planner = lazy(() => import('./components/Planner/Planner'));
const Reports = lazy(() => import('./components/Reports/Reports'));
const Notes = lazy(() => import('./components/Notes/Notes'));

// Runs Telegram reminders and commands in the background (renders nothing)
function TelegramBot() {
  useTelegramBot();
  return null;
}

const PAGES = {
  dashboard: Dashboard,
  goals: Goals,
  planner: Planner,
  calendar: Planner,   // old page ids still open the Planner
  habits: Habits,
  focus: Focus,
  sleep: Sleep,
  prayers: Prayers,
  dailyflow: Planner,
  notes: Notes,
  reports: Reports,
};

function MainApp() {

  const { user, loading, needsName } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showCmd, setShowCmd] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowCmd(v => !v);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg)', color: 'var(--text3)', fontSize: 14,
      }}>
        Loading...
      </div>
    );
  }

  // First launch: sign in with Google/GitHub, then choose a name
  if (!user || needsName) return <AuthPage />;

  const PageComponent = PAGES[currentPage] || Dashboard;

  return (
    <AppProvider>
      <TelegramBot />
      <MiniTimerBridge onNavigate={setCurrentPage} />
      <FocusSoundsBridge />
      <div className="app-layout" data-page={currentPage}>
        <div className="swan-backdrop" aria-hidden="true" />
        <Navbar currentPage={currentPage} onNavigate={setCurrentPage} musicOpen={musicOpen} onToggleMusic={() => setMusicOpen(v => !v)} />
        {/* The Dashboard already shows a verse in its Daily Dhikr card */}
        {currentPage !== 'dashboard' && <InfoStrip />}
        <div className="content">
          <Suspense fallback={<div role="status">Loading…</div>}>
              <PageComponent onNavigate={setCurrentPage} />
            </Suspense>
        </div>
      </div>

      <FloatingTimer onNavigate={setCurrentPage} />
      <MusicPlayer open={musicOpen} onClose={() => setMusicOpen(false)} />

      {showCmd && (
        <CommandPalette
          onNavigate={setCurrentPage}
          onToggleTheme={() => {}}
          onClose={() => setShowCmd(false)}
        />
      )}
    </AppProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <ErrorBoundary>
            <MainApp />
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
