import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash, Check, X, Clock } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function BetTrackerPage() {
  const [bets, setBets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => { fetchBets(); }, []);

  const fetchBets = async () => {
    try {
      const res = await axios.get(`${API}/api/bets`, { withCredentials: true });
      setBets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.patch(`${API}/api/bets/${id}`, { status }, { withCredentials: true });
      fetchBets();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteBet = async (id) => {
    try {
      await axios.delete(`${API}/api/bets/${id}`, { withCredentials: true });
      fetchBets();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredBets = filter === 'all' ? bets : bets.filter(b => b.status === filter);
  
  const totalStaked = bets.reduce((s, b) => s + b.stake, 0);
  const totalWon = bets.filter(b => b.status === 'won').reduce((s, b) => s + b.potential_payout, 0);
  const totalLost = bets.filter(b => b.status === 'lost').reduce((s, b) => s + b.stake, 0);
  const netPL = totalWon - totalLost - bets.filter(b => b.status === 'won').reduce((s, b) => s + b.stake, 0);

  const formatOdds = (price) => price > 0 ? `+${price}` : `${price}`;
  const filters = ['all', 'pending', 'won', 'lost'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="bet-tracker-page" className="space-y-6">
      <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">BET TRACKER</h1>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#141414] border border-[#262626] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-1">Total Bets</p>
          <p className="text-2xl font-black font-mono">{bets.length}</p>
        </div>
        <div className="bg-[#141414] border border-[#262626] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-1">Staked</p>
          <p className="text-2xl font-black font-mono">${totalStaked.toFixed(2)}</p>
        </div>
        <div className="bg-[#141414] border border-[#262626] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-1">Won</p>
          <p className="text-2xl font-black font-mono text-[#00FF66]">${totalWon.toFixed(2)}</p>
        </div>
        <div className="bg-[#141414] border border-[#262626] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-1">Net P/L</p>
          <p className={`text-2xl font-black font-mono ${netPL >= 0 ? 'text-[#00FF66]' : 'text-[#FF3B30]'}`}>
            {netPL >= 0 ? '+' : ''}${netPL.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2" data-testid="bet-filter">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            data-testid={`bet-filter-${f}`}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wide transition-all ${
              filter === f
                ? 'bg-[#007AFF] text-white'
                : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:border-[#007AFF]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Bets Table */}
      {filteredBets.length === 0 ? (
        <div className="bg-[#141414] border border-[#262626] p-8 text-center">
          <p className="text-[#A1A1AA]">{bets.length === 0 ? 'No bets tracked yet. Place bets from the Parlay Builder or Dashboard.' : 'No bets match this filter.'}</p>
        </div>
      ) : (
        <div className="space-y-2" data-testid="bets-list">
          {filteredBets.map(bet => (
            <div key={bet.id} className="bg-[#141414] border border-[#262626] p-4 flex items-center gap-4" data-testid={`bet-item-${bet.id}`}>
              <div className={`w-2 h-12 ${
                bet.status === 'won' ? 'bg-[#00FF66]' :
                bet.status === 'lost' ? 'bg-[#FF3B30]' :
                'bg-[#007AFF]'
              }`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-[0.1em] text-[#007AFF] font-bold">{bet.sport}</span>
                  <span className="text-xs text-[#A1A1AA]">{bet.market === 'h2h' ? 'ML' : bet.market}</span>
                </div>
                <p className="font-bold text-sm truncate">{bet.pick} {bet.point ? `(${bet.point > 0 ? '+' : ''}${bet.point})` : ''}</p>
                <p className="text-xs text-[#A1A1AA]">{bet.away_team} @ {bet.home_team}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-bold">{formatOdds(bet.odds)}</p>
                <p className="text-xs text-[#A1A1AA]">${bet.stake} → ${bet.potential_payout}</p>
              </div>
              <div className="flex items-center gap-1">
                {bet.status === 'pending' && (
                  <>
                    <button onClick={() => updateStatus(bet.id, 'won')} className="p-1.5 bg-[#00FF66]/10 text-[#00FF66] hover:bg-[#00FF66]/20 transition-colors" data-testid={`mark-won-${bet.id}`}>
                      <Check size={14} weight="bold" />
                    </button>
                    <button onClick={() => updateStatus(bet.id, 'lost')} className="p-1.5 bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30]/20 transition-colors" data-testid={`mark-lost-${bet.id}`}>
                      <X size={14} weight="bold" />
                    </button>
                  </>
                )}
                <button onClick={() => deleteBet(bet.id)} className="p-1.5 text-[#A1A1AA] hover:text-[#FF3B30] transition-colors" data-testid={`delete-bet-${bet.id}`}>
                  <Trash size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
