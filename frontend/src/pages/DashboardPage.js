import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendUp, TrendDown, Timer, Trophy, CurrencyDollar } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function DashboardPage() {
  const [odds, setOdds] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sportFilter, setSportFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, [sportFilter]);

  const fetchData = async () => {
    try {
      const [oddsRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/odds${sportFilter !== 'all' ? `?sport=${sportFilter}` : ''}`, { withCredentials: true }),
        axios.get(`${API}/api/stats`, { withCredentials: true })
      ]);
      setOdds(oddsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatOdds = (price) => {
    if (price > 0) return `+${price}`;
    return `${price}`;
  };

  const sports = [
    { key: 'all', label: 'ALL' },
    { key: 'nfl', label: 'NFL' },
    { key: 'nba', label: 'NBA' },
    { key: 'mlb', label: 'MLB' },
    { key: 'nhl', label: 'NHL' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">DASHBOARD</h1>
        <div className="text-xs text-[#A1A1AA] font-mono">LIVE</div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="stats-grid">
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Trophy size={16} className="text-[#00FF66]" />
              <span className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold">Win Rate</span>
            </div>
            <p className="text-2xl font-black font-mono">{stats.win_rate}%</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <CurrencyDollar size={16} className="text-[#007AFF]" />
              <span className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold">Net P/L</span>
            </div>
            <p className={`text-2xl font-black font-mono ${stats.net_pl >= 0 ? 'text-[#00FF66]' : 'text-[#FF3B30]'}`}>
              {stats.net_pl >= 0 ? '+' : ''}{stats.net_pl}
            </p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendUp size={16} className="text-[#00FF66]" />
              <span className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold">Won</span>
            </div>
            <p className="text-2xl font-black font-mono">{stats.won_bets}</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Timer size={16} className="text-[#A1A1AA]" />
              <span className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold">Pending</span>
            </div>
            <p className="text-2xl font-black font-mono">{stats.pending_bets}</p>
          </div>
        </div>
      )}

      {/* Sport Filter */}
      <div className="flex gap-2" data-testid="sport-filter">
        {sports.map(s => (
          <button
            key={s.key}
            onClick={() => setSportFilter(s.key)}
            data-testid={`filter-${s.key}`}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
              sportFilter === s.key
                ? 'bg-[#007AFF] text-white'
                : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:border-[#007AFF] hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Games List */}
      <div className="space-y-3" data-testid="odds-list">
        {odds.length === 0 ? (
          <div className="bg-[#141414] border border-[#262626] p-8 text-center">
            <p className="text-[#A1A1AA]">No games available for this sport right now.</p>
          </div>
        ) : (
          odds.map((game) => {
            // Find best odds across all bookmakers for each market
            const getBest = (market, outcomeName) => {
              let best = null;
              let bestBook = null;
              for (const book of game.bookmakers || []) {
                const mkt = book.markets?.find(m => m.key === market);
                if (!mkt) continue;
                const outcome = mkt.outcomes?.find(o => o.name === outcomeName);
                if (!outcome) continue;
                if (best === null || outcome.price > best) {
                  best = outcome.price;
                  bestBook = book.title || book.key;
                }
              }
              return { price: best, book: bestBook };
            };

            // Use first bookmaker data for structure, but show best prices
            const bookmaker = game.bookmakers?.[0];
            const h2h = bookmaker?.markets?.find(m => m.key === 'h2h');
            const spreads = bookmaker?.markets?.find(m => m.key === 'spreads');
            const totals = bookmaker?.markets?.find(m => m.key === 'totals');
            const gameTime = new Date(game.commence_time).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
            const numBooks = game.bookmakers?.length || 0;

            return (
              <div key={game.id} className="bg-[#141414] border border-[#262626] p-4 hover:border-[#262626] transition-all" data-testid={`game-card-${game.id}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs uppercase tracking-[0.2em] text-[#007AFF] font-bold">{game.sport_title || game.sport_key}</span>
                    {numBooks > 1 && <span className="text-xs text-[#A1A1AA] bg-[#0A0A0A] border border-[#262626] px-2 py-0.5">{numBooks} books</span>}
                  </div>
                  <span className="text-xs text-[#A1A1AA] font-mono">{gameTime}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  {/* Teams */}
                  <div>
                    <p className="font-bold text-sm">{game.away_team}</p>
                    <p className="font-bold text-sm text-[#A1A1AA]">@ {game.home_team}</p>
                  </div>
                  {/* Moneyline */}
                  <div className="text-center">
                    <p className="text-xs text-[#A1A1AA] uppercase mb-1">Moneyline</p>
                    {h2h && (
                      <div className="flex justify-center gap-4">
                        {h2h.outcomes.map(o => {
                          const best = getBest('h2h', o.name);
                          return (
                            <div key={o.name} className="text-center">
                              <span className={`font-mono text-sm font-bold ${best.price > 0 ? 'text-[#00FF66]' : 'text-white'}`}>
                                {formatOdds(best.price || o.price)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {/* Spread */}
                  <div className="text-center">
                    <p className="text-xs text-[#A1A1AA] uppercase mb-1">Spread</p>
                    {spreads && (
                      <div className="flex justify-center gap-4">
                        {spreads.outcomes.map(o => (
                          <span key={o.name} className="font-mono text-sm">
                            {o.point > 0 ? '+' : ''}{o.point} ({formatOdds(o.price)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Totals */}
                  <div className="text-center">
                    <p className="text-xs text-[#A1A1AA] uppercase mb-1">Total</p>
                    {totals && (
                      <div className="flex justify-center gap-4">
                        {totals.outcomes.map(o => (
                          <span key={o.name} className="font-mono text-sm">
                            {o.name[0]} {o.point} ({formatOdds(o.price)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
