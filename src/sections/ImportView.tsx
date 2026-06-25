import { useState } from 'react';
import { useAppActions } from '@/context/AppStateContext';
import { useChessCom } from '@/hooks/useChessCom';
import { useLichess } from '@/hooks/useLichess';
import { Link, FileText, Search, Loader2, ChevronRight, Trophy, Zap, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Game } from '@/types/chess';

export default function ImportView() {
  const [activeTab, setActiveTab] = useState<'chesscom' | 'lichess' | 'pgn'>('chesscom');
  const { setCurrentGame } = useAppActions();

  return (
    <div className="min-h-[calc(100vh-64px)] relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: 'url(/wood-texture.jpg)', backgroundSize: 'cover' }}
      />
      
      {/* Hero Section */}
      <div className="relative max-w-7xl mx-auto px-4 pt-12 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-12"
        >
          {/* Knight Image */}
          <div className="flex justify-center mb-6">
            <div className="relative w-32 h-32">
              <img
                src="/hero-knight.jpg"
                alt="Chess Knight"
                className="w-full h-full object-cover rounded-2xl shadow-xl"
              />
              <div className="absolute inset-0 rounded-2xl ring-2 ring-[#C9A84C]/20" />
            </div>
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-[#1E110A] mb-3 font-serif">
            ChessVault <span className="text-[#C9A84C]">Analytics</span>
          </h1>
          <p className="text-lg text-[#5C5C5C] max-w-xl mx-auto mb-2">
            Deep analysis. Zero cost. Your games, understood.
          </p>
          <p className="text-sm text-[#8A8A8A]">
            Import from Chess.com, Lichess, or upload a PGN file
          </p>
        </motion.div>

        {/* Feature Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-4 mb-10"
        >
          <FeatureBadge icon={<Zap className="w-3.5 h-3.5" />} text="Stockfish Engine" />
          <FeatureBadge icon={<Trophy className="w-3.5 h-3.5" />} text="Tactical Training" />
          <FeatureBadge icon={<Globe className="w-3.5 h-3.5" />} text="Share Cards" />
        </motion.div>

        {/* Import Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="max-w-4xl mx-auto"
        >
          {/* Tabs */}
          <div className="flex justify-center gap-2 mb-6">
            {(['chesscom', 'lichess', 'pgn'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  activeTab === tab
                    ? 'bg-[#1E110A] text-[#E8D5A3] shadow-lg'
                    : 'bg-white text-[#5C5C5C] hover:bg-[#EAE3D7] shadow-sm'
                }`}
              >
                {tab === 'chesscom' && <Globe className="w-4 h-4" />}
                {tab === 'lichess' && <Zap className="w-4 h-4" />}
                {tab === 'pgn' && <FileText className="w-4 h-4" />}
                {tab === 'chesscom' ? 'Chess.com' : tab === 'lichess' ? 'Lichess' : 'PGN Upload'}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-2xl shadow-xl border border-[#2C1810]/8 overflow-hidden">
            {activeTab === 'chesscom' && <ChessComPanel onSelectGame={setCurrentGame} />}
            {activeTab === 'lichess' && <LichessPanel onSelectGame={setCurrentGame} />}
            {activeTab === 'pgn' && <PGNPanel onSelectGame={setCurrentGame} />}
          </div>
        </motion.div>

        {/* Footer note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-xs text-[#8A8A8A] mt-8"
        >
          All analysis runs locally in your browser. No games are stored on any server.
        </motion.p>
      </div>
    </div>
  );
}

function FeatureBadge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/80 backdrop-blur-sm rounded-full border border-[#2C1810]/8 shadow-sm">
      <span className="text-[#C9A84C]">{icon}</span>
      <span className="text-xs font-medium text-[#5C5C5C]">{text}</span>
    </div>
  );
}

function ChessComPanel({ onSelectGame }: { onSelectGame: (game: Game) => void }) {
  const [username, setUsername] = useState('');
  const { games, loading, error, fetchGames } = useChessCom();

  const handleSearch = () => {
    if (username.trim()) {
      fetchGames(username.trim());
    }
  };

  return (
    <div className="p-6">
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Enter Chess.com username"
            className="w-full px-4 py-3 pl-11 bg-[#F5F0E8] border border-[#2C1810]/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C]/30 focus:border-[#C9A84C] transition-all"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A8A8A]" />
        </div>
        <button
          onClick={handleSearch}
          disabled={loading || !username.trim()}
          className="px-6 py-3 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm font-medium hover:bg-[#2C1810] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link className="w-4 h-4" />}
          Fetch
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
          {error}
        </div>
      )}

      <GameList games={games} onSelect={onSelectGame} />
    </div>
  );
}

function LichessPanel({ onSelectGame }: { onSelectGame: (game: Game) => void }) {
  const [username, setUsername] = useState('');
  const { games, loading, error, fetchGames } = useLichess();

  const handleSearch = () => {
    if (username.trim()) {
      fetchGames(username.trim());
    }
  };

  return (
    <div className="p-6">
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Enter Lichess username"
            className="w-full px-4 py-3 pl-11 bg-[#F5F0E8] border border-[#2C1810]/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C9A84C]/30 focus:border-[#C9A84C] transition-all"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A8A8A]" />
        </div>
        <button
          onClick={handleSearch}
          disabled={loading || !username.trim()}
          className="px-6 py-3 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm font-medium hover:bg-[#2C1810] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link className="w-4 h-4" />}
          Fetch
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-4">
          {error}
        </div>
      )}

      <GameList games={games} onSelect={onSelectGame} />
    </div>
  );
}

function PGNPanel({ onSelectGame }: { onSelectGame: (game: Game) => void }) {
  const [pgnText, setPgnText] = useState('');

  const handleLoad = () => {
    if (!pgnText.trim()) return;
    
    const game: Game = {
      id: Date.now().toString(),
      white: 'White',
      whiteRating: 0,
      black: 'Black',
      blackRating: 0,
      result: '*',
      date: new Date().toISOString().split('T')[0],
      pgn: pgnText,
      moves: [],
      fen: '',
      source: 'pgn',
    };
    
    onSelectGame(game);
  };

  return (
    <div className="p-6">
      <textarea
        value={pgnText}
        onChange={(e) => setPgnText(e.target.value)}
        placeholder="Paste PGN text here...&#10;[Event 'Game']&#10;[White 'Player1']&#10;[Black 'Player2']&#10;1. e4 e5 2. Nf3 Nc6 ..."
        className="w-full h-48 px-4 py-3 bg-[#F5F0E8] border border-[#2C1810]/10 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C9A84C]/30 focus:border-[#C9A84C] transition-all resize-none"
      />

      <button
        onClick={handleLoad}
        disabled={!pgnText.trim()}
        className="mt-4 w-full py-3 bg-[#1E110A] text-[#E8D5A3] rounded-xl text-sm font-medium hover:bg-[#2C1810] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
      >
        <FileText className="w-4 h-4" />
        Load Game
      </button>
    </div>
  );
}

function GameList({ games, onSelect }: { games: Game[]; onSelect: (game: Game) => void }) {
  if (games.length === 0) return null;

  return (
    <div className="border border-[#2C1810]/8 rounded-xl overflow-hidden">
      <div className="bg-[#F5F0E8] px-4 py-2.5 border-b border-[#2C1810]/8 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#5C5C5C] uppercase tracking-wider">
          Recent Games
        </span>
        <span className="text-xs text-[#8A8A8A]">{games.length} found</span>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {games.slice(0, 20).map((game, i) => (
          <motion.button
            key={game.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => onSelect(game)}
            className="w-full flex items-center gap-4 px-4 py-3 hover:bg-[#F5F0E8] border-b border-[#2C1810]/5 last:border-0 transition-colors text-left group"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-[#1A1A1A] truncate">
                  {game.white}
                </span>
                <span className="text-[#8A8A8A] text-xs">({game.whiteRating})</span>
                <span className="text-[#8A8A8A]">vs</span>
                <span className="font-medium text-[#1A1A1A] truncate">
                  {game.black}
                </span>
                <span className="text-[#8A8A8A] text-xs">({game.blackRating})</span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  game.result === '1-0' ? 'bg-green-100 text-green-700' :
                  game.result === '0-1' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {game.result === '1-0' ? '1-0' : game.result === '0-1' ? '0-1' : '½-½'}
                </span>
                <span className="text-xs text-[#8A8A8A]">{game.date}</span>
                <span className="text-xs text-[#8A8A8A]">{game.timeControl}</span>
                {game.opening && (
                  <span className="text-xs text-[#C9A84C] truncate">{game.opening}</span>
                )}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8A8A8A] group-hover:text-[#C9A84C] transition-colors shrink-0" />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
