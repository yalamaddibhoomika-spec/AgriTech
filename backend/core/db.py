import os
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "smartagriculture")

db_client = None
db_instance = None
mongo_connected = False

try:
    from pymongo import MongoClient
    # Attempt quick connection with server selection timeout of 2 seconds
    client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=2000)
    client.admin.command('ping')
    db_client = client
    db_instance = client[MONGODB_DB_NAME]
    mongo_connected = True
    print(f"[MongoDB] Successfully connected to MongoDB at {MONGODB_URL}, Database: '{MONGODB_DB_NAME}'")
except Exception as e:
    mongo_connected = False
    print(f"[MongoDB] Connection notice: {e}. Session persistence running with in-memory & local storage sync fallback.")

def get_db():
    if mongo_connected and db_instance is not None:
        return db_instance
    return None

def is_mongo_connected() -> bool:
    return mongo_connected
