import os
import uuid
from collections import OrderedDict
from threading import Lock

from core.config import supabase

# Explicit single-process demo mode. Never switch storage on a database error.
_DEMO_USERS = os.getenv("DEMO_IN_MEMORY_USERS") == "1"
_users: OrderedDict[str, dict] = OrderedDict()
_users_lock = Lock()
_MAX_USERS = 64


def create_user(name: str, profile_image_url: str | None = None) -> dict:
    """Register a player and return user info."""
    user_id = uuid.uuid4().hex[:12]
    row = {
        "id": user_id,
        "name": name,
        "profile_image_url": profile_image_url,
    }
    if _DEMO_USERS:
        with _users_lock:
            _users[user_id] = row
            if len(_users) > _MAX_USERS:
                _users.popitem(last=False)
    else:
        result = supabase.table("users").insert(row).execute()
        if not result.data:
            raise Exception("Failed to create user")
    return {
        "user_id": user_id,
        "name": name,
        "profile_image_url": profile_image_url,
    }


def get_user(user_id: str) -> dict | None:
    """Fetch a player for room creation or joining."""
    if _DEMO_USERS:
        with _users_lock:
            row = _users.get(user_id)
    else:
        result = supabase.table("users").select("*").eq("id", user_id).execute()
        row = result.data[0] if result.data else None
    if row is None:
        return None
    return {
        "user_id": row["id"],
        "name": row["name"],
        "profile_image_url": row.get("profile_image_url"),
    }
