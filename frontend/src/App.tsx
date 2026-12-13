import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppShell } from './components/layout/AppShell';
import { AiTutorProvider } from './features/ai-tutor/AiTutorContext';
import { AuthProvider } from './features/auth/AuthContext';
import { AuthPage } from './features/auth/AuthPage';
import { ElectroGroundPage } from './features/electro-ground/ElectroGroundPage';
import { HomePage } from './features/home/HomePage';
import { Level0Page } from './features/level0/Level0Page';
import { AnalogOverviewPage } from './features/analog/AnalogOverviewPage';
import { CategoryOverviewPage } from './features/catalog/CategoryOverviewPage';
import { CircuitDetailPage } from './features/learning/CircuitDetailPage';
import { BuilderPage } from './features/builder/BuilderPage';
import { ExamHallProjectPage } from './features/mini-projects/exam-hall/ExamHallProjectPage';
import { AudioEqualizerPage } from './features/mini-projects/audio-equalizer/AudioEqualizerPage';
import { getCategoryById, getCircuitByRoute } from './data/catalog';

const THEME_KEY = 'circuitlab_glass_theme_v2';

function getInitialPath(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(getInitialPath);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) !== 'light';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getInitialPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((route: string) => {
    const normalized = route.replace(/\/+$/, '') || '/';
    if (normalized !== window.location.pathname) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(normalized);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const renderPage = () => {
    if (currentPath === '/') {
      return <HomePage onNavigate={navigate} />;
    }

    if (currentPath === '/electro-ground') {
      return <ElectroGroundPage onNavigate={navigate} />;
    }

    if (currentPath === '/login') {
      return <AuthPage initialMode="login" onNavigate={navigate} />;
    }

    if (currentPath === '/signup') {
      return <AuthPage initialMode="signup" onNavigate={navigate} />;
    }

    if (currentPath === '/level-0') {
      return <Level0Page onNavigate={navigate} />;
    }

    if (currentPath === '/analog') {
      const cat = getCategoryById('analog')!;
      return <AnalogOverviewPage category={cat} onNavigate={navigate} />;
    }

    if (currentPath === '/analog/build-your-own') {
      const cat = getCategoryById('analog')!;
      return <BuilderPage category={cat} onNavigate={navigate} />;
    }

    if (currentPath === '/digital') {
      const cat = getCategoryById('digital')!;
      return <CategoryOverviewPage category={cat} onNavigate={navigate} />;
    }

    if (currentPath === '/digital/build-your-own' || currentPath === '/digital/build-logic-diagram') {
      const cat = getCategoryById('digital')!;
      return <BuilderPage category={cat} initialDigitalMode="logic-diagram" onNavigate={navigate} />;
    }

    if (currentPath === '/digital/build-board-sim') {
      const cat = getCategoryById('digital')!;
      return <BuilderPage category={cat} initialDigitalMode="board-sim" onNavigate={navigate} />;
    }

    if (currentPath === '/mini-projects') {
      const cat = getCategoryById('mini-projects')!;
      return <CategoryOverviewPage category={cat} onNavigate={navigate} />;
    }

    if (currentPath === '/mini-projects/build-your-own') {
      const cat = getCategoryById('mini-projects')!;
      return <BuilderPage category={cat} onNavigate={navigate} />;
    }

    if (currentPath === '/mini-projects/exam-hall-management') {
      return <ExamHallProjectPage onNavigate={navigate} />;
    }

    if (currentPath === '/mini-projects/audio-equalizer') {
      return <AudioEqualizerPage onNavigate={navigate} />;
    }

    const circuit = getCircuitByRoute(currentPath);
    if (circuit) {
      return <CircuitDetailPage circuit={circuit} onNavigate={navigate} />;
    }

    // Fallback to Home if route is unknown
    return <HomePage onNavigate={navigate} />;
  };

  return (
    <AuthProvider>
      <AiTutorProvider>
        <AppShell
          currentPath={currentPath}
          onNavigate={navigate}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentPath}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </AppShell>
      </AiTutorProvider>
    </AuthProvider>
  );
}
