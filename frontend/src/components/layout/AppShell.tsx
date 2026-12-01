import { useApp } from '../../store/AppContext';
import { RadarPage } from '../../pages/RadarPage';
import { IncidentsPage } from '../../pages/IncidentsPage';
import { CyberPage } from '../../pages/CyberPage';
import { VideoIntelligencePage } from '../../pages/VideoIntelligencePage';
import { AnalyticsPage } from '../../pages/AnalyticsPage';
import { SourcesPage } from '../../pages/SourcesPage';
import { SettingsPage } from '../../pages/SettingsPage';
import { ReportsPage } from '../../pages/ReportsPage';
import { VoicePage } from '../../pages/VoicePage';
import { BrainstormPage } from '../../pages/BrainstormPage';
import { ChatPage } from '../../pages/ChatPage';
import { Header } from './Header';
import { NavigationRail } from './NavigationRail';
import { BottomTelemetry } from './BottomTelemetry';
import { AnimatePresence, motion } from 'framer-motion';

export function AppShell() {
  const { currentPage, reducedMotion } = useApp();

  const renderPage = () => {
    switch (currentPage) {
      case 'radar': return <RadarPage />;
      case 'incidents': return <IncidentsPage />;
      case 'cyber': return <CyberPage />;
      case 'video': return <VideoIntelligencePage />;
      case 'analytics': return <AnalyticsPage />;
      case 'reports': return <ReportsPage />;
      case 'voice': return <VoicePage />;
      case 'chat': return <ChatPage />;
      case 'brainstorm': return <BrainstormPage />;
      case 'sources': return <SourcesPage />;
      case 'settings': return <SettingsPage />;
      default: return <RadarPage />;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-spider-bg overflow-hidden">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <NavigationRail />
        <div className="flex-1 flex overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex overflow-hidden"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <BottomTelemetry />
    </div>
  );
}
