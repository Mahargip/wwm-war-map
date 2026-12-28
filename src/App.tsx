import React, { useEffect, useState } from 'react';
import { BoardProvider, useBoard } from './context/BoardContext';
import { Header, type AppRoute } from './components/Header';
import { WarMapPage } from './pages/WarMapPage';
import { RosterSheetPage } from './pages/RosterSheetPage';
import { CloudSyncModal } from './components/CloudSyncModal';

function getInitialRoute(): AppRoute {
  return window.location.pathname.startsWith('/roster') ? 'roster' : 'map';
}

const AppInner: React.FC = () => {
  const { toast } = useBoard();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    const url = new URL(window.location.href);
    url.pathname = next === 'roster' ? '/roster' : '/';
    window.history.pushState({}, '', url.toString());
  };

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="app-shell">
      <Header route={route} onNavigate={navigate} onOpenCloudModal={() => setCloudModalOpen(true)} />
      {route === 'map' ? (
        <WarMapPage onOpenRosterSheet={() => navigate('roster')} />
      ) : (
        <RosterSheetPage onGoToMap={() => navigate('map')} />
      )}
      {cloudModalOpen && <CloudSyncModal onClose={() => setCloudModalOpen(false)} />}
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
