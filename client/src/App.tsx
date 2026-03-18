import { useWebSocket } from './hooks/useWebSocket';
import { useDataFetcher } from './hooks/useDataFetcher';
import { TopBar } from './components/common/TopBar';
import { LeftSidebar } from './components/panels/LeftSidebar';
import { RightSidebar } from './components/panels/RightSidebar';
import { StatusBar } from './components/common/StatusBar';
import { MapView } from './components/map/MapView';

export default function App() {
  useWebSocket();
  useDataFetcher();

  return (
    <div className="h-full w-full flex flex-col bg-osint-bg">
      <TopBar />
      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar />
        <main className="flex-1 relative">
          <MapView />
        </main>
        <RightSidebar />
      </div>
      <StatusBar />
    </div>
  );
}
