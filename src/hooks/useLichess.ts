import { useState, useCallback } from 'react';
import type { Game } from '@/types/chess';

export function useLichess() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [games, setGames] = useState<Game[]>([]);

  const fetchGames = useCallback(async (username: string) => {
    setLoading(true);
    setError(null);
    setGames([]);

    try {
      const res = await fetch(`https://lichess.org/api/games/user/${username}?max=30&pgnInJson=true&moves=true`, {
        headers: {
          'Accept': 'application/x-ndjson',
        },
      });

      if (!res.ok) {
        throw new Error('Player not found or no games available');
      }

      const text = await res.text();
      const lines = text.trim().split('\n').filter(Boolean);
      const allGames: Game[] = [];

      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          
          const result = data.winner === 'white' ? '1-0' : data.winner === 'black' ? '0-1' : '1/2-1/2';
          
          allGames.push({
            id: data.id || Math.random().toString(36),
            white: data.players?.white?.user?.name || 'White',
            whiteRating: data.players?.white?.rating || 0,
            black: data.players?.black?.user?.name || 'Black',
            blackRating: data.players?.black?.rating || 0,
            result: result as Game['result'],
            date: new Date(data.createdAt).toISOString().split('T')[0],
            timeControl: data.speed || data.perf,
            opening: data.opening?.name,
            eco: data.opening?.eco,
            pgn: data.pgn || '',
            moves: [],
            fen: '',
            source: 'lichess',
          });
        } catch {
          // Skip malformed entries
        }
      }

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
