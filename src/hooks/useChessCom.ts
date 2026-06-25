import { useState, useCallback } from 'react';
import type { Game } from '@/types/chess';

interface ChessComGame {
  url: string;
  pgn: string;
  time_control: string;
  end_time: number;
  rated: boolean;
  accuracies?: { white: number; black: number };
  tcn: string;
  uuid: string;
  initial_setup: string;
  fen: string;
  start_time: number;
  time_class: string;
  rules: string;
  white: { rating: number; result: string; username: string; id: string };
  black: { rating: number; result: string; username: string; id: string };
  eco?: string;
}

export function useChessCom() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [games, setGames] = useState<Game[]>([]);

  const fetchGames = useCallback(async (username: string) => {
    setLoading(true);
    setError(null);
    setGames([]);

    try {
      // Fetch archives
      const archivesRes = await fetch(`https://api.chess.com/pub/player/${username}/games/archives`);
      if (!archivesRes.ok) {
        throw new Error('Player not found or no games available');
      }

      const archivesData = await archivesRes.json();
      const archives: string[] = archivesData.archives || [];

      if (archives.length === 0) {
        setLoading(false);
        return;
      }

      // Fetch games from the most recent 3 months
      const recentArchives = archives.slice(-3);
      const allGames: Game[] = [];

      for (const archiveUrl of recentArchives) {
        const res = await fetch(archiveUrl);
        if (!res.ok) continue;

        const data = await res.json();
        const chessComGames: ChessComGame[] = data.games || [];

        for (const cg of chessComGames) {
          const result = cg.white.result === 'win' ? '1-0' : cg.black.result === 'win' ? '0-1' : '1/2-1/2';
          
          allGames.push({
            id: cg.uuid || cg.tcn || Math.random().toString(36),
            white: cg.white.username,
            whiteRating: cg.white.rating,
            black: cg.black.username,
            blackRating: cg.black.rating,
            result: result as Game['result'],
            date: new Date(cg.end_time * 1000).toISOString().split('T')[0],
            timeControl: cg.time_class,
            opening: undefined,
            eco: cg.eco,
            pgn: cg.pgn,
            moves: [],
            fen: '',
            source: 'chesscom',
          });
        }
      }

      // Sort by date (most recent first)
      allGames.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setGames(allGames);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch games');
    } finally {
      setLoading(false);
    }
  }, []);

  return { games, loading, error, fetchGames };
}
