import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Lightning, Eye, Copy, Trophy, Clock, X as XIcon, ShareNetwork } from '@phosphor-icons/react';
import { useAuth } from '../contexts/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

const SPORT_LABELS = {
  'americanfootball_nfl': 'NFL', 'basketball_nba': 'NBA', 'baseball_mlb': 'MLB', 'icehockey_nhl': 'NHL',
  'nfl': 'NFL', 'nba': 'NBA', 'mlb': 'MLB', 'nhl': 'NHL',
};

export default function SharedParlayPage() {
  const { shareId } = useParams();
  const { user } = useAuth();
  const [parlay, setParlay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [parlyCopied, setParlyCopied] = useState(false);

  useEffect(() => {
    fetchSharedParlay();
  }, [shareId]);

  const fetchSharedParlay = async () => {
    try {
      const res = await axios.get(`${API}/api/shared/${shareId}`);
      setParlay(res.data);
      document.title = `${res.data.parlay_name} | Parlay Pro`;
    } catch (err) {
      setError('Parlay not found or link has expired.');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
    } catch { /* clipboard not available */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyParlay = async () => {
    if (!user) return;
    try {
      await axios.post(`${API}/api/shared/${shareId}/copy`, {}, { withCredentials: true });
      setParlyCopied(true);
    } catch (err) {
      console.error(err);
    }
  };

  const formatOdds = (price) => price > 0 ? `+${price}` : `${price}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
        <div className="text-center">
          <XIcon size={48} className="text-[#FF3B30] mx-auto mb-4" />
          <h2 className="text-2xl font-black uppercase mb-2">NOT FOUND</h2>
          <p className="text-[#A1A1AA] mb-6">{error}</p>
          <Link to="/" className="bg-[#007AFF] text-white font-bold uppercase px-6 py-3 hover:bg-[#3395FF] transition-colors">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const statusColors = {
    won: { bg: 'bg-[#00FF66]/10', border: 'border-[#00FF66]', text: 'text-[#00FF66]', icon: Trophy },
    lost: { bg: 'bg-[#FF3B30]/10', border: 'border-[#FF3B30]', text: 'text-[#FF3B30]', icon: XIcon },
    pending: { bg: 'bg-[#007AFF]/10', border: 'border-[#007AFF]', text: 'text-[#007AFF]', icon: Clock },
  };
  const statusStyle = statusColors[parlay.status] || statusColors.pending;
  const StatusIcon = statusStyle.icon;

  return (
    <div className="min-h-screen bg-[#0A0A0A]" data-testid="shared-parlay-page">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/60 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-xl font-black uppercase tracking-tighter">
            <span className="text-white">PARLAY</span>
            <span className="text-[#00FF66]">PRO</span>
          </Link>
          <div className="flex items-center gap-3">
            <button
              onClick={copyLink}
              data-testid="copy-link-button"
              className="flex items-center gap-2 bg-[#141414] border border-[#262626] hover:border-[#007AFF] px-4 py-2 text-sm transition-all"
            >
              <ShareNetwork size={16} />
              {copied ? 'Copied!' : 'Share'}
            </button>
            {user ? (
              <Link to="/dashboard" className="text-[#007AFF] text-sm font-bold hover:text-[#3395FF] transition-colors">
                Dashboard
              </Link>
            ) : (
              <Link to="/register" className="bg-[#007AFF] text-white font-bold uppercase text-sm px-4 py-2 hover:bg-[#3395FF] transition-colors" data-testid="shared-signup-cta">
                Sign Up Free
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Parlay Card */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Status Badge */}
        <div className="flex items-center gap-3 mb-6">
          <div className={`flex items-center gap-2 ${statusStyle.bg} border ${statusStyle.border} px-4 py-2`}>
            <StatusIcon size={16} className={statusStyle.text} weight="bold" />
            <span className={`text-xs font-bold uppercase tracking-wide ${statusStyle.text}`}>{parlay.status}</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#A1A1AA]">
            <span className="flex items-center gap-1"><Eye size={14} /> {parlay.views} views</span>
            <span className="flex items-center gap-1"><Copy size={14} /> {parlay.copies} copies</span>
          </div>
        </div>

        {/* Title */}
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-1">
            Shared by {parlay.user_name}
          </p>
          <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter">{parlay.parlay_name}</h1>
        </div>

        {/* Parlay Details */}
        <div className="bg-[#141414] border border-[#262626] p-6 mb-6" data-testid="shared-parlay-card">
          {/* Odds & Payout Header */}
          <div className="grid grid-cols-3 gap-4 mb-6 pb-6 border-b border-[#262626]">
            <div>
              <p className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold mb-1">Stake</p>
              <p className="text-xl font-black font-mono">${parlay.stake}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold mb-1">Combined Odds</p>
              <p className="text-xl font-black font-mono">{parlay.combined_odds}x</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.15em] text-[#A1A1AA] font-bold mb-1">Potential Payout</p>
              <p className="text-xl font-black font-mono text-[#00FF66]">${parlay.potential_payout}</p>
            </div>
          </div>

          {/* Legs */}
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold flex items-center gap-2">
              <Lightning size={14} className="text-[#00FF66]" weight="bold" />
              {parlay.legs?.length} Legs
            </p>
            {parlay.legs?.map((leg, idx) => (
              <div key={idx} className="bg-[#0A0A0A] border-l-4 border-l-[#00FF66] border border-[#262626] p-4 flex items-center justify-between" data-testid={`shared-leg-${idx}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs uppercase tracking-[0.1em] text-[#007AFF] font-bold">
                      {SPORT_LABELS[leg.sport] || leg.sport}
                    </span>
                    <span className="text-xs text-[#A1A1AA]">
                      {leg.market === 'h2h' ? 'Moneyline' : leg.market === 'spreads' ? 'Spread' : 'Total'}
                    </span>
                  </div>
                  <p className="font-bold text-sm">
                    {leg.pick} {leg.point ? `(${leg.point > 0 ? '+' : ''}${leg.point})` : ''}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">{leg.away_team} @ {leg.home_team}</p>
                </div>
                <span className="font-mono text-lg font-bold text-[#00FF66]">{formatOdds(leg.odds)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-4">
          {user ? (
            <button
              onClick={copyParlay}
              disabled={parlyCopied}
              data-testid="copy-parlay-button"
              className={`flex items-center gap-2 font-bold uppercase tracking-wide px-6 py-3 transition-all ${
                parlyCopied
                  ? 'bg-[#00FF66]/20 text-[#00FF66] border border-[#00FF66]'
                  : 'bg-[#007AFF] text-white hover:bg-[#3395FF]'
              }`}
            >
              <Copy size={18} weight="bold" />
              {parlyCopied ? 'Added to Your Parlays!' : 'Copy This Parlay'}
            </button>
          ) : (
            <Link
              to="/register"
              data-testid="signup-to-copy-button"
              className="flex items-center gap-2 bg-[#007AFF] text-white font-bold uppercase tracking-wide px-6 py-3 hover:bg-[#3395FF] transition-colors"
            >
              <Lightning size={18} weight="bold" />
              Sign Up to Copy This Parlay
            </Link>
          )}
          <button
            onClick={copyLink}
            data-testid="share-link-bottom-button"
            className="flex items-center gap-2 border border-[#262626] text-white hover:border-[#007AFF] hover:text-[#007AFF] font-bold uppercase tracking-wide px-6 py-3 transition-all"
          >
            <ShareNetwork size={18} />
            {copied ? 'Link Copied!' : 'Share Link'}
          </button>
        </div>

        {/* CTA for non-users */}
        {!user && (
          <div className="mt-12 bg-[#141414] border border-[#262626] p-8 text-center">
            <h3 className="text-2xl font-black uppercase mb-2">BUILD YOUR OWN PARLAYS</h3>
            <p className="text-[#A1A1AA] text-sm mb-6 max-w-md mx-auto">
              Join Parlay Pro for AI-powered analytics, live odds tracking, and a parlay builder that helps you win more.
            </p>
            <Link to="/register" className="inline-block bg-[#00FF66] text-black font-black uppercase tracking-wide px-8 py-3 hover:bg-[#33FF85] transition-colors">
              Get Started Free
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
