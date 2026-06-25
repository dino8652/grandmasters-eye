import { AppProvider, useAppState } from '@/context/AppStateContext';
import ImportView from '@/sections/ImportView';
import AnalysisView from '@/sections/AnalysisView';
import TrainingView from '@/sections/TrainingView';
import DashboardView from '@/sections/DashboardView';
import { TopNav } from '@/components/TopNav';
import { AnimatePresence, motion } from 'framer-motion';

function AppContent() {
  const { currentView } = useAppState();

  const pageVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#1A1A1A] font-sans">
      <TopNav />
      <AnimatePresence mode="wait">
        <motion.main
          key={currentView}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
          className="min-h-[calc(100vh-64px)]"
        >
          {currentView === 'import' && <ImportView />}
          {currentView === 'analysis' && <AnalysisView />}
          {currentView === 'training' && <TrainingView />}
          {currentView === 'dashboard' && <DashboardView />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
