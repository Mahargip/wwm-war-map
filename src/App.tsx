import React, { useEffect, useState } from 'react';
import { BoardProvider, useBoard } from './context/BoardContext';
import { Header, type AppRoute } from './components/Header';
import { WarMapPage } from './pages/WarMapPage';
import { RosterSheetPage } from './pages/RosterSheetPage';
import { GuidePage } from './pages/GuidePage';

function getInitialRoute(): AppRoute {
  if (window.location.pathname.startsWith('/roster')) return 'roster';
  if (window.location.pathname.startsWith('/guide')) return 'guide';
  return 'map';
}

const AppInner: React.FC = () => {
  const { toast } = useBoard();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const url = new URL(window.location.href);
    url.pathname = next === 'roster' ? '/roster' : next === 'guide' ? '/guide' : '/';
    window.history.pushState({}, '', url.toString());
  };

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="app-shell">
      <Header route={route} onNavigate={navigate} />
      {route === 'map' && <WarMapPage onOpenRosterSheet={() => navigate('roster')} />}
      {route === 'roster' && <RosterSheetPage onGoToMap={() => navigate('map')} />}
      {route === 'guide' && <GuidePage />}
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
