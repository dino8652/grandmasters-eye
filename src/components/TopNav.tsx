import { useAppState, useAppActions } from '@/context/AppStateContext';
import { BarChart3, BookOpen, Settings, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export function TopNav() {
  const { currentView, currentGame } = useAppState();
  const { setView } = useAppActions();

  return (
    <nav className="sticky top-0 z-50 bg-[#1E110A] border-b border-[#C9A84C]/20 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <button
          onClick={() => setView('import')}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/10 border border-[#C9A84C]/30 flex items-center justify-center group-hover:bg-[#C9A84C]/20 transition-colors">
            <Sparkles className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg font-semibold text-[#E8D5A3] tracking-tight font-serif">
              ChessVault
            </h1>
            <p className="text-[10px] text-[#C9A84C]/60 uppercase tracking-[0.2em]">
              Analytics
            </p>
          </div>
        </button>

        {/* Navigation */}
        <div className="flex items-center gap-1">
          {currentGame && (
            <>
              <NavButton
                active={currentView === 'analysis'}
                onClick={() => setView('analysis')}
                icon={<BarChart3 className="w-4 h-4" />}
                label="Analysis"
              />
              <NavButton
                active={currentView === 'training'}
                onClick={() => setView('training')}
                icon={<BookOpen className="w-4 h-4" />}
                label="Training"
              />
            </>
          )}
          <NavButton
            active={currentView === 'dashboard'}
            onClick={() => setView('dashboard')}
            icon={<Settings className="w-4 h-4" />}
            label="Dashboard"
          />
        </div>
      </div>
    </nav>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
        active
          ? 'text-[#E8D5A3] bg-[#C9A84C]/10'
          : 'text-[#E8D5A3]/60 hover:text-[#E8D5A3] hover:bg-[#C9A84C]/5'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
      {active && (
        <motion.div
          layoutId="activeTab"
          className="absolute inset-0 border-2 border-[#C9A84C]/30 rounded-lg"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
        />
      )}
    </button>
  );
}
