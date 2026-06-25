import { useState, useCallback } from 'react';
import { Chess } from 'chess.js';
import type { Game, Move, MoveClassification } from '@/types/chess';
import type { BlunderPuzzle } from '@/types/training';
import { classifyOpening } from '@/utils/ecoCodes';
import { classifyMove, calculateAccuracy, countClassifications } from '@/utils/classifications';
import { generateCommentary, generateGameIntro, generateMidgameComment, generateEndgameComment } from '@/utils/commentaryRules';

export interface GameState {
  game: Game | null;
  chess: Chess;
  currentMoveIndex: number;
  moves: Move[];
  currentFEN: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isGameOver: boolean;
  turn: 'w' | 'b';
  moveClassifications: Map<number, MoveClassification>;
  blunders: BlunderPuzzle[];
  accuracy: { white: number; black: number };
  classifications: Record<string, number>;
  commentary: string[];
  evaluations: Map<number, number>;
  opening: string;
}

export function useChessGame() {
  const [state, setState] = useState<GameState>({
    game: null,
    chess: new Chess(),
    currentMoveIndex: -1,
    moves: [],
    currentFEN: new Chess().fen(),
    isCheck: false,
    isCheckmate: false,
    isGameOver: false,
    turn: 'w',
    moveClassifications: new Map(),
    blunders: [],
    accuracy: { white: 0, black: 0 },
    classifications: {},
    commentary: [],
    evaluations: new Map(),
    opening: '',
  });

  const loadGame = useCallback((gameData: Partial<Game>) => {
    const chess = new Chess();
    const moves: Move[] = [];
    let opening = '';

    if (gameData.pgn) {
      try {
        chess.loadPgn(gameData.pgn);
        const history = chess.history({ verbose: true });
        
        chess.reset();
        const moveSans: string[] = [];
        
        for (const h of history) {
          moveSans.push(h.san);
          const moveResult = chess.move(h.san);
          if (moveResult) {
            moves.push({
              san: moveResult.san,
              uci: `${moveResult.from}${moveResult.to}`,
              fen: chess.fen(),
              moveNumber: Math.floor((moves.length + 2) / 2),
              turn: moves.length % 2 === 0 ? 'w' : 'b',
            });
          }
        }

        const openingResult = classifyOpening(moveSans);
        opening = openingResult.name;
      } catch {
        chess.reset();
      }
    }

    const fullGame: Game = {
      id: gameData.id || Date.now().toString(),
      white: gameData.white || 'White',
      whiteRating: gameData.whiteRating || 0,
      black: gameData.black || 'Black',
      blackRating: gameData.blackRating || 0,
      result: gameData.result || '*',
      date: gameData.date || new Date().toISOString().split('T')[0],
      timeControl: gameData.timeControl,
      opening: opening || gameData.opening,
      eco: gameData.eco,
      pgn: gameData.pgn || '',
      moves,
      fen: chess.fen(),
      source: gameData.source || 'pgn',
    };

    setState({
      game: fullGame,
      chess: new Chess(chess.fen()),
      currentMoveIndex: -1,
      moves,
      currentFEN: new Chess().fen(),
      isCheck: false,
      isCheckmate: false,
      isGameOver: false,
      turn: 'w',
      moveClassifications: new Map(),
      blunders: [],
      accuracy: { white: 0, black: 0 },
      classifications: {},
      commentary: [generateGameIntro(opening)],
      evaluations: new Map(),
      opening,
    });
  }, []);

  const navigateToMove = useCallback((index: number) => {
    setState(prev => {
      if (!prev.game || index < -1 || index >= prev.moves.length) return prev;

      const chess = new Chess();
      
      for (let i = 0; i <= index; i++) {
        try {
          chess.move(prev.moves[i].san);
        } catch {
          break;
        }
      }

      return {
        ...prev,
        chess,
        currentMoveIndex: index,
        currentFEN: chess.fen(),
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isGameOver: chess.isGameOver(),
        turn: chess.turn(),
      };
    });
  }, []);

  const nextMove = useCallback(() => {
    setState(prev => {
      if (prev.currentMoveIndex >= prev.moves.length - 1) return prev;
      const newIndex = prev.currentMoveIndex + 1;
      const chess = new Chess(prev.chess.fen());
      
      try {
        chess.move(prev.moves[newIndex].san);
      } catch {
        return prev;
      }

      return {
        ...prev,
        chess,
        currentMoveIndex: newIndex,
        currentFEN: chess.fen(),
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isGameOver: chess.isGameOver(),
        turn: chess.turn(),
      };
    });
  }, []);

  const prevMove = useCallback(() => {
    setState(prev => {
      if (prev.currentMoveIndex < 0) return prev;
      const newIndex = prev.currentMoveIndex - 1;
      const chess = new Chess();
      
      for (let i = 0; i <= newIndex; i++) {
        try {
          chess.move(prev.moves[i].san);
        } catch {
          break;
        }
      }

      return {
        ...prev,
        chess,
        currentMoveIndex: newIndex,
        currentFEN: chess.fen(),
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isGameOver: chess.isGameOver(),
        turn: chess.turn(),
      };
    });
  }, []);

  const setEvaluations = useCallback((evaluations: Map<number, number>, bestEvals?: Map<number, number>) => {
    setState(prev => {
      const classifications = new Map<number, MoveClassification>();
      const blunders: BlunderPuzzle[] = [];
      const whiteClassifications: MoveClassification[] = [];
      const blackClassifications: MoveClassification[] = [];
      const commentary: string[] = [prev.commentary[0] || generateGameIntro(prev.opening)];

      for (let i = 0; i < prev.moves.length; i++) {
        const move = prev.moves[i];
        const evalBefore = evaluations.get(i - 1) || 0;
        const evalAfter = evaluations.get(i) || 0;
        const bestEvalVal = bestEvals?.get(i) || evalAfter;

        const classification = classifyMove(evalBefore, evalAfter, bestEvalVal, move.turn);
        classifications.set(i, classification);

        if (move.turn === 'w') {
          whiteClassifications.push(classification);
        } else {
          blackClassifications.push(classification);
        }

        // Generate blunder puzzles
        if ((classification === 'blunder' || classification === 'mistake') && Math.abs(evalAfter - evalBefore) > 1.5) {
          const tempChess = new Chess();
          for (let j = 0; j < i; j++) {
            try { tempChess.move(prev.moves[j].san); } catch { break; }
          }

          blunders.push({
            id: `blunder-${i}`,
            fen: tempChess.fen(),
            blunderMove: move.san,
            correctMove: 'Best move',
            correctMoveUCI: '',
            evalBefore,
            evalAfter,
            evalSwing: Math.abs(evalAfter - evalBefore),
            difficulty: Math.abs(evalAfter - evalBefore) > 3 ? 'hard' : Math.abs(evalAfter - evalBefore) > 2 ? 'medium' : 'easy',
            explanation: `Better was the engine's top move, maintaining balance.`,
            followUpMoves: [],
            turn: move.turn,
            moveNumber: move.moveNumber,
          });
        }

        // Generate commentary
        let piece = 'P';
        if (move.san.charAt(0) >= 'A' && move.san.charAt(0) <= 'Z') {
          piece = move.san.charAt(0);
        }

        const ctx = {
          san: move.san,
          piece,
          from: move.uci ? move.uci.substring(0, 2) : '',
          to: move.uci ? move.uci.substring(2, 4) : '',
          check: move.san.includes('+'),
          checkmate: move.san.includes('#'),
          castling: move.san === 'O-O' ? 'kingside' as const : move.san === 'O-O-O' ? 'queenside' as const : null,
          promotion: move.san.includes('=') ? move.san.split('=')[1]?.charAt(0) || null : null,
          evalBefore,
          evalAfter,
          evalDiff: evalAfter - evalBefore,
          moveNumber: move.moveNumber,
          turn: move.turn,
          opening: prev.opening,
          isCapture: move.san.includes('x'),
          isEnPassant: false,
        };

        const moveCommentary = generateCommentary(ctx);
        commentary.push(moveCommentary);

        if (i === Math.floor(prev.moves.length / 2)) {
          commentary.push(generateMidgameComment(evalAfter));
        }
      }

      if (prev.moves.length > 20) {
        commentary.push(generateEndgameComment(evaluations.get(prev.moves.length - 1) || 0));
      }

      const whiteAccuracy = calculateAccuracy(whiteClassifications);
      const blackAccuracy = calculateAccuracy(blackClassifications);

      return {
        ...prev,
        evaluations,
        moveClassifications: classifications,
        blunders: blunders.slice(0, 20),
        accuracy: { white: whiteAccuracy, black: blackAccuracy },
        classifications: countClassifications([...classifications.values()]),
        commentary,
      };
    });
  }, []);

  return {
    state,
    loadGame,
    navigateToMove,
    nextMove,
    prevMove,
    setEvaluations,
  };
}
