from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, Request, HTTPException, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import secrets
import httpx
from bson import ObjectId

from emergentintegrations.llm.chat import LlmChat, UserMessage

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# JWT Config
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============ AUTH MODELS ============
class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    name: str

class LoginRequest(BaseModel):
    email: str
    password: str

# ============ AUTH ENDPOINTS ============
@api_router.post("/auth/register")
async def register(req: RegisterRequest, response: Response):
    email = req.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(req.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": req.name,
        "role": "user",
        "subscription": "free",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": req.name, "role": "user", "subscription": "free"}

@api_router.post("/auth/login")
async def login(req: LoginRequest, request: Request, response: Response):
    email = req.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    # Brute force check
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        lockout_until = attempt.get("locked_until")
        if lockout_until and datetime.now(timezone.utc) < datetime.fromisoformat(lockout_until):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"locked_until": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    await db.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": user.get("name", ""), "role": user.get("role", "user"), "subscription": user.get("subscription", "free")}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"message": "Token refreshed"}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ============ ODDS API ============
SPORTS_MAP = {
    "nfl": "americanfootball_nfl",
    "nba": "basketball_nba",
    "mlb": "baseball_mlb",
    "nhl": "icehockey_nhl"
}

# Simple in-memory cache for odds (60s TTL to protect free tier quota)
import asyncio
_odds_cache = {}
_ODDS_CACHE_TTL = 60  # seconds

MOCK_ODDS = [
    {"id": "mock1", "sport_key": "basketball_nba", "sport_title": "NBA", "home_team": "Los Angeles Lakers", "away_team": "Boston Celtics", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=3)).isoformat(), "bookmakers": [{"key": "fanduel", "title": "FanDuel", "markets": [{"key": "h2h", "outcomes": [{"name": "Los Angeles Lakers", "price": -150}, {"name": "Boston Celtics", "price": 130}]}, {"key": "spreads", "outcomes": [{"name": "Los Angeles Lakers", "price": -110, "point": -3.5}, {"name": "Boston Celtics", "price": -110, "point": 3.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -110, "point": 224.5}, {"name": "Under", "price": -110, "point": 224.5}]}]}]},
    {"id": "mock2", "sport_key": "basketball_nba", "sport_title": "NBA", "home_team": "Golden State Warriors", "away_team": "Milwaukee Bucks", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=5)).isoformat(), "bookmakers": [{"key": "draftkings", "title": "DraftKings", "markets": [{"key": "h2h", "outcomes": [{"name": "Golden State Warriors", "price": 120}, {"name": "Milwaukee Bucks", "price": -140}]}, {"key": "spreads", "outcomes": [{"name": "Golden State Warriors", "price": -110, "point": 2.5}, {"name": "Milwaukee Bucks", "price": -110, "point": -2.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -105, "point": 231.5}, {"name": "Under", "price": -115, "point": 231.5}]}]}]},
    {"id": "mock3", "sport_key": "americanfootball_nfl", "sport_title": "NFL", "home_team": "Kansas City Chiefs", "away_team": "Buffalo Bills", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat(), "bookmakers": [{"key": "fanduel", "title": "FanDuel", "markets": [{"key": "h2h", "outcomes": [{"name": "Kansas City Chiefs", "price": -180}, {"name": "Buffalo Bills", "price": 155}]}, {"key": "spreads", "outcomes": [{"name": "Kansas City Chiefs", "price": -110, "point": -3.5}, {"name": "Buffalo Bills", "price": -110, "point": 3.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -110, "point": 48.5}, {"name": "Under", "price": -110, "point": 48.5}]}]}]},
    {"id": "mock4", "sport_key": "baseball_mlb", "sport_title": "MLB", "home_team": "New York Yankees", "away_team": "Houston Astros", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=6)).isoformat(), "bookmakers": [{"key": "draftkings", "title": "DraftKings", "markets": [{"key": "h2h", "outcomes": [{"name": "New York Yankees", "price": -135}, {"name": "Houston Astros", "price": 115}]}, {"key": "spreads", "outcomes": [{"name": "New York Yankees", "price": -150, "point": -1.5}, {"name": "Houston Astros", "price": 130, "point": 1.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -110, "point": 8.5}, {"name": "Under", "price": -110, "point": 8.5}]}]}]},
    {"id": "mock5", "sport_key": "icehockey_nhl", "sport_title": "NHL", "home_team": "Edmonton Oilers", "away_team": "Florida Panthers", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=8)).isoformat(), "bookmakers": [{"key": "fanduel", "title": "FanDuel", "markets": [{"key": "h2h", "outcomes": [{"name": "Edmonton Oilers", "price": -125}, {"name": "Florida Panthers", "price": 105}]}, {"key": "spreads", "outcomes": [{"name": "Edmonton Oilers", "price": -180, "point": -1.5}, {"name": "Florida Panthers", "price": 155, "point": 1.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -110, "point": 5.5}, {"name": "Under", "price": -110, "point": 5.5}]}]}]},
    {"id": "mock6", "sport_key": "basketball_nba", "sport_title": "NBA", "home_team": "Denver Nuggets", "away_team": "Phoenix Suns", "commence_time": (datetime.now(timezone.utc) + timedelta(hours=4)).isoformat(), "bookmakers": [{"key": "fanduel", "title": "FanDuel", "markets": [{"key": "h2h", "outcomes": [{"name": "Denver Nuggets", "price": -200}, {"name": "Phoenix Suns", "price": 170}]}, {"key": "spreads", "outcomes": [{"name": "Denver Nuggets", "price": -110, "point": -5.5}, {"name": "Phoenix Suns", "price": -110, "point": 5.5}]}, {"key": "totals", "outcomes": [{"name": "Over", "price": -110, "point": 228.5}, {"name": "Under", "price": -110, "point": 228.5}]}]}]}
]

@api_router.get("/odds")
async def get_odds(sport: Optional[str] = None, request: Request = None):
    user = await get_current_user(request)
    api_key = os.environ.get("THE_ODDS_API_KEY", "demo")
    
    cache_key = sport or "all"
    # Check cache
    if cache_key in _odds_cache:
        cached_time, cached_data = _odds_cache[cache_key]
        if (datetime.now(timezone.utc) - cached_time).total_seconds() < _ODDS_CACHE_TTL:
            return cached_data
    
    if api_key and api_key != "demo":
        try:
            sport_key = SPORTS_MAP.get(sport, "") if sport else ""
            params = {"apiKey": api_key, "regions": "us,us2", "markets": "h2h,spreads,totals", "oddsFormat": "american"}
            
            if sport_key:
                url = f"https://api.the-odds-api.com/v4/sports/{sport_key}/odds"
                async with httpx.AsyncClient() as client_http:
                    resp = await client_http.get(url, params=params, timeout=10)
                    if resp.status_code == 200:
                        data = resp.json()
                        _odds_cache[cache_key] = (datetime.now(timezone.utc), data)
                        remaining = resp.headers.get("x-requests-remaining", "?")
                        logger.info(f"Odds API: {sport_key} - {len(data)} games, {remaining} requests remaining")
                        return data
            else:
                all_odds = []
                tasks = []
                async with httpx.AsyncClient() as client_http:
                    for key in SPORTS_MAP.values():
                        url = f"https://api.the-odds-api.com/v4/sports/{key}/odds"
                        tasks.append(client_http.get(url, params=params, timeout=10))
                    results = await asyncio.gather(*tasks, return_exceptions=True)
                    for r in results:
                        if not isinstance(r, Exception) and r.status_code == 200:
                            all_odds.extend(r.json())
                if all_odds:
                    _odds_cache[cache_key] = (datetime.now(timezone.utc), all_odds)
                    return all_odds
        except Exception as e:
            logger.warning(f"Odds API error: {e}, falling back to mock data")
    
    # Return mock data
    if sport:
        sport_key = SPORTS_MAP.get(sport, "")
        return [g for g in MOCK_ODDS if g["sport_key"] == sport_key]
    return MOCK_ODDS

# ============ PLAYER PROPS ENDPOINT ============
PROP_MARKETS = "player_points,player_rebounds,player_assists,player_threes,player_blocks_steals"
_props_cache = {}
_PROPS_CACHE_TTL = 120  # 2 min cache for props

@api_router.get("/props/{sport}")
async def get_player_props(sport: str, request: Request):
    user = await get_current_user(request)
    api_key = os.environ.get("THE_ODDS_API_KEY", "demo")
    
    if api_key == "demo":
        return []
    
    sport_key = SPORTS_MAP.get(sport, "")
    if not sport_key:
        raise HTTPException(status_code=400, detail="Invalid sport")
    
    cache_key = f"props_{sport}"
    if cache_key in _props_cache:
        cached_time, cached_data = _props_cache[cache_key]
        if (datetime.now(timezone.utc) - cached_time).total_seconds() < _PROPS_CACHE_TTL:
            return cached_data
    
    try:
        # First get events
        async with httpx.AsyncClient() as client_http:
            events_url = f"https://api.the-odds-api.com/v4/sports/{sport_key}/events"
            events_resp = await client_http.get(events_url, params={"apiKey": api_key}, timeout=10)
            if events_resp.status_code != 200:
                return []
            events = events_resp.json()
        
        # Get props for each event (limit to first 4 to conserve API calls)
        all_props = []
        async with httpx.AsyncClient() as client_http:
            tasks = []
            for event in events[:4]:
                url = f"https://api.the-odds-api.com/v4/sports/{sport_key}/events/{event['id']}/odds"
                params = {"apiKey": api_key, "regions": "us,us2", "markets": PROP_MARKETS, "oddsFormat": "american"}
                tasks.append(client_http.get(url, params=params, timeout=10))
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            for r in results:
                if isinstance(r, Exception) or r.status_code != 200:
                    continue
                event_data = r.json()
                if event_data.get("bookmakers"):
                    all_props.append(event_data)
        
        if all_props:
            _props_cache[cache_key] = (datetime.now(timezone.utc), all_props)
            remaining = events_resp.headers.get("x-requests-remaining", "?")
            logger.info(f"Props API: {sport_key} - {len(all_props)} events with props, {remaining} requests remaining")
        
        return all_props
    except Exception as e:
        logger.warning(f"Props API error: {e}")
        return []

# ============ PARLAY MODELS & ENDPOINTS ============
class ParlayLeg(BaseModel):
    game_id: str
    sport: str
    home_team: str
    away_team: str
    market: str  # h2h, spreads, totals
    pick: str  # team name or Over/Under
    odds: int
    point: Optional[float] = None

class CreateParlayRequest(BaseModel):
    name: Optional[str] = None
    legs: List[ParlayLeg]
    stake: float

class UpdateParlayStatusRequest(BaseModel):
    status: str  # pending, won, lost, push

@api_router.post("/parlays")
async def create_parlay(req: CreateParlayRequest, request: Request):
    user = await get_current_user(request)
    # Calculate combined odds
    from functools import reduce
    def american_to_decimal(odds):
        if odds > 0:
            return (odds / 100) + 1
        return (100 / abs(odds)) + 1
    
    decimal_odds = [american_to_decimal(leg.odds) for leg in req.legs]
    combined_decimal = reduce(lambda x, y: x * y, decimal_odds, 1.0)
    potential_payout = round(req.stake * combined_decimal, 2)
    
    parlay_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["_id"],
        "name": req.name or f"Parlay ({len(req.legs)} legs)",
        "legs": [leg.model_dump() for leg in req.legs],
        "stake": req.stake,
        "combined_odds": round(combined_decimal, 2),
        "potential_payout": potential_payout,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.parlays.insert_one(parlay_doc)
    parlay_doc.pop("_id", None)
    return parlay_doc

@api_router.get("/parlays")
async def get_parlays(request: Request):
    user = await get_current_user(request)
    parlays = await db.parlays.find({"user_id": user["_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return parlays

@api_router.patch("/parlays/{parlay_id}")
async def update_parlay_status(parlay_id: str, req: UpdateParlayStatusRequest, request: Request):
    user = await get_current_user(request)
    result = await db.parlays.update_one(
        {"id": parlay_id, "user_id": user["_id"]},
        {"$set": {"status": req.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Parlay not found")
    return {"message": "Updated", "status": req.status}

@api_router.delete("/parlays/{parlay_id}")
async def delete_parlay(parlay_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.parlays.delete_one({"id": parlay_id, "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Parlay not found")
    return {"message": "Deleted"}

# ============ SHARE PARLAY ENDPOINTS ============
@api_router.post("/parlays/{parlay_id}/share")
async def share_parlay(parlay_id: str, request: Request):
    user = await get_current_user(request)
    parlay = await db.parlays.find_one({"id": parlay_id, "user_id": user["_id"]}, {"_id": 0})
    if not parlay:
        raise HTTPException(status_code=404, detail="Parlay not found")
    
    # Check if already shared
    existing_share = await db.shared_parlays.find_one({"parlay_id": parlay_id}, {"_id": 0})
    if existing_share:
        return {"share_id": existing_share["share_id"], "already_shared": True}
    
    share_id = secrets.token_urlsafe(8)
    share_doc = {
        "share_id": share_id,
        "parlay_id": parlay_id,
        "user_id": user["_id"],
        "user_name": user.get("name", "Anonymous"),
        "parlay_name": parlay.get("name", "Parlay"),
        "legs": parlay.get("legs", []),
        "stake": parlay.get("stake", 0),
        "combined_odds": parlay.get("combined_odds", 0),
        "potential_payout": parlay.get("potential_payout", 0),
        "status": parlay.get("status", "pending"),
        "created_at": parlay.get("created_at", datetime.now(timezone.utc).isoformat()),
        "shared_at": datetime.now(timezone.utc).isoformat(),
        "views": 0,
        "copies": 0
    }
    await db.shared_parlays.insert_one(share_doc)
    return {"share_id": share_id, "already_shared": False}

@api_router.get("/shared/{share_id}")
async def get_shared_parlay(share_id: str):
    """Public endpoint - no auth required"""
    shared = await db.shared_parlays.find_one({"share_id": share_id}, {"_id": 0})
    if not shared:
        raise HTTPException(status_code=404, detail="Shared parlay not found")
    
    # Increment view count
    await db.shared_parlays.update_one({"share_id": share_id}, {"$inc": {"views": 1}})
    shared["views"] = shared.get("views", 0) + 1
    return shared

@api_router.post("/shared/{share_id}/copy")
async def copy_shared_parlay(share_id: str, request: Request):
    """Copy a shared parlay to your own account"""
    user = await get_current_user(request)
    shared = await db.shared_parlays.find_one({"share_id": share_id}, {"_id": 0})
    if not shared:
        raise HTTPException(status_code=404, detail="Shared parlay not found")
    
    # Create a new parlay for the current user
    from functools import reduce
    def american_to_decimal(odds):
        if odds > 0:
            return (odds / 100) + 1
        return (100 / abs(odds)) + 1
    
    legs = shared.get("legs", [])
    decimal_odds = [american_to_decimal(leg.get("odds", -110)) for leg in legs]
    combined_decimal = reduce(lambda x, y: x * y, decimal_odds, 1.0)
    stake = shared.get("stake", 10)
    
    new_parlay = {
        "id": str(uuid.uuid4()),
        "user_id": user["_id"],
        "name": f"Copied: {shared.get('parlay_name', 'Parlay')}",
        "legs": legs,
        "stake": stake,
        "combined_odds": round(combined_decimal, 2),
        "potential_payout": round(stake * combined_decimal, 2),
        "status": "pending",
        "copied_from": share_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.parlays.insert_one(new_parlay)
    new_parlay.pop("_id", None)
    
    # Increment copy count
    await db.shared_parlays.update_one({"share_id": share_id}, {"$inc": {"copies": 1}})
    
    return new_parlay

# ============ BET SLIP MODELS & ENDPOINTS ============
class CreateBetSlipRequest(BaseModel):
    game_id: str
    sport: str
    home_team: str
    away_team: str
    market: str
    pick: str
    odds: int
    stake: float
    point: Optional[float] = None

@api_router.post("/bets")
async def create_bet(req: CreateBetSlipRequest, request: Request):
    user = await get_current_user(request)
    def american_to_decimal(odds):
        if odds > 0:
            return (odds / 100) + 1
        return (100 / abs(odds)) + 1
    
    potential_payout = round(req.stake * american_to_decimal(req.odds), 2)
    bet_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["_id"],
        "game_id": req.game_id,
        "sport": req.sport,
        "home_team": req.home_team,
        "away_team": req.away_team,
        "market": req.market,
        "pick": req.pick,
        "odds": req.odds,
        "point": req.point,
        "stake": req.stake,
        "potential_payout": potential_payout,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.bet_slips.insert_one(bet_doc)
    bet_doc.pop("_id", None)
    return bet_doc

@api_router.get("/bets")
async def get_bets(request: Request):
    user = await get_current_user(request)
    bets = await db.bet_slips.find({"user_id": user["_id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return bets

@api_router.patch("/bets/{bet_id}")
async def update_bet_status(bet_id: str, req: UpdateParlayStatusRequest, request: Request):
    user = await get_current_user(request)
    result = await db.bet_slips.update_one(
        {"id": bet_id, "user_id": user["_id"]},
        {"$set": {"status": req.status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Bet not found")
    return {"message": "Updated"}

@api_router.delete("/bets/{bet_id}")
async def delete_bet(bet_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.bet_slips.delete_one({"id": bet_id, "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bet not found")
    return {"message": "Deleted"}

# ============ AI CHAT ENDPOINT ============
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

@api_router.post("/chat")
async def chat_endpoint(req: ChatRequest, request: Request):
    user = await get_current_user(request)
    session_id = req.session_id or f"{user['_id']}_default"
    
    # Get chat history from DB
    history = await db.chat_messages.find(
        {"user_id": user["_id"], "session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(50)
    
    # Store user message
    user_msg_doc = {
        "user_id": user["_id"],
        "session_id": session_id,
        "role": "user",
        "content": req.message,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.chat_messages.insert_one(user_msg_doc)
    
    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY", "")
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message="You are an expert sports betting analyst AI assistant. You help users analyze odds, build parlays, evaluate betting strategies, and provide insights on NFL, NBA, MLB, and NHL games. You provide data-driven analysis, statistical trends, and risk assessments. Always remind users that gambling involves risk and to bet responsibly. Be concise and actionable in your advice."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=req.message)
        ai_response = await chat.send_message(user_message)
        
        # Store AI response
        ai_msg_doc = {
            "user_id": user["_id"],
            "session_id": session_id,
            "role": "assistant",
            "content": ai_response,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_messages.insert_one(ai_msg_doc)
        
        return {"response": ai_response, "session_id": session_id}
    except Exception as e:
        logger.error(f"AI Chat error: {e}")
        raise HTTPException(status_code=500, detail="AI service temporarily unavailable")

@api_router.get("/chat/history")
async def get_chat_history(request: Request, session_id: Optional[str] = None):
    user = await get_current_user(request)
    sid = session_id or f"{user['_id']}_default"
    messages = await db.chat_messages.find(
        {"user_id": user["_id"], "session_id": sid}, {"_id": 0}
    ).sort("created_at", 1).to_list(100)
    return messages

# ============ STRIPE SUBSCRIPTION ============
SUBSCRIPTION_PLANS = {
    "pro": {"name": "Pro", "amount": 29.99, "features": ["Unlimited parlays", "AI assistant", "Live odds", "Basic analytics"]},
    "premium": {"name": "Premium", "amount": 79.99, "features": ["Everything in Pro", "Advanced analytics", "Priority AI", "Exclusive picks", "Bet tracking alerts"]}
}

@api_router.get("/plans")
async def get_plans():
    return SUBSCRIPTION_PLANS

@api_router.post("/checkout")
async def create_checkout(request: Request):
    user = await get_current_user(request)
    body = await request.json()
    plan_id = body.get("plan_id")
    origin_url = body.get("origin_url", "")
    
    if plan_id not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=400, detail="Invalid plan")
    
    plan = SUBSCRIPTION_PLANS[plan_id]
    amount = plan["amount"]
    
    success_url = f"{origin_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin_url}/pricing"
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
        
        stripe_key = os.environ.get("STRIPE_API_KEY", "")
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
        
        checkout_request = CheckoutSessionRequest(
            amount=amount,
            currency="usd",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={"user_id": user["_id"], "plan_id": plan_id, "email": user["email"]}
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        await db.payment_transactions.insert_one({
            "session_id": session.session_id,
            "user_id": user["_id"],
            "email": user["email"],
            "plan_id": plan_id,
            "amount": amount,
            "currency": "usd",
            "payment_status": "initiated",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        return {"url": session.url, "session_id": session.session_id}
    except Exception as e:
        logger.error(f"Stripe error: {e}")
        raise HTTPException(status_code=500, detail="Payment service unavailable")

@api_router.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str, request: Request):
    user = await get_current_user(request)
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        stripe_key = os.environ.get("STRIPE_API_KEY", "")
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
        
        status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction
        if status.payment_status == "paid":
            tx = await db.payment_transactions.find_one({"session_id": session_id})
            if tx and tx.get("payment_status") != "paid":
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": "paid", "status": status.status}}
                )
                # Upgrade user subscription
                plan_id = tx.get("plan_id", "pro")
                await db.users.update_one(
                    {"_id": ObjectId(user["_id"])},
                    {"$set": {"subscription": plan_id}}
                )
        
        return {"status": status.status, "payment_status": status.payment_status}
    except Exception as e:
        logger.error(f"Status check error: {e}")
        raise HTTPException(status_code=500, detail="Unable to check payment status")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        stripe_key = os.environ.get("STRIPE_API_KEY", "")
        host_url = str(request.base_url)
        webhook_url = f"{host_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
        
        body = await request.body()
        signature = request.headers.get("Stripe-Signature", "")
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            tx = await db.payment_transactions.find_one({"session_id": session_id})
            if tx and tx.get("payment_status") != "paid":
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": "paid"}}
                )
                user_id = tx.get("user_id")
                plan_id = tx.get("plan_id", "pro")
                if user_id:
                    await db.users.update_one(
                        {"_id": ObjectId(user_id)},
                        {"$set": {"subscription": plan_id}}
                    )
        
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error"}

# ============ STATS ENDPOINT ============
@api_router.get("/stats")
async def get_user_stats(request: Request):
    user = await get_current_user(request)
    uid = user["_id"]
    
    total_bets = await db.bet_slips.count_documents({"user_id": uid})
    won_bets = await db.bet_slips.count_documents({"user_id": uid, "status": "won"})
    lost_bets = await db.bet_slips.count_documents({"user_id": uid, "status": "lost"})
    pending_bets = await db.bet_slips.count_documents({"user_id": uid, "status": "pending"})
    
    total_parlays = await db.parlays.count_documents({"user_id": uid})
    won_parlays = await db.parlays.count_documents({"user_id": uid, "status": "won"})
    
    # Calculate P/L
    won_slips = await db.bet_slips.find({"user_id": uid, "status": "won"}, {"_id": 0, "stake": 1, "potential_payout": 1}).to_list(1000)
    lost_slips = await db.bet_slips.find({"user_id": uid, "status": "lost"}, {"_id": 0, "stake": 1}).to_list(1000)
    
    total_profit = sum(b.get("potential_payout", 0) - b.get("stake", 0) for b in won_slips)
    total_loss = sum(b.get("stake", 0) for b in lost_slips)
    net_pl = round(total_profit - total_loss, 2)
    
    win_rate = round((won_bets / total_bets * 100), 1) if total_bets > 0 else 0
    
    return {
        "total_bets": total_bets,
        "won_bets": won_bets,
        "lost_bets": lost_bets,
        "pending_bets": pending_bets,
        "total_parlays": total_parlays,
        "won_parlays": won_parlays,
        "win_rate": win_rate,
        "net_pl": net_pl
    }

# ============ ANALYTICS ENDPOINT ============
@api_router.get("/analytics")
async def get_analytics(request: Request):
    user = await get_current_user(request)
    uid = user["_id"]
    
    # Get all resolved bets sorted by date
    all_bets = await db.bet_slips.find(
        {"user_id": uid, "status": {"$in": ["won", "lost"]}},
        {"_id": 0}
    ).sort("created_at", 1).to_list(1000)
    
    # Get all bets for sport breakdown
    all_bets_full = await db.bet_slips.find({"user_id": uid}, {"_id": 0}).to_list(1000)
    
    # Build cumulative P/L over time
    cumulative_pl = []
    running_total = 0
    for bet in all_bets:
        if bet["status"] == "won":
            running_total += bet.get("potential_payout", 0) - bet.get("stake", 0)
        else:
            running_total -= bet.get("stake", 0)
        cumulative_pl.append({
            "date": bet.get("created_at", "")[:10],
            "pl": round(running_total, 2),
            "bet": f"{bet.get('pick', '')} ({bet.get('status', '')})"
        })
    
    # Sport breakdown
    sport_stats = {}
    for bet in all_bets_full:
        sport = bet.get("sport", "unknown")
        if sport not in sport_stats:
            sport_stats[sport] = {"total": 0, "won": 0, "lost": 0, "pending": 0, "profit": 0}
        sport_stats[sport]["total"] += 1
        sport_stats[sport][bet.get("status", "pending")] += 1
        if bet.get("status") == "won":
            sport_stats[sport]["profit"] += bet.get("potential_payout", 0) - bet.get("stake", 0)
        elif bet.get("status") == "lost":
            sport_stats[sport]["profit"] -= bet.get("stake", 0)
    
    sport_breakdown = [
        {"sport": k, "total": v["total"], "won": v["won"], "lost": v["lost"], "pending": v["pending"], "profit": round(v["profit"], 2)}
        for k, v in sport_stats.items()
    ]
    
    # Market breakdown (h2h, spreads, totals)
    market_stats = {}
    for bet in all_bets_full:
        market = bet.get("market", "unknown")
        if market not in market_stats:
            market_stats[market] = {"total": 0, "won": 0, "lost": 0}
        market_stats[market]["total"] += 1
        if bet.get("status") in ["won", "lost"]:
            market_stats[market][bet.get("status")] += 1
    
    market_breakdown = [
        {"market": k, "total": v["total"], "won": v["won"], "lost": v["lost"], 
         "win_rate": round(v["won"] / (v["won"] + v["lost"]) * 100, 1) if (v["won"] + v["lost"]) > 0 else 0}
        for k, v in market_stats.items()
    ]
    
    # Parlay analytics
    all_parlays = await db.parlays.find({"user_id": uid}, {"_id": 0}).to_list(500)
    parlay_stats = {
        "total": len(all_parlays),
        "won": sum(1 for p in all_parlays if p.get("status") == "won"),
        "lost": sum(1 for p in all_parlays if p.get("status") == "lost"),
        "pending": sum(1 for p in all_parlays if p.get("status") == "pending"),
        "total_staked": round(sum(p.get("stake", 0) for p in all_parlays), 2),
        "total_won": round(sum(p.get("potential_payout", 0) for p in all_parlays if p.get("status") == "won"), 2),
        "avg_legs": round(sum(len(p.get("legs", [])) for p in all_parlays) / max(len(all_parlays), 1), 1)
    }
    
    # Recent results (last 20)
    recent_bets = await db.bet_slips.find(
        {"user_id": uid, "status": {"$in": ["won", "lost"]}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    
    streak = 0
    streak_type = None
    for bet in recent_bets:
        if streak_type is None:
            streak_type = bet["status"]
            streak = 1
        elif bet["status"] == streak_type:
            streak += 1
        else:
            break
    
    return {
        "cumulative_pl": cumulative_pl,
        "sport_breakdown": sport_breakdown,
        "market_breakdown": market_breakdown,
        "parlay_stats": parlay_stats,
        "current_streak": {"type": streak_type or "none", "count": streak},
        "total_resolved": len(all_bets)
    }

# ============ STARTUP ============
@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.parlays.create_index("user_id")
    await db.bet_slips.create_index("user_id")
    await db.chat_messages.create_index([("user_id", 1), ("session_id", 1)])
    await db.payment_transactions.create_index("session_id")
    
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@parlayPro.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "subscription": "premium",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user seeded: {admin_email}")
    
    # Write test credentials
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"# Test Credentials\n\n## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: admin\n\n## Auth Endpoints\n- POST /api/auth/register\n- POST /api/auth/login\n- POST /api/auth/logout\n- GET /api/auth/me\n- POST /api/auth/refresh\n")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://parlay-pro-13.preview.emergentagent.com", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
