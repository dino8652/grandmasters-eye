import { useState, useRef, useCallback, useEffect } from 'react';
import { Chess } from 'chess.js';
import type { EngineState, AnalysisLine } from '@/types/engine';
import { DEFAULT_ENGINE_CONFIG } from '@/types/engine';

const INITIAL_STATE: EngineState = {
  isReady: false,
  isAnalyzing: false,
  currentFEN: '',
  evaluation: 0,
  bestLines: [],
  depth: 0,
  nodes: 0,
  nps: 0,
  hashfull: 0,
  tbhits: 0,
  multipv: DEFAULT_ENGINE_CONFIG.multiPV,
  targetDepth: DEFAULT_ENGINE_CONFIG.depth,
};

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

function buildFallbackState(prev: EngineState, fen: string): EngineState {
  const chess = new Chess(fen);
  const turn = chess.turn();
  const moves = chess.moves({ verbose: true })
    .map((move) => {
      const next = new Chess(fen);
      next.move(move);
      return {
        move,
        score: evaluatePosition(next),
      };
    })
    .sort((a, b) => turn === 'w' ? b.score - a.score : a.score - b.score)
    .slice(0, DEFAULT_ENGINE_CONFIG.multiPV);

  const bestLines = moves.map(({ move, score }, index): AnalysisLine => {
    const next = new Chess(fen);
    next.move(move);
    return {
      pv: [move.lan || `${move.from}${move.to}${move.promotion || ''}`],
      eval: score,
      depth: 1,
      multipv: index + 1,
    };
  });

  return {
    ...prev,
    currentFEN: fen,
    isReady: true,
    isAnalyzing: false,
    bestLines,
    depth: bestLines.length > 0 ? 1 : 0,
    nodes: chess.moves().length,
    nps: 0,
    evaluation: evaluatePosition(chess),
  };
}

function evaluatePosition(chess: Chess) {
  let score = 0;

  const board = chess.board();
  for (let rankIndex = 0; rankIndex < board.length; rankIndex++) {
    const row = board[rankIndex];
    for (let fileIndex = 0; fileIndex < row.length; fileIndex++) {
      const piece = row[fileIndex];
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type] || 0;
      const positional = getPieceActivity(piece.type, piece.color, fileIndex, rankIndex);
      score += piece.color === 'w' ? value + positional : -(value + positional);
    }
  }

  score += getDevelopmentScore(chess);
  score += getKingSafetyScore(chess);
  score += getMobilityScore(chess);

  return Number(score.toFixed(2));
}

function getPieceActivity(type: string, color: string, fileIndex: number, rankIndex: number) {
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

function getDevelopmentScore(chess: Chess) {
  const board = chess.board();
  let score = 0;

  const whiteHome = board[7];
  const blackHome = board[0];
  if (whiteHome[1]?.type === 'n') score -= 0.12;
  if (whiteHome[6]?.type === 'n') score -= 0.12;
  if (whiteHome[2]?.type === 'b') score -= 0.1;
  if (whiteHome[5]?.type === 'b') score -= 0.1;
  if (blackHome[1]?.type === 'n') score += 0.12;
  if (blackHome[6]?.type === 'n') score += 0.12;
  if (blackHome[2]?.type === 'b') score += 0.1;
  if (blackHome[5]?.type === 'b') score += 0.1;

  return score;
}

function getKingSafetyScore(chess: Chess) {
  const fen = chess.fen().split(' ');
  const castling = fen[2] || '-';
  let score = 0;

  if (castling.includes('K') || castling.includes('Q')) score += 0.08;
  if (castling.includes('k') || castling.includes('q')) score -= 0.08;

  return score;
}

function getMobilityScore(chess: Chess) {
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

export function useStockfish() {
  const [engineState, setEngineState] = useState<EngineState>(INITIAL_STATE);
  const workerRef = useRef<Worker | null>(null);
  const readyRef = useRef(false);
  const fallbackRef = useRef(false);
  const pendingFenRef = useRef<string | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let worker: Worker;
    
    try {
      worker = new Worker('/stockfish/engine-worker.js');
      workerRef.current = worker;

      worker.onmessage = (e: MessageEvent<string | { type: string; message?: string }>) => {
        if (typeof e.data !== 'string') {
          if (e.data.type === 'error') {
            console.warn('Stockfish worker failed:', e.data.message || 'unknown error');
            activateFallback();
          }
          return;
        }

        const line = e.data;
        handleEngineOutput(line);
      };

      worker.onerror = (err) => {
        console.error('Stockfish error:', err);
        activateFallback();
      };

      // Initialize UCI
      worker.postMessage('uci');
      worker.postMessage(`setoption name MultiPV value ${DEFAULT_ENGINE_CONFIG.multiPV}`);
      worker.postMessage(`setoption name Hash value ${DEFAULT_ENGINE_CONFIG.hash}`);
      worker.postMessage(`setoption name Threads value ${DEFAULT_ENGINE_CONFIG.threads}`);
      worker.postMessage('isready');

      // Safety timeout - if engine doesn't respond in 5s, mark as ready anyway
      const timeout = setTimeout(() => {
        if (!readyRef.current) {
          activateFallback();
        }
      }, 5000);

      return () => {
        clearTimeout(timeout);
        worker.postMessage('quit');
        worker.terminate();
      };

    } catch (err) {
      console.warn('Stockfish WASM initialization failed:', err);
      activateFallback();
    }

    return () => {
      if (worker) {
        try {
          worker.postMessage('quit');
          worker.terminate();
        } catch { /* ignore */ }
      }
    };
  }, []);

  const activateFallback = useCallback(() => {
    fallbackRef.current = true;
    readyRef.current = true;
    setEngineState(prev => ({ ...prev, isReady: true }));

    if (pendingFenRef.current) {
      const fen = pendingFenRef.current;
      pendingFenRef.current = null;
      startFallbackAnalysis(fen);
    }
  }, []);

  const handleEngineOutput = useCallback((line: string) => {
    if (line === 'readyok') {
      readyRef.current = true;
      setEngineState(prev => ({ ...prev, isReady: true }));
      // If there's a pending position, analyze it
      if (pendingFenRef.current) {
        const fen = pendingFenRef.current;
        pendingFenRef.current = null;
        startAnalysisInternal(fen);
      }
      return;
    }

    if (line.startsWith('info') && line.includes('score')) {
      const updates: Partial<EngineState> = {};

      const depthMatch = line.match(/depth\s+(\d+)/);
      if (depthMatch) updates.depth = parseInt(depthMatch[1], 10);

      const nodesMatch = line.match(/nodes\s+(\d+)/);
      if (nodesMatch) updates.nodes = parseInt(nodesMatch[1], 10);

      const npsMatch = line.match(/nps\s+(\d+)/);
      if (npsMatch) updates.nps = parseInt(npsMatch[1], 10);

      const hashMatch = line.match(/hashfull\s+(\d+)/);
      if (hashMatch) updates.hashfull = parseInt(hashMatch[1], 10);

      const tbhitsMatch = line.match(/tbhits\s+(\d+)/);
      if (tbhitsMatch) updates.tbhits = parseInt(tbhitsMatch[1], 10);

      const multipvMatch = line.match(/multipv\s+(\d+)/);
      const multipv = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;

      const scoreCpMatch = line.match(/score\s+cp\s+(-?\d+)/);
      const scoreMateMatch = line.match(/score\s+mate\s+(-?\d+)/);
      
      let evalScore = 0;
      let mateIn: number | undefined;

      if (scoreMateMatch) {
        mateIn = parseInt(scoreMateMatch[1], 10);
      } else if (scoreCpMatch) {
        evalScore = parseInt(scoreCpMatch[1], 10) / 100;
      }

      const pvMatch = line.match(/pv\s+(.+)/);
      const pv = pvMatch ? pvMatch[1].trim().split(' ') : [];

      const analysisLine: AnalysisLine = {
        pv,
        eval: evalScore,
        mateIn,
        depth: updates.depth || 0,
        multipv,
      };

      setEngineState(prev => {
        const newLines = [...prev.bestLines];
        const existingIndex = newLines.findIndex(l => l.multipv === multipv);
        
        if (existingIndex >= 0) {
          newLines[existingIndex] = analysisLine;
        } else {
          newLines.push(analysisLine);
        }

        newLines.sort((a, b) => a.multipv - b.multipv);

        if (multipv === 1) {
          updates.evaluation = evalScore;
          updates.mateIn = mateIn;
        }

        return {
          ...prev,
          ...updates,
          bestLines: newLines,
        };
      });
    }
  }, []);

  const startAnalysisInternal = useCallback((fen: string) => {
    if (fallbackRef.current) {
      startFallbackAnalysis(fen);
      return;
    }

    const worker = workerRef.current;
    if (!worker || !readyRef.current) return;

    setEngineState(prev => ({
      ...prev,
      currentFEN: fen,
      isAnalyzing: true,
      bestLines: [],
      depth: 0,
      nodes: 0,
    }));

    worker.postMessage('stop');
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${DEFAULT_ENGINE_CONFIG.depth}`);

    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      setEngineState(prev => {
        if (prev.currentFEN !== fen || prev.bestLines.length > 0) return prev;
        fallbackRef.current = true;
        return buildFallbackState(prev, fen);
      });
    }, 3500);
  }, []);

  const startFallbackAnalysis = useCallback((fen: string) => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    setEngineState(prev => buildFallbackState(prev, fen));
  }, []);

  const setPosition = useCallback((fen: string) => {
    if (!readyRef.current) {
      pendingFenRef.current = fen;
      return;
    }
    startAnalysisInternal(fen);
  }, [startAnalysisInternal]);

  const stopAnalysis = useCallback(() => {
    const worker = workerRef.current;
    if (worker) {
      worker.postMessage('stop');
    }
    setEngineState(prev => ({ ...prev, isAnalyzing: false }));
  }, []);

  const setMultiPV = useCallback((value: number) => {
    const worker = workerRef.current;
    if (worker) {
      worker.postMessage(`setoption name MultiPV value ${value}`);
    }
    setEngineState(prev => ({ ...prev, multipv: value }));
  }, []);

  const setTargetDepth = useCallback((depth: number) => {
    setEngineState(prev => ({ ...prev, targetDepth: depth }));
  }, []);

  return {
    engineState,
    setPosition,
    stopAnalysis,
    setMultiPV,
    setTargetDepth,
    isReady: engineState.isReady,
  };
}
