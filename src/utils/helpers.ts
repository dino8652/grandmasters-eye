export function formatEval(evalValue: number, mateIn?: number): string {
  if (mateIn !== undefined) {
    return `M${mateIn}`;
  }
  const sign = evalValue > 0 ? '+' : '';
  return `${sign}${evalValue.toFixed(2)}`;
}

export function formatTime(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}:${m.toString().padStart(2, '0')}`;
  }
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function parsePGN(pgnText: string): {
  headers: Record<string, string>;
  moves: string[];
} {
  const headers: Record<string, string> = {};
  const headerRegex = /\[(\w+)\s+"([^"]+)"\]/g;
  let match;
  while ((match = headerRegex.exec(pgnText)) !== null) {
    headers[match[1]] = match[2];
  }

  // Remove headers and extract moves
  let moveText = pgnText.replace(/\[[^\]]+\]\s*/g, '');
  moveText = moveText.replace(/\{[^}]*\}/g, ''); // Remove comments
  moveText = moveText.replace(/\([^)]*\)/g, ''); // Remove variations
  moveText = moveText.replace(/\$\d+/g, ''); // Remove NAGs
  moveText = moveText.replace(/\d+\.\.\./g, ''); // Remove ellipses
  moveText = moveText.replace(/\s+/g, ' ').trim();

  // Extract SAN moves
  const moveRegex = /(?:\d+\.)?\s*([RNBAQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[RNBQ])?[+#]?|O-O(?:-O)?)/g;
  const moves: string[] = [];
  while ((match = moveRegex.exec(moveText)) !== null) {
    moves.push(match[1]);
  }

  return { headers, moves };
}

export function extractMoveTimes(pgnText: string): number[] {
  const timeRegex = /\{\s*\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]\s*\}/g;
  const times: number[] = [];
  let match;
  while ((match = timeRegex.exec(pgnText)) !== null) {
    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const seconds = parseFloat(match[3]);
    times.push(hours * 3600 + minutes * 60 + seconds);
  }
  return times;
}

export function resultToString(result: string): string {
  switch (result) {
    case '1-0': return 'White Wins';
    case '0-1': return 'Black Wins';
    case '1/2-1/2': return 'Draw';
    default: return 'Ongoing';
  }
}

export function getResultColor(result: string): string {
  switch (result) {
    case '1-0': return '#4CAF50';
    case '0-1': return '#E74C3C';
    case '1/2-1/2': return '#9E9E9E';
    default: return '#F39C12';
  }
}
