"""
Crop Recommendation Model Training Script
Trains a MultiOutput Random Forest Classifier for Crop, Intercropping, and Crop Rotation.
Outputs artifacts to backend/models/crops.pkl
"""
import os
import joblib
import numpy as np
import pandas as pd

try:
    import matplotlib.pyplot as plt  # type: ignore[reportMissingImports]
except Exception:
    plt = None

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputClassifier
from sklearn.preprocessing import LabelEncoder, OrdinalEncoder


# -----------------------------
# Configuration
# -----------------------------
DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "final_dataset_with_crops.csv")
MODEL_OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "crops.pkl")

USER_INPUTS = ["State", "District", "Soil Type", "Previous Crop", "Season"]
TARGETS = ["Crop", "Intercropping", "Crop Rotation"]


# -----------------------------
# Data prep
# -----------------------------
def ensure_season_column(df: pd.DataFrame) -> pd.DataFrame:
    """Ensure 'Season' exists. If absent, create a conservative fallback season."""
    if "Season" in df.columns:
        return df

    month_like_cols = [c for c in df.columns if str(c).strip().lower() in {"month", "months", "crop month"}]
    if month_like_cols:
        month_col = month_like_cols[0]
        month_map = {
            "june": "Kharif", "july": "Kharif", "august": "Kharif", "september": "Kharif", "october": "Kharif",
            "november": "Rabi", "december": "Rabi", "january": "Rabi", "february": "Rabi", "march": "Rabi",
            "april": "Zaid", "may": "Zaid",
        }
        df["Season"] = (
            df[month_col]
            .astype(str)
            .str.strip()
            .str.lower()
            .map(month_map)
            .fillna("Kharif")
        )
    else:
        df["Season"] = "Kharif"

    return df


def normalize_text_cols(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    for col in cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().str.title()
    return df


def load_and_prepare_data() -> tuple[pd.DataFrame, pd.DataFrame]:
    df = pd.read_csv(DATA_PATH)
    df = ensure_season_column(df)

    required_cols = USER_INPUTS + TARGETS
    missing = [c for c in required_cols if c not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns in dataset: {missing}")

    df = normalize_text_cols(df, USER_INPUTS + TARGETS)
    df = df.dropna(subset=required_cols).copy()

    X = df[USER_INPUTS]
    y = df[TARGETS]
    return X, y


# -----------------------------
# Training
# -----------------------------
def train_model() -> dict:
    X, y = load_and_prepare_data()

    oe = OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
    X_enc = oe.fit_transform(X[USER_INPUTS])

    label_encoders: dict[str, LabelEncoder] = {}
    y_enc = np.zeros_like(y.values, dtype=np.int64)
    for i, target in enumerate(TARGETS):
        le = LabelEncoder()
        y_enc[:, i] = le.fit_transform(y[target])
        label_encoders[target] = le

    X_train, X_test, y_train, y_test = train_test_split(
        X_enc, y_enc, test_size=0.2, random_state=42
    )

    base_model = RandomForestClassifier(
        n_estimators=300,
        random_state=42,
        n_jobs=-1,
        class_weight="balanced_subsample",
    )
    model = MultiOutputClassifier(base_model)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)

    metrics = {}
    for i, target in enumerate(TARGETS):
        acc = accuracy_score(y_test[:, i], y_pred[:, i])
        metrics[target] = acc
        print(f"{target} Accuracy: {acc:.4f}")
        print(classification_report(y_test[:, i], y_pred[:, i], zero_division=0))

    if plt is not None:
        plt.figure(figsize=(8, 5))
        plt.bar(list(metrics.keys()), list(metrics.values()))
        plt.ylim(0, 1)
        plt.title("Target-wise Accuracy")
        plt.ylabel("Accuracy")
        plt.tight_layout()
        plt.show()

    feature_names = USER_INPUTS
    print("Feature names used for training:", feature_names)

    artifacts = {
        "model": model,
        "ordinal_encoder": oe,
        "label_encoders": label_encoders,
        "user_inputs": USER_INPUTS,
        "targets": TARGETS,
    }

    os.makedirs(os.path.dirname(MODEL_OUT_PATH), exist_ok=True)
    joblib.dump(artifacts, MODEL_OUT_PATH)
    print(f"Model saved to: {MODEL_OUT_PATH}")

    return artifacts


# -----------------------------
# Prediction helper
# -----------------------------
def predict_crop(state, district, soil_type, previous_crop, season):
    arts = joblib.load(MODEL_OUT_PATH)
    cat_row = pd.DataFrame(
        [[state, district, soil_type, previous_crop, season]],
        columns=arts["user_inputs"],
    )
    cat_enc = arts["ordinal_encoder"].transform(cat_row)
    pred = arts["model"].predict(cat_enc)[0]
    return {
        t: arts["label_encoders"][t].inverse_transform([int(pred[i])])[0]
        for i, t in enumerate(arts["targets"])
    }


if __name__ == "__main__":
    train_model()
