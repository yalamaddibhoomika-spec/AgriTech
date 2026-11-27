from fastapi import APIRouter, HTTPException
import asyncio
from models.schemas import ChatRequest, ChatResponse
from services.chat_engine import ChatEngine

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
async def chat_with_bot(request: ChatRequest):
    try:
        if not str(request.message).strip():
            raise HTTPException(status_code=422, detail="message is required")

        language = request.language or "en"
        context = {
            "weather": request.weather or {},
            "prediction": request.prediction or {},
            "forecast": request.forecast or {},
            "language": language,
        }

        reply = await asyncio.wait_for(
            ChatEngine.get_response(message=request.message, context=context, language=language),
            timeout=20.0,
        )
        return reply
    except HTTPException:
        raise
    except asyncio.TimeoutError:
        return {
            "message": ChatEngine.get_timeout_message(request.language or "en"),
            "response": ChatEngine.get_timeout_message(request.language or "en"),
            "weather": request.weather or {},
            "prediction": request.prediction or {},
            "language": request.language or "en",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
