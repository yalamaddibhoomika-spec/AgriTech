import os
import json
import csv
import numpy as np
from pathlib import Path
from typing import List, Dict, Any, Optional

try:
    import faiss
except ImportError:
    faiss = None

try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None


class ChatbotRAG:
    _instance = None
    _model = None
    _index = None
    _docs: List[str] = []
    _crop_lookup: Dict[str, Dict[str, Any]] = {}
    _price_lookup: Dict[str, float] = {}
    _economics_lookup: Dict[str, Dict[str, Any]] = {}

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super(ChatbotRAG, cls).__new__(cls)
        return cls._instance

    def __init__(self, data_path: str = None):
        if not hasattr(self, "_initialized") or not self._initialized:
            self._initialized = True
            self._data_dir = Path(__file__).parent.parent / "data"
            self._initialize_index()
            if SentenceTransformer is not None:
                try:
                    print("Initializing RAG Model (SentenceTransformer)...")
                    self._model = SentenceTransformer('all-MiniLM-L6-v2')
                    self._build_vector_index()
                except Exception as e:
                    print(f"Warning: SentenceTransformer initialization deferred ({e})")

    def _initialize_index(self):
        try:
            self._docs = []
            self._crop_lookup = {}
            self._price_lookup = {}
            self._economics_lookup = {}

            # 1. Load agriculture_knowledge.json
            json_path = self._data_dir / "agriculture_knowledge.json"
            if os.path.exists(json_path):
                with open(json_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                if "crop_information" in data:
                    for item in data["crop_information"]:
                        crop = item.get("crop", "").strip()
                        crop_key = crop.lower()
                        self._crop_lookup[crop_key] = item
                        
                        if item.get("fertilizer"):
                            self._docs.append(f"Crop: {crop}. Fertilizer advice: {item['fertilizer']}")
                        if item.get("irrigation"):
                            self._docs.append(f"Crop: {crop}. Irrigation advice: {item['irrigation']}")
                        if item.get("diseases"):
                            self._docs.append(f"Crop: {crop}. Common diseases, symptoms, and remedies: {item['diseases']}")
                        if item.get("rotation"):
                            self._docs.append(f"Crop: {crop}. Suggested rotation: {item['rotation']}")
                        if item.get("intercropping"):
                            self._docs.append(f"Crop: {crop}. Intercropping: {item['intercropping']}")
                        if item.get("soil"):
                            self._docs.append(f"Crop: {crop}. Soil suitability: {item['soil']}")

                if "farming_practices" in data:
                    for item in data["farming_practices"]:
                        self._docs.append(f"Practice: {item['topic']}. Details: {item['content']}")

                if "market_insights" in data:
                    for item in data["market_insights"]:
                        self._docs.append(f"Market: {item['topic']}. Details: {item['content']}")

            # 2. Load crop_prices.json
            price_path = self._data_dir / "crop_prices.json"
            if os.path.exists(price_path):
                with open(price_path, 'r', encoding='utf-8') as f:
                    prices = json.load(f)
                    for c_name, price in prices.items():
                        self._price_lookup[c_name.lower()] = float(price)
                        self._docs.append(f"Crop Market Price: {c_name} price is ₹{price} per quintal in mandi.")

            # 3. Load crop_fertilizer_irrigation.csv
            csv_path = self._data_dir / "crop_fertilizer_irrigation.csv"
            if os.path.exists(csv_path):
                with open(csv_path, 'r', encoding='utf-8') as f:
                    reader = csv.DictReader(f)
                    for row in reader:
                        c_name = row.get("Crop Name", "").strip()
                        if c_name:
                            chem = row.get("Chemical Fertilizer (NPK kg/ha)", "")
                            org = row.get("Organic Fertilizer", "")
                            irr = row.get("Irrigation Method", "")
                            self._docs.append(f"Crop Spec: {c_name}. Chemical Fertilizer NPK: {chem}. Organic Fertilizer: {org}. Irrigation Method: {irr}.")
                            
                            c_key = c_name.lower()
                            if c_key not in self._crop_lookup:
                                self._crop_lookup[c_key] = {"crop": c_name}
                            self._crop_lookup[c_key]["npk"] = chem
                            self._crop_lookup[c_key]["organic"] = org
                            self._crop_lookup[c_key]["irrigation_method"] = irr

            # 4. Load crop_economics.json
            econ_path = self._data_dir / "crop_economics.json"
            if os.path.exists(econ_path):
                with open(econ_path, 'r', encoding='utf-8') as f:
                    self._economics_lookup = json.load(f)
                    for state, crops in self._economics_lookup.items():
                        if isinstance(crops, dict):
                            for c_name, details in crops.items():
                                if isinstance(details, dict):
                                    profit = details.get("expected_profit_per_acre")
                                    yield_val = details.get("yield_per_acre")
                                    p_q = details.get("price_per_quintal")
                                    self._docs.append(f"Economics in {state}: {c_name} yield ~{yield_val} quintal/acre, mandi price ₹{p_q}/quintal, profit ₹{profit}/acre.")

            print(f"Loaded dataset lookups in ChatbotRAG ({len(self._crop_lookup)} crops, {len(self._price_lookup)} prices, {len(self._docs)} doc entries).")

        except Exception as e:
            print(f"Critical error initializing RAG dataset index: {e}")

    def _build_vector_index(self):
        if not self._docs or self._model is None or faiss is None:
            return

        print(f"Indexing {len(self._docs)} documents in FAISS...")
        try:
            try:
                embeddings = self._model.encode(
                    self._docs,
                    convert_to_numpy=True,
                    normalize_embeddings=True
                )
            except Exception as e:
                print(f"Warning: Primary encode failed ({e}). Attempting manual fallback...")
                embeddings_raw = self._model.encode(self._docs, convert_to_numpy=False)
                if hasattr(embeddings_raw, "detach"):
                    embeddings_raw = embeddings_raw.detach().cpu().numpy()
                else:
                    embeddings_raw = np.array(embeddings_raw)
                norms = np.linalg.norm(embeddings_raw, axis=1, keepdims=True)
                embeddings = embeddings_raw / np.where(norms == 0, 1, norms)

            dimension = embeddings.shape[1]
            self._index = faiss.IndexFlatL2(dimension)
            self._index.add(embeddings.astype('float32'))
            print("FAISS Index ready.")
        except Exception as e:
            print(f"Error building FAISS index: {e}")

    def retrieve(self, query: str, k: int = 4) -> List[str]:
        if not self._docs:
            return []

        if self._index and self._model:
            try:
                try:
                    query_embedding = self._model.encode(
                        [query],
                        convert_to_numpy=True,
                        normalize_embeddings=True
                    )
                except Exception:
                    q_raw = self._model.encode([query], convert_to_numpy=False)
                    if hasattr(q_raw, "detach"):
                        q_raw = q_raw.detach().cpu().numpy()
                    else:
                        q_raw = np.array(q_raw)
                    q_norm = np.linalg.norm(q_raw, axis=1, keepdims=True)
                    query_embedding = q_raw / np.where(q_norm == 0, 1, q_norm)

                distances, indices = self._index.search(query_embedding.astype('float32'), k)
                results = []
                for idx in indices[0]:
                    if idx != -1 and idx < len(self._docs):
                        results.append(self._docs[idx])
                return results
            except Exception as e:
                print(f"Error during FAISS RAG retrieval: {e}")

        # Basic keyword match fallback
        q_words = query.lower().split()
        scored = []
        for doc in self._docs:
            score = sum(1 for w in q_words if len(w) > 3 and w in doc.lower())
            if score > 0:
                scored.append((score, doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [doc for _, doc in scored[:k]]

    def get_context_string(self, query: str, k: int = 4) -> str:
        docs = self.retrieve(query, k)
        if not docs:
            return ""
        return "Relevant Agricultural Knowledge:\n" + "\n".join([f"- {d}" for d in docs])

    def get_crop_data(self, crop_name: str) -> Optional[Dict[str, Any]]:
        if not crop_name:
            return None
        crop_key = crop_name.strip().lower()
        if crop_key in self._crop_lookup:
            return self._crop_lookup[crop_key]
        for key, val in self._crop_lookup.items():
            if key in crop_key or crop_key in key:
                return val
        return None

    def get_crop_price(self, crop_name: str) -> Optional[float]:
        if not crop_name:
            return None
        crop_key = crop_name.strip().lower()
        if crop_key in self._price_lookup:
            return self._price_lookup[crop_key]
        for key, val in self._price_lookup.items():
            if key in crop_key or crop_key in key:
                return val
        return None

    def get_crop_economics(self, state: str, crop_name: str) -> Optional[Dict[str, Any]]:
        state_key = (state or "").strip().title()
        if state_key in self._economics_lookup:
            state_data = self._economics_lookup[state_key]
            for c, d in state_data.items():
                if c.lower() == crop_name.lower():
                    return d
        return None


# Singleton instance
rag_service = ChatbotRAG()
