import { useState, useEffect } from 'react';
import { useAppState, useAppActions } from '@/context/AppStateContext';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Lightbulb, SkipForward, CheckCircle, XCircle, RotateCcw, Trophy, Target, TrendingUp } from 'lucide-react';
import type { BlunderPuzzle, PuzzleResult } from '@/types/training';

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

type CandidateMove = {
  san: string;
  uci: string;
  score: number;
};

export default function TrainingView() {
  const { currentGame, trainingPuzzles } = useAppState();
  const { setView } = useAppActions();
  const [puzzles, setPuzzles] = useState<BlunderPuzzle[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<PuzzleResult[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [fen, setFen] = useState('');
  const [startTime, setStartTime] = useState(Date.now());

  // Extract puzzles from current game if none provided
  useEffect(() => {
    if (trainingPuzzles.length > 0) {
      const resolvedPuzzles = trainingPuzzles.map(resolvePuzzleMove);
      setPuzzles(resolvedPuzzles);
      setFen(resolvedPuzzles[0]?.fen || '');
    } else if (currentGame) {
      const chess = new Chess();
      try {
        chess.loadPgn(currentGame.pgn);
        const history = chess.history({ verbose: true });
        const tempPuzzles: BlunderPuzzle[] = [];
        
        for (let i = 5; i < history.length; i += 8) {
          const tempChess = new Chess();
          for (let j = 0; j < i; j++) {
            try { tempChess.move(history[j].san); } catch { break; }
          }
          
          tempPuzzles.push({
            id: `puzzle-${i}`,
            fen: tempChess.fen(),
            blunderMove: history[i]?.san || '',
            correctMove: '',
            correctMoveUCI: '',
            evalBefore: 0,
            evalAfter: 0,
            evalSwing: 1,
            difficulty: 'medium',
            explanation: `Find the best move in this position.`,
            followUpMoves: [],
            turn: tempChess.turn(),
            moveNumber: Math.floor(i / 2) + 1,
          });
        }
        
        const resolvedPuzzles = tempPuzzles.slice(0, 10).map(resolvePuzzleMove);
        setPuzzles(resolvedPuzzles);
        setFen(resolvedPuzzles[0]?.fen || '');
      } catch {
        setPuzzles([]);
      }
    }
  }, [currentGame, trainingPuzzles]);

  const currentPuzzle = puzzles[currentIndex];
  const isComplete = currentIndex >= puzzles.length;

  const handlePieceDrop = ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) => {
    if (!currentPuzzle || isCorrect !== null || !targetSquare) return false;

    const chess = new Chess(currentPuzzle.fen);
    try {
      const move = chess.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
      if (move) {
        const expectedMove = currentPuzzle.correctMoveUCI || getBestTrainingMove(currentPuzzle.fen)?.uci || '';
        if (moveToUci(move) !== expectedMove) {
          setIsCorrect(false);
          const result: PuzzleResult = {
            puzzleId: currentPuzzle.id,
            solved: false,
            attempts: 1,
            timeSpent: (Date.now() - startTime) / 1000,
            usedHint: showHint,
          };
          setResults(prev => [...prev, result]);
          return false;
        }

        setIsCorrect(true);
        setFen(chess.fen());
        
        const result: PuzzleResult = {
          puzzleId: currentPuzzle.id,
          solved: true,
          attempts: 1,
          timeSpent: (Date.now() - startTime) / 1000,
          usedHint: showHint,
        };
        setResults(prev => [...prev, result]);
        return true;
      }
    } catch {
      setIsCorrect(false);
      const result: PuzzleResult = {
        puzzleId: currentPuzzle.id,
        solved: false,
        attempts: 1,
        timeSpent: (Date.now() - startTime) / 1000,
        usedHint: showHint,
      };
      setResults(prev => [...prev, result]);
    }

    return false;
  };

  const nextPuzzle = () => {
    if (currentIndex < puzzles.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setFen(puzzles[nextIdx].fen);
      setShowHint(false);
      setIsCorrect(null);
      setStartTime(Date.now());
    } else {
      setCurrentIndex(puzzles.length);
    }
  };

  const skipPuzzle = () => {
    if (!currentPuzzle) return;
    const result: PuzzleResult = {
      puzzleId: currentPuzzle.id,
      solved: false,
      attempts: 0,
      timeSpent: (Date.now() - startTime) / 1000,
      usedHint: false,
    };
    setResults(prev => [...prev, result]);
    nextPuzzle();
  };

  const solvedCount = results.filter(r => r.solved).length;
  const accuracy = results.length > 0 ? Math.round((solvedCount / results.length) * 100) : 0;

  if (puzzles.length === 0) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="text-center">
          <Target className="w-12 h-12 text-[#C9A84C] mx-auto mb-4" />
          <p className="text-lg font-medium text-[#1A1A1A] mb-2">No Training Puzzles</p>
          <p className="text-sm text-[#8A8A8A] mb-4">Analyze a game first to generate puzzles from your blunders.</p>
          <button
            onClick={() => setView('analysis')}
            className="px-6 py-2 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm hover:bg-[#2C1810] transition-colors"
          >
            Go to Analysis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setView('analysis')}
          className="flex items-center gap-2 text-sm text-[#5C5C5C] hover:text-[#1A1A1A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Analysis
        </button>
        
        {!isComplete && (
          <div className="flex items-center gap-4">
            <div className="text-sm text-[#5C5C5C]">
              <span className="font-bold text-[#C9A84C]">{currentIndex + 1}</span>
              <span className="text-[#8A8A8A]"> / {puzzles.length}</span>
            </div>
            <div className="w-32 h-2 bg-[#F5F0E8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C9A84C] rounded-full transition-all"
                style={{ width: `${((currentIndex + 1) / puzzles.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!isComplete ? (
          <motion.div
            key={currentPuzzle.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="flex flex-col md:flex-row gap-6"
          >
            {/* Board */}
            <div className="flex-1 max-w-[520px] mx-auto md:mx-0">
              <div className="rounded-xl overflow-hidden shadow-xl border-4 border-[#2C1810]">
                <Chessboard
                  options={{
                    position: fen,
                    onPieceDrop: handlePieceDrop,
                    darkSquareStyle: { backgroundColor: '#779556' },
                    lightSquareStyle: { backgroundColor: '#EBECD0' },
                    showNotation: true,
                  }}
                />
              </div>
            </div>

            {/* Info Panel */}
            <div className="flex-1 max-w-[360px]">
              <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-5">
                <h3 className="text-lg font-semibold text-[#1A1A1A] mb-2">
                  Find the Best Move
                </h3>
                <p className="text-sm text-[#5C5C5C] mb-4">
                  {currentPuzzle.explanation}
                </p>
                <p className="text-xs text-[#8A8A8A] mb-4">
                  {currentPuzzle.turn === 'w' ? 'White' : 'Black'} to move • Move {currentPuzzle.moveNumber}
                </p>

                {/* Difficulty Badge */}
                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-4 ${
                  currentPuzzle.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                  currentPuzzle.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  <Target className="w-3 h-3" />
                  {currentPuzzle.difficulty.charAt(0).toUpperCase() + currentPuzzle.difficulty.slice(1)}
                </div>

                {/* Feedback */}
                <AnimatePresence>
                  {isCorrect === true && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg mb-4"
                    >
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-medium text-green-700">Correct! Well done.</span>
                    </motion.div>
                  )}
                  {isCorrect === false && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-4"
                    >
                      <XCircle className="w-5 h-5 text-red-600" />
                      <span className="text-sm font-medium text-red-700">Not quite. Try again!</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Hint */}
                {showHint && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-4"
                  >
                    <Lightbulb className="w-4 h-4 text-yellow-600" />
                    <span className="text-xs text-yellow-700">Look for a forcing move or tactical pattern.</span>
                  </motion.div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {!isCorrect && (
                    <button
                      onClick={() => setShowHint(true)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#F5F0E8] text-[#5C5C5C] rounded-lg text-sm hover:bg-[#EAE3D7] transition-colors"
                    >
                      <Lightbulb className="w-4 h-4" />
                      Hint
                    </button>
                  )}
                  {isCorrect === false && (
                    <button
                      onClick={() => { setIsCorrect(null); }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1E110A] text-[#E8D5A3] rounded-lg text-sm hover:bg-[#2C1810] transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Retry
                    </button>
                  )}
                  {isCorrect === true && (
                    <button
                      onClick={nextPuzzle}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1E110A] text-[#E8D5A3] rounded-lg text-sm hover:bg-[#2C1810] transition-colors"
                    >
                      Next Puzzle
                      <SkipForward className="w-4 h-4" />
                    </button>
                  )}
                  {isCorrect === null && (
                    <button
                      onClick={skipPuzzle}
                      className="flex items-center justify-center gap-1.5 px-4 py-2.5 text-[#8A8A8A] hover:text-[#5C5C5C] rounded-lg text-sm transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                      Skip
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Completion Screen */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto text-center"
          >
            <div className="bg-white rounded-2xl shadow-xl border border-[#2C1810]/8 p-8">
              <Trophy className="w-16 h-16 text-[#C9A84C] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-[#1A1A1A] mb-2">Training Complete!</h2>
              <p className="text-sm text-[#5C5C5C] mb-6">Here&apos;s how you performed</p>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-[#F5F0E8] rounded-xl p-4">
                  <TrendingUp className="w-5 h-5 text-[#C9A84C] mx-auto mb-2" />
                  <p className="text-2xl font-bold text-[#1A1A1A]">{accuracy}%</p>
                  <p className="text-xs text-[#8A8A8A]">Accuracy</p>
                </div>
                <div className="bg-[#F5F0E8] rounded-xl p-4">
                  <CheckCircle className="w-5 h-5 text-green-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-[#1A1A1A]">{solvedCount}</p>
                  <p className="text-xs text-[#8A8A8A]">Solved</p>
                </div>
                <div className="bg-[#F5F0E8] rounded-xl p-4">
                  <Target className="w-5 h-5 text-[#C9A84C] mx-auto mb-2" />
                  <p className="text-2xl font-bold text-[#1A1A1A]">{puzzles.length}</p>
                  <p className="text-xs text-[#8A8A8A]">Total</p>
                </div>
              </div>

              <button
                onClick={() => setView('analysis')}
                className="w-full py-3 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm font-medium hover:bg-[#2C1810] transition-colors"
              >
                Back to Analysis
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function resolvePuzzleMove(puzzle: BlunderPuzzle): BlunderPuzzle {
  if (puzzle.correctMoveUCI) return puzzle;

  const bestMove = getBestTrainingMove(puzzle.fen);
  if (!bestMove) return puzzle;

  return {
    ...puzzle,
    correctMove: puzzle.correctMove || bestMove.san,
    correctMoveUCI: bestMove.uci,
  };
}

function getBestTrainingMove(fen: string): CandidateMove | null {
  try {
    const chess = new Chess(fen);
    const turn = chess.turn();
    const moves = chess.moves({ verbose: true })
      .map((move) => {
        const next = new Chess(fen);
        next.move(move);
        return {
          san: move.san,
          uci: moveToUci(move),
          score: evaluateTrainingPosition(next),
        };
      })
      .sort((a, b) => turn === 'w' ? b.score - a.score : a.score - b.score);

    return moves[0] || null;
  } catch {
    return null;
  }
}

function moveToUci(move: { from: string; to: string; promotion?: string }) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

function evaluateTrainingPosition(chess: Chess) {
  let score = 0;
  const board = chess.board();

  for (let rankIndex = 0; rankIndex < board.length; rankIndex++) {
    const row = board[rankIndex];
    for (let fileIndex = 0; fileIndex < row.length; fileIndex++) {
      const piece = row[fileIndex];
      if (!piece) continue;

      const value = PIECE_VALUES[piece.type] || 0;
      const positional = getTrainingPieceActivity(piece.type, piece.color, fileIndex, rankIndex);
      score += piece.color === 'w' ? value + positional : -(value + positional);
    }
  }

  score += getTrainingMobilityScore(chess);
  return Number(score.toFixed(2));
}

function getTrainingPieceActivity(type: string, color: string, fileIndex: number, rankIndex: number) {
  const fileCenterDistance = Math.abs(fileIndex - 3.5);
  const rank = 8 - rankIndex;
  const rankCenterDistance = Math.abs(rank - 4.5);
  const centerBonus = Math.max(0, 3.5 - fileCenterDistance - rankCenterDistance) * 0.04;
  const advancement = color === 'w' ? rank - 2 : 7 - rank;

  if (type === 'p') {
    const centralPawn = fileIndex >= 2 && fileIndex <= 5 ? 0.04 : 0;
    return Math.max(0, advancement) * 0.03 + centralPawn + centerBonus;
  }

  if (type === 'n') return centerBonus * 2.4;
  if (type === 'b') return centerBonus * 1.6;
  if (type === 'q') return centerBonus * 0.5;
  if (type === 'r') return Math.max(0, advancement) * 0.01;

  return 0;
}

function getTrainingMobilityScore(chess: Chess) {
  const fenParts = chess.fen().split(' ');
  const whiteFen = [...fenParts];
  const blackFen = [...fenParts];
  whiteFen[1] = 'w';
  blackFen[1] = 'b';

  try {
    const whiteMoves = new Chess(whiteFen.join(' ')).moves().length;
    const blackMoves = new Chess(blackFen.join(' ')).moves().length;
    return (whiteMoves - blackMoves) * 0.01;
  } catch {
    return 0;
  }
}
