import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Game } from '@/types/chess';
import type { BlunderPuzzle, PuzzleResult } from '@/types/training';
import type { OpeningStats } from '@/types/dashboard';

type View = 'import' | 'analysis' | 'training' | 'dashboard';

interface AppState {
  currentView: View;
  currentGame: Game | null;
  games: Game[];
  trainingPuzzles: BlunderPuzzle[];
  trainingResults: PuzzleResult[];
  openingStats: OpeningStats[];
  isAnalyzing: boolean;
  analysisComplete: boolean;
}

interface AppActions {
  setView: (view: View) => void;
  setCurrentGame: (game: Game) => void;
  addGames: (games: Game[]) => void;
  setTrainingPuzzles: (puzzles: BlunderPuzzle[]) => void;
  addTrainingResult: (result: PuzzleResult) => void;
  setOpeningStats: (stats: OpeningStats[]) => void;
  setIsAnalyzing: (val: boolean) => void;
  setAnalysisComplete: (val: boolean) => void;
  resetTraining: () => void;
}

const AppStateCtx = createContext<AppState | null>(null);
const AppActionsCtx = createContext<AppActions | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentView, setCurrentView] = useState<View>('import');
  const [currentGame, setCurrentGame] = useState<Game | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [trainingPuzzles, setTrainingPuzzles] = useState<BlunderPuzzle[]>([]);
  const [trainingResults, setTrainingResults] = useState<PuzzleResult[]>([]);
  const [openingStats, setOpeningStats] = useState<OpeningStats[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const handleSetView = useCallback((view: View) => {
    setCurrentView(view);
  }, []);

  const handleSetCurrentGame = useCallback((game: Game) => {
    setCurrentGame(game);
    setCurrentView('analysis');
    setAnalysisComplete(false);
  }, []);

  const handleAddGames = useCallback((newGames: Game[]) => {
    setGames(prev => {
      const existing = new Set(prev.map(g => g.id));
      const unique = newGames.filter(g => !existing.has(g.id));
      return [...unique, ...prev];
    });
  }, []);

  const handleSetTrainingPuzzles = useCallback((puzzles: BlunderPuzzle[]) => {
    setTrainingPuzzles(puzzles);
    setTrainingResults([]);
  }, []);

  const handleAddTrainingResult = useCallback((result: PuzzleResult) => {
    setTrainingResults(prev => [...prev, result]);
  }, []);

  const handleResetTraining = useCallback(() => {
    setTrainingResults([]);
  }, []);

  const state: AppState = {
    currentView,
    currentGame,
    games,
    trainingPuzzles,
    trainingResults,
    openingStats,
    isAnalyzing,
    analysisComplete,
  };

  const actions: AppActions = {
    setView: handleSetView,
    setCurrentGame: handleSetCurrentGame,
    addGames: handleAddGames,
    setTrainingPuzzles: handleSetTrainingPuzzles,
    addTrainingResult: handleAddTrainingResult,
    setOpeningStats,
    setIsAnalyzing,
    setAnalysisComplete,
    resetTraining: handleResetTraining,
  };

  return (
    <AppStateCtx.Provider value={state}>
      <AppActionsCtx.Provider value={actions}>
        {children}
      </AppActionsCtx.Provider>
    </AppStateCtx.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateCtx);
  if (!ctx) throw new Error('useAppState must be used within AppProvider');
  return ctx;
}

export function useAppActions() {
  const ctx = useContext(AppActionsCtx);
  if (!ctx) throw new Error('useAppActions must be used within AppProvider');
  return ctx;
}
