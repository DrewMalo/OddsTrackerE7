import React from 'react';
import { Link } from 'react-router-dom';
import { TrendUp, Lightning, Robot, ChartBar } from '@phosphor-icons/react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A]" data-testid="landing-page">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/60 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-black uppercase tracking-tighter">
            <span className="text-white">PARLAY</span>
            <span className="text-[#00FF66]">PRO</span>
          </h1>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-[#A1A1AA] hover:text-white transition-colors text-sm font-medium">Features</a>
            <a href="#pricing" className="text-[#A1A1AA] hover:text-white transition-colors text-sm font-medium">Pricing</a>
            <Link to="/login" className="text-[#A1A1AA] hover:text-white transition-colors text-sm font-medium" data-testid="nav-login">Sign In</Link>
            <Link to="/register" className="bg-[#007AFF] text-white font-bold uppercase tracking-wide hover:bg-[#3395FF] transition-colors px-5 py-2 text-sm" data-testid="nav-register">
              Get Started
            </Link>
          </nav>
          <Link to="/login" className="md:hidden text-[#007AFF] font-bold text-sm">Sign In</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative min-h-[80vh] flex items-center overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1762445964939-123200d655ee?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MDV8MHwxfHNlYXJjaHwyfHxzdGFkaXVtJTIwbGlnaHRzJTIwbmlnaHR8ZW58MHx8fHwxNzc3OTIyMTE0fDA&ixlib=rb-4.1.0&q=85"
          alt="Stadium"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/70" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-[0.3em] text-[#00FF66] font-bold mb-4">AI-POWERED ANALYTICS</p>
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tighter leading-[0.9] mb-6">
              OUTSMART<br />THE ODDS
            </h2>
            <p className="text-lg text-[#A1A1AA] max-w-lg mb-8 font-medium">
              Build smarter parlays with real-time odds, AI-driven insights, and comprehensive bet tracking across NFL, NBA, MLB & NHL.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/register" className="bg-[#007AFF] text-white font-bold uppercase tracking-wide hover:bg-[#3395FF] transition-colors px-8 py-4 text-sm" data-testid="hero-cta">
                Start Free Trial
              </Link>
              <a href="#features" className="border border-[#262626] text-white hover:border-[#007AFF] hover:text-[#007AFF] transition-all px-8 py-4 text-sm font-bold uppercase tracking-wide">
                Learn More
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs uppercase tracking-[0.3em] text-[#007AFF] font-bold mb-3">FEATURES</p>
          <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-16">YOUR EDGE IN SPORTS BETTING</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-[#141414] border border-[#262626] p-6 hover:border-[#007AFF] transition-all group">
              <TrendUp size={32} className="text-[#007AFF] mb-4" weight="bold" />
              <h4 className="text-lg font-bold uppercase mb-2">Live Odds</h4>
              <p className="text-[#A1A1AA] text-sm">Real-time odds from major sportsbooks. Track line movement across NFL, NBA, MLB & NHL.</p>
            </div>
            <div className="bg-[#141414] border border-[#262626] p-6 hover:border-[#00FF66] transition-all group">
              <Lightning size={32} className="text-[#00FF66] mb-4" weight="bold" />
              <h4 className="text-lg font-bold uppercase mb-2">Parlay Builder</h4>
              <p className="text-[#A1A1AA] text-sm">Build multi-leg parlays with instant payout calculations. Optimize your combinations for maximum value.</p>
            </div>
            <div className="bg-[#141414] border border-[#262626] p-6 hover:border-[#007AFF] transition-all group">
              <Robot size={32} className="text-[#007AFF] mb-4" weight="bold" />
              <h4 className="text-lg font-bold uppercase mb-2">AI Assistant</h4>
              <p className="text-[#A1A1AA] text-sm">GPT-5.2 powered analyst. Get betting insights, matchup analysis, and strategy recommendations.</p>
            </div>
            <div className="bg-[#141414] border border-[#262626] p-6 hover:border-[#00FF66] transition-all group">
              <ChartBar size={32} className="text-[#00FF66] mb-4" weight="bold" />
              <h4 className="text-lg font-bold uppercase mb-2">Bet Tracker</h4>
              <p className="text-[#A1A1AA] text-sm">Track every wager. View your win rate, P/L, and performance analytics over time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 relative">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs uppercase tracking-[0.3em] text-[#007AFF] font-bold mb-3 text-center">PRICING</p>
          <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-16 text-center">CHOOSE YOUR PLAN</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free */}
            <div className="bg-[#141414] border border-[#262626] p-8 hover:border-[#007AFF] transition-all">
              <p className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-bold mb-2">STARTER</p>
              <p className="text-4xl font-black mb-1">$0<span className="text-lg text-[#A1A1AA]">/mo</span></p>
              <p className="text-[#A1A1AA] text-sm mb-6">Get started for free</p>
              <ul className="space-y-3 mb-8">
                <li className="text-sm text-[#A1A1AA] flex items-center gap-2"><span className="text-[#00FF66]">+</span> Basic odds view</li>
                <li className="text-sm text-[#A1A1AA] flex items-center gap-2"><span className="text-[#00FF66]">+</span> 3 parlays/day</li>
                <li className="text-sm text-[#A1A1AA] flex items-center gap-2"><span className="text-[#00FF66]">+</span> Limited AI chat</li>
              </ul>
              <Link to="/register" className="block text-center border border-[#262626] text-white hover:border-[#007AFF] hover:text-[#007AFF] transition-all px-6 py-3 font-bold uppercase tracking-wide text-sm">
                Get Started
              </Link>
            </div>
            
            {/* Pro */}
            <div className="bg-[#141414] border-2 border-[#007AFF] p-8 relative">
              <div className="absolute top-0 left-0 right-0 h-1 bg-[#007AFF]" />
              <p className="text-xs uppercase tracking-[0.2em] text-[#007AFF] font-bold mb-2">PRO</p>
              <p className="text-4xl font-black mb-1">$29.99<span className="text-lg text-[#A1A1AA]">/mo</span></p>
              <p className="text-[#A1A1AA] text-sm mb-6">For serious bettors</p>
              <ul className="space-y-3 mb-8">
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Unlimited parlays</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Full AI assistant</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Live odds all sports</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Basic analytics</li>
              </ul>
              <Link to="/register" className="block text-center bg-[#007AFF] text-white font-bold uppercase tracking-wide hover:bg-[#3395FF] transition-colors px-6 py-3 text-sm" data-testid="pricing-pro-cta">
                Subscribe Now
              </Link>
            </div>
            
            {/* Premium */}
            <div className="bg-[#141414] border border-[#262626] p-8 hover:border-[#00FF66] transition-all">
              <p className="text-xs uppercase tracking-[0.2em] text-[#00FF66] font-bold mb-2">PREMIUM</p>
              <p className="text-4xl font-black mb-1">$79.99<span className="text-lg text-[#A1A1AA]">/mo</span></p>
              <p className="text-[#A1A1AA] text-sm mb-6">Maximum edge</p>
              <ul className="space-y-3 mb-8">
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Everything in Pro</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Advanced analytics</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Priority AI access</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Exclusive picks</li>
                <li className="text-sm text-white flex items-center gap-2"><span className="text-[#00FF66]">+</span> Bet alerts</li>
              </ul>
              <Link to="/register" className="block text-center border border-[#262626] text-white hover:border-[#00FF66] hover:text-[#00FF66] transition-all px-6 py-3 font-bold uppercase tracking-wide text-sm" data-testid="pricing-premium-cta">
                Subscribe Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#262626] py-8 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-[#A1A1AA] text-sm">Parlay Pro. Bet responsibly.</p>
          <p className="text-[#A1A1AA] text-xs">For entertainment purposes only.</p>
        </div>
      </footer>
    </div>
  );
}
