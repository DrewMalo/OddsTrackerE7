import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingCart, Star, CaretDown, CaretUp } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

// Priority books - FanDuel and Hard Rock first, then others
const PRIORITY_BOOKS = ['fanduel', 'hardrockbet', 'hardrockbet_az', 'hardrockbet_fl'];
const BOOK_LABELS = {
  'fanduel': 'FanDuel',
  'hardrockbet': 'Hard Rock',
  'hardrockbet_az': 'Hard Rock AZ',
  'hardrockbet_fl': 'Hard Rock FL',
  'draftkings': 'DraftKings',
  'betmgm': 'BetMGM',
  'betrivers': 'BetRivers',
  'espnbet': 'ESPN BET',
  'bovada': 'Bovada',
  'ballybet': 'Bally Bet',
  'betparx': 'betPARX',
  'betonlineag': 'BetOnline',
  'mybookieag': 'MyBookie',
  'lowvig': 'LowVig',
  'betus': 'BetUS',
  'fliff': 'Fliff',
  'betanysports': 'BetAnything',
};

const BOOK_COLORS = {
  'fanduel': '#1493FF',
  'hardrockbet': '#C8102E',
  'hardrockbet_az': '#C8102E',
  'hardrockbet_fl': '#C8102E',
  'draftkings': '#53D337',
  'betmgm': '#BFA14A',
  'betrivers': '#FFD700',
  'espnbet': '#D62324',
  'bovada': '#CC0000',
};

function formatOdds(price) {
  if (price > 0) return `+${price}`;
  return `${price}`;
}

function getBestOdds(bookmakers, market, outcomeName) {
  let best = null;
  let bestBook = null;
  for (const book of bookmakers) {
    const mkt = book.markets?.find(m => m.key === market);
    if (!mkt) continue;
    const outcome = mkt.outcomes?.find(o => o.name === outcomeName);
    if (!outcome) continue;
    if (best === null || outcome.price > best) {
      best = outcome.price;
      bestBook = book.key;
    }
  }
  return { price: best, book: bestBook };
}

function calcSavings(bestOdds, avgOdds, stake = 100) {
  const toDecimal = (o) => o > 0 ? (o / 100) + 1 : (100 / Math.abs(o)) + 1;
  if (!bestOdds || !avgOdds) return 0;
  return ((toDecimal(bestOdds) - toDecimal(avgOdds)) * stake).toFixed(2);
}

function GameComparison({ game }) {
  const [expanded, setExpanded] = useState(false);
  const [marketView, setMarketView] = useState('h2h');
  
  const bookmakers = game.bookmakers || [];
  
  // Sort bookmakers: priority first, then rest
  const sortedBooks = [...bookmakers].sort((a, b) => {
    const aPriority = PRIORITY_BOOKS.includes(a.key) ? 0 : 1;
    const bPriority = PRIORITY_BOOKS.includes(b.key) ? 0 : 1;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return (BOOK_LABELS[a.key] || a.title).localeCompare(BOOK_LABELS[b.key] || b.title);
  });

  const currentMarket = marketView;
  
  // Get all outcomes for current market
  const outcomes = [];
  for (const book of bookmakers) {
    const mkt = book.markets?.find(m => m.key === currentMarket);
    if (mkt) {
      for (const o of mkt.outcomes) {
        if (!outcomes.find(x => x.name === o.name)) {
          outcomes.push({ name: o.name, point: o.point });
        }
      }
      break;
    }
  }

  const gameTime = new Date(game.commence_time).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="bg-[#141414] border border-[#262626] overflow-hidden" data-testid={`comparison-game-${game.id}`}>
      {/* Game Header */}
      <div 
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-[#1a1a1a] transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-4">
          <span className="text-xs uppercase tracking-[0.2em] text-[#007AFF] font-bold">{game.sport_title || game.sport_key}</span>
          <div>
            <p className="font-bold text-sm">{game.away_team} @ {game.home_team}</p>
            <p className="text-xs text-[#A1A1AA] font-mono">{gameTime}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Best price badge */}
          {outcomes[0] && (() => {
            const best = getBestOdds(bookmakers, currentMarket, outcomes[0].name);
            if (best.book) {
              return (
                <div className="flex items-center gap-1 bg-[#00FF66]/10 border border-[#00FF66]/30 px-2 py-1">
                  <Star size={12} className="text-[#00FF66]" weight="fill" />
                  <span className="text-xs font-mono font-bold text-[#00FF66]">Best: {BOOK_LABELS[best.book] || best.book}</span>
                </div>
              );
            }
            return null;
          })()}
          <span className="text-xs text-[#A1A1AA]">{bookmakers.length} books</span>
          {expanded ? <CaretUp size={16} className="text-[#A1A1AA]" /> : <CaretDown size={16} className="text-[#A1A1AA]" />}
        </div>
      </div>

      {/* Expanded Comparison Table */}
      {expanded && (
        <div className="border-t border-[#262626]">
          {/* Market Tabs */}
          <div className="flex gap-1 p-3 border-b border-[#262626]">
            {['h2h', 'spreads', 'totals'].map(m => (
              <button
                key={m}
                onClick={() => setMarketView(m)}
                data-testid={`market-tab-${m}-${game.id}`}
                className={`px-3 py-1 text-xs font-bold uppercase transition-all ${
                  marketView === m ? 'bg-[#007AFF] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {m === 'h2h' ? 'Moneyline' : m === 'spreads' ? 'Spread' : 'Total'}
              </button>
            ))}
          </div>

          {/* Odds Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#262626]">
                  <th className="text-left px-4 py-2 text-xs uppercase text-[#A1A1AA] font-bold w-40">Sportsbook</th>
                  {outcomes.map(o => (
                    <th key={o.name} className="text-center px-4 py-2 text-xs uppercase text-[#A1A1AA] font-bold">
                      {o.name} {o.point != null ? `(${o.point > 0 ? '+' : ''}${o.point})` : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedBooks.map(book => {
                  const mkt = book.markets?.find(m => m.key === currentMarket);
                  const isPriority = PRIORITY_BOOKS.includes(book.key);
                  return (
                    <tr key={book.key} className={`border-b border-[#262626]/50 ${isPriority ? 'bg-[#0A0A0A]' : ''}`}>
                      <td className="px-4 py-3 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: BOOK_COLORS[book.key] || '#A1A1AA' }} />
                        <span className={`text-sm ${isPriority ? 'font-bold text-white' : 'text-[#A1A1AA]'}`}>
                          {BOOK_LABELS[book.key] || book.title}
                        </span>
                        {isPriority && <Star size={10} className="text-[#FFD700]" weight="fill" />}
                      </td>
                      {outcomes.map(o => {
                        const outcome = mkt?.outcomes?.find(x => x.name === o.name);
                        const best = getBestOdds(bookmakers, currentMarket, o.name);
                        const isBest = outcome && best.price === outcome.price;
                        return (
                          <td key={o.name} className="text-center px-4 py-3">
                            {outcome ? (
                              <span className={`font-mono font-bold ${isBest ? 'text-[#00FF66]' : 'text-white'}`}>
                                {formatOdds(outcome.price)}
                                {outcome.point != null && currentMarket !== 'h2h' && (
                                  <span className="text-[#A1A1AA] ml-1 text-xs">({outcome.point > 0 ? '+' : ''}{outcome.point})</span>
                                )}
                                {isBest && <Star size={10} className="inline ml-1 text-[#00FF66]" weight="fill" />}
                              </span>
                            ) : (
                              <span className="text-[#262626]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Best Price Summary */}
          <div className="p-3 bg-[#0A0A0A] border-t border-[#262626] flex flex-wrap gap-4">
            {outcomes.map(o => {
              const best = getBestOdds(bookmakers, currentMarket, o.name);
              const allPrices = bookmakers.map(b => {
                const mkt = b.markets?.find(m => m.key === currentMarket);
                return mkt?.outcomes?.find(x => x.name === o.name)?.price;
              }).filter(Boolean);
              const avg = allPrices.length > 0 ? Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length) : null;
              const savings = calcSavings(best.price, avg);

              return (
                <div key={o.name} className="flex items-center gap-2">
                  <span className="text-xs text-[#A1A1AA]">{o.name}:</span>
                  <span className="text-xs font-mono font-bold text-[#00FF66]">
                    Best {formatOdds(best.price)} @ {BOOK_LABELS[best.book] || best.book}
                  </span>
                  {parseFloat(savings) > 0 && (
                    <span className="text-xs text-[#007AFF]">(+${savings}/100)</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OddsComparisonPage() {
  const [odds, setOdds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sportFilter, setSportFilter] = useState('all');

  useEffect(() => {
    fetchOdds();
  }, [sportFilter]);

  const fetchOdds = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/odds${sportFilter !== 'all' ? `?sport=${sportFilter}` : ''}`, { withCredentials: true });
      setOdds(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const sports = [
    { key: 'all', label: 'ALL' },
    { key: 'nfl', label: 'NFL' },
    { key: 'nba', label: 'NBA' },
    { key: 'mlb', label: 'MLB' },
    { key: 'nhl', label: 'NHL' },
  ];

  return (
    <div data-testid="odds-comparison-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">ODDS SHOPPING</h1>
          <p className="text-[#A1A1AA] text-sm mt-1">Compare lines across sportsbooks. Find the best price.</p>
        </div>
        <div className="flex items-center gap-2 bg-[#00FF66]/10 border border-[#00FF66]/30 px-3 py-2">
          <ShoppingCart size={16} className="text-[#00FF66]" weight="bold" />
          <span className="text-xs font-mono font-bold text-[#00FF66]">{odds.length} GAMES</span>
        </div>
      </div>

      {/* Priority Books */}
      <div className="flex items-center gap-3 text-xs">
        <span className="text-[#A1A1AA] uppercase tracking-wider">Priority:</span>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#1493FF' }} />
          <span className="text-white font-bold">FanDuel</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#C8102E' }} />
          <span className="text-white font-bold">Hard Rock</span>
        </div>
        <span className="text-[#A1A1AA]">+ {odds[0]?.bookmakers?.length - 2 || '10'}+ more books</span>
      </div>

      {/* Sport Filter */}
      <div className="flex gap-2" data-testid="comparison-sport-filter">
        {sports.map(s => (
          <button
            key={s.key}
            onClick={() => setSportFilter(s.key)}
            data-testid={`comparison-filter-${s.key}`}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
              sportFilter === s.key
                ? 'bg-[#007AFF] text-white'
                : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:border-[#007AFF]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Games */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="w-8 h-8 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : odds.length === 0 ? (
        <div className="bg-[#141414] border border-[#262626] p-8 text-center">
          <p className="text-[#A1A1AA]">No games available for this sport.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {odds.map(game => (
            <GameComparison key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
