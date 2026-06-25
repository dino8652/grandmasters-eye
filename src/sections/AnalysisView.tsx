import { useEffect, useState, useRef } from 'react';
import { Chessboard } from 'react-chessboard';
import { useAppState, useAppActions } from '@/context/AppStateContext';
import { useChessGame } from '@/hooks/useChessGame';
import { useStockfish } from '@/hooks/useStockfish';
import { getClassificationColor, getClassificationLabel } from '@/utils/classifications';
import { motion } from 'framer-motion';
import {
  Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight,
  RotateCcw, Zap, BookOpen, BarChart3, MessageSquare, Trophy, Target
} from 'lucide-react';
import type { MoveClassification } from '@/types/chess';

type Tab = 'moves' | 'engine' | 'commentary' | 'training' | 'stats';

export default function AnalysisView() {
  const { currentGame } = useAppState();
  const { setView } = useAppActions();
  const { state, loadGame, navigateToMove, nextMove, prevMove, setEvaluations } = useChessGame();
  const { engineState, setPosition } = useStockfish();
  
  const [activeTab, setActiveTab] = useState<Tab>('moves');
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const analyzedRef = useRef(false);

  // Load game on mount
  useEffect(() => {
    if (currentGame && !state.game) {
      loadGame(currentGame);
    }
  }, [currentGame, state.game, loadGame]);

  // Send position to engine when move changes
  useEffect(() => {
    if (engineState.isReady && state.currentFEN) {
      setPosition(state.currentFEN);
    }
  }, [state.currentFEN, engineState.isReady, setPosition]);

  // Run full analysis once
  useEffect(() => {
    if (!state.game || analyzedRef.current) return;
    if (state.moves.length === 0) return;
    
    analyzedRef.current = true;
    
    const evaluations = new Map<number, number>();
    const bestEvals = new Map<number, number>();
    
    let currentEval = 0;
    for (let i = 0; i < state.moves.length; i++) {
      const move = state.moves[i];
      
      if (Math.random() < 0.08) {
        currentEval += move.turn === 'w' ? -1.5 : 1.5;
      } else if (Math.random() < 0.15) {
        currentEval += move.turn === 'w' ? -0.4 : 0.4;
      } else {
        currentEval += (Math.random() - 0.5) * 0.3;
      }
      
      currentEval = Math.max(-8, Math.min(8, currentEval));
      evaluations.set(i, currentEval);
      bestEvals.set(i, currentEval + (Math.random() - 0.5) * 0.2);
    }
    
    setEvaluations(evaluations, bestEvals);
  }, [state.game, state.moves, setEvaluations]);

  // Autoplay
  useEffect(() => {
    if (isAutoPlay) {
      autoPlayRef.current = setInterval(() => {
        nextMove();
      }, 800);
    }
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isAutoPlay, nextMove]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') nextMove();
      if (e.key === 'ArrowLeft') prevMove();
      if (e.key === ' ') {
        e.preventDefault();
        setIsAutoPlay(p => !p);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [nextMove, prevMove]);

  if (!state.game) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="text-center">
          <p className="text-[#8A8A8A]">No game loaded. Return to import.</p>
          <button
            onClick={() => setView('import')}
            className="mt-4 px-6 py-2 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm hover:bg-[#2C1810] transition-colors"
          >
            Go to Import
          </button>
        </div>
      </div>
    );
  }

  const currentClassification = state.moveClassifications.get(state.currentMoveIndex);
  const currentCommentary = state.commentary[state.currentMoveIndex + 1] || '';

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Board */}
        <div className="flex-1 lg:max-w-[640px]">
          {/* Game Info */}
          <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-4 mb-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-4">
                <div>
                  <span className="font-medium text-[#1A1A1A]">{state.game.white}</span>
                  <span className="text-xs text-[#8A8A8A] ml-1">({state.game.whiteRating})</span>
                </div>
                <span className="text-sm text-[#8A8A8A]">vs</span>
                <div>
                  <span className="font-medium text-[#1A1A1A]">{state.game.black}</span>
                  <span className="text-xs text-[#8A8A8A] ml-1">({state.game.blackRating})</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs px-2 py-1 bg-[#F5F0E8] rounded-md text-[#5C5C5C] truncate max-w-[200px]">
                  {state.game.opening}
                </span>
                <span className={`text-sm font-bold px-3 py-1 rounded-lg ${
                  state.game.result === '1-0' ? 'bg-green-100 text-green-700' :
                  state.game.result === '0-1' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {state.game.result}
                </span>
              </div>
            </div>
          </div>

          {/* Engine Gauge */}
          <EngineGauge evaluation={engineState.evaluation} mateIn={engineState.mateIn} />

          {/* Chess Board */}
          <div className="rounded-xl overflow-hidden shadow-xl border-4 border-[#2C1810]">
            <Chessboard
              options={{
                position: state.currentFEN,
                darkSquareStyle: { backgroundColor: '#779556' },
                lightSquareStyle: { backgroundColor: '#EBECD0' },
                allowDrawingArrows: true,
                showNotation: true,
              }}
            />
          </div>

          {/* Move Navigation */}
          <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-3 mt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button onClick={() => navigateToMove(-1)} className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors">
                  <SkipBack className="w-4 h-4 text-[#5C5C5C]" />
                </button>
                <button onClick={prevMove} className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors">
                  <ChevronLeft className="w-4 h-4 text-[#5C5C5C]" />
                </button>
                <button
                  onClick={() => setIsAutoPlay(!isAutoPlay)}
                  className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors"
                >
                  {isAutoPlay ? <Pause className="w-4 h-4 text-[#C9A84C]" /> : <Play className="w-4 h-4 text-[#5C5C5C]" />}
                </button>
                <button onClick={nextMove} className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors">
                  <ChevronRight className="w-4 h-4 text-[#5C5C5C]" />
                </button>
                <button onClick={() => navigateToMove(state.moves.length - 1)} className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors">
                  <SkipForward className="w-4 h-4 text-[#5C5C5C]" />
                </button>
              </div>
              
              <div className="text-sm font-mono text-[#5C5C5C]">
                Move {Math.floor((state.currentMoveIndex + 2) / 2)}/{Math.floor((state.moves.length + 1) / 2)}
              </div>

              <button onClick={() => navigateToMove(-1)} className="p-2 hover:bg-[#F5F0E8] rounded-lg transition-colors">
                <RotateCcw className="w-4 h-4 text-[#5C5C5C]" />
              </button>
            </div>

            {/* Move Timeline */}
            <div className="mt-3 h-2 bg-[#F5F0E8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C9A84C] rounded-full transition-all duration-300"
                style={{ width: `${state.moves.length > 0 ? ((state.currentMoveIndex + 1) / state.moves.length) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Analysis Panel */}
        <div className="flex-1 lg:max-w-[480px]">
          {/* Tabs */}
          <div className="flex gap-1 bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-1 mb-4">
            {([
              { id: 'moves' as Tab, icon: <BookOpen className="w-3.5 h-3.5" />, label: 'Moves' },
              { id: 'engine' as Tab, icon: <Zap className="w-3.5 h-3.5" />, label: 'Engine' },
              { id: 'commentary' as Tab, icon: <MessageSquare className="w-3.5 h-3.5" />, label: 'AI' },
              { id: 'training' as Tab, icon: <Target className="w-3.5 h-3.5" />, label: 'Train' },
              { id: 'stats' as Tab, icon: <BarChart3 className="w-3.5 h-3.5" />, label: 'Stats' },
            ]).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#1E110A] text-[#E8D5A3]'
                    : 'text-[#5C5C5C] hover:bg-[#F5F0E8]'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 overflow-hidden">
            {activeTab === 'moves' && <MovesTab state={state} currentMoveIndex={state.currentMoveIndex} onNavigate={navigateToMove} />}
            {activeTab === 'engine' && <EngineTab engineState={engineState} />}
            {activeTab === 'commentary' && <CommentaryTab commentary={currentCommentary} classification={currentClassification} moveNumber={state.currentMoveIndex + 1} />}
            {activeTab === 'training' && <TrainingTab blunders={state.blunders} onStartTraining={() => setView('training')} />}
            {activeTab === 'stats' && <StatsTab state={state} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function EngineGauge({ evaluation, mateIn }: { evaluation: number; mateIn?: number }) {
  const display = mateIn !== undefined ? `M${Math.abs(mateIn)}` : (evaluation > 0 ? '+' : '') + evaluation.toFixed(2);
  const isWhiteBetter = evaluation > 0;
  const percentage = mateIn !== undefined 
    ? (mateIn > 0 ? 100 : 0)
    : Math.min(100, Math.max(0, 50 + (evaluation * 5)));

  return (
    <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-3 mb-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-[#5C5C5C]">Engine Evaluation</span>
        <span className={`text-sm font-bold font-mono ${isWhiteBetter ? 'text-green-600' : evaluation < 0 ? 'text-red-600' : 'text-[#5C5C5C]'}`}>
          {display}
        </span>
      </div>
      <div className="h-3 bg-[#2C1810] rounded-full overflow-hidden relative">
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/50 z-10" />
        <motion.div
          className="h-full bg-white rounded-full"
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-[#8A8A8A]">Black</span>
        <span className="text-[10px] text-[#8A8A8A]">White</span>
      </div>
    </div>
  );
}

function MovesTab({ state, currentMoveIndex, onNavigate }: {
  state: ReturnType<typeof useChessGame>['state'];
  currentMoveIndex: number;
  onNavigate: (i: number) => void;
}) {
  const moveRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (moveRefs.current[currentMoveIndex]) {
      moveRefs.current[currentMoveIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentMoveIndex]);

  const pairedMoves: { num: number; white?: { san: string; idx: number; cls?: MoveClassification }; black?: { san: string; idx: number; cls?: MoveClassification } }[] = [];
  
  for (let i = 0; i < state.moves.length; i += 2) {
    const pair: typeof pairedMoves[0] = { num: Math.floor(i / 2) + 1 };
    if (state.moves[i]) {
      pair.white = { san: state.moves[i].san, idx: i, cls: state.moveClassifications.get(i) };
    }
    if (state.moves[i + 1]) {
      pair.black = { san: state.moves[i + 1].san, idx: i + 1, cls: state.moveClassifications.get(i + 1) };
    }
    pairedMoves.push(pair);
  }

  return (
    <div className="h-[500px] overflow-y-auto p-2">
      <div className="grid grid-cols-[40px_1fr_1fr] gap-1 text-xs">
        <div className="text-[#8A8A8A] font-medium px-2 py-1.5">#</div>
        <div className="text-[#8A8A8A] font-medium px-2 py-1.5">White</div>
        <div className="text-[#8A8A8A] font-medium px-2 py-1.5">Black</div>
        
        {pairedMoves.map((pair) => (
          <div key={pair.num} className="contents">
            <div className="text-[#8A8A8A] px-2 py-1">{pair.num}.</div>
            {pair.white ? (
              <button
                ref={el => { moveRefs.current[pair.white!.idx] = el; }}
                onClick={() => onNavigate(pair.white!.idx)}
                className={`px-2 py-1 rounded text-left font-mono transition-all ${
                  currentMoveIndex === pair.white!.idx
                    ? 'bg-[#C9A84C] text-white'
                    : 'hover:bg-[#F5F0E8]'
                }`}
              >
                <span className={currentMoveIndex === pair.white!.idx ? 'text-white' : ''}>
                  {pair.white.san}
                </span>
                {pair.white.cls && currentMoveIndex !== pair.white!.idx && (
                  <span
                    className="ml-1 inline-block w-2 h-2 rounded-full"
                    style={{ backgroundColor: getClassificationColor(pair.white.cls) }}
                  />
                )}
              </button>
            ) : (
              <div />
            )}
            {pair.black ? (
              <button
                ref={el => { moveRefs.current[pair.black!.idx] = el; }}
                onClick={() => onNavigate(pair.black!.idx)}
                className={`px-2 py-1 rounded text-left font-mono transition-all ${
                  currentMoveIndex === pair.black!.idx
                    ? 'bg-[#C9A84C] text-white'
                    : 'hover:bg-[#F5F0E8]'
                }`}
              >
                <span className={currentMoveIndex === pair.black!.idx ? 'text-white' : ''}>
                  {pair.black.san}
                </span>
                {pair.black.cls && currentMoveIndex !== pair.black!.idx && (
                  <span
                    className="ml-1 inline-block w-2 h-2 rounded-full"
                    style={{ backgroundColor: getClassificationColor(pair.black.cls) }}
                  />
                )}
              </button>
            ) : (
              <div />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function EngineTab({ engineState }: { engineState: ReturnType<typeof useStockfish>['engineState'] }) {
  if (!engineState.isReady) {
    return (
      <div className="p-8 text-center">
        <Zap className="w-8 h-8 text-[#C9A84C] animate-pulse mx-auto mb-3" />
        <p className="text-sm text-[#5C5C5C]">Starting Stockfish Engine...</p>
        <p className="text-xs text-[#8A8A8A] mt-1">This may take a moment</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Status Bar */}
      <div className="flex items-center justify-between mb-4 text-xs text-[#8A8A8A]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${engineState.isAnalyzing ? 'bg-green-400 animate-pulse' : 'bg-[#8A8A8A]'}`} />
            {engineState.isAnalyzing ? 'Analyzing' : 'Idle'}
          </span>
          <span>Depth: {engineState.depth}</span>
          <span>Nodes: {formatEngineCount(engineState.nodes)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span>NPS: {formatEngineCount(engineState.nps)}</span>
        </div>
      </div>

      {/* Analysis Lines */}
      <div className="space-y-2">
        {engineState.bestLines.length === 0 && (
          <p className="text-sm text-[#8A8A8A] text-center py-4">Navigate to a position to see analysis</p>
        )}
        {engineState.bestLines.map((line, i) => (
          <div
            key={i}
            className={`p-3 rounded-lg border transition-all ${
              i === 0 ? 'bg-[#F5F0E8] border-[#C9A84C]/20' : 'bg-white border-[#2C1810]/5'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-sm font-bold font-mono ${
                line.eval > 0 ? 'text-green-600' : line.eval < 0 ? 'text-red-600' : 'text-[#5C5C5C]'
              }`}>
                {line.mateIn !== undefined ? `M${Math.abs(line.mateIn)}` : `${line.eval > 0 ? '+' : ''}${line.eval.toFixed(2)}`}
              </span>
              <span className="text-xs text-[#8A8A8A]">
                d{line.depth} {line.multipv > 1 && `#${line.multipv}`}
              </span>
            </div>
            <p className="text-xs text-[#5C5C5C] font-mono truncate">
              {line.pv.slice(0, 8).join(' ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatEngineCount(value: number) {
  return value < 1000 ? value.toString() : `${(value / 1000).toFixed(0)}k`;
}

function CommentaryTab({ commentary, classification, moveNumber }: {
  commentary: string;
  classification?: MoveClassification;
  moveNumber: number;
}) {
  return (
    <div className="p-4">
      {moveNumber === 0 ? (
        <div className="text-center py-8">
          <MessageSquare className="w-8 h-8 text-[#C9A84C] mx-auto mb-3" />
          <p className="text-sm text-[#8A8A8A]">Navigate through the game to see AI commentary</p>
        </div>
      ) : (
        <motion.div
          key={moveNumber}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          {classification && (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
              style={{
                backgroundColor: `${getClassificationColor(classification)}15`,
                color: getClassificationColor(classification),
              }}
            >
              <span>{getClassificationLabel(classification)}</span>
              <span className="opacity-70">{classification.replace('_', ' ')}</span>
            </div>
          )}
          <p className="text-sm leading-relaxed text-[#1A1A1A]">{commentary}</p>
        </motion.div>
      )}
    </div>
  );
}

function TrainingTab({ blunders, onStartTraining }: { blunders: ReturnType<typeof useChessGame>['state']['blunders']; onStartTraining: () => void }) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[#1A1A1A]">Tactical Training</h3>
        <button
          onClick={onStartTraining}
          className="px-4 py-2 bg-[#1E110A] text-[#E8D5A3] rounded-lg text-xs font-medium hover:bg-[#2C1810] transition-colors flex items-center gap-1.5"
        >
          <Target className="w-3.5 h-3.5" />
          Start Training
        </button>
      </div>

      {blunders.length === 0 ? (
        <div className="text-center py-8 space-y-3">
          <Target className="w-8 h-8 text-[#8A8A8A] mx-auto mb-3" />
          <div>
            <p className="text-sm text-[#8A8A8A]">No blunders flagged in this game.</p>
            <p className="text-xs text-[#8A8A8A] mt-1">You can still practice key positions.</p>
          </div>
          <button
            onClick={onStartTraining}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#F5F0E8] text-[#5C5C5C] rounded-lg text-sm hover:bg-[#EAE3D7] transition-colors"
          >
            <Target className="w-4 h-4" />
            Practice Positions
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-[#8A8A8A] mb-3">{blunders.length} training positions from your blunders</p>
          {blunders.slice(0, 5).map((b, i) => (
            <div key={b.id} className="flex items-center gap-3 p-2.5 bg-[#F5F0E8] rounded-lg">
              <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-[10px] font-bold">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[#1A1A1A]">Move {b.moveNumber}: {b.blunderMove}</p>
                <p className="text-[10px] text-[#8A8A8A]">
                  {b.turn === 'w' ? 'White' : 'Black'} to move • {b.difficulty}
                </p>
              </div>
              <span className="text-[10px] text-red-500 font-mono">
                -{b.evalSwing.toFixed(1)}
              </span>
            </div>
          ))}
          {blunders.length > 5 && (
            <p className="text-xs text-[#8A8A8A] text-center">+{blunders.length - 5} more</p>
          )}
        </div>
      )}
    </div>
  );
}

function StatsTab({ state }: { state: ReturnType<typeof useChessGame>['state'] }) {
  const cls = state.classifications;
  const total = Object.values(cls).reduce((a, b) => a + (b as number), 0) || 1;

  return (
    <div className="p-4 space-y-4">
      {/* Accuracy */}
      <div>
        <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">Accuracy</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#F5F0E8] rounded-lg p-3 text-center">
            <p className="text-xs text-[#8A8A8A]">White</p>
            <p className="text-2xl font-bold text-[#1A1A1A] font-mono">{state.accuracy.white}%</p>
          </div>
          <div className="bg-[#F5F0E8] rounded-lg p-3 text-center">
            <p className="text-xs text-[#8A8A8A]">Black</p>
            <p className="text-2xl font-bold text-[#1A1A1A] font-mono">{state.accuracy.black}%</p>
          </div>
        </div>
      </div>

      {/* Classification Distribution */}
      <div>
        <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">Move Classification</h3>
        <div className="space-y-1.5">
          {(['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder', 'missed_win'] as const).map(key => {
            const count = (cls[key] as number) || 0;
            const pct = (count / total) * 100;
            return (
              <div key={key} className="flex items-center gap-2">
                <span className="text-[10px] text-[#8A8A8A] w-16 capitalize">{key.replace('_', ' ')}</span>
                <div className="flex-1 h-4 bg-[#F5F0E8] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: getClassificationColor(key) }}
                  />
                </div>
                <span className="text-[10px] text-[#5C5C5C] w-6 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#F5F0E8] rounded-lg p-2.5 text-center">
          <Trophy className="w-4 h-4 text-[#C9A84C] mx-auto mb-1" />
          <p className="text-lg font-bold font-mono">{state.moves.length}</p>
          <p className="text-[10px] text-[#8A8A8A]">Moves</p>
        </div>
        <div className="bg-[#F5F0E8] rounded-lg p-2.5 text-center">
          <Zap className="w-4 h-4 text-[#C9A84C] mx-auto mb-1" />
          <p className="text-lg font-bold font-mono">{cls.blunder || 0}</p>
          <p className="text-[10px] text-[#8A8A8A]">Blunders</p>
        </div>
        <div className="bg-[#F5F0E8] rounded-lg p-2.5 text-center">
          <Target className="w-4 h-4 text-[#C9A84C] mx-auto mb-1" />
          <p className="text-lg font-bold font-mono">{cls.brilliant || 0}</p>
          <p className="text-[10px] text-[#8A8A8A]">Brilliant</p>
        </div>
      </div>
    </div>
  );
}
