import pandas as pd
import os
import logging

logger = logging.getLogger(__name__)

class RecommendationService:
    _df = None

    @classmethod
    def _load_data(cls):
        if cls._df is None:
            csv_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'crop_fertilizer_irrigation.csv')
            try:
                df = pd.read_csv(csv_path)
                # Normalize column names internally
                df.columns = [col.strip().lower() for col in df.columns]
                
                # Check for expected columns and map dynamically
                cls._df = df
                logger.info("✅ Crop Fertilizer Irrigation Data Loaded Successfully")
            except Exception as e:
                logger.error(f"Failed to load crop_fertilizer_irrigation.csv: {e}")
                cls._df = pd.DataFrame() # empty fallback

    @classmethod
    def get_recommendations(cls, crop: str, alternatives: list = None):
        cls._load_data()
        
        default_organic = "Farmyard Manure (FYM) @ 10 t/ha + Bio-fertilizer (Azotobacter/Rhizobium)"
        
        fallback = {
            "irrigation": {
                "water_requirement": "Moderate",
                "frequency": "Weekly / As per soil moisture"
            },
            "fertilizer": {
                "type": default_organic,
                "organic_fertilizer": default_organic,
                "amount": "Organic: 10 t/ha FYM | NPK Baseline: 80:40:40 kg/ha",
                "organic_breakdown": [
                    {"name": "Well-rotted Farmyard Manure (FYM)", "dosage": "10 tonnes/hectare", "purpose": "Improves soil organic carbon & microbial activity"},
                    {"name": "Vermicompost", "dosage": "2.5 - 5 tonnes/hectare", "purpose": "Enhances soil moisture retention & macro/micro nutrients"},
                    {"name": "Bio-fertilizers (Azotobacter / PSB)", "dosage": "5 kg/hectare mixed with FYM", "purpose": "Fixes atmospheric Nitrogen and solubilizes soil Phosphorus"},
                    {"name": "Neem Cake / Jeevamrutha", "dosage": "250 kg/ha or 500 L/ha via irrigation", "purpose": "Natural pest repellant & microbial liquid tonic"}
                ]
            }
        }
        
        crop_clean = str(crop).strip().title() if crop else "Rice"
        
        # Organic Fertilizer Knowledge Base Map for key crops
        ORGANIC_KNOWLEDGE_BASE = {
            "Rice": {
                "organic": "Vermicompost @ 2.5 t/ha + Azolla & Blue Green Algae (BGA)",
                "breakdown": [
                    {"name": "Vermicompost", "dosage": "2.5 tonnes/ha", "purpose": "Supplies slow-release organic NPK"},
                    {"name": "Azolla & Blue-Green Algae (BGA)", "dosage": "10 kg/ha inoculation in flooded field", "purpose": "Natural biological Nitrogen fixation (20-30 kg N/ha)"},
                    {"name": "Jeevamrutha / Panchagavya", "dosage": "500 Litres/ha during field preparation", "purpose": "Stimulates beneficial microbial population"}
                ]
            },
            "Wheat": {
                "organic": "FYM @ 10 t/ha + Azotobacter & PSB Culture",
                "breakdown": [
                    {"name": "Well-rotted Farmyard Manure (FYM)", "dosage": "10 tonnes/ha", "purpose": "Soil structure & organic matter enrichment"},
                    {"name": "Azotobacter + PSB (Phosphorus Solubilizing Bacteria)", "dosage": "5 kg/ha seed treatment or soil application", "purpose": "Biological N-fixation and P-solubilization"},
                    {"name": "Vermicompost", "dosage": "3 tonnes/ha", "purpose": "Enhances root elongation & tillering"}
                ]
            },
            "Cotton": {
                "organic": "FYM @ 12.5 t/ha + Neem Cake @ 250 kg/ha",
                "breakdown": [
                    {"name": "Farmyard Manure (FYM)", "dosage": "12.5 tonnes/ha", "purpose": "Maintains high soil organic carbon"},
                    {"name": "Neem Cake", "dosage": "250 kg/ha at sowing", "purpose": "Protects against soil nematodes & bollworm pests"},
                    {"name": "Azospirillum Culture", "dosage": "5 kg/ha", "purpose": "Boosts N uptake in deep tap roots"}
                ]
            },
            "Maize": {
                "organic": "Vermicompost @ 5 t/ha + Azotobacter bio-fertilizer",
                "breakdown": [
                    {"name": "Vermicompost", "dosage": "5 tonnes/ha", "purpose": "Provides sustained N & Zinc supply"},
                    {"name": "Azotobacter Bio-fertilizer", "dosage": "5 kg/ha", "purpose": "Fixes atmospheric Nitrogen"},
                    {"name": "Pressmud / Compost", "dosage": "5 tonnes/ha", "purpose": "Improves water holding capacity"}
                ]
            },
            "Chickpea": {
                "organic": "Rhizobium + PSB Culture + FYM @ 5 t/ha",
                "breakdown": [
                    {"name": "Rhizobium Legume Bio-fertilizer", "dosage": "500g / 10kg seed slurry treatment", "purpose": "Leguminous root nodulation & Nitrogen fixation"},
                    {"name": "PSB (Phosphorus Solubilizer)", "dosage": "5 kg/ha", "purpose": "Solubilizes locked soil phosphates"},
                    {"name": "Farmyard Manure (FYM)", "dosage": "5 tonnes/ha", "purpose": "Soil aeration and moisture retention"}
                ]
            },
            "Groundnut": {
                "organic": "Gypsum @ 400 kg/ha + Rhizobium + FYM @ 7.5 t/ha",
                "breakdown": [
                    {"name": "Agricultural Gypsum", "dosage": "400 kg/ha at pegging stage", "purpose": "Supplies Calcium & Sulphur for pod development"},
                    {"name": "Rhizobium Bio-fertilizer", "dosage": "5 kg/ha", "purpose": "Symbiotic N-fixation"},
                    {"name": "Vermicompost", "dosage": "3 tonnes/ha", "purpose": "Enhances oil synthesis & kernel filling"}
                ]
            },
            "Tomato": {
                "organic": "Vermicompost @ 4 t/ha + Neem Cake + Panchagavya",
                "breakdown": [
                    {"name": "Rich Vermicompost", "dosage": "4 tonnes/ha", "purpose": "Stimulates flowering and fruit yield"},
                    {"name": "Neem Cake", "dosage": "300 kg/ha", "purpose": "Prevents root-knot nematodes & soil fungi"},
                    {"name": "Panchagavya Foliar Spray", "dosage": "3% solution spray every 15 days", "purpose": "Growth promoter & pest defense"}
                ]
            }
        }

        # Check CSV lookup first
        crops_to_try = [crop_clean]
        if alternatives:
            crops_to_try.extend([str(a).strip().title() for a in alternatives])

        if not cls._df.empty:
            for c in crops_to_try:
                match = cls._df[cls._df['crop name'] == c] if 'crop name' in cls._df.columns else cls._df[cls._df.iloc[:, 0].str.lower() == c.lower()]
                if not match.empty:
                    logger.info(f"📊 CSV Lookup Match for Crop: {c}")
                    row = match.iloc[0]
                    
                    irrigation_method = row.get('irrigation method', 'Drip / Sprinkler')
                    organic_fert = row.get('organic fertilizer', 'FYM @ 10 t/ha + Bio-fertilizer')
                    chemical_fert = row.get('chemical fertilizer (npk kg/ha)', '80:40:40')
                    
                    kb_info = ORGANIC_KNOWLEDGE_BASE.get(c, fallback["fertilizer"])
                    
                    irrigation = {
                        "water_requirement": str(irrigation_method),
                        "frequency": "Adjust timing based on soil moisture telemetry"
                    }
                    fertilizer = {
                        "type": str(organic_fert),
                        "organic_fertilizer": str(organic_fert),
                        "amount": f"Organic: {organic_fert} | Baseline NPK: {chemical_fert}",
                        "organic_breakdown": kb_info.get("organic_breakdown", fallback["fertilizer"]["organic_breakdown"])
                    }
                    return {"irrigation": irrigation, "fertilizer": fertilizer}

        # Knowledge Base fallback if CSV missed
        if crop_clean in ORGANIC_KNOWLEDGE_BASE:
            kb = ORGANIC_KNOWLEDGE_BASE[crop_clean]
            fallback["fertilizer"]["type"] = kb["organic"]
            fallback["fertilizer"]["organic_fertilizer"] = kb["organic"]
            fallback["fertilizer"]["organic_breakdown"] = kb["breakdown"]

        return fallback

