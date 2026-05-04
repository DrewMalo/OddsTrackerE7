# Parlay Pro - Sports Betting Analytics Platform

## Problem Statement
Subscription-based website for sports betting analytics with parlay builder, bet slip tracking, and an AI assistant covering NFL, NBA, MLB, NHL.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Phosphor Icons + Recharts
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **Auth**: JWT (httpOnly cookies) with bcrypt password hashing
- **AI**: OpenAI GPT-5.2 via emergentintegrations (Emergent LLM Key)
- **Payments**: Stripe via emergentintegrations
- **Odds Data**: The Odds API (real key with 60s cache + mock fallback)

## User Personas
1. **Casual Bettor** (Free tier) - Views odds, limited parlays
2. **Serious Bettor** (Pro $29.99/mo) - Unlimited parlays, full AI, all sports
3. **Professional** (Premium $79.99/mo) - Advanced analytics, priority AI, exclusive picks

## Core Requirements
- [x] JWT Authentication (register, login, logout, refresh)
- [x] Real-time odds display (NFL, NBA, MLB, NHL) - LIVE via The Odds API
- [x] Parlay builder with multi-leg selection
- [x] Bet slip tracking with P/L analytics
- [x] AI assistant (GPT-5.2) for betting analysis
- [x] Stripe subscription checkout (3 tiers)
- [x] User dashboard with stats overview
- [x] Historical performance charts (Recharts) - NEW
- [x] Analytics page with sport/market breakdowns - NEW
- [x] Responsive dark theme UI
- [x] Odds caching (60s TTL) to protect API quota - NEW

## What's Been Implemented
### Phase 1 (2026-05-04)
- Full backend API with 15+ endpoints
- Frontend with 8 pages + auth flow
- Admin seeding + test credentials
- Mock odds data fallback
- Landing page with marketing sections
- Parlay builder with odds calculator
- Bet tracker with status management
- AI chat with GPT-5.2 integration

### Phase 2 (2026-05-04)
- Live odds via The Odds API (real key integrated)
- Analytics page with Recharts (cumulative P/L, sport breakdown, market win rate, parlay performance)
- Parallel odds fetching with asyncio.gather
- In-memory cache (60s TTL) to protect 500 req/mo free tier
- Sport label mapping for charts

## Prioritized Backlog
### P1 (Important)
- Stripe production keys for real payments
- Password reset flow
- User profile/settings page
- Bet result notifications

### P2 (Nice to Have)
- Push notifications for bet results
- Parlay comparison tool
- Social sharing of winning parlays
- Multi-book odds comparison
- Daily/weekly P/L summaries

## Next Tasks
1. User profile settings page
2. Bet result push notifications
3. Share parlay feature for viral growth

### Phase 3 (2026-05-04)
- Share Parlay feature with unique public links
- Public /shared/:shareId page viewable without auth
- Copy parlay to your account (authenticated users)
- Share button with toast notification in Parlay Builder
- View & copy counters on shared parlays
- Sign-up CTA for viral acquisition on shared pages
- Open Graph meta tags for social sharing
- Dynamic document title on shared pages

### Phase 4 (2026-05-04)
- Odds Shopping page with multi-book comparison (17 sportsbooks)
- FanDuel and Hard Rock Bet prioritized (shown first with star indicators)
- Expandable game cards with full comparison tables
- Market tabs (Moneyline, Spread, Total) for switching views
- Best price badges showing which book offers the best line
- Dashboard updated to show best odds across all books
- API updated to regions=us,us2 for maximum book coverage
