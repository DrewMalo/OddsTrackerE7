import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendUp, TrendDown, Trophy, Target, Lightning, ChartLine } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

const COLORS = {
  primary: '#007AFF',
  success: '#00FF66',
  danger: '#FF3B30',
  surface: '#141414',
  border: '#262626',
  muted: '#A1A1AA',
};

const SPORT_COLORS = {
  'americanfootball_nfl': '#007AFF',
  'basketball_nba': '#00FF66',
  'baseball_mlb': '#FF9500',
  'icehockey_nhl': '#AF52DE',
  'nfl': '#007AFF',
  'nba': '#00FF66',
  'mlb': '#FF9500',
  'nhl': '#AF52DE',
};

const SPORT_LABELS = {
  'americanfootball_nfl': 'NFL',
  'basketball_nba': 'NBA',
  'baseball_mlb': 'MLB',
  'icehockey_nhl': 'NHL',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-xs">
      <p className="text-[#A1A1AA] mb-1">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} style={{ color: entry.color }} className="font-mono font-bold">
          {entry.name}: {typeof entry.value === 'number' ? (entry.value >= 0 ? '+' : '') + entry.value.toFixed(2) : entry.value}
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [analyticsRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/analytics`, { withCredentials: true }),
        axios.get(`${API}/api/stats`, { withCredentials: true })
      ]);
      setAnalytics(analyticsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasData = analytics && (analytics.total_resolved > 0 || analytics.sport_breakdown?.length > 0);

  return (
    <div data-testid="analytics-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">ANALYTICS</h1>
        <div className="flex items-center gap-2">
          <ChartLine size={20} className="text-[#007AFF]" />
          <span className="text-xs text-[#A1A1AA] font-mono uppercase">Performance Overview</span>
        </div>
      </div>

      {/* Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4" data-testid="analytics-summary">
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target size={16} className="text-[#007AFF]" />
              <span className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold">Total Bets</span>
            </div>
            <p className="text-2xl font-black font-mono">{stats.total_bets}</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Trophy size={16} className="text-[#00FF66]" />
              <span className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold">Win Rate</span>
            </div>
            <p className="text-2xl font-black font-mono text-[#00FF66]">{stats.win_rate}%</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              {stats.net_pl >= 0 ? <TrendUp size={16} className="text-[#00FF66]" /> : <TrendDown size={16} className="text-[#FF3B30]" />}
              <span className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold">Net P/L</span>
            </div>
            <p className={`text-2xl font-black font-mono ${stats.net_pl >= 0 ? 'text-[#00FF66]' : 'text-[#FF3B30]'}`}>
              ${stats.net_pl >= 0 ? '+' : ''}{stats.net_pl}
            </p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Lightning size={16} className="text-[#007AFF]" />
              <span className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold">Parlays</span>
            </div>
            <p className="text-2xl font-black font-mono">{stats.total_parlays}</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <div className="flex items-center gap-2 mb-2">
              {analytics?.current_streak?.type === 'won' 
                ? <TrendUp size={16} className="text-[#00FF66]" />
                : <TrendDown size={16} className="text-[#FF3B30]" />}
              <span className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold">Streak</span>
            </div>
            <p className={`text-2xl font-black font-mono ${analytics?.current_streak?.type === 'won' ? 'text-[#00FF66]' : analytics?.current_streak?.type === 'lost' ? 'text-[#FF3B30]' : 'text-[#A1A1AA]'}`}>
              {analytics?.current_streak?.count || 0}{analytics?.current_streak?.type === 'won' ? 'W' : analytics?.current_streak?.type === 'lost' ? 'L' : '-'}
            </p>
          </div>
        </div>
      )}

      {!hasData ? (
        <div className="bg-[#141414] border border-[#262626] p-12 text-center">
          <ChartLine size={48} className="text-[#262626] mx-auto mb-4" />
          <h3 className="text-xl font-bold uppercase mb-2">No Data Yet</h3>
          <p className="text-[#A1A1AA] text-sm max-w-md mx-auto">
            Start placing bets and marking them as won/lost to see your performance analytics here. 
            Charts will populate as you track more bets.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cumulative P/L Chart */}
          {analytics.cumulative_pl?.length > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-6 lg:col-span-2" data-testid="pl-chart">
              <h3 className="text-lg font-bold uppercase mb-4">Cumulative Profit/Loss</h3>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={analytics.cumulative_pl}>
                  <defs>
                    <linearGradient id="plGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#007AFF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#007AFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" />
                  <YAxis stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" tickFormatter={(v) => `$${v}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="pl" name="P/L" stroke="#007AFF" fill="url(#plGradient)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Sport Breakdown Bar Chart */}
          {analytics.sport_breakdown?.length > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-6" data-testid="sport-chart">
              <h3 className="text-lg font-bold uppercase mb-4">Performance by Sport</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analytics.sport_breakdown.map(s => ({...s, label: SPORT_LABELS[s.sport] || s.sport}))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="label" stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" />
                  <YAxis stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
                  <Bar dataKey="won" name="Won" fill="#00FF66" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="lost" name="Lost" fill="#FF3B30" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#007AFF" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Market Breakdown */}
          {analytics.market_breakdown?.length > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-6" data-testid="market-chart">
              <h3 className="text-lg font-bold uppercase mb-4">Win Rate by Market</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analytics.market_breakdown.map(m => ({...m, label: m.market === 'h2h' ? 'Moneyline' : m.market === 'spreads' ? 'Spread' : m.market === 'totals' ? 'Totals' : m.market}))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="label" stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" />
                  <YAxis stroke="#A1A1AA" fontSize={11} fontFamily="JetBrains Mono" unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="win_rate" name="Win Rate %" fill="#007AFF" radius={[2, 2, 0, 0]}>
                    {analytics.market_breakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.win_rate >= 50 ? '#00FF66' : '#FF3B30'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Sport Profit Table */}
          {analytics.sport_breakdown?.length > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-6" data-testid="sport-profit-table">
              <h3 className="text-lg font-bold uppercase mb-4">Profit by Sport</h3>
              <div className="space-y-3">
                {analytics.sport_breakdown.map(s => {
                  const winRate = s.total > 0 ? ((s.won / (s.won + s.lost || 1)) * 100).toFixed(1) : '0.0';
                  return (
                    <div key={s.sport} className="flex items-center justify-between bg-[#0A0A0A] border border-[#262626] p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3" style={{ backgroundColor: SPORT_COLORS[s.sport] || '#007AFF' }} />
                        <span className="font-bold text-sm uppercase">{SPORT_LABELS[s.sport] || s.sport}</span>
                      </div>
                      <div className="flex items-center gap-6 text-xs font-mono">
                        <span className="text-[#A1A1AA]">{s.total} bets</span>
                        <span className="text-[#A1A1AA]">{winRate}% win</span>
                        <span className={`font-bold ${s.profit >= 0 ? 'text-[#00FF66]' : 'text-[#FF3B30]'}`}>
                          {s.profit >= 0 ? '+' : ''}${s.profit.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Parlay Performance */}
          {analytics.parlay_stats && analytics.parlay_stats.total > 0 && (
            <div className="bg-[#141414] border border-[#262626] p-6" data-testid="parlay-analytics">
              <h3 className="text-lg font-bold uppercase mb-4">Parlay Performance</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">Total Parlays</p>
                  <p className="text-xl font-black font-mono">{analytics.parlay_stats.total}</p>
                </div>
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">Win Rate</p>
                  <p className="text-xl font-black font-mono text-[#00FF66]">
                    {analytics.parlay_stats.total > 0 
                      ? ((analytics.parlay_stats.won / (analytics.parlay_stats.won + analytics.parlay_stats.lost || 1)) * 100).toFixed(1)
                      : '0'}%
                  </p>
                </div>
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">Total Staked</p>
                  <p className="text-xl font-black font-mono">${analytics.parlay_stats.total_staked}</p>
                </div>
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">Total Won</p>
                  <p className="text-xl font-black font-mono text-[#00FF66]">${analytics.parlay_stats.total_won}</p>
                </div>
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">Avg Legs</p>
                  <p className="text-xl font-black font-mono">{analytics.parlay_stats.avg_legs}</p>
                </div>
                <div className="bg-[#0A0A0A] border border-[#262626] p-3 text-center">
                  <p className="text-xs text-[#A1A1AA] uppercase mb-1">ROI</p>
                  <p className={`text-xl font-black font-mono ${
                    (analytics.parlay_stats.total_won - analytics.parlay_stats.total_staked) >= 0 ? 'text-[#00FF66]' : 'text-[#FF3B30]'
                  }`}>
                    {analytics.parlay_stats.total_staked > 0 
                      ? (((analytics.parlay_stats.total_won - analytics.parlay_stats.total_staked) / analytics.parlay_stats.total_staked) * 100).toFixed(1)
                      : '0'}%
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
