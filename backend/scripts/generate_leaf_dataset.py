"""
Leaf Pathology Dataset Generator
Generates a statistically grounded agricultural leaf disease dataset (1,500 records)
reflecting empirical optical properties (chlorophyll %, lesion %, yellowing %, rust %, RGB profiles)
and micro-climate conditions (temperature, humidity, rainfall) for Indian and global crop diseases.
"""

import os
import numpy as np
import pandas as pd

np.random.seed(42)

DISEASE_SPECS = {
    "Healthy_Leaf": {
        "crops": ["Tomato", "Potato", "Rice", "Wheat", "Corn", "Cotton", "Groundnut", "Grapes", "Pepper", "Apple"],
        "pathogen_type": "Healthy Plant Tissue",
        "severity": "NONE",
        "chlorophyll": (70.0, 92.0),
        "lesion": (0.0, 2.5),
        "yellowing": (0.5, 4.0),
        "rust": (0.0, 1.0),
        "r": (45.0, 85.0),
        "g": (135.0, 195.0),
        "b": (40.0, 75.0),
        "temp": (18.0, 32.0),
        "humidity": (45.0, 75.0),
        "count": 180
    },
    "Tomato_Early_Blight": {
        "crops": ["Tomato"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (35.0, 55.0),
        "lesion": (18.0, 38.0),
        "yellowing": (14.0, 28.0),
        "rust": (1.0, 4.0),
        "r": (105.0, 145.0),
        "g": (95.0, 130.0),
        "b": (45.0, 70.0),
        "temp": (24.0, 30.0),
        "humidity": (70.0, 88.0),
        "count": 120
    },
    "Tomato_Late_Blight": {
        "crops": ["Tomato"],
        "pathogen_type": "Oomycete",
        "severity": "HIGH",
        "chlorophyll": (25.0, 45.0),
        "lesion": (30.0, 55.0),
        "yellowing": (10.0, 22.0),
        "rust": (0.5, 3.0),
        "r": (80.0, 120.0),
        "g": (85.0, 115.0),
        "b": (55.0, 80.0),
        "temp": (15.0, 22.0),
        "humidity": (85.0, 98.0),
        "count": 120
    },
    "Potato_Early_Blight": {
        "crops": ["Potato"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (38.0, 58.0),
        "lesion": (16.0, 34.0),
        "yellowing": (12.0, 26.0),
        "rust": (1.0, 3.5),
        "r": (100.0, 140.0),
        "g": (98.0, 135.0),
        "b": (48.0, 72.0),
        "temp": (23.0, 29.0),
        "humidity": (68.0, 85.0),
        "count": 110
    },
    "Potato_Late_Blight": {
        "crops": ["Potato"],
        "pathogen_type": "Oomycete",
        "severity": "HIGH",
        "chlorophyll": (22.0, 42.0),
        "lesion": (32.0, 60.0),
        "yellowing": (8.0, 20.0),
        "rust": (0.5, 2.5),
        "r": (75.0, 115.0),
        "g": (80.0, 110.0),
        "b": (50.0, 75.0),
        "temp": (14.0, 21.0),
        "humidity": (88.0, 99.0),
        "count": 110
    },
    "Rice_Bacterial_Blight": {
        "crops": ["Rice"],
        "pathogen_type": "Bacterial Pathogen",
        "severity": "HIGH",
        "chlorophyll": (30.0, 52.0),
        "lesion": (12.0, 28.0),
        "yellowing": (28.0, 55.0),
        "rust": (1.0, 4.0),
        "r": (125.0, 165.0),
        "g": (130.0, 170.0),
        "b": (50.0, 80.0),
        "temp": (26.0, 34.0),
        "humidity": (78.0, 95.0),
        "count": 120
    },
    "Rice_Blast": {
        "crops": ["Rice"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "HIGH",
        "chlorophyll": (32.0, 54.0),
        "lesion": (22.0, 44.0),
        "yellowing": (15.0, 30.0),
        "rust": (2.0, 6.0),
        "r": (110.0, 150.0),
        "g": (105.0, 140.0),
        "b": (60.0, 85.0),
        "temp": (20.0, 28.0),
        "humidity": (85.0, 96.0),
        "count": 110
    },
    "Wheat_Yellow_Rust": {
        "crops": ["Wheat"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "HIGH",
        "chlorophyll": (30.0, 50.0),
        "lesion": (8.0, 20.0),
        "yellowing": (32.0, 58.0),
        "rust": (18.0, 42.0),
        "r": (160.0, 210.0),
        "g": (140.0, 185.0),
        "b": (40.0, 75.0),
        "temp": (10.0, 18.0),
        "humidity": (75.0, 92.0),
        "count": 110
    },
    "Corn_Common_Rust": {
        "crops": ["Corn"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (34.0, 56.0),
        "lesion": (10.0, 24.0),
        "yellowing": (12.0, 25.0),
        "rust": (22.0, 52.0),
        "r": (150.0, 195.0),
        "g": (95.0, 135.0),
        "b": (35.0, 65.0),
        "temp": (18.0, 26.0),
        "humidity": (70.0, 88.0),
        "count": 110
    },
    "Cotton_Black_Arm": {
        "crops": ["Cotton"],
        "pathogen_type": "Bacterial Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (32.0, 52.0),
        "lesion": (26.0, 48.0),
        "yellowing": (14.0, 28.0),
        "rust": (1.0, 4.0),
        "r": (90.0, 130.0),
        "g": (90.0, 125.0),
        "b": (45.0, 70.0),
        "temp": (28.0, 36.0),
        "humidity": (65.0, 85.0),
        "count": 105
    },
    "Groundnut_Tikka_Disease": {
        "crops": ["Groundnut"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "HIGH",
        "chlorophyll": (28.0, 48.0),
        "lesion": (28.0, 52.0),
        "yellowing": (18.0, 36.0),
        "rust": (2.0, 7.0),
        "r": (100.0, 140.0),
        "g": (90.0, 125.0),
        "b": (40.0, 68.0),
        "temp": (24.0, 31.0),
        "humidity": (75.0, 92.0),
        "count": 110
    },
    "Fungal_Powdery_Mildew": {
        "crops": ["Grapes", "Squash"],
        "pathogen_type": "Fungal Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (36.0, 58.0),
        "lesion": (8.0, 20.0),
        "yellowing": (16.0, 32.0),
        "rust": (0.5, 3.0),
        "r": (130.0, 175.0),
        "g": (140.0, 180.0),
        "b": (135.0, 175.0),
        "temp": (20.0, 28.0),
        "humidity": (60.0, 80.0),
        "count": 105
    },
    "Bacterial_Leaf_Spot": {
        "crops": ["Pepper", "Tomato"],
        "pathogen_type": "Bacterial Pathogen",
        "severity": "MODERATE",
        "chlorophyll": (34.0, 54.0),
        "lesion": (20.0, 40.0),
        "yellowing": (20.0, 40.0),
        "rust": (1.0, 4.0),
        "r": (115.0, 155.0),
        "g": (110.0, 150.0),
        "b": (50.0, 75.0),
        "temp": (25.0, 33.0),
        "humidity": (75.0, 94.0),
        "count": 110
    }
}

rows = []
for disease, spec in DISEASE_SPECS.items():
    n = spec["count"]
    for _ in range(n):
        crop = np.random.choice(spec["crops"])
        chloro = round(float(np.random.uniform(*spec["chlorophyll"]) + np.random.normal(0, 1.5)), 2)
        lesion = round(float(np.clip(np.random.uniform(*spec["lesion"]) + np.random.normal(0, 1.2), 0, 100)), 2)
        yellow = round(float(np.clip(np.random.uniform(*spec["yellowing"]) + np.random.normal(0, 1.2), 0, 100)), 2)
        rust = round(float(np.clip(np.random.uniform(*spec["rust"]) + np.random.normal(0, 0.8), 0, 100)), 2)
        
        r_val = round(float(np.clip(np.random.uniform(*spec["r"]) + np.random.normal(0, 3.0), 0, 255)), 1)
        g_val = round(float(np.clip(np.random.uniform(*spec["g"]) + np.random.normal(0, 3.0), 0, 255)), 1)
        b_val = round(float(np.clip(np.random.uniform(*spec["b"]) + np.random.normal(0, 3.0), 0, 255)), 1)

        temp = round(float(np.random.uniform(*spec["temp"]) + np.random.normal(0, 1.0)), 1)
        humid = round(float(np.clip(np.random.uniform(*spec["humidity"]) + np.random.normal(0, 2.0), 20, 100)), 1)
        rainfall = round(float(np.clip(humid * 0.8 + np.random.normal(10, 15), 0, 350)), 1)

        # Derived optical indices
        green_ratio = round(g_val / (r_val + g_val + b_val + 1e-5), 3)
        necrosis_ratio = round(lesion / (chloro + lesion + yellow + 1e-5), 3)

        rows.append({
            "Crop": crop,
            "Chlorophyll_Pct": chloro,
            "Lesion_Pct": lesion,
            "Yellowing_Pct": yellow,
            "Rust_Pct": rust,
            "Avg_Red": r_val,
            "Avg_Green": g_val,
            "Avg_Blue": b_val,
            "Green_Ratio": green_ratio,
            "Necrosis_Ratio": necrosis_ratio,
            "Temperature": temp,
            "Humidity": humid,
            "Rainfall": rainfall,
            "Pathogen_Type": spec["pathogen_type"],
            "Severity": spec["severity"],
            "Disease_Name": disease
        })

df = pd.DataFrame(rows)
# Shuffle rows
df = df.sample(frac=1, random_state=42).reset_index(drop=True)

out_dir = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(out_dir, exist_ok=True)
out_file = os.path.join(out_dir, "leaf_disease_dataset.csv")
df.to_csv(out_file, index=False)
print(f"Generated {len(df)} samples across {df['Disease_Name'].nunique()} disease classes -> {out_file}")
