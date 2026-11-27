from dotenv import load_dotenv
load_dotenv()

from pathlib import Path
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env")

# NOTE: Restart server after changing .env
OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY")

from core.config import settings
from api.router import api_router
from routes.market import router as market_router

app = FastAPI(title=settings.PROJECT_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all during dev
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(market_router, prefix=settings.API_V1_STR)

@app.on_event("startup")
async def startup_event():
    try:
        from services.chatbot_rag import rag_service
        print("🌱 SmartAgriculture Assistant RAG Engine pre-warmed successfully.")
    except Exception as e:
        print(f"⚠️ RAG Startup pre-warm warning: {e}")

if __name__ == "__main__":
    import uvicorn
    print("🚀 Backend running on http://127.0.0.1:8000")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
