from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import asyncio
import random
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    hashed_password: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class EnergyMetric(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    voltage: float
    current: float
    power: float
    frequency: float
    power_factor: float
    energy_consumed: float
    cost: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Device(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str
    status: str
    power_consumption: float
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Utility functions
def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# Auth endpoints
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password)
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email}
    }

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(user_data.password, user['hashed_password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user['id']}, expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {"id": user['id'], "email": user['email']}
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"id": current_user['id'], "email": current_user['email']}

# Energy metrics endpoints
@api_router.get("/metrics/latest")
async def get_latest_metrics(current_user: dict = Depends(get_current_user)):
    # Generate simulated real-time data
    base_voltage = 230.0
    base_current = 15.0
    
    metric = {
        "voltage": round(base_voltage + random.uniform(-5, 5), 2),
        "current": round(base_current + random.uniform(-2, 2), 2),
        "power": 0,
        "frequency": round(50.0 + random.uniform(-0.5, 0.5), 2),
        "power_factor": round(random.uniform(0.85, 0.99), 2),
        "energy_consumed": round(random.uniform(100, 500), 2),
        "cost": 0,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    metric['power'] = round(metric['voltage'] * metric['current'] * metric['power_factor'] / 1000, 2)
    metric['cost'] = round(metric['energy_consumed'] * 0.12, 2)
    
    return metric

@api_router.get("/metrics/history")
async def get_metrics_history(current_user: dict = Depends(get_current_user)):
    # Generate 24 hours of historical data
    history = []
    now = datetime.now(timezone.utc)
    
    for i in range(24):
        timestamp = now - timedelta(hours=23-i)
        hour = timestamp.hour
        
        # Simulate day/night patterns
        base_consumption = 150 if 6 <= hour <= 22 else 80
        consumption = base_consumption + random.uniform(-20, 20)
        
        history.append({
            "timestamp": timestamp.isoformat(),
            "energy_consumed": round(consumption, 2),
            "cost": round(consumption * 0.12, 2),
            "power": round(consumption / 10, 2)
        })
    
    return history

# Device endpoints
@api_router.get("/devices")
async def get_devices(current_user: dict = Depends(get_current_user)):
    devices = [
        {
            "id": "dev-001",
            "name": "Solar Panel Array",
            "type": "Generator",
            "status": "active",
            "power_consumption": round(random.uniform(-5000, -3000), 2),
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "dev-002",
            "name": "HVAC System",
            "type": "Consumer",
            "status": "active",
            "power_consumption": round(random.uniform(2000, 3500), 2),
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "dev-003",
            "name": "Lighting Grid",
            "type": "Consumer",
            "status": "active",
            "power_consumption": round(random.uniform(500, 1000), 2),
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "dev-004",
            "name": "Battery Storage",
            "type": "Storage",
            "status": "charging",
            "power_consumption": round(random.uniform(-1000, 1000), 2),
            "last_updated": datetime.now(timezone.utc).isoformat()
        }
    ]
    return devices

# WebSocket for real-time updates
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

@api_router.websocket("/ws/metrics")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Generate and send real-time metrics every 2 seconds
            base_voltage = 230.0
            base_current = 15.0
            
            metric = {
                "voltage": round(base_voltage + random.uniform(-5, 5), 2),
                "current": round(base_current + random.uniform(-2, 2), 2),
                "power": 0,
                "frequency": round(50.0 + random.uniform(-0.5, 0.5), 2),
                "power_factor": round(random.uniform(0.85, 0.99), 2),
                "energy_consumed": round(random.uniform(100, 500), 2),
                "cost": 0,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            
            metric['power'] = round(metric['voltage'] * metric['current'] * metric['power_factor'] / 1000, 2)
            metric['cost'] = round(metric['energy_consumed'] * 0.12, 2)
            
            await websocket.send_text(json.dumps(metric))
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()