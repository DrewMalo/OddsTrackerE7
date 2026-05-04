# Parlay Pro - Sports Betting Analytics Platform

## Problem Statement
Subscription-based website for sports betting analytics with parlay builder, bet slip tracking, and an AI assistant covering NFL, NBA, MLB, NHL.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Phosphor Icons
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **Auth**: JWT (httpOnly cookies) with bcrypt password hashing
- **AI**: OpenAI GPT-5.2 via emergentintegrations (Emergent LLM Key)
- **Payments**: Stripe via emergentintegrations
- **Odds Data**: The Odds API (free tier) with mock data fallback

## User Personas
1. **Casual Bettor** (Free tier) - Views odds, limited parlays
2. **Serious Bettor** (Pro $29.99/mo) - Unlimited parlays, full AI, all sports
3. **Professional** (Premium $79.99/mo) - Advanced analytics, priority AI, exclusive picks

## Core Requirements
- [x] JWT Authentication (register, login, logout, refresh)
- [x] Real-time odds display (NFL, NBA, MLB, NHL)
- [x] Parlay builder with multi-leg selection
- [x] Bet slip tracking with P/L analytics
- [x] AI assistant (GPT-5.2) for betting analysis
- [x] Stripe subscription checkout (3 tiers)
- [x] User dashboard with stats overview
- [x] Responsive dark theme UI

## What's Been Implemented (2026-05-04)
- Full backend API with 15+ endpoints
- Frontend with 8 pages + auth flow
- Admin seeding + test credentials
- Mock odds data (fallback when no API key)
- Landing page with marketing sections
- Parlay builder with odds calculator
- Bet tracker with status management
- AI chat with GPT-5.2 integration

## Prioritized Backlog
### P0 (Critical)
- None remaining for MVP

### P1 (Important)
- Add real The Odds API key for live data
- Stripe production keys for real payments
- Password reset flow
- User profile/settings page

### P2 (Nice to Have)
- Historical performance charts (Recharts)
- Push notifications for bet results
- Parlay comparison tool
- Social sharing of winning parlays
- Multi-book odds comparison

## Next Tasks
1. User provides The Odds API key for live sports data
2. Add historical bet performance charts
3. Implement bet alerts/notifications
4. Add user profile settings page
