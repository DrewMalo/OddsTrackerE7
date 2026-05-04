"""Backend API tests for ParlayPro sports betting analytics platform."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://parlay-pro-13.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@parlaypro.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return s


# ============ AUTH TESTS ============
class TestAuth:
    def test_register_new_user(self):
        s = requests.Session()
        email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        r = s.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "test12345", "name": "Test User"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == email
        assert data["name"] == "Test User"
        assert "id" in data
        # Verify cookie was set
        assert "access_token" in s.cookies

    def test_register_duplicate_email(self):
        r = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL, "password": "somepass123", "name": "Dup"
        })
        assert r.status_code == 400

    def test_login_admin_success(self):
        s = requests.Session()
        r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        assert "access_token" in s.cookies

    def test_login_invalid_credentials(self):
        # Use random email to avoid brute-force lockout interference
        r = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": f"nope_{uuid.uuid4().hex[:6]}@example.com", "password": "wrong"
        })
        assert r.status_code == 401

    def test_auth_me_with_cookie(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == ADMIN_EMAIL

    def test_auth_me_without_cookie(self):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401


# ============ ODDS TESTS ============
class TestOdds:
    def test_get_odds_authenticated(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/odds")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0
        g = data[0]
        assert "home_team" in g and "away_team" in g and "bookmakers" in g

    def test_get_odds_filtered_nfl(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/odds?sport=nfl")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        for g in data:
            assert g["sport_key"] == "americanfootball_nfl"

    def test_get_odds_filtered_nba(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/odds?sport=nba")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        for g in data:
            assert g["sport_key"] == "basketball_nba"
        # Should be live data (not mock ids like mock1/mock2) when API key set
        if data:
            ids = [g.get("id") for g in data]
            assert not all(i.startswith("mock") for i in ids), "Expected live NBA odds but got only mock data"

    def test_get_odds_filtered_mlb(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/odds?sport=mlb")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        for g in data:
            assert g["sport_key"] == "baseball_mlb"

    def test_get_odds_live_has_bookmakers(self, admin_session):
        """Verify live odds have expected structure (home_team, away_team, bookmakers with markets)."""
        r = admin_session.get(f"{BASE_URL}/api/odds?sport=nba")
        assert r.status_code == 200
        data = r.json()
        if data:
            g = data[0]
            assert "home_team" in g and "away_team" in g
            assert "commence_time" in g
            assert isinstance(g.get("bookmakers", []), list)

    def test_get_odds_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/odds")
        assert r.status_code == 401


# ============ ANALYTICS TESTS ============
class TestAnalytics:
    def test_analytics_structure(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/analytics")
        assert r.status_code == 200, r.text
        data = r.json()
        for key in ["cumulative_pl", "sport_breakdown", "market_breakdown", "parlay_stats", "current_streak", "total_resolved"]:
            assert key in data, f"Missing key: {key}"
        assert isinstance(data["cumulative_pl"], list)
        assert isinstance(data["sport_breakdown"], list)
        assert isinstance(data["market_breakdown"], list)
        assert isinstance(data["parlay_stats"], dict)
        assert "total" in data["parlay_stats"]
        assert "type" in data["current_streak"] and "count" in data["current_streak"]

    def test_analytics_updates_after_bet_resolution(self, admin_session):
        """Create a bet, mark it won, and verify analytics reflects the change."""
        # Capture baseline
        r0 = admin_session.get(f"{BASE_URL}/api/analytics")
        baseline_resolved = r0.json().get("total_resolved", 0)

        # Create a bet
        payload = {
            "game_id": "mock-analytics-test", "sport": "nba",
            "home_team": "TEST_Home", "away_team": "TEST_Away",
            "market": "h2h", "pick": "TEST_Home", "odds": 150, "stake": 10
        }
        r1 = admin_session.post(f"{BASE_URL}/api/bets", json=payload)
        assert r1.status_code == 200
        bet_id = r1.json()["id"]

        # Mark as won
        r2 = admin_session.patch(f"{BASE_URL}/api/bets/{bet_id}", json={"status": "won"})
        assert r2.status_code == 200

        # Verify analytics increased
        r3 = admin_session.get(f"{BASE_URL}/api/analytics")
        assert r3.status_code == 200
        data = r3.json()
        assert data["total_resolved"] == baseline_resolved + 1
        # Sport breakdown should include nba
        sports = [s["sport"] for s in data["sport_breakdown"]]
        assert "nba" in sports

        # Cleanup
        admin_session.delete(f"{BASE_URL}/api/bets/{bet_id}")

    def test_analytics_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/analytics")
        assert r.status_code == 401


# ============ PARLAY TESTS ============
class TestParlay:
    def test_create_parlay_with_2_legs(self, admin_session):
        legs = [
            {"game_id": "mock1", "sport": "nba", "home_team": "Lakers", "away_team": "Celtics",
             "market": "h2h", "pick": "Lakers", "odds": -150},
            {"game_id": "mock2", "sport": "nba", "home_team": "Warriors", "away_team": "Bucks",
             "market": "h2h", "pick": "Warriors", "odds": 120},
        ]
        r = admin_session.post(f"{BASE_URL}/api/parlays", json={"legs": legs, "stake": 50})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data
        assert len(data["legs"]) == 2
        assert data["status"] == "pending"
        assert data["stake"] == 50
        assert data["potential_payout"] > 50

    def test_get_parlays(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/parlays")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1

    def test_create_parlay_unauthenticated(self):
        r = requests.post(f"{BASE_URL}/api/parlays", json={"legs": [], "stake": 10})
        assert r.status_code == 401


# ============ BET SLIP TESTS ============
class TestBets:
    def test_create_bet_slip(self, admin_session):
        payload = {
            "game_id": "mock1", "sport": "nba",
            "home_team": "Lakers", "away_team": "Celtics",
            "market": "h2h", "pick": "Lakers", "odds": -150, "stake": 25
        }
        r = admin_session.post(f"{BASE_URL}/api/bets", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data
        assert data["pick"] == "Lakers"
        assert data["potential_payout"] > 25

    def test_get_bets(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/bets")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ============ AI CHAT TESTS ============
class TestChat:
    def test_chat_endpoint(self, admin_session):
        r = admin_session.post(f"{BASE_URL}/api/chat", json={"message": "Quick: best NBA bet today in 5 words?"}, timeout=60)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "response" in data
        assert isinstance(data["response"], str)
        assert len(data["response"]) > 0


# ============ PLANS / STATS ============
class TestMisc:
    def test_get_plans(self):
        r = requests.get(f"{BASE_URL}/api/plans")
        assert r.status_code == 200
        data = r.json()
        assert "pro" in data and "premium" in data

    def test_get_stats(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/stats")
        assert r.status_code == 200
        data = r.json()
        assert "total_bets" in data and "win_rate" in data
