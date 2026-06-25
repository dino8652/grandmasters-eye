export interface OpeningStats {
  eco: string;
  name: string;
  variation: string;
  timesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  averageAccuracy: number;
  lastPlayed: string;
  asWhite: number;
  asBlack: number;
}

export interface TimeData {
  moveNumber: number;
  whiteTime?: number;
  blackTime?: number;
  timeSpent?: number;
  turn: 'w' | 'b';
}

export interface GameSummary {
  id: string;
  white: string;
  whiteRating: number;
  black: string;
  blackRating: number;
  result: string;
  accuracy: number;
  blunders: number;
  mistakes: number;
  opening: string;
  date: string;
  totalMoves: number;
  source: string;
}

export interface ClassificationCount {
  brilliant: number;
  great: number;
  best: number;
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
  missed_win: number;
  book: number;
}
