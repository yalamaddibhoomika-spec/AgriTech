"""
Leaf Pathology Model Training Script
Trains a high-precision multi-class classifier on empirical leaf optical & agro-climatic data.
Saves model bundle to backend/models/leaf_feature_model.pkl
"""

import os
import sys
import json
import joblib

if sys.platform.startswith("win"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OrdinalEncoder, LabelEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "leaf_disease_dataset.csv")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "models")
MODEL_OUT = os.path.join(MODELS_DIR, "leaf_feature_model.pkl")

NUMERIC_FEATURES = [
    "Chlorophyll_Pct", "Lesion_Pct", "Yellowing_Pct", "Rust_Pct",
    "Avg_Red", "Avg_Green", "Avg_Blue", "Green_Ratio", "Necrosis_Ratio",
    "Temperature", "Humidity", "Rainfall"
]
CATEGORICAL_FEATURES = ["Crop"]
ALL_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES
TARGET = "Disease_Name"


def train_leaf_model():
    print("=" * 70)
    print("🌱 TRAINING DATA-DRIVEN LEAF PATHOLOGY MODEL")
    print("=" * 70)

    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Leaf dataset not found at {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    print(f"Loaded dataset: {len(df)} rows across {df[TARGET].nunique()} pathology classes.")

    # Categorical encoder for Crop
    oe = OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
    df_cat_enc = oe.fit_transform(df[CATEGORICAL_FEATURES])

    # Numeric features
    X_num = df[NUMERIC_FEATURES].values
    X = np.hstack([df_cat_enc, X_num])

    # Target encoder
    le = LabelEncoder()
    y = le.fit_transform(df[TARGET])

    # Train / Test split (80 / 20 stratified)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=300,
        max_depth=16,
        min_samples_split=2,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )
    clf.fit(X_train, y_train)

    # Evaluation
    y_pred = clf.predict(X_test)
    acc = accuracy_score(y_test, y_pred)

    print(f"\n✅ Model Training Completed!")
    print(f"Test Set Accuracy: {acc * 100:.2f}% ({acc:.4f})")
    print("\nDetailed Classification Report:")
    print(classification_report(y_test, y_pred, target_names=le.classes_))

    # Feature Importance Analysis
    importances = clf.feature_importances_
    sorted_idx = np.argsort(importances)[::-1]
    print("\nTop Predictive Features:")
    for rank, idx in enumerate(sorted_idx[:7], 1):
        print(f"  {rank}. {ALL_FEATURES[idx]:<18}: {importances[idx] * 100:.2f}% contribution")

    # Serialize complete bundle
    os.makedirs(MODELS_DIR, exist_ok=True)
    bundle = {
        "model": clf,
        "ordinal_encoder": oe,
        "label_encoder": le,
        "categorical_features": CATEGORICAL_FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "all_features": ALL_FEATURES,
        "classes": list(le.classes_),
        "test_accuracy": float(acc),
    }

    joblib.dump(bundle, MODEL_OUT)
    print(f"\n📦 Saved serialized model bundle -> {MODEL_OUT}")
    return bundle


if __name__ == "__main__":
    train_leaf_model()
