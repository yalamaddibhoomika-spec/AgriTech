from services.prediction_service import PredictionService


class ModelService:
    @staticmethod
    def predict(state: str, district: str, soil_type: str, previous_crop: str, season: str) -> dict:
        return PredictionService.predict(
            state=state,
            district=district,
            soil_type=soil_type,
            previous_crop=previous_crop,
            season=season,
        )
