import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { House, Lightning, ListChecks, Robot, CreditCard, SignOut, List, ChartLine, ShoppingCart } from '@phosphor-icons/react';

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: House },
    { path: '/odds-comparison', label: 'Odds Shopping', icon: ShoppingCart },
    { path: '/parlay-builder', label: 'Parlay Builder', icon: Lightning },
    { path: '/bet-tracker', label: 'Bet Tracker', icon: ListChecks },
    { path: '/analytics', label: 'Analytics', icon: ChartLine },
    { path: '/ai-assistant', label: 'AI Assistant', icon: Robot },
    { path: '/pricing', label: 'Subscription', icon: CreditCard },
  ];

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex" data-testid="app-layout">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0A0A0A] border-r border-[#262626] transform transition-transform duration-200 lg:translate-x-0 lg:static ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-[#262626]">
          <Link to="/dashboard" className="text-xl font-black uppercase tracking-tighter">
            <span className="text-white">PARLAY</span>
            <span className="text-[#00FF66]">PRO</span>
          </Link>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              data-testid={`nav-${label.toLowerCase().replace(/\s/g, '-')}`}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all ${
                location.pathname === path
                  ? 'bg-[#007AFF]/10 text-[#007AFF] border-l-2 border-[#007AFF]'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
              }`}
            >
              <Icon size={20} weight={location.pathname === path ? 'bold' : 'regular'} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[#262626]">
          <div className="flex items-center gap-3 px-4 py-2 mb-2">
            <div className="w-8 h-8 bg-[#007AFF] rounded-full flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name || 'User'}</p>
              <p className="text-xs text-[#A1A1AA] truncate">{user?.subscription || 'free'} plan</p>
            </div>
          </div>
          <button
            onClick={logout}
            data-testid="logout-button"
            className="flex items-center gap-3 px-4 py-2 text-sm text-[#A1A1AA] hover:text-[#FF3B30] transition-colors w-full"
          >
            <SignOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-black/60 border-b border-white/10 px-6 py-3 flex items-center gap-4 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} data-testid="mobile-menu-button">
            <List size={24} className="text-white" />
          </button>
          <span className="text-lg font-black uppercase tracking-tighter">
            <span className="text-white">PARLAY</span><span className="text-[#00FF66]">PRO</span>
          </span>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
