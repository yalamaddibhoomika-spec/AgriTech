from fastapi import APIRouter, HTTPException
from models.schemas import PredictionRequest, PredictionResponse
# from services.prediction_engine import MockMLModel
from services.prediction_engine import PredictionEngine

router = APIRouter()

@router.post("/predict", response_model=PredictionResponse)
def predict_crop(request: PredictionRequest):
    try:
        required_fields = {
            "state": request.state,
            "district": request.district,
            "soil_type": request.soil_type,
            "previous_crop": request.previous_crop,
            "season": request.season,
        }
        missing_fields = [name for name, value in required_fields.items() if not str(value).strip()]
        if missing_fields:
            raise HTTPException(
                status_code=422,
                detail=f"Missing required fields: {', '.join(missing_fields)}",
            )

        print(
            "🧠 ML INPUT FEATURES:",
            {
                "state": request.state,
                "district": request.district,
                "soil_type": request.soil_type,
                "season": request.season,
                "previous_crop": request.previous_crop,
                "temperature": request.temperature,
                "humidity": request.humidity,
                "rainfall": request.rainfall,
            },
        )
        # In a real environment, load `.pkl` and run it. 
        # For phase 1, we use fallback mock model to ensure backend NEVER crashes.
        # return MockMLModel.predict(
        #     temperature=request.temperature,
        #     humidity=request.humidity,
        #     rainfall=request.rainfall,
        #     soil_type=request.soil_type,
        #     season=request.season,
        #     region=request.region
        # )
        return PredictionEngine.predict(
            state=request.state,
            district=request.district,
            soil_type=request.soil_type,
            previous_crop=request.previous_crop,
            season=request.season
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
