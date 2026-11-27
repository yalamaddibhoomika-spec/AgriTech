import logging
from services.prediction_service import PredictionService
from services.recommendation_service import RecommendationService
from services.agent_crew import AgentCrewOrchestrator
from services.ebmo_optimizer import EBMOOptimizer
from services.ml_ensemble import MLEnsembleEngine

class PredictionEngine:
    @classmethod
    def predict(cls, state: str, district: str, soil_type: str, previous_crop: str, season: str) -> dict:
        logger = logging.getLogger(__name__)
        try:
            res = PredictionService.predict(
                state=state,
                district=district,
                soil_type=soil_type,
                previous_crop=previous_crop,
                season=season
            )
            logger.info("Prediction service completed")

            # Project 62 Feature 1: Run EBMO Feature Optimization Algorithm
            ebmo_result = {}
            try:
                optimizer = EBMOOptimizer()
                ebmo_result = optimizer.optimize_features({
                    "state": state,
                    "district": district,
                    "soil_type": soil_type,
                    "temperature": 28.5,
                    "soil_moisture": 30.0,
                    "rainfall": 550.0
                })
            except Exception as ebmo_err:
                logger.error(f"EBMO optimization error: {ebmo_err}")

            # Project 62 Feature 2: Run Multi-Model Baseline Comparison (SVM, RF, NN, Decision Tree)
            ensemble_result = {}
            try:
                ensemble_result = MLEnsembleEngine.evaluate_models(
                    state=state,
                    district=district,
                    soil_type=soil_type,
                    season=season,
                    previous_crop=previous_crop,
                    predicted_crop=res.get("predicted_crop", "")
                )
            except Exception as ens_err:
                logger.error(f"ML Ensemble evaluation error: {ens_err}")

            # Run the 10-Agent Crew to generate dynamic collaboration logs
            crew_payload = {
                "state": state,
                "district": district,
                "soil_type": soil_type,
                "previous_crop": previous_crop,
                "season": season,
                "prediction": res
            }
            try:
                crew_result = AgentCrewOrchestrator.run_crew(crew_payload)
                agent_logs = crew_result["logs"]
            except Exception as crew_err:
                logger.error(f"Failed to run agent crew during prediction: {crew_err}")
                agent_logs = []

            predicted_crop = res.get("predicted_crop") or ensemble_result.get("consensus_crop", "Rice")
            confidence_score = float(res.get("confidence_score") or ensemble_result.get("consensus_confidence", 0.85))

            return {
                "predicted_crop": predicted_crop,
                "confidence_score": confidence_score,
                "alternative_crops": res.get("alternative_crops", ["Maize", "Moong Dal"]),
                "intercropping": res.get("intercropping", []),
                "crop_rotation": res.get("crop_rotation", []),
                "irrigation": res.get("irrigation", {}),
                "fertilizer": res.get("fertilizer", {}),
                "organic_fertilizer": res.get("organic_fertilizer") or res.get("fertilizer", {}).get("organic_fertilizer", "FYM @ 10 t/ha + Bio-fertilizer"),
                "organic_breakdown": res.get("organic_breakdown") or res.get("fertilizer", {}).get("organic_breakdown", []),
                "xai_explanation": res.get("xai_explanation", {}),
                "ebmo_optimization": ebmo_result,
                "ml_model_comparison": ensemble_result,
                "is_mock": res.get("is_mock", False),
                "agent_logs": agent_logs
            }
        except Exception as e:
            logger.error("Prediction engine failed: %s", e)
            return {
                "predicted_crop": "Rice",
                "confidence_score": 0.85,
                "alternative_crops": ["Maize", "Moong Dal"],
                "intercropping": [],
                "crop_rotation": [],
                "irrigation": {},
                "fertilizer": {},
                "xai_explanation": {},
                "ebmo_optimization": {},
                "ml_model_comparison": {},
                "is_mock": True,
                "agent_logs": []
            }
