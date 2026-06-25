export interface Game {
  id: string;
  white: string;
  whiteRating: number;
  black: string;
  blackRating: number;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  date: string;
  timeControl?: string;
  opening?: string;
  eco?: string;
  pgn: string;
  moves: Move[];
  fen: string;
  source: 'chesscom' | 'lichess' | 'pgn';
}

export interface Move {
  san: string;
  uci: string;
  fen: string;
  moveNumber: number;
  turn: 'w' | 'b';
  eval?: number;
  classification?: MoveClassification;
  timeRemaining?: number;
  timeSpent?: number;
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'missed_win'
  | 'book';

export interface Position {
  fen: string;
  moveNumber: number;
  turn: 'w' | 'b';
}

export interface Annotation {
  moveIndex: number;
  text: string;
  type: 'info' | 'warning' | 'critical' | 'positive';
}
