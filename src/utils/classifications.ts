import type { MoveClassification } from '@/types/chess';

export function classifyMove(
  evalBefore: number,
  evalAfter: number,
  bestEval: number,
  turn: 'w' | 'b'
): MoveClassification {
  // Normalize evaluations (convert mate scores to large numbers)
  const normalize = (e: number): number => {
    if (Math.abs(e) > 1000) return e > 0 ? 1000 : -1000;
    return e;
  };

  const before = normalize(evalBefore);
  const after = normalize(evalAfter);
  const best = normalize(bestEval);

  // Calculate eval swing (how much the evaluation changed)
  const swing = turn === 'w' 
    ? (after - before) 
    : (before - after);

  // Distance from best move
  const distanceFromBest = Math.abs(after - best);

  // Check for book move (first 8-10 moves, roughly equal)
  if (Math.abs(before) < 0.3 && Math.abs(after) < 0.5 && distanceFromBest < 0.3) {
    if (Math.abs(after) < 0.4) return 'book';
  }

  // Check for missed win
  if (turn === 'w' && before > 3 && after < 1) return 'missed_win';
  if (turn === 'b' && before < -3 && after > -1) return 'missed_win';

  // Classification thresholds
  if (swing < -3.0) return 'blunder';
  if (swing < -1.5) return 'mistake';
  if (swing < -0.7) return 'inaccuracy';

  if (distanceFromBest < 0.15) {
    // Very close to best
    if (swing > 2.0) return 'brilliant';
    if (swing > 1.0) return 'great';
    return 'best';
  }

  if (distanceFromBest < 0.5) return 'excellent';
  if (distanceFromBest < 0.9) return 'good';

  return 'inaccuracy';
}

export function getClassificationColor(cls: MoveClassification): string {
  switch (cls) {
    case 'brilliant': return '#1BACA6';
    case 'great': return '#5C8BB5';
    case 'best': return '#4CAF50';
    case 'excellent': return '#66BB6A';
    case 'good': return '#81C784';
    case 'book': return '#9E9E9E';
    case 'inaccuracy': return '#FFB74D';
    case 'mistake': return '#FF8A65';
    case 'blunder': return '#E57373';
    case 'missed_win': return '#CE93D8';
    default: return '#9E9E9E';
  }
}

export function getClassificationLabel(cls: MoveClassification): string {
  switch (cls) {
    case 'brilliant': return '!!';
    case 'great': return '!';
    case 'best': return 'Best';
    case 'excellent': return 'Excellent';
    case 'good': return 'Good';
    case 'book': return 'Book';
    case 'inaccuracy': return '?!';
    case 'mistake': return '?';
    case 'blunder': return '??';
    case 'missed_win': return 'Missed';
    default: return '';
  }
}

export function getClassificationDescription(cls: MoveClassification): string {
  switch (cls) {
    case 'brilliant': return 'Brilliant move';
    case 'great': return 'Great move';
    case 'best': return 'Best move';
    case 'excellent': return 'Excellent move';
    case 'good': return 'Good move';
    case 'book': return 'Book move';
    case 'inaccuracy': return 'Inaccuracy';
    case 'mistake': return 'Mistake';
    case 'blunder': return 'Blunder';
    case 'missed_win': return 'Missed win';
    default: return '';
  }
}

export function calculateAccuracy(classifications: MoveClassification[]): number {
  const weights: Record<MoveClassification, number> = {
    brilliant: 100,
    great: 95,
    best: 90,
    excellent: 85,
    good: 75,
    book: 80,
    inaccuracy: 40,
    mistake: 15,
    blunder: 0,
    missed_win: 10,
  };

  if (classifications.length === 0) return 0;

  const total = classifications.reduce((sum, c) => sum + (weights[c] || 50), 0);
  return Math.round(total / classifications.length);
}

export function countClassifications(classifications: MoveClassification[]) {
  const counts: Record<string, number> = {
    brilliant: 0, great: 0, best: 0, excellent: 0, good: 0,
    book: 0, inaccuracy: 0, mistake: 0, blunder: 0, missed_win: 0,
  };
  
  for (const c of classifications) {
    counts[c] = (counts[c] || 0) + 1;
  }
  
  return counts;
}
