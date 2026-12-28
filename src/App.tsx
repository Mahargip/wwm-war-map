import React, { useEffect, useState } from 'react';
import { BoardProvider, useBoard } from './context/BoardContext';
import { Header, type AppRoute } from './components/Header';
import { WarMapPage } from './pages/WarMapPage';
import { RosterSheetPage } from './pages/RosterSheetPage';
import { GuidePage } from './pages/GuidePage';
import { NamePromptModal } from './components/NamePromptModal';
import { ActivityModal } from './components/ActivityModal';

function getInitialRoute(): AppRoute {
  if (window.location.pathname.startsWith('/map')) return 'map';
  if (window.location.pathname.startsWith('/roster')) return 'roster';
  return 'guide';
}

const AppInner: React.FC = () => {
  const { toast, userName } = useBoard();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [activityOpen, setActivityOpen] = useState(false);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const url = new URL(window.location.href);
    url.pathname = next === 'map' ? '/map' : next === 'roster' ? '/roster' : '/';
    window.history.pushState({}, '', url.toString());
  };

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="app-shell">
      <Header
        route={route}
        onNavigate={navigate}
        onOpenActivity={() => setActivityOpen(true)}
      />
      {route === 'guide' && <GuidePage />}
      {route === 'map' && <WarMapPage onOpenRosterSheet={() => navigate('roster')} />}
      {route === 'roster' && <RosterSheetPage onGoToMap={() => navigate('map')} />}
      {!userName && <NamePromptModal />}
      {activityOpen && <ActivityModal onClose={() => setActivityOpen(false)} />}
      {toast && <div className="global-toast">{toast}</div>}
    </div>
  );
};

export const App: React.FC = () => (
  <BoardProvider>
    <AppInner />
  </BoardProvider>
);

export default App;
