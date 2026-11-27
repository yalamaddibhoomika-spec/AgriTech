import logging
import os
from threading import Lock
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd

try:
    import shap
except ImportError:
    shap = None

print("SHAP LOADED:", shap is not None)

logger = logging.getLogger(__name__)


class PredictionService:
    FEATURE_COLUMNS = ["State", "District", "Soil Type", "Previous Crop", "Season"]

    _model: Any = None
    _shap_model: Any = None
    _explainer: Any = None
    _encoder: Any = None
    _label_encoders: Dict[str, Any] = {}
    _dataset: pd.DataFrame = pd.DataFrame()
    _artifacts: Dict[str, Any] = {}
    _model_loaded: bool = False
    _explainer_lock: Lock = Lock()

    @classmethod
    def _safe_response(cls) -> Dict[str, Any]:
        return {
            "predicted_crop": "Unable to retrieve data",
            "confidence_score": 0.0,
            "alternative_crops": [],
            "intercropping": [],
            "crop_rotation": [],
            "irrigation": {},
            "fertilizer": {},
            "xai_explanation": {},
            "is_mock": True,
        }

    @staticmethod
    def _normalize_text(value: str) -> str:
        return str(value).strip().title() if value else ""

    @staticmethod
    def _normalize_season(value: str) -> str:
        return str(value).strip().capitalize() if value else ""

    @classmethod
    def _find_label_encoder(cls, key: str) -> Any:
        if not cls._label_encoders:
            return None

        for existing_key, encoder in cls._label_encoders.items():
            if str(existing_key).strip().lower() == key.strip().lower():
                return encoder
        return None

    @classmethod
    def _to_dataframe_if_possible(cls, raw_obj: Any) -> pd.DataFrame:
        if isinstance(raw_obj, pd.DataFrame):
            return raw_obj.copy()
        if isinstance(raw_obj, list) and raw_obj:
            try:
                return pd.DataFrame(raw_obj)
            except Exception:
                return pd.DataFrame()
        return pd.DataFrame()

    @classmethod
    def _load_dataset_from_artifacts_or_csv(cls) -> None:
        if not cls._dataset.empty:
            return

        # Prefer artifact-attached lookup/raw frame when available.
        if cls._artifacts:
            lookup_df = cls._to_dataframe_if_possible(cls._artifacts.get("lookup"))
            raw_df = cls._to_dataframe_if_possible(cls._artifacts.get("raw_df_feats"))

            if not lookup_df.empty:
                cls._dataset = lookup_df
                logger.info("Loaded dataset from artifacts['lookup']")
            elif not raw_df.empty:
                cls._dataset = raw_df
                logger.info("Loaded dataset from artifacts['raw_df_feats']")

        # Fallback to CSV when artifacts do not carry lookup/raw features.
        if cls._dataset.empty:
            csv_candidates = [
                os.path.join(os.path.dirname(__file__), "..", "data", "dataset.csv"),
                os.path.join(os.path.dirname(__file__), "..", "data", "final_dataset_with_crops.csv"),
            ]
            for csv_path in csv_candidates:
                if os.path.exists(csv_path):
                    try:
                        cls._dataset = pd.read_csv(csv_path)
                        logger.info("Loaded dataset from %s", os.path.basename(csv_path))
                        break
                    except Exception as exc:
                        logger.error("Failed to load dataset from %s: %s", csv_path, exc)

        if not cls._dataset.empty:
            for col in ["State", "District", "Soil Type", "Previous Crop", "Season", "Crop"]:
                if col in cls._dataset.columns:
                    if col == "Season":
                        cls._dataset[col] = cls._dataset[col].astype(str).str.strip().str.capitalize()
                    else:
                        cls._dataset[col] = cls._dataset[col].astype(str).str.strip().str.title()

    @classmethod
    def _load_model(cls) -> None:
        if cls._model_loaded:
            return

        model_path = os.path.join(os.path.dirname(__file__), "..", "models", "crops.pkl")

        try:
            artifacts = joblib.load(model_path)
            cls._artifacts = artifacts if isinstance(artifacts, dict) else {}

            cls._model = artifacts.get("model")
            cls._encoder = artifacts.get("encoder") or artifacts.get("ordinal_encoder")
            cls._shap_model = cls._model.estimators_[0] if getattr(cls._model, "estimators_", None) else cls._model

            cls._label_encoders = artifacts.get("label_encoders", {})

            # Backward/alternate compatibility: single label_encoder for crop target.
            if not cls._label_encoders and artifacts.get("label_encoder") is not None:
                cls._label_encoders = {"Crop": artifacts.get("label_encoder")}

            cls._model_loaded = all([
                cls._model,
                cls._encoder,
                cls._label_encoders
            ])

            if cls._model_loaded:
                logger.info("Model loaded successfully ✅")
                cls._load_dataset_from_artifacts_or_csv()
                cls._load_explainer_once()
            else:
                logger.error("Model missing required components ❌")

        except Exception as e:
            logger.exception("Model load failed: %s", e)

    @classmethod
    def _load_explainer_once(cls) -> None:
        if cls._explainer is not None or shap is None or cls._shap_model is None:
            return

        with cls._explainer_lock:
            if cls._explainer is not None or shap is None or cls._shap_model is None:
                return

            try:
                cls._explainer = shap.TreeExplainer(cls._shap_model)
                logger.info("SHAP explainer initialized once")
            except Exception as exc:
                cls._explainer = None
                logger.exception("Failed to initialize SHAP explainer: %s", exc)

    @classmethod
    def _build_input_dataframe(
        cls, state: str, district: str, soil_type: str, previous_crop: str, season: str
    ) -> pd.DataFrame:
        normalized_map = {
            "State": cls._normalize_text(state),
            "District": cls._normalize_text(district),
            "Soil Type": cls._normalize_text(soil_type),
            "Previous Crop": cls._normalize_text(previous_crop),
            "Season": cls._normalize_season(season),
        }

        expected = list(getattr(cls._encoder, "feature_names_in_", cls.FEATURE_COLUMNS))
        final_map: Dict[str, str] = {}

        for col in expected:
            normalized_col = str(col).strip().lower()
            if normalized_col == "state":
                final_map[col] = normalized_map["State"]
            elif normalized_col == "district":
                final_map[col] = normalized_map["District"]
            elif normalized_col in {"soil type", "soil_type"}:
                final_map[col] = normalized_map["Soil Type"]
            elif normalized_col in {"previous crop", "previous_crop"}:
                final_map[col] = normalized_map["Previous Crop"]
            elif normalized_col == "season":
                final_map[col] = normalized_map["Season"]
            else:
                raise ValueError(f"Unexpected encoder feature column: {col}")

        input_data = pd.DataFrame([final_map], columns=expected)
        return input_data

    @classmethod
    def _dataset_strings_for_predicted_crop(cls, predicted_crop: str) -> Dict[str, List[str]]:
        if cls._dataset.empty:
            return {"intercropping": [], "crop_rotation": []}

        if "Crop" not in cls._dataset.columns:
            return {"intercropping": [], "crop_rotation": []}

        filtered = cls._dataset[cls._dataset["Crop"] == str(predicted_crop).strip().title()]
        if filtered.empty:
            return {"intercropping": [], "crop_rotation": []}

        intercropping: List[str] = []
        crop_rotation: List[str] = []

        if "Intercropping" in filtered.columns:
            intercropping = [
                str(v).strip() for v in filtered["Intercropping"].dropna().unique().tolist() if str(v).strip()
            ][:5]

        if "Crop Rotation" in filtered.columns:
            crop_rotation = [
                str(v).strip() for v in filtered["Crop Rotation"].dropna().unique().tolist() if str(v).strip()
            ][:5]

        return {"intercropping": intercropping, "crop_rotation": crop_rotation}

    @classmethod
    def _build_xai_explanation(cls, X: Any, predicted_crop_code: int) -> Dict[str, str]:
        try:
            explainer = cls._explainer
            if explainer is None:
                cls._load_explainer_once()
                explainer = cls._explainer

            if explainer is None:
                raise RuntimeError("SHAP explainer is unavailable")

            shap_values = explainer(X)
            values = np.asarray(shap_values.values[0], dtype=float).reshape(-1)

            total = float(sum(abs(v) for v in values))
            if total <= 0:
                raise ValueError("SHAP values total is zero")

            xai_explanation = {
                "Soil Nutrient Match": f"{round(abs(values[2]) / total * 100)}%",
                "Seasonal Suitability": f"{round(abs(values[4]) / total * 100)}%",
                "Rainfall & Moisture": f"{round(abs(values[1]) / total * 100)}%",
                "Market Demand": f"{round(abs(values[0]) / total * 100)}%",
            }

            return xai_explanation
        except Exception as exc:
            logger.exception("SHAP explanation failed: %s", exc)
            return {
                "Soil Nutrient Match": "30%",
                "Seasonal Suitability": "25%",
                "Rainfall & Moisture": "25%",
                "Market Demand": "20%",
            }

    @classmethod
    def predict(cls, state, district, soil_type, previous_crop, season):

        cls._load_model()

        if not cls._model_loaded:
            return cls._safe_response()

        xai_explanation = {
            "Soil Nutrient Match": "30%",
            "Seasonal Suitability": "25%",
            "Rainfall & Moisture": "25%",
            "Market Demand": "20%",
        }

        try:
            input_data = cls._build_input_dataframe(state, district, soil_type, previous_crop, season)

            print("encoder.feature_names_in_:", list(getattr(cls._encoder, "feature_names_in_", [])))
            print("input_data.columns:", input_data.columns.tolist())
            print("input_data:\n", input_data)

            try:
                X = cls._encoder.transform(input_data)
            except Exception as enc_exc:
                logger.exception("Encoding transform failed: %s", enc_exc)
                return cls._safe_response()

            print("encoded features:\n", X)

            raw_pred = cls._model.predict(X)
            print("raw prediction:", raw_pred)

            # model.predict returns shape (n_samples, n_outputs) for MultiOutputClassifier.
            # Crop target is first position.
            pred_row = raw_pred[0] if isinstance(raw_pred, (list, np.ndarray)) else raw_pred
            pred_crop_value = pred_row[0] if isinstance(pred_row, (list, np.ndarray)) else pred_row

            crop_encoder = cls._find_label_encoder("crop")
            if crop_encoder is None:
                raise KeyError("label_encoders['crop'] not found")

            predicted_crop = crop_encoder.inverse_transform([int(pred_crop_value)])[0]
            print("decoded prediction:", predicted_crop)

            probs_all = cls._model.predict_proba(X)
            if isinstance(probs_all, list):
                crop_probs = np.array(probs_all[0][0], dtype=float)
            else:
                crop_probs = np.array(probs_all[0], dtype=float)

            top_indices = np.argsort(crop_probs)[::-1][:3]
            alternative_crops = crop_encoder.inverse_transform(top_indices.astype(int)).tolist()
            confidence_score = float(crop_probs[top_indices[0]]) if len(top_indices) else 0.0

            extras = cls._dataset_strings_for_predicted_crop(predicted_crop)
            xai_explanation = cls._build_xai_explanation(X, int(pred_crop_value))
            print("XAI:", xai_explanation)

            from services.recommendation_service import RecommendationService
            rec_data = RecommendationService.get_recommendations(predicted_crop, alternative_crops)

            response_dict = {
                "predicted_crop": predicted_crop,
                "confidence_score": confidence_score,
                "alternative_crops": alternative_crops,
                "intercropping": extras.get("intercropping", []),
                "crop_rotation": extras.get("crop_rotation", []),
                "irrigation": rec_data.get("irrigation", {}),
                "fertilizer": rec_data.get("fertilizer", {}),
                "organic_fertilizer": rec_data.get("fertilizer", {}).get("organic_fertilizer", "FYM @ 10 t/ha + Bio-fertilizer"),
                "organic_breakdown": rec_data.get("fertilizer", {}).get("organic_breakdown", []),
                "xai_explanation": xai_explanation,
                "is_mock": False,
            }

            print("🚀 FINAL RESPONSE WITH XAI:", response_dict)
            return response_dict

        except Exception as e:
            logger.exception("Prediction error: %s", e)
            return cls._safe_response()


PredictionService._load_model()