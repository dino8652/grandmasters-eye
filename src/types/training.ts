export interface BlunderPuzzle {
  id: string;
  fen: string;
  blunderMove: string;
  correctMove: string;
  correctMoveUCI: string;
  evalBefore: number;
  evalAfter: number;
  evalSwing: number;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  followUpMoves: string[];
  turn: 'w' | 'b';
  moveNumber: number;
}

export interface PuzzleResult {
  puzzleId: string;
  solved: boolean;
  attempts: number;
  timeSpent: number;
  usedHint: boolean;
}

export interface TrainingSession {
  puzzles: BlunderPuzzle[];
  results: PuzzleResult[];
  currentIndex: number;
  isComplete: boolean;
}
