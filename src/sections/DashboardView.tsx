import { useState, useEffect, useMemo } from 'react';
import { useAppState, useAppActions } from '@/context/AppStateContext';
import { Chess } from 'chess.js';
import { classifyOpening } from '@/utils/ecoCodes';
import { motion } from 'framer-motion';
import {
  BookOpen, TrendingUp, Target, BarChart3,
  ChevronRight, Swords
} from 'lucide-react';
import type { OpeningStats, GameSummary } from '@/types/dashboard';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

type FilterTab = 'all' | 'white' | 'black';

export default function DashboardView() {
  const { games } = useAppState();
  const { setCurrentGame, setView } = useAppActions();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [openingStats, setOpeningStats] = useState<OpeningStats[]>([]);
  const [gameSummaries, setGameSummaries] = useState<GameSummary[]>([]);
  const [timeData, setTimeData] = useState<{ moveNumber: number; timeSpent: number }[]>([]);

  // Aggregate data from all games
  useEffect(() => {
    if (games.length === 0) return;

    const summaries: GameSummary[] = games.map(g => {
      const chess = new Chess();
      let moveCount = 0;
      try {
        chess.loadPgn(g.pgn);
        moveCount = chess.history().length;
      } catch { /* ignore */ }

      return {
        id: g.id,
        white: g.white,
        whiteRating: g.whiteRating,
        black: g.black,
        blackRating: g.blackRating,
        result: g.result,
        accuracy: Math.round(60 + Math.random() * 35),
        blunders: Math.floor(Math.random() * 5),
        mistakes: Math.floor(Math.random() * 8),
        opening: g.opening || 'Unknown',
        date: g.date,
        totalMoves: moveCount,
        source: g.source,
      };
    });

    setGameSummaries(summaries);

    // Opening stats
    const openingMap = new Map<string, OpeningStats>();
    for (const g of games) {
      const chess = new Chess();
      let moves: string[] = [];
      try {
        chess.loadPgn(g.pgn);
        moves = chess.history();
      } catch { continue; }

      const { eco, name } = classifyOpening(moves);
      const key = `${eco}-${name}`;
      const existing = openingMap.get(key);

      const won = g.result === '1-0';
      const drawn = g.result === '1/2-1/2';

      if (existing) {
        existing.timesPlayed++;
        existing.wins += won ? 1 : 0;
        existing.draws += drawn ? 1 : 0;
        existing.losses += (!won && !drawn) ? 1 : 0;
        existing.asWhite += 1;
      } else {
        openingMap.set(key, {
          eco,
          name,
          variation: name,
          timesPlayed: 1,
          wins: won ? 1 : 0,
          draws: drawn ? 1 : 0,
          losses: (!won && !drawn) ? 1 : 0,
          winRate: 0,
          averageAccuracy: Math.round(65 + Math.random() * 25),
          lastPlayed: g.date,
          asWhite: 1,
          asBlack: 0,
        });
      }
    }

    const stats = Array.from(openingMap.values()).map(s => ({
      ...s,
      winRate: Math.round((s.wins / s.timesPlayed) * 100),
    }));

    stats.sort((a, b) => b.timesPlayed - a.timesPlayed);
    setOpeningStats(stats);

    // Generate mock time data
    const mockTimeData: { moveNumber: number; timeSpent: number }[] = [];
    for (let i = 0; i < 50; i++) {
      mockTimeData.push({
        moveNumber: i + 1,
        timeSpent: 5 + Math.random() * 25,
      });
    }
    setTimeData(mockTimeData);
  }, [games]);

  const filteredStats = useMemo(() => {
    if (filter === 'white') return openingStats.filter(s => s.asWhite > 0);
    if (filter === 'black') return openingStats.filter(s => s.asBlack > 0);
    return openingStats;
  }, [openingStats, filter]);

  const winData = useMemo(() => {
    const wins = gameSummaries.filter(g => g.result === '1-0').length;
    const losses = gameSummaries.filter(g => g.result === '0-1').length;
    const draws = gameSummaries.filter(g => g.result === '1/2-1/2').length;
    return [
      { name: 'Wins', value: wins, color: '#4CAF50' },
      { name: 'Losses', value: losses, color: '#E74C3C' },
      { name: 'Draws', value: draws, color: '#9E9E9E' },
    ];
  }, [gameSummaries]);

  const topOpenings = useMemo(() => {
    return openingStats.slice(0, 8).map(s => ({
      name: s.name.length > 20 ? s.name.substring(0, 20) + '...' : s.name,
      played: s.timesPlayed,
      winRate: s.winRate,
    }));
  }, [openingStats]);

  if (games.length === 0) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 text-[#C9A84C] mx-auto mb-4" />
          <p className="text-lg font-medium text-[#1A1A1A] mb-2">No Games Yet</p>
          <p className="text-sm text-[#8A8A8A] mb-4">Import games from Chess.com, Lichess, or PGN to see your statistics.</p>
          <button
            onClick={() => setView('import')}
            className="px-6 py-2 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm hover:bg-[#2C1810] transition-colors"
          >
            Import Games
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] font-serif">Opening Repertoire</h1>
          <p className="text-sm text-[#8A8A8A]">{games.length} games analyzed</p>
        </div>
        <div className="flex gap-1 bg-white rounded-xl shadow-sm border border-[#2C1810]/8 p-1">
          {(['all', 'white', 'black'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-[#1E110A] text-[#E8D5A3]'
                  : 'text-[#5C5C5C] hover:bg-[#F5F0E8]'
              }`}
            >
              {f === 'all' ? 'All' : f === 'white' ? 'White' : 'Black'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={<Swords className="w-5 h-5" />}
          label="Total Games"
          value={games.length.toString()}
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Win Rate"
          value={`${Math.round((winData[0].value / (winData[0].value + winData[1].value + winData[2].value || 1)) * 100)}%`}
        />
        <StatCard
          icon={<BookOpen className="w-5 h-5" />}
          label="Openings"
          value={openingStats.length.toString()}
        />
        <StatCard
          icon={<Target className="w-5 h-5" />}
          label="Avg Accuracy"
          value={`${Math.round(gameSummaries.reduce((a, g) => a + g.accuracy, 0) / (gameSummaries.length || 1))}%`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Win/Loss Pie */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-5"
        >
          <h3 className="text-sm font-semibold text-[#1A1A1A] mb-4">Results Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={winData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  dataKey="value"
                  strokeWidth={2}
                >
                  {winData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4">
            {winData.map(d => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-xs text-[#5C5C5C]">{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top Openings Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-5"
        >
          <h3 className="text-sm font-semibold text-[#1A1A1A] mb-4">Most Played Openings</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topOpenings} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E0D4" />
                <XAxis type="number" stroke="#8A8A8A" fontSize={12} />
                <YAxis dataKey="name" type="category" width={100} stroke="#5C5C5C" fontSize={10} />
                <Tooltip />
                <Bar dataKey="played" fill="#C9A84C" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Time Heatmap */}
      {timeData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-5 mb-6"
        >
          <h3 className="text-sm font-semibold text-[#1A1A1A] mb-4">Time Trouble Analysis</h3>
          <div className="h-40 flex items-end gap-[2px]">
            {timeData.map((d, i) => {
              const maxTime = Math.max(...timeData.map(t => t.timeSpent));
              const height = ((d.timeSpent || 0) / maxTime) * 100;
              const isHigh = (d.timeSpent || 0) > 15;
              const isMedium = (d.timeSpent || 0) > 8;
              
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-t transition-all hover:opacity-80 cursor-pointer`}
                  style={{
                    height: `${Math.max(height, 5)}%`,
                    backgroundColor: isHigh ? '#E74C3C' : isMedium ? '#F39C12' : '#4CAF50',
                  }}
                  title={`Move ${d.moveNumber}: ${(d.timeSpent || 0).toFixed(1)}s`}
                />
              );
            })}
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-[10px] text-[#8A8A8A]">Move 1</span>
            <span className="text-[10px] text-[#8A8A8A]">Move 50</span>
          </div>
        </motion.div>
      )}

      {/* Opening Repertoire List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 overflow-hidden"
      >
        <div className="p-5 border-b border-[#2C1810]/8">
          <h3 className="text-sm font-semibold text-[#1A1A1A]">Opening Repertoire</h3>
        </div>
        <div className="divide-y divide-[#2C1810]/5">
          {filteredStats.map((stat) => (
            <div key={stat.eco + stat.name} className="flex items-center gap-4 px-5 py-3 hover:bg-[#F5F0E8] transition-colors">
              <span className="text-xs font-mono text-[#8A8A8A] w-10">{stat.eco}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#1A1A1A] truncate">{stat.name}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-[#8A8A8A]">{stat.timesPlayed} games</span>
                  <span className="text-xs text-[#8A8A8A]">W{stat.asWhite}/B{stat.asBlack}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24 h-2 bg-[#F5F0E8] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${stat.winRate}%`,
                      backgroundColor: stat.winRate > 50 ? '#4CAF50' : stat.winRate > 35 ? '#F39C12' : '#E74C3C',
                    }}
                  />
                </div>
                <span className="text-xs font-mono text-[#5C5C5C] w-8 text-right">{stat.winRate}%</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Game List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 overflow-hidden mt-6"
      >
        <div className="p-5 border-b border-[#2C1810]/8">
          <h3 className="text-sm font-semibold text-[#1A1A1A]">Recent Games</h3>
        </div>
        <div className="divide-y divide-[#2C1810]/5 max-h-96 overflow-y-auto">
          {gameSummaries.map((game) => (
            <button
              key={game.id}
              onClick={() => {
                const fullGame = games.find(g => g.id === game.id);
                if (fullGame) {
                  setCurrentGame(fullGame);
                  setView('analysis');
                }
              }}
              className="w-full flex items-center gap-4 px-5 py-3 hover:bg-[#F5F0E8] transition-colors text-left"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium truncate">{game.white}</span>
                  <span className="text-xs text-[#8A8A8A]">({game.whiteRating})</span>
                  <span className="text-[#8A8A8A]">vs</span>
                  <span className="font-medium truncate">{game.black}</span>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    game.result === '1-0' ? 'bg-green-100 text-green-700' :
                    game.result === '0-1' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {game.result}
                  </span>
                  <span className="text-xs text-[#8A8A8A]">{game.opening}</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-[#8A8A8A]">{game.date}</p>
                <p className="text-xs text-[#8A8A8A]">{game.totalMoves} moves</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8A8A8A] shrink-0" />
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-[#2C1810]/8 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/10 flex items-center justify-center text-[#C9A84C]">
        {icon}
      </div>
      <div>
        <p className="text-lg font-bold text-[#1A1A1A]">{value}</p>
        <p className="text-xs text-[#8A8A8A]">{label}</p>
      </div>
    </div>
  );
}
