interface CommentaryContext {
  san: string;
  piece: string;
  from: string;
  to: string;
  capture?: string;
  check: boolean;
  checkmate: boolean;
  castling: 'kingside' | 'queenside' | null;
  promotion: string | null;
  evalBefore: number;
  evalAfter: number;
  evalDiff: number;
  moveNumber: number;
  turn: 'w' | 'b';
  opening?: string;
  isCapture: boolean;
  isEnPassant: boolean;
}

interface CommentaryRule {
  priority: number;
  condition: (ctx: CommentaryContext) => boolean;
  generate: (ctx: CommentaryContext) => string;
}

function getPieceName(piece: string): string {
  const names: Record<string, string> = {
    'P': 'pawn', 'N': 'knight', 'B': 'bishop', 'R': 'rook', 'Q': 'queen', 'K': 'king',
    'p': 'pawn', 'n': 'knight', 'b': 'bishop', 'r': 'rook', 'q': 'queen', 'k': 'king',
  };
  return names[piece] || 'piece';
}

function getSquareName(sq: string): string {
  if (!sq) return '';
  const file = sq[0];
  const rank = sq[1];
  const fileNames: Record<string, string> = {
    'a': 'A', 'b': 'B', 'c': 'C', 'd': 'D', 'e': 'E', 'f': 'F', 'g': 'G', 'h': 'H'
  };
  return `${fileNames[file] || file}-${rank}`;
}

const rules: CommentaryRule[] = [
  // Checkmate - highest priority
  {
    priority: 100,
    condition: (ctx) => ctx.checkmate,
    generate: (ctx) => {
      const player = ctx.turn === 'w' ? 'White' : 'Black';
      return `Checkmate! ${player} delivers a decisive blow. A beautiful finish to the game.`;
    },
  },
  // Check
  {
    priority: 90,
    condition: (ctx) => ctx.check && !ctx.checkmate,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      const square = getSquareName(ctx.to);
      if (ctx.isCapture) {
        return `The ${piece} captures and gives check on ${square}, forcing a response.`;
      }
      return `The ${piece} delivers check on ${square}, putting pressure on the king.`;
    },
  },
  // Brilliant moves
  {
    priority: 85,
    condition: (ctx) => ctx.evalDiff > 2.5,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      return `A brilliant concept! The ${piece} move to ${getSquareName(ctx.to)} creates a powerful advantage.`;
    },
  },
  // Castling
  {
    priority: 80,
    condition: (ctx) => ctx.castling === 'kingside',
    generate: () => `White castles kingside, securing the king and connecting the rooks for potential central action.`,
  },
  {
    priority: 80,
    condition: (ctx) => ctx.castling === 'queenside',
    generate: () => `White castles queenside, placing the king on the opposite flank and preparing a queenside offensive.`,
  },
  // Promotion
  {
    priority: 80,
    condition: (ctx) => ctx.promotion !== null,
    generate: (ctx) => {
      const promoted = getPieceName(ctx.promotion || 'Q');
      return `The pawn promotes to a ${promoted}! A dramatic transformation that could change the course of the game.`;
    },
  },
  // En passant
  {
    priority: 75,
    condition: (ctx) => ctx.isEnPassant,
    generate: (ctx) => {
      return `A clever en passant capture on ${getSquareName(ctx.to)}! This special pawn capture maintains pawn structure control.`;
    },
  },
  // Big blunder
  {
    priority: 70,
    condition: (ctx) => ctx.evalDiff < -2.0,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      const player = ctx.turn === 'w' ? 'White' : 'Black';
      return `${player} makes a critical error with the ${piece} on ${getSquareName(ctx.to)}. This blunder gives the opponent a decisive advantage.`;
    },
  },
  // Mistake
  {
    priority: 65,
    condition: (ctx) => ctx.evalDiff < -1.0,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      const player = ctx.turn === 'w' ? 'White' : 'Black';
      return `A questionable move by ${player}. The ${piece} on ${getSquareName(ctx.to)} misses a better opportunity.`;
    },
  },
  // Capture queen
  {
    priority: 60,
    condition: (ctx) => ctx.capture?.toLowerCase() === 'q',
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      return `The ${piece} captures the queen on ${getSquareName(ctx.to)}! A massive material gain.`;
    },
  },
  // Capture rook
  {
    priority: 55,
    condition: (ctx) => ctx.capture?.toLowerCase() === 'r',
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      return `The ${piece} takes the rook on ${getSquareName(ctx.to)}, gaining significant material.`;
    },
  },
  // General capture
  {
    priority: 50,
    condition: (ctx) => ctx.isCapture,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      const captured = getPieceName(ctx.capture || 'p');
      return `The ${piece} captures the ${captured} on ${getSquareName(ctx.to)}.`;
    },
  },
  // Knight move
  {
    priority: 40,
    condition: (ctx) => ctx.piece.toLowerCase() === 'n',
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      return `The knight hops to ${to}, developing with flexibility toward the center.`;
    },
  },
  // Bishop move
  {
    priority: 40,
    condition: (ctx) => ctx.piece.toLowerCase() === 'b',
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      return `The bishop is deployed to ${to}, controlling key diagonals.`;
    },
  },
  // Rook move
  {
    priority: 40,
    condition: (ctx) => ctx.piece.toLowerCase() === 'r',
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      return `The rook moves to ${to}, increasing pressure along the file.`;
    },
  },
  // Queen move
  {
    priority: 40,
    condition: (ctx) => ctx.piece.toLowerCase() === 'q',
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      return `The queen is activated to ${to}, bringing maximum firepower to bear.`;
    },
  },
  // King move (not castling)
  {
    priority: 40,
    condition: (ctx) => ctx.piece.toLowerCase() === 'k' && !ctx.castling,
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      return `The king moves to ${to}, repositioning for the endgame.`;
    },
  },
  // Pawn advance
  {
    priority: 30,
    condition: (ctx) => ctx.piece.toLowerCase() === 'p',
    generate: (ctx) => {
      const to = getSquareName(ctx.to);
      if (parseInt(to[to.length - 1]) >= 6) {
        return `The pawn pushes forward to ${to}, gaining space and advancing toward promotion.`;
      }
      return `The pawn advances to ${to}, staking a claim in the center.`;
    },
  },
  // Opening moves
  {
    priority: 20,
    condition: (ctx) => ctx.moveNumber <= 5,
    generate: (ctx) => {
      if (ctx.opening && ctx.moveNumber <= 3) {
        return `Developing into the ${ctx.opening}.`;
      }
      const piece = getPieceName(ctx.piece);
      return `Early development: the ${piece} comes into play.`;
    },
  },
  // Default
  {
    priority: 0,
    condition: () => true,
    generate: (ctx) => {
      const piece = getPieceName(ctx.piece);
      const to = getSquareName(ctx.to);
      return `The ${piece} moves to ${to}.`;
    },
  },
];

export function generateCommentary(ctx: CommentaryContext): string {
  const matched = rules
    .filter(r => r.condition(ctx))
    .sort((a, b) => b.priority - a.priority);

  if (matched.length > 0) {
    return matched[0].generate(ctx);
  }
  return `Move to ${getSquareName(ctx.to)}.`;
}

export function generateGameIntro(opening?: string): string {
  if (opening) {
    return `The game begins with the ${opening}. Both players establish their pieces methodically.`;
  }
  return `The game begins. Both sides prepare for the battle ahead.`;
}

export function generateMidgameComment(evaluation: number): string {
  if (Math.abs(evaluation) < 0.5) {
    return `The position remains roughly balanced. Both sides have chances.`;
  } else if (evaluation > 2) {
    return `White has built up a significant advantage. Black faces a difficult defensive task.`;
  } else if (evaluation < -2) {
    return `Black holds a commanding position. White must find creative counterplay.`;
  } else if (evaluation > 0) {
    return `White enjoys a slight edge with better piece coordination.`;
  } else {
    return `Black has a small but stable advantage in the position.`;
  }
}

export function generateEndgameComment(evaluation: number): string {
  if (Math.abs(evaluation) > 5) {
    const winner = evaluation > 0 ? 'White' : 'Black';
    return `The endgame favors ${winner}, who should convert this with precise play.`;
  }
  return `Entering the endgame. Every pawn and tempo matters now.`;
}
