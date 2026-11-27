from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from core.db import get_db, is_mongo_connected

router = APIRouter()

class LoginRequest(BaseModel):
    identity: str
    phone: Optional[str] = None
    mobile: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = "Farmer"
    profile: Optional[Dict[str, Any]] = None

class ProfileUpdateRequest(BaseModel):
    user_id: str
    state: Optional[str] = None
    district: Optional[str] = None
    soil_type: Optional[str] = None
    land_size: Optional[str] = None
    language: Optional[str] = "en"

# In-memory session database for backend sync fallback
_USER_DB = {}

@router.post("/login")
def login_user(req: LoginRequest):
    try:
        phone_num = req.phone or req.mobile or (req.identity if not "@" in req.identity else None)
        user_id = f"usr_{abs(hash(req.identity + str(phone_num))) & 0xffffff}"
        name = req.identity.split("@")[0] if "@" in req.identity else req.identity

        user_data = {
            "id": user_id,
            "name": name,
            "phone": phone_num,
            "mobile": phone_num,
            "role": req.role or "Farmer",
            "isLoggedIn": True,
            "profile": req.profile or {},
            "status": "authenticated",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }

        # Store in in-memory dict fallback
        _USER_DB[user_id] = user_data

        # Store in MongoDB database if connected
        db = get_db()
        db_saved = False
        if db is not None:
            try:
                db.users.update_one(
                    {"id": user_id},
                    {"$set": user_data, "$setOnInsert": {"created_at": datetime.now(timezone.utc).isoformat()}},
                    upsert=True
                )
                db_saved = True
            except Exception as mongo_err:
                print(f"⚠️ MongoDB write warning: {mongo_err}")

        return {
            "status": "success",
            "user": user_data,
            "storage": "mongodb" if db_saved else "local_fallback"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

@router.post("/profile")
def update_profile(req: ProfileUpdateRequest):
    try:
        profile_data = {
            "state": req.state,
            "district": req.district,
            "soil_type": req.soil_type,
            "land_size": req.land_size,
            "language": req.language,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }

        if req.user_id in _USER_DB:
            if "profile" not in _USER_DB[req.user_id]:
                _USER_DB[req.user_id]["profile"] = {}
            _USER_DB[req.user_id]["profile"].update(profile_data)

        db = get_db()
        db_saved = False
        if db is not None:
            try:
                db.users.update_one(
                    {"id": req.user_id},
                    {"$set": {"profile": profile_data, "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
                db_saved = True
            except Exception as mongo_err:
                print(f"⚠️ MongoDB profile write warning: {mongo_err}")

        return {
            "status": "success",
            "message": "Profile updated successfully in database",
            "storage": "mongodb" if db_saved else "local_fallback"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Profile update failed: {str(e)}")

@router.get("/user/{user_id}")
def get_user(user_id: str):
    db = get_db()
    if db is not None:
        try:
            user_doc = db.users.find_one({"id": user_id}, {"_id": 0})
            if user_doc:
                return {"status": "success", "user": user_doc, "source": "mongodb"}
        except Exception:
            pass

    if user_id in _USER_DB:
        return {"status": "success", "user": _USER_DB[user_id], "source": "memory"}

    return {"status": "error", "message": "User not found"}
