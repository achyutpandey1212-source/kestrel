import React, { useState, useEffect, Suspense, lazy } from 'react';
import { LandingView } from './components/LandingView';
import {
  getInitialTheme,
  applyThemeClass,
  toggleThemeWithWipe,
} from './lib/theme';
import { subscribeToAuth, logoutFirebase } from './lib/firebase';
import { setApiUserId } from './api/client';

const MissionControl = lazy(() =>
  import('./components/MissionControl').then((m) => ({ default: m.MissionControl }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const deepIncidentId = params.get('incident');

  const [view, setView] = useState(deepIncidentId ? 'console' : 'landing');

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  useEffect(() => {
    const unsub = subscribeToAuth((firebaseUser) => {
      setUser(firebaseUser);
      setApiUserId(firebaseUser?.uid || null);
    });
    return unsub;
  }, []);

  const handleToggleTheme = (e) => {
    toggleThemeWithWipe(theme, setTheme, e);
  };

  const handleLogout = async () => {
    await logoutFirebase();
    setUser(null);
    setApiUserId(null);
    setView('landing');
  };

  const handleEnterConsole = () => {
    if (user) {
      setView('console');
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingView
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onEnterConsole={handleEnterConsole}
          onOpenAuth={() => setAuthModalOpen(true)}
          user={user}
        />
      ) : (
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-page font-mono text-[12.5px] text-ink-faint">
              Loading Mission Control...
            </div>
          }
        >
          <MissionControl
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onBackToLanding={() => setView('landing')}
            user={user}
            onLogout={handleLogout}
            initialIncidentId={deepIncidentId}
          />
        </Suspense>
      )}

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onAuthenticated={(u) => {
              setUser(u);
              setApiUserId(u?.uid || null);
              setView('console');
            }}
          />
        </Suspense>
      )}
    </>
  );
}
