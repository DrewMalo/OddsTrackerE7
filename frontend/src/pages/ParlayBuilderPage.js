import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Lightning, Trash, Plus, ShareNetwork, Check } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

function ParlayItem({ parlay, onDelete, onShare }) {
  const [shared, setShared] = useState(false);
  
  const handleShare = async () => {
    const shareId = await onShare(parlay.id);
    if (shareId) setShared(true);
    setTimeout(() => setShared(false), 3000);
  };

  return (
    <div className="bg-[#0A0A0A] border border-[#262626] p-3 flex items-center justify-between" data-testid={`parlay-item-${parlay.id}`}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{parlay.name}</p>
        <p className="text-xs text-[#A1A1AA]">${parlay.stake} to win ${parlay.potential_payout}</p>
      </div>
      <div className="flex items-center gap-2 ml-2">
        <span className={`text-xs font-bold uppercase px-2 py-0.5 ${
          parlay.status === 'won' ? 'bg-[#00FF66]/20 text-[#00FF66]' :
          parlay.status === 'lost' ? 'bg-[#FF3B30]/20 text-[#FF3B30]' :
          'bg-[#007AFF]/20 text-[#007AFF]'
        }`}>{parlay.status}</span>
        <button 
          onClick={handleShare} 
          data-testid={`share-parlay-${parlay.id}`}
          className={`p-1 transition-colors ${shared ? 'text-[#00FF66]' : 'text-[#A1A1AA] hover:text-[#007AFF]'}`}
          title={shared ? 'Link copied!' : 'Share parlay'}
        >
          {shared ? <Check size={14} weight="bold" /> : <ShareNetwork size={14} />}
        </button>
        <button onClick={() => onDelete(parlay.id)} className="p-1 text-[#A1A1AA] hover:text-[#FF3B30] transition-colors" data-testid={`delete-parlay-${parlay.id}`}>
          <Trash size={14} />
        </button>
      </div>
    </div>
  );
}

function PropEventCard({ event, book, propLabels, addLeg, formatOdds }) {
  const [activeMarket, setActiveMarket] = useState(book.markets?.[0]?.key || 'player_points');
  const currentMarket = book.markets?.find(m => m.key === activeMarket);

  return (
    <div className="bg-[#141414] border border-[#262626] p-4" data-testid={`props-event-${event.id}`}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#00FF66] font-bold">PLAYER PROPS</span>
          <p className="font-bold text-sm mt-1">{event.away_team} @ {event.home_team}</p>
        </div>
        <span className="text-xs text-[#A1A1AA] bg-[#0A0A0A] border border-[#262626] px-2 py-1">via {book.title}</span>
      </div>

      {/* Market Sub-Tabs */}
      <div className="flex gap-1 mb-3 flex-wrap">
        {book.markets?.map(market => (
          <button
            key={market.key}
            onClick={() => setActiveMarket(market.key)}
            className={`px-3 py-1.5 text-xs font-bold uppercase transition-all ${
              activeMarket === market.key
                ? 'bg-[#00FF66] text-black'
                : 'bg-[#0A0A0A] border border-[#262626] text-[#A1A1AA] hover:border-[#00FF66]'
            }`}
          >
            {propLabels[market.key] || market.key}
          </button>
        ))}
      </div>

      {/* Prop Outcomes */}
      {currentMarket && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          {currentMarket.outcomes?.map((o, idx) => (
            <button
              key={`${o.description}-${o.name}-${idx}`}
              onClick={() => addLeg(event, currentMarket.key, o)}
              data-testid={`add-prop-${currentMarket.key}-${idx}`}
              className="bg-[#0A0A0A] border border-[#262626] hover:border-[#00FF66] transition-all px-3 py-2 text-left flex items-center justify-between"
            >
              <div className="flex-1 min-w-0">
                <span className="text-xs text-white font-medium truncate block">{o.description}</span>
                <span className="text-xs text-[#A1A1AA]">{o.name} {o.point}</span>
              </div>
              <span className={`font-mono text-sm font-bold ml-2 ${o.price > 0 ? 'text-[#00FF66]' : 'text-white'}`}>
                {formatOdds(o.price)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ParlayBuilderPage() {
  const [odds, setOdds] = useState([]);
  const [parlayLegs, setParlayLegs] = useState([]);
  const [stake, setStake] = useState(10);
  const [parlays, setParlays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sportFilter, setSportFilter] = useState('nba');
  const [viewTab, setViewTab] = useState('games'); // 'games' or 'props'
  const [props, setProps] = useState([]);
  const [propsLoading, setPropsLoading] = useState(false);

  useEffect(() => {
    fetchOdds();
    fetchParlays();
    if (sportFilter !== 'all') {
      fetchProps();
    }
  }, [sportFilter]);

  const fetchOdds = async () => {
    try {
      const res = await axios.get(`${API}/api/odds${sportFilter !== 'all' ? `?sport=${sportFilter}` : ''}`, { withCredentials: true });
      setOdds(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProps = async () => {
    if (sportFilter === 'all') return;
    setPropsLoading(true);
    try {
      const res = await axios.get(`${API}/api/props/${sportFilter}`, { withCredentials: true });
      setProps(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setPropsLoading(false);
    }
  };

  const fetchParlays = async () => {
    try {
      const res = await axios.get(`${API}/api/parlays`, { withCredentials: true });
      setParlays(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const addLeg = (game, market, outcome) => {
    const legKey = `${game.id}_${market}_${outcome.name}_${outcome.description || ''}`;
    const exists = parlayLegs.find(l => l._key === legKey);
    if (exists) return;
    
    const leg = {
      _key: legKey,
      game_id: game.id,
      sport: game.sport_key,
      home_team: game.home_team,
      away_team: game.away_team,
      market,
      pick: outcome.description ? `${outcome.description} ${outcome.name} ${outcome.point || ''}`.trim() : outcome.name,
      odds: outcome.price,
      point: outcome.point || null
    };
    setParlayLegs([...parlayLegs, leg]);
  };

  const removeLeg = (index) => {
    setParlayLegs(parlayLegs.filter((_, i) => i !== index));
  };

  const americanToDecimal = (odds) => {
    if (odds > 0) return (odds / 100) + 1;
    return (100 / Math.abs(odds)) + 1;
  };

  const combinedOdds = parlayLegs.reduce((acc, leg) => acc * americanToDecimal(leg.odds), 1);
  const potentialPayout = (stake * combinedOdds).toFixed(2);

  const submitParlay = async () => {
    if (parlayLegs.length < 2) return;
    try {
      await axios.post(`${API}/api/parlays`, {
        legs: parlayLegs,
        stake: parseFloat(stake)
      }, { withCredentials: true });
      toast.success('Parlay placed!', { description: `$${stake} stake, potential payout: $${potentialPayout}` });
      setParlayLegs([]);
      fetchParlays();
    } catch (err) {
      toast.error('Failed to place parlay');
      console.error(err);
    }
  };

  const deleteParlay = async (id) => {
    try {
      await axios.delete(`${API}/api/parlays/${id}`, { withCredentials: true });
      fetchParlays();
    } catch (err) {
      console.error(err);
    }
  };

  const shareParlay = async (id) => {
    try {
      const res = await axios.post(`${API}/api/parlays/${id}/share`, {}, { withCredentials: true });
      const shareUrl = `${window.location.origin}/shared/${res.data.share_id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch { /* clipboard not available in some contexts */ }
      toast.success('Share link copied to clipboard!', { description: shareUrl });
      return res.data.share_id;
    } catch (err) {
      toast.error('Failed to share parlay');
      console.error(err);
      return null;
    }
  };

  const formatOdds = (price) => price > 0 ? `+${price}` : `${price}`;

  const sports = [
    { key: 'all', label: 'ALL' },
    { key: 'nfl', label: 'NFL' },
    { key: 'nba', label: 'NBA' },
    { key: 'mlb', label: 'MLB' },
    { key: 'nhl', label: 'NHL' },
  ];

  return (
    <div data-testid="parlay-builder-page" className="space-y-6">
      <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">PARLAY BUILDER</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Games Column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Sport Filter */}
          <div className="flex gap-2 flex-wrap">
            {sports.map(s => (
              <button
                key={s.key}
                onClick={() => setSportFilter(s.key)}
                data-testid={`parlay-filter-${s.key}`}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition-all ${
                  sportFilter === s.key
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:border-[#007AFF]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Games / Props Toggle */}
          <div className="flex gap-1 bg-[#0A0A0A] border border-[#262626] p-1 w-fit" data-testid="view-toggle">
            <button
              onClick={() => setViewTab('games')}
              data-testid="tab-games"
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
                viewTab === 'games' ? 'bg-[#007AFF] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Games
            </button>
            <button
              onClick={() => setViewTab('props')}
              data-testid="tab-props"
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
                viewTab === 'props' ? 'bg-[#00FF66] text-black' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Player Props
            </button>
          </div>

          {/* Content */}
          {viewTab === 'games' ? (
            <>
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-6 h-6 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
            <div className="space-y-3">
              {odds.map(game => {
                const bookmaker = game.bookmakers?.[0];
                const h2h = bookmaker?.markets?.find(m => m.key === 'h2h');
                const spreads = bookmaker?.markets?.find(m => m.key === 'spreads');
                const totals = bookmaker?.markets?.find(m => m.key === 'totals');

                return (
                  <div key={game.id} className="bg-[#141414] border border-[#262626] p-4" data-testid={`parlay-game-${game.id}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs uppercase tracking-[0.2em] text-[#007AFF] font-bold">{game.sport_title || game.sport_key}</span>
                      <span className="text-xs text-[#A1A1AA] font-mono">
                        {new Date(game.commence_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="font-bold text-sm mb-3">{game.away_team} @ {game.home_team}</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {/* Moneyline */}
                      {h2h && (
                        <div>
                          <p className="text-xs text-[#A1A1AA] mb-1">Moneyline</p>
                          <div className="flex gap-1">
                            {h2h.outcomes.map(o => (
                              <button
                                key={o.name}
                                onClick={() => addLeg(game, 'h2h', o)}
                                data-testid={`add-leg-h2h-${game.id}-${o.name}`}
                                className="flex-1 bg-[#0A0A0A] border border-[#262626] hover:border-[#00FF66] transition-all px-2 py-2 text-center"
                              >
                                <span className="text-xs text-[#A1A1AA] block truncate">{o.name.split(' ').pop()}</span>
                                <span className="font-mono text-sm font-bold">{formatOdds(o.price)}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Spread */}
                      {spreads && (
                        <div>
                          <p className="text-xs text-[#A1A1AA] mb-1">Spread</p>
                          <div className="flex gap-1">
                            {spreads.outcomes.map(o => (
                              <button
                                key={o.name}
                                onClick={() => addLeg(game, 'spreads', o)}
                                data-testid={`add-leg-spread-${game.id}-${o.name}`}
                                className="flex-1 bg-[#0A0A0A] border border-[#262626] hover:border-[#00FF66] transition-all px-2 py-2 text-center"
                              >
                                <span className="text-xs text-[#A1A1AA] block">{o.point > 0 ? '+' : ''}{o.point}</span>
                                <span className="font-mono text-sm font-bold">{formatOdds(o.price)}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Totals */}
                      {totals && (
                        <div>
                          <p className="text-xs text-[#A1A1AA] mb-1">Total ({totals.outcomes[0]?.point})</p>
                          <div className="flex gap-1">
                            {totals.outcomes.map(o => (
                              <button
                                key={o.name}
                                onClick={() => addLeg(game, 'totals', o)}
                                data-testid={`add-leg-total-${game.id}-${o.name}`}
                                className="flex-1 bg-[#0A0A0A] border border-[#262626] hover:border-[#00FF66] transition-all px-2 py-2 text-center"
                              >
                                <span className="text-xs text-[#A1A1AA] block">{o.name}</span>
                                <span className="font-mono text-sm font-bold">{formatOdds(o.price)}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
            </>
          ) : (
            /* Player Props Tab */
            <div className="space-y-4" data-testid="props-section">
              {sportFilter === 'all' ? (
                <div className="bg-[#141414] border border-[#262626] p-6 text-center">
                  <p className="text-[#A1A1AA] text-sm">Select a specific sport (NBA, MLB, NHL) to view player props.</p>
                </div>
              ) : propsLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-6 h-6 border-2 border-[#00FF66] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : props.length === 0 ? (
                <div className="bg-[#141414] border border-[#262626] p-6 text-center">
                  <p className="text-[#A1A1AA] text-sm">No player props available for this sport right now.</p>
                </div>
              ) : (
                props.map(event => {
                  const bookmakers = event.bookmakers || [];
                  // Prioritize FanDuel, then DraftKings
                  const book = bookmakers.find(b => b.key === 'fanduel') || bookmakers.find(b => b.key === 'draftkings') || bookmakers[0];
                  if (!book) return null;

                  const PROP_LABELS = {
                    'player_points': 'Points',
                    'player_rebounds': 'Rebounds',
                    'player_assists': 'Assists',
                    'player_threes': '3-Pointers',
                    'player_blocks_steals': 'Blks+Stls',
                  };

                  return (
                    <PropEventCard key={event.id} event={event} book={book} propLabels={PROP_LABELS} addLeg={addLeg} formatOdds={formatOdds} />
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Parlay Slip Column */}
        <div className="space-y-4">
          <div className="bg-[#141414] border border-[#262626] p-4 sticky top-4" data-testid="parlay-slip">
            <div className="flex items-center gap-2 mb-4">
              <Lightning size={20} className="text-[#00FF66]" weight="bold" />
              <h3 className="text-lg font-bold uppercase">Parlay Slip</h3>
              <span className="ml-auto bg-[#007AFF] text-white text-xs px-2 py-0.5 font-bold">{parlayLegs.length}</span>
            </div>

            {parlayLegs.length === 0 ? (
              <p className="text-[#A1A1AA] text-sm text-center py-8">Select picks from games to build your parlay</p>
            ) : (
              <div className="space-y-2 mb-4">
                {parlayLegs.map((leg, idx) => (
                  <div key={idx} className="bg-[#0A0A0A] border-l-4 border-l-[#00FF66] border border-[#262626] p-3 flex justify-between items-center" data-testid={`parlay-leg-${idx}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#A1A1AA]">{leg.market === 'h2h' ? 'ML' : leg.market === 'spreads' ? 'Spread' : 'Total'}</p>
                      <p className="text-sm font-bold truncate">{leg.pick} {leg.point ? `(${leg.point > 0 ? '+' : ''}${leg.point})` : ''}</p>
                      <p className="text-xs text-[#A1A1AA] truncate">{leg.away_team} @ {leg.home_team}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <span className="font-mono text-sm font-bold text-[#00FF66]">{formatOdds(leg.odds)}</span>
                      <button onClick={() => removeLeg(idx)} className="text-[#FF3B30] hover:text-white transition-colors" data-testid={`remove-leg-${idx}`}>
                        <Trash size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {parlayLegs.length >= 2 && (
              <div className="border-t border-[#262626] pt-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A1A1AA]">Combined Odds:</span>
                  <span className="font-mono font-bold">{combinedOdds.toFixed(2)}x</span>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold block mb-1">Stake ($)</label>
                  <input
                    data-testid="parlay-stake-input"
                    type="number"
                    value={stake}
                    onChange={(e) => setStake(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#262626] text-white px-3 py-2 font-mono focus:ring-1 focus:ring-[#007AFF] focus:border-[#007AFF] rounded-none outline-none"
                    min="1"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#A1A1AA]">Potential Payout:</span>
                  <span className="text-xl font-black font-mono text-[#00FF66]">${potentialPayout}</span>
                </div>
                <button
                  onClick={submitParlay}
                  data-testid="place-parlay-button"
                  className="w-full bg-[#00FF66] text-black font-black uppercase tracking-wide hover:bg-[#33FF85] transition-colors px-6 py-3"
                >
                  Place Parlay
                </button>
              </div>
            )}
          </div>

          {/* Recent Parlays */}
          {parlays.length > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-4" data-testid="recent-parlays">
              <h4 className="text-sm font-bold uppercase mb-3">Recent Parlays</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {parlays.slice(0, 5).map(p => (
                  <ParlayItem key={p.id} parlay={p} onDelete={deleteParlay} onShare={shareParlay} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
