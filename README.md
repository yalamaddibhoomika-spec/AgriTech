# 🌱 AgriSen: AI-Driven Precision Smart Agriculture Decision Support System

An end-to-end intelligent agricultural decision platform combining multi-output machine learning, deep learning vision models, explainable AI (XAI), metaheuristic bio-inspired optimization, real-time geocoded agrometeorology, mandi market economics, and a multilingual domain-specific RAG conversational assistant.

---

## 🏛️ System Architecture

The AgriSen architecture follows a 3-tier modular framework designed for scalability and high performance:

![AgriSen Architecture](architecture_diagram.png)

* **Tier 1: Presentation Layer** – React 18 SPA with Tailwind CSS, Lucide icons, multi-language localization, dynamic dashboards, and offline-resilient storage.
* **Tier 2: API Gateway & Service Orchestration** – FastAPI asynchronous backend with strict Pydantic schemas, CORS security, and intelligent routing.
* **Tier 3: Intelligent Services & Deep ML Engines** – MultiOutput Random Forest for crop & rotation planning, MobileNetV2 for leaf pathology, SHAP/LIME for XAI transparency, and EBMO (Earthworm-Based Metaheuristic Optimization).

---

## 🚀 Key Modules & Capabilities

| Module | Architecture | Functionality |
| :--- | :--- | :--- |
| **Crop Recommendation** | MultiOutput Random Forest | Predicts primary crop, intercropping, and crop rotation based on state, soil type, district, season, and climate. (96.28% Accuracy) |
| **Pathology Diagnosis** | MobileNetV2 (38 Classes) | Vision-based leaf disease detection trained on PlantVillage benchmark with organic and bio-fungicide remedies. |
| **Explainable AI (XAI)** | SHAP & Feature Attribution | Transparent feature contribution graphs explaining reasons behind model recommendations. |
| **Market Intelligence** | Agmarknet Data Engine | Real-time mandi commodity price intelligence with regional trends and fallback engines. |
| **Agro-Advisory Assistant** | Hybrid Domain RAG + HF Embeddings | Context-aware bilingual chatbot supporting agronomic advice, fertilizer schedules, and irrigation planning. |
| **Optimization Suite** | EBMO Metaheuristic Engine | Bio-inspired multi-objective algorithm balancing yield, risk, and resource utilization. |

---

## 📂 Project Directory Structure

```text
smartagriculture/
├── architecture_diagram.png       # IEEE-grade high-resolution system architecture
├── architecture_diagram.svg       # Vector graphic architecture diagram
├── evaluate_accuracy.py           # Benchmark & model accuracy verification suite
├── generate_architecture_diagram.py # Diagram generator script
├── backend/
│   ├── main.py                    # FastAPI application entrypoint
│   ├── requirements.txt           # Python dependency specifications
│   ├── adapters/                  # External API integration adapters (weather, geo, market)
│   ├── api/                       # API routing and schema controllers
│   ├── core/                      # Application config & DB settings
│   ├── data/                      # Validated agricultural datasets & knowledge bases
│   ├── models/                    # Trained ML/DL model artifacts (.pkl, .pth)
│   ├── routes/                    # API route definitions
│   ├── scripts/                   # Model training and research benchmark scripts
│   ├── services/                  # Business logic, ML inference, and RAG engines
│   └── tests/                     # Integration and system test suites
└── frontend/
    ├── package.json               # Frontend dependencies & scripts
    ├── vite.config.js             # Vite bundler configuration
    ├── index.html                 # Single-page web entrypoint
    └── src/
        ├── main.jsx               # React mount root
        ├── app/                   # UI components, dashboard, modal dialogues
        ├── data/                  # Geo & state datasets
        ├── i18n/ & locales/       # Multilingual localization bundles
        ├── services/              # Axios API client integrations
        └── styles/                # Tailored modern CSS themes
```

---

## ⚡ Quick Start Guide

### 1. Backend Setup
```bash
cd backend

# Create & activate virtual environment (if not already present)
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install requirements
pip install -r requirements.txt

# Start the FastAPI server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
* Backend API Documentation will be available at: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
```bash
cd frontend

# Install Node dependencies
npm install

# Start Vite development server
npm run dev
```
* Application will open at: `http://localhost:5173`

---

## 🧪 Model Evaluation & Verification

To verify model accuracy, baseline benchmarks, and test suites for review demonstrations:

```bash
# Run comprehensive model accuracy & benchmark evaluation
python evaluate_accuracy.py

# Run API endpoint integration tests (requires backend running)
python backend/tests/test_api.py

# Run advanced XAI & system validation tests
python backend/tests/test_advanced.py

# Run research benchmark suite (EBMO vs GA/PSO/GWO)
python backend/scripts/run_paper_experiments.py
```
