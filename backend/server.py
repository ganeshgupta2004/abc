from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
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
import jwt


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'ankit-studios-lead-system-secret-key-2025')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 43200  # 30 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")


# ============ Models ============

class UserRole:
    ADMIN = "admin"
    LEAD_FOLLOWER = "lead_follower"


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str  # admin or lead_follower
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: User


class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    event_date: str
    location: str
    contact_number: str
    assigned_to: Optional[str] = None  # User ID
    assigned_to_name: Optional[str] = None  # User Name for display
    notes: str = ""
    status: str = "all_leads"  # all_leads, ringing, quotation_sent, booking_done, blacklisted
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by: str = ""  # User ID who created
    created_by_name: str = ""  # User Name who created


class LeadCreate(BaseModel):
    client_name: str
    event_date: str
    location: str
    contact_number: str
    assigned_to: Optional[str] = None
    notes: str = ""


class LeadUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    assigned_to: Optional[str] = None


class LeadActivity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    user_id: str
    user_name: str
    action: str  # status_change, note_added, assignment_change
    old_value: str = ""
    new_value: str = ""
    notes: str = ""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ Auth Utilities ============

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password):
    return pwd_context.hash(password)


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)


async def get_current_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# ============ Initialize Default Admin ============

async def initialize_default_admin():
    admin_email = "admin@ankitstudios.com"
    existing_admin = await db.users.find_one({"email": admin_email})
    
    if not existing_admin:
        admin_user = User(
            email=admin_email,
            name="Admin",
            role=UserRole.ADMIN
        )
        user_doc = admin_user.model_dump()
        user_doc['created_at'] = user_doc['created_at'].isoformat()
        user_doc['password'] = get_password_hash("Admin@123")
        await db.users.insert_one(user_doc)
        logger.info(f"Default admin created: {admin_email} / Admin@123")


# ============ Routes ============

@api_router.get("/")
async def root():
    return {"message": "Ankit Studios Lead Management System API"}


@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate, current_user: User = Depends(get_current_admin)):
    """Admin only - Register new Lead Follower"""
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_doc = user.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    user_doc['password'] = get_password_hash(user_data.password)
    
    await db.users.insert_one(user_doc)
    return user


@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": user_doc['id']})
    
    # Convert datetime string back to datetime
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    
    return Token(access_token=access_token, token_type="bearer", user=user)


@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_admin)):
    """Admin only - Get all users"""
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users


@api_router.get("/users/followers", response_model=List[User])
async def get_lead_followers(current_user: User = Depends(get_current_user)):
    """Get all lead followers for assignment dropdown"""
    followers = await db.users.find(
        {"role": UserRole.LEAD_FOLLOWER}, 
        {"_id": 0, "password": 0}
    ).to_list(1000)
    
    for follower in followers:
        if isinstance(follower['created_at'], str):
            follower['created_at'] = datetime.fromisoformat(follower['created_at'])
    
    return followers


@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_admin)):
    """Admin only - Delete user"""
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}


@api_router.post("/leads", response_model=Lead)
async def create_lead(lead_data: LeadCreate, current_user: User = Depends(get_current_user)):
    """Create new lead (Admin only)"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admin can create leads")
    
    # Get assigned user name if assigned
    assigned_to_name = None
    if lead_data.assigned_to and lead_data.assigned_to != "unassigned":
        assigned_user = await db.users.find_one({"id": lead_data.assigned_to}, {"_id": 0})
        if assigned_user:
            assigned_to_name = assigned_user['name']
    
    # Handle unassigned case
    lead_dict = lead_data.model_dump()
    if lead_dict.get('assigned_to') == "unassigned":
        lead_dict['assigned_to'] = None
    
    lead = Lead(
        **lead_dict,
        assigned_to_name=assigned_to_name,
        created_by=current_user.id,
        created_by_name=current_user.name
    )
    
    lead_doc = lead.model_dump()
    lead_doc['created_at'] = lead_doc['created_at'].isoformat()
    
    await db.leads.insert_one(lead_doc)
    
    # Log activity
    activity = LeadActivity(
        lead_id=lead.id,
        user_id=current_user.id,
        user_name=current_user.name,
        action="lead_created",
        new_value="Lead created",
        notes=lead_data.notes
    )
    activity_doc = activity.model_dump()
    activity_doc['timestamp'] = activity_doc['timestamp'].isoformat()
    await db.lead_activities.insert_one(activity_doc)
    
    return lead


@api_router.get("/leads", response_model=List[Lead])
async def get_leads(current_user: User = Depends(get_current_user)):
    """Get leads based on user role"""
    query = {}
    
    # Lead followers only see their assigned leads
    if current_user.role == UserRole.LEAD_FOLLOWER:
        query["assigned_to"] = current_user.id
    
    leads = await db.leads.find(query, {"_id": 0}).sort("created_at", -1).to_list(10000)
    
    for lead in leads:
        if isinstance(lead['created_at'], str):
            lead['created_at'] = datetime.fromisoformat(lead['created_at'])
    
    return leads


@api_router.get("/leads/{lead_id}", response_model=Lead)
async def get_lead(lead_id: str, current_user: User = Depends(get_current_user)):
    """Get single lead"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Lead followers can only see their assigned leads
    if current_user.role == UserRole.LEAD_FOLLOWER and lead['assigned_to'] != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if isinstance(lead['created_at'], str):
        lead['created_at'] = datetime.fromisoformat(lead['created_at'])
    
    return Lead(**lead)


@api_router.patch("/leads/{lead_id}", response_model=Lead)
async def update_lead(lead_id: str, update_data: LeadUpdate, current_user: User = Depends(get_current_user)):
    """Update lead status, notes, or assignment"""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Lead followers can only update their assigned leads
    if current_user.role == UserRole.LEAD_FOLLOWER and lead['assigned_to'] != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Lead followers cannot change assignment
    if current_user.role == UserRole.LEAD_FOLLOWER and update_data.assigned_to is not None:
        raise HTTPException(status_code=403, detail="Only admin can reassign leads")
    
    update_dict = {}
    
    # Track activities
    if update_data.status and update_data.status != lead['status']:
        activity = LeadActivity(
            lead_id=lead_id,
            user_id=current_user.id,
            user_name=current_user.name,
            action="status_change",
            old_value=lead['status'],
            new_value=update_data.status
        )
        activity_doc = activity.model_dump()
        activity_doc['timestamp'] = activity_doc['timestamp'].isoformat()
        await db.lead_activities.insert_one(activity_doc)
        update_dict['status'] = update_data.status
    
    if update_data.notes and update_data.notes != lead.get('notes', ''):
        activity = LeadActivity(
            lead_id=lead_id,
            user_id=current_user.id,
            user_name=current_user.name,
            action="note_added",
            notes=update_data.notes
        )
        activity_doc = activity.model_dump()
        activity_doc['timestamp'] = activity_doc['timestamp'].isoformat()
        await db.lead_activities.insert_one(activity_doc)
        update_dict['notes'] = update_data.notes
    
    if update_data.assigned_to is not None and update_data.assigned_to != lead.get('assigned_to'):
        # Handle unassigned case
        if update_data.assigned_to == "unassigned":
            assigned_user = None
            assigned_to_name = None
            update_data.assigned_to = None
        else:
            # Get new assigned user name
            assigned_user = await db.users.find_one({"id": update_data.assigned_to}, {"_id": 0})
            assigned_to_name = assigned_user['name'] if assigned_user else None
        
        activity = LeadActivity(
            lead_id=lead_id,
            user_id=current_user.id,
            user_name=current_user.name,
            action="assignment_change",
            old_value=lead.get('assigned_to_name', 'Unassigned'),
            new_value=assigned_to_name or 'Unassigned'
        )
        activity_doc = activity.model_dump()
        activity_doc['timestamp'] = activity_doc['timestamp'].isoformat()
        await db.lead_activities.insert_one(activity_doc)
        
        update_dict['assigned_to'] = update_data.assigned_to
        update_dict['assigned_to_name'] = assigned_to_name
    
    if update_dict:
        await db.leads.update_one({"id": lead_id}, {"$set": update_dict})
    
    # Get updated lead
    updated_lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if isinstance(updated_lead['created_at'], str):
        updated_lead['created_at'] = datetime.fromisoformat(updated_lead['created_at'])
    
    return Lead(**updated_lead)


@api_router.get("/leads/{lead_id}/activities", response_model=List[LeadActivity])
async def get_lead_activities(lead_id: str, current_user: User = Depends(get_current_user)):
    """Get activity history for a lead"""
    # Verify access
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if current_user.role == UserRole.LEAD_FOLLOWER and lead['assigned_to'] != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    activities = await db.lead_activities.find(
        {"lead_id": lead_id}, 
        {"_id": 0}
    ).sort("timestamp", -1).to_list(1000)
    
    for activity in activities:
        if isinstance(activity['timestamp'], str):
            activity['timestamp'] = datetime.fromisoformat(activity['timestamp'])
    
    return activities


@api_router.get("/stats")
async def get_stats(current_user: User = Depends(get_current_user)):
    """Get lead statistics"""
    query = {}
    
    # Lead followers only see their stats
    if current_user.role == UserRole.LEAD_FOLLOWER:
        query["assigned_to"] = current_user.id
    
    # Get counts by status
    all_leads = await db.leads.count_documents(query)
    ringing = await db.leads.count_documents({**query, "status": "ringing"})
    quotation_sent = await db.leads.count_documents({**query, "status": "quotation_sent"})
    booking_done = await db.leads.count_documents({**query, "status": "booking_done"})
    blacklisted = await db.leads.count_documents({**query, "status": "blacklisted"})
    
    return {
        "all_leads": all_leads,
        "ringing": ringing,
        "quotation_sent": quotation_sent,
        "booking_done": booking_done,
        "blacklisted": blacklisted
    }


# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup_event():
    await initialize_default_admin()
    logger.info("Application started")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
