import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Check } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PricingPage() {
  const { user, checkAuth } = useAuth();
  const [loading, setLoading] = useState(null);

  const plans = [
    {
      id: 'free',
      name: 'STARTER',
      price: '$0',
      period: '/mo',
      description: 'Get started for free',
      features: ['Basic odds view', '3 parlays/day', 'Limited AI chat'],
      cta: 'Current Plan',
      accent: '#A1A1AA'
    },
    {
      id: 'pro',
      name: 'PRO',
      price: '$29.99',
      period: '/mo',
      description: 'For serious bettors',
      features: ['Unlimited parlays', 'Full AI assistant', 'Live odds all sports', 'Basic analytics'],
      cta: 'Upgrade to Pro',
      accent: '#007AFF',
      featured: true
    },
    {
      id: 'premium',
      name: 'PREMIUM',
      price: '$79.99',
      period: '/mo',
      description: 'Maximum edge',
      features: ['Everything in Pro', 'Advanced analytics', 'Priority AI access', 'Exclusive picks', 'Bet alerts'],
      cta: 'Upgrade to Premium',
      accent: '#00FF66'
    }
  ];

  const handleSubscribe = async (planId) => {
    if (planId === 'free' || user?.subscription === planId) return;
    setLoading(planId);
    try {
      const originUrl = window.location.origin;
      const res = await axios.post(`${API}/api/checkout`, { plan_id: planId, origin_url: originUrl }, { withCredentials: true });
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div data-testid="pricing-page" className="space-y-6">
      <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">SUBSCRIPTION</h1>
      <p className="text-[#A1A1AA]">
        Current plan: <span className="text-white font-bold uppercase">{user?.subscription || 'free'}</span>
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        {plans.map(plan => {
          const isCurrent = user?.subscription === plan.id || (user?.subscription === 'free' && plan.id === 'free');
          return (
            <div
              key={plan.id}
              data-testid={`plan-card-${plan.id}`}
              className={`bg-[#141414] p-8 transition-all ${
                plan.featured ? 'border-2 border-[#007AFF]' : 'border border-[#262626] hover:border-[' + plan.accent + ']'
              }`}
            >
              {plan.featured && <div className="h-1 bg-[#007AFF] -mt-8 mb-7 -mx-8" />}
              <p className="text-xs uppercase tracking-[0.2em] font-bold mb-2" style={{ color: plan.accent }}>{plan.name}</p>
              <p className="text-4xl font-black mb-1">{plan.price}<span className="text-lg text-[#A1A1AA]">{plan.period}</span></p>
              <p className="text-[#A1A1AA] text-sm mb-6">{plan.description}</p>
              
              <ul className="space-y-3 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="text-sm flex items-center gap-2">
                    <Check size={14} className="text-[#00FF66]" weight="bold" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isCurrent || loading === plan.id}
                data-testid={`subscribe-${plan.id}`}
                className={`w-full font-bold uppercase tracking-wide px-6 py-3 text-sm transition-all disabled:opacity-50 ${
                  isCurrent
                    ? 'bg-[#262626] text-[#A1A1AA] cursor-not-allowed'
                    : plan.featured
                    ? 'bg-[#007AFF] text-white hover:bg-[#3395FF]'
                    : 'border border-[#262626] text-white hover:border-[' + plan.accent + '] hover:text-[' + plan.accent + ']'
                }`}
              >
                {loading === plan.id ? 'Processing...' : isCurrent ? 'Current Plan' : plan.cta}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
