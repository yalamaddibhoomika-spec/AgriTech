import os
import json
import re
import httpx
from .chatbot_rag import rag_service
from .agent_crew import AgentCrewOrchestrator

SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
    "kn": "Kannada",
    "ml": "Malayalam",
}

FACTOR_LABELS = {
    "en": {
        "soil_match": "soil and season",
        "seasonal": "seasonal fit",
        "rainfall": "rainfall and moisture",
        "market": "market demand",
    },
    "hi": {
        "soil_match": "मिट्टी और मौसम",
        "seasonal": "मौसमी अनुकूलता",
        "rainfall": "वर्षा और नमी",
        "market": "बाजार मांग",
    },
    "te": {
        "soil_match": "నేల మరియు ఋతువు",
        "seasonal": "ఋతు సరిపోలిక",
        "rainfall": "వర్షపాతం మరియు తేమ",
        "market": "మార్కెట్ డిమాండ్",
    },
    "ta": {
        "soil_match": "மண் மற்றும் பருவம்",
        "seasonal": "பருவ பொருத்தம்",
        "rainfall": "மழை மற்றும் ஈரப்பதம்",
        "market": "சந்தை தேவை",
    },
    "kn": {
        "soil_match": "ಮಣ್ಣು ಮತ್ತು ಋತು",
        "seasonal": "ಋತು ಹೊಂದಾಣಿಕೆ",
        "rainfall": "ಮಳೆ ಮತ್ತು ತೇವಾಂಶ",
        "market": "ಮಾರುಕಟ್ಟೆ ಬೇಡಿಕೆ",
    },
    "ml": {
        "soil_match": "മണ്ണും കാലവും",
        "seasonal": "കാലിക പൊരുത്തം",
        "rainfall": "മഴയും ഈർപ്പവും",
        "market": "വിപണി ആവശ്യം",
    },
}

RESPONSE_TEMPLATES = {
    "en": {
        "timeout": "Chat request timed out. Please retry with a shorter question.",
        "prompt": "Respond only in English.",
        "domain_error": "I am AgriSen's agricultural assistant.\n\nPlease ask questions related to:\n• Crops\n• Soil\n• Irrigation\n• Fertilizers\n• Diseases\n• Weather\n• Market Trends\n• Farming Practices",
    },
    "hi": {
        "timeout": "चैट अनुरोध का समय समाप्त हो गया। कृपया छोटा प्रश्न पूछें।",
        "prompt": "केवल हिंदी में उत्तर दें।",
        "domain_error": "मैं अग्रिसेन का कृषि सहायक हूँ। कृपया इनसे संबंधित प्रश्न पूछें:\n• फसलें\n• मिट्टी\n• सिंचाई\n• उर्वरक\n• बीमारियाँ\n• मौसम\n• बाज़ार के रुझान\n• खेती के तरीके",
    },
    "te": {
        "timeout": "చాట్ అభ్యర్థన సమయం ముగిసింది. దయచేసి చిన్న ప్రశ్న అడగండి.",
        "prompt": "తెలుగులో మాత్రమే సమాధానం ఇవ్వండి.",
        "domain_error": "నేను అగ్రిసెన్ వ్యవసాయ సహాయకుడిని. దయచేసి వీటికి సంబంధించిన ప్రశ్నలను అడగండి:\n• పంటలు\n• నేల\n• నీటిపారుదల\n• ఎరువులు\n• వ్యాధులు\n• వాతావరణం\n• మార్కెట్ ధోరణులు\n• వ్యవసాయ పద్ధతులు",
    },
    "ta": {
        "timeout": "அரட்டை கோரிக்கை కాలாவதியானது. தயவுசெய்து சிறிய கேள்வி கேளுங்கள்.",
        "prompt": "தமிழில் மட்டும் பதிலளிக்கவும்.",
        "domain_error": "நான் அக்ரிசென் விவசாய உதவியாளர். தயவுசெய்து இவை தொடர்பான கேள்விகளைக் கேளுங்கள்:\n• பயிர்கள்\n• மண்\n• நீர்ப்பாசனம்\n• உரங்கள்\n• நோய்கள்\n• வானிலை\n• சந்தை போக்குகள்\n• விவசாய முறைகள்",
    },
    "kn": {
        "timeout": "ಚಾಟ್ ವಿನಂತಿ ಸಮಯ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಚಿಕ್ಕ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
        "prompt": "ಕನ್ನಡದಲ್ಲೇ ಉತ್ತರಿಸಿ.",
        "domain_error": "ನಾನು ಅಗ್ರಿಸೆನ್ ಕೃಷಿ ಸಹಾಯಕ. ದಯವಿಟ್ಟು ಇವುಗಳಿಗೆ ಸಂಬಂಧಿಸಿದ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ:\n• ಬೆಳೆಗಳು\n• ಮಣ್ಣು\n• ನೀರಾವರಿ\n• ರಸಗೊಬ್ಬರಗಳು\n• ರೋಗಗಳು\n• ಹವಾಮಾನ\n• ಮಾರುಕಟ್ಟೆ ಪ್ರವೃತ್ತಿಗಳು\n• ಕೃಷಿ ಪದ್ಧತಿಗಳು",
    },
    "ml": {
        "timeout": "ചാറ്റ് അഭ്യർത്ഥന സമയാവധി കഴിഞ്ഞു. ദയവായി ചെറിയ ചോദ്യം ചോദിക്കുക.",
        "prompt": "മലയാളത്തിൽ മാത്രം മറുപടി നൽകുക.",
        "domain_error": "ഞാൻ അഗ്രിസെന്റെ കാർഷിക സഹായിയാണ്. ദയവായി ഇവയുമായി ബന്ധപ്പെട്ട ചോദ്യങ്ങൾ ചോദിക്കുക:\n• വിളകൾ\n• മണ്ണ്\n• ജലസേചനം\n• വളങ്ങൾ\n• രോഗങ്ങൾ\n• കാലാവസ്ഥ\n• വിപണി പ്രവണതകൾ\n• കൃഷി രീതികൾ",
    },
}

CROP_TRANSLATIONS = {
    "Wheat": {"hi": "गेहूं", "te": "గోధుమ", "ta": "கோதுமை", "kn": "ಗೋಧಿ", "ml": "ഗോതമ്പ്"},
    "Rice": {"hi": "धान / चावल", "te": "వరి", "ta": "அரிசி / நெல்", "kn": "ಅಕ್ಕಿ", "ml": "നെല്ല്"},
    "Maize": {"hi": "मक्का", "te": "మొక్కజొన్న", "ta": "சோளம்", "kn": "ಮೆಕ್ಕೆಜೋಳ", "ml": "ചോളം"},
    "Cotton": {"hi": "कपास", "te": "పత్తి", "ta": "பருத்தி", "kn": "ಹತ್ತಿ", "ml": "പരുത്തി"},
    "Sugarcane": {"hi": "गन्ना", "te": "చెరకు", "ta": "கரும்பு", "kn": "ಕಬ್ಬು", "ml": "കരിമ്പ്"},
    "Chickpea": {"hi": "चना", "te": "శనగ", "ta": "கொண்டைக்கடலை", "kn": "ಕಡಲೆ", "ml": "കടല"},
    "Groundnut": {"hi": "मूंगफली", "te": "వేరుశనగ", "ta": "நிலக்கடலை", "kn": "ಶೇಂಗಾ", "ml": "നിലക്കடല"},
    "Mustard": {"hi": "सरसों", "te": "ఆవాలు", "ta": "கடுகு", "kn": "ಸಾಸಿವೆ", "ml": "കടുക്"},
    "Tomato": {"hi": "टमाटर", "te": "టమాటా", "ta": "தக்காளி", "kn": "ಟೊಮೆಟೊ", "ml": "തക്കാളി"},
    "Potato": {"hi": "आलू", "te": "బంగాళాదుంప", "ta": "உருளைக்கிழங்கு", "kn": "ಆಲೂಗಡ್ಡೆ", "ml": "ഉരുളക്കിഴങ്ങ്"},
    "Onion": {"hi": "प्याज़", "te": "ఉల్లిపాయ", "ta": "வெங்காயம்", "kn": "ಈರುಳ್ಳಿ", "ml": "സവോള"},
    "Soybean": {"hi": "सोयाबीन", "te": "సోయాబీన్", "ta": "சோயாபீன்", "kn": "ಸೋಯಾಬೀನ್", "ml": "സോയാബീൻ"},
    "Pearl Millet": {"hi": "बाजरा", "te": "సజ్జలు", "ta": "கம்பு", "kn": "ಸಜ್ಜೆ", "ml": "കമ്പം"},
}

def normalize_language(language: str | None) -> str:
    normalized = str(language or "en").strip().lower()
    return normalized if normalized in SUPPORTED_LANGUAGES else "en"

def get_language_templates(language: str | None) -> dict:
    return RESPONSE_TEMPLATES.get(normalize_language(language), RESPONSE_TEMPLATES["en"])

def localize_crop(crop: str, language: str) -> str:
    lang = normalize_language(language)
    if lang == "en" or crop in {"this crop", "this", "your crop"}:
        return crop
    if crop in CROP_TRANSLATIONS and lang in CROP_TRANSLATIONS[crop]:
        return CROP_TRANSLATIONS[crop][lang]
    return crop

def detect_query_language(text: str, fallback_language: str = "en") -> str:
    if not text or not str(text).strip():
        return normalize_language(fallback_language)

    # 1. Unicode script based detection (100% accurate)
    # Devanagari (Hindi)
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    # Telugu
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te"
    # Tamil
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta"
    # Kannada
    if re.search(r"[\u0C80-\u0CFF]", text):
        return "kn"
    # Malayalam
    if re.search(r"[\u0D00-\u0D7F]", text):
        return "ml"

    # 2. Tokenize and normalize
    lower = " " + re.sub(r"[^\w\s]", " ", text.lower()) + " "
    tokens = [w for w in re.findall(r"\b\w+\b", text.lower()) if len(w) > 1]

    # Regional Romanized keyword sets
    te_cues = {
        "namaskaram", "namaskaramu", "ela", "yela", "enti", "yenti", "eppudu", "yepudu",
        "entha", "yentha", "ekkada", "yekkada", "cheppandi", "cheppu", "cheppava", "kavali",
        "kavale", "kavalenu", "undi", "yundi", "unnadi", "unnayi", "ledu", "ledhu", "salaha",
        "salahalu", "dhanyavadalu", "bagundi", "bagunda", "emi", "emiti", "nenu", "naaku",
        "meeku", "manaki", "telugu", "telugulo", "eruvu", "eruvulu", "panta", "pantalu",
        "vari", "godhuma", "mirapa", "patti", "prathi", "cheraku", "neeru", "neellu",
        "varsham", "dhara", "dharalu", "mandulu", "pasupu", "chelu", "purugulu", "purugu",
        "tegu", "tegulu", "nela", "nelalu", "veyali", "veyaali", "pettaali", "pettali",
        "pettandi", "thadi", "tadi", "koyyaali", "koyyali", "kotha", "vithanalu", "vithanam"
    }

    hi_cues = {
        "namaste", "namaskar", "kaise", "kaisa", "kaisi", "kya", "kyun", "kyon", "kab",
        "kaha", "kahan", "kitna", "kitni", "kitne", "kaun", "kaunsa", "kaunsi", "batao",
        "bataiye", "chahiye", "chahie", "kare", "karna", "karein", "karo", "hoga", "hogi",
        "hoge", "hai", "hain", "mera", "meri", "mere", "hum", "humko", "aap", "aapko",
        "tum", "tumhe", "thik", "theek", "accha", "achha", "dhanyawad", "dhanyavad",
        "shukriya", "hindi", "hindime", "kisan", "kisaan", "kheti", "fasal", "fasle",
        "faslo", "paani", "pani", "khad", "dhan", "chawal", "gehu", "bhav", "daam",
        "keemat", "kimat", "munafa", "upchar", "ilaaj", "rog", "beej", "daale", "dale",
        "dalna", "mausam", "barish", "barsat", "tapman", "keeda", "keede", "sinchai",
        "mitti", "khet", "ped", "podha", "patti", "pattiyan", "jhulsa", "mujhe", "raha", "rahi"
    }

    ta_cues = {
        "vanakkam", "eppadi", "eppadiirukku", "enna", "eppo", "eppothu", "evvalavu", "enga",
        "engae", "sollunga", "sollu", "venum", "vendum", "irukku", "illai", "aama", "nandri",
        "enakku", "ungalukku", "tamil", "tamilil", "uram", "urangal", "payir", "payirgal",
        "nel", "arisi", "thanneer", "tannir", "mazhai", "vilai", "santhai", "marunthu",
        "vithai", "vidhai", "poochi", "noi", "mann", "pasanam"
    }

    kn_cues = {
        "namaskara", "hege", "hegidhe", "hegide", "yenu", "enu", "yavaga", "avaga", "eshtu",
        "yelli", "elli", "heli", "heliri", "beku", "idhe", "ide", "illa", "dhanyavada",
        "nanage", "nimage", "kannada", "kannadadalli", "gobba", "gobbar", "gobbara", "bele",
        "beleyu", "akki", "bhatta", "godhi", "male", "marukatte", "beleya",
        "oushadhi", "bithane", "bithana", "roga", "keeta", "mannu", "thota", "hola"
    }

    ml_cues = {
        "namaskaram", "enganeyanu", "engane", "enthannu", "enth", "enthanu", "eppol", "ethra",
        "evide", "parayu", "parayamo", "venam", "undu", "illa", "nandi", "enikku", "ningalkku",
        "malayalam", "valam", "valangal", "krishi", "nello", "nel", "ari", "vellam", "mazha",
        "vila", "marunnu", "vithu", "roganivarana", "keedangal"
    }

    en_words = {
        "what", "why", "how", "when", "where", "which", "who", "is", "are", "was", "were",
        "can", "could", "will", "would", "should", "the", "this", "that", "these", "those",
        "for", "with", "from", "about", "tell", "give", "explain", "show", "please", "help",
        "price", "prices", "crop", "crops", "fertilizer", "fertilizers", "weather", "forecast",
        "temperature", "rainfall", "rain", "water", "irrigation", "soil", "disease", "pest",
        "market", "mandi", "yield", "hectare", "acre", "profit", "rotation", "hello", "hi",
        "hey", "good", "morning", "afternoon", "evening", "best", "suitable", "grow", "plant",
        "farming", "farmer", "agriculture", "advice", "recommend", "recommendation", "suggest",
        "suggestion", "organic", "treatment", "prevent", "schedule", "dose", "rate", "cost", "ideas"
    }

    score_te = sum(1 for w in tokens if w in te_cues)
    score_hi = sum(1 for w in tokens if w in hi_cues)
    score_ta = sum(1 for w in tokens if w in ta_cues)
    score_kn = sum(1 for w in tokens if w in kn_cues)
    score_ml = sum(1 for w in tokens if w in ml_cues)
    score_en = sum(1 for w in tokens if w in en_words)

    for cue in te_cues:
        if f" {cue} " in lower:
            score_te += 1
    for cue in hi_cues:
        if f" {cue} " in lower:
            score_hi += 1
    for cue in ta_cues:
        if f" {cue} " in lower:
            score_ta += 1
    for cue in kn_cues:
        if f" {cue} " in lower:
            score_kn += 1
    for cue in ml_cues:
        if f" {cue} " in lower:
            score_ml += 1

    scores = {
        "te": score_te,
        "hi": score_hi,
        "ta": score_ta,
        "kn": score_kn,
        "ml": score_ml,
        "en": score_en,
    }

    best_lang = max(scores, key=scores.get)
    if scores[best_lang] > 0:
        return best_lang

    return normalize_language(fallback_language)

INTENT_KEYWORDS = {
    "en": {
        "irrigation": ["irrigate", "irrigation advice", "need irrigation", "water advice", "watering schedule", "how much water", "water requirement"],
        "market_price": ["mandi", "market price trends", "market price", "market trends", "price trend", "mandi price", "price per quintal", "expected profit", "price", "rate"],
        "crop_rotation": ["rotation", "crop rotation ideas", "crop rotation", "rotation ideas", "rotation advice", "rotation plan"],
        "intercropping": ["intercrop", "intercropping", "intercropping suggestions", "mixed cropping", "companion crop"],
        "fertilizer": ["fertilize", "fertilizer for rice", "fertilizer", "fertilizer advice", "npk", "urea", "dose", "manure", "vermicompost", "dap"],
        "weather": ["weather", "weekly weather forecast", "forecast", "rain", "temperature", "temp", "humidity", "rainfall"],
        "disease": ["pest", "disease", "yellow leaves", "leaf spots", "blight", "wilt", "infection", "fungus", "rust", "rot", "remedy", "cure", "treatment"],
        "low_rainfall_crops": ["low rainfall", "low rainfall crops", "drought resistant crops", "dryland crops", "less water crops"],
        "high_profit_crops": ["profit", "high profit crops", "profitable crops", "best profit crops", "high income crops", "cash crop"],
        "crop_recommendation": ["recommend", "why this crop", "which crop", "best crop", "recommend crop", "suitable crop", "crop selection", "want to grow", "suggest me", "suggestions", "grow wheat", "grow rice", "grow cotton"],
    },
    "hi": {
        "irrigation": ["सिंचाई सलाह", "सिंचाई", "पानी", "पानी कब दें", "कितना पानी"],
        "market_price": ["बाज़ार मूल्य रुझान", "बाज़ार मूल्य", "मंडी भाव", "मंडी", "बाजार", "कीमत", "भाव", "मुनाफा", "दर"],
        "crop_rotation": ["फसल चक्र विचार", "फसल चक्र", "फसल rotation", "rotation"],
        "intercropping": ["अंतरफसल", "अंतरफसल सुझाव", "मिश्रित खेती", "सह फसल"],
        "fertilizer": ["उर्वरक", "खाद", "एनपीके", "यूरिया", "मात्रा", "डीएपी", "डालें", "डालें?"],
        "weather": ["मौसम", "साप्ताहिक मौसम पूर्वानुमान", "वर्षा", "तापमान", "बारिश"],
        "disease": ["रोग", "कीट", "पीली पत्तियाँ", "पत्तों पर धब्बे", "झुलसा", "मुरझाना", "इलाज", "उपचार", "दवाई"],
        "low_rainfall_crops": ["कम वर्षा वाली फसलें", "कम पानी वाली फसलें", "सूखा सहनशील फसलें"],
        "high_profit_crops": ["अधिक लाभ वाली फसलें", "लाभकारी फसलें", "उच्च आय फसलें"],
        "crop_recommendation": ["कौन सी फसल", "कौन सी फसल लगाऊँ", "सबसे अच्छी फसल", "सलाह दें", "उगाना चाहता हूँ", "सुझाव"],
    },
    "te": {
        "irrigation": ["నీటిపారుదల సూచన", "నీటిపారుదల", "నీరు", "నీరు ఎంత", "నీళ్ళు"],
        "market_price": ["మార్కెట్ ధర ధోరణులు", "మార్కెట్ ధర", "మండీ ధర", "ధర ధోరణి", "ధర", "లాభం"],
        "crop_rotation": ["పంట మార్పిడి ఆలోచనలు", "పంట మార్పిడి", "rotation"],
        "intercropping": ["ఇంటర్‌క్రాపింగ్", "ఇంటర్‌క్రాపింగ్ సూచనలు", "మిశ్రమ సాగు", "సహ పంట"],
        "fertilizer": ["వరికోసం ఎరువులు", "ఎరువు", "పోషకాలు", "ఎన్‌పీకే", "యూరియా", "ఎరువులు"],
        "weather": ["వాతావరణం", "వారం వారీ వాతావరణ అంచనా", "వర్షం", "ఉష్ణోగ్రత"],
        "disease": ["రోగం", "పురుగు", "పసుపు ఆకులు", "ఆకు మచ్చలు", "బ్లైట్", "విల్ట్", "చికిత్స", "మందు"],
        "low_rainfall_crops": ["తక్కువ వర్షపాతం పంటలు", "తక్కువ నీరు అవసరమైన పంటలు"],
        "high_profit_crops": ["అధిక లాభ పంటలు", "లాభదాయక పంటలు", "అధిక ఆదాయ పంటలు"],
        "crop_recommendation": ["ఏ పంట", "ఏ పంట విత్తాలి", "ఉత్తమ పంట", "సలహా", "సాగు"],
    },
    "ta": {
        "irrigation": ["நீர்ப்பாசனம்", "நீர்", "தண்ணீர்", "பாசனம்", "எப்போது நீர்"],
        "market_price": ["சந்தை விலை", "விலை", "மண்டி விலை", "லாபம்", "சந்தை போக்கு"],
        "crop_rotation": ["பயிர் சுழற்சி", "சுழற்சி"],
        "intercropping": ["ஊடுபயிர்", "ஊடுபயிர் சாகுபடி", "கூட்டுப் பயிர்"],
        "fertilizer": ["உரம்", "யூரியா", "பொட்டாஷ்", "தழைச்சத்து", "சாணம்"],
        "weather": ["வானிலை", "மழை", "வெப்பநிலை", "முன்னறிவிப்பு"],
        "disease": ["நோய்", "பூச்சி", "மஞ்சள் இலை", "புள்ளி", "மருந்து", "பூச்சிக்கொல்லி", "பரிகாரம்"],
        "low_rainfall_crops": ["வறட்சி பயிர்கள்", "குறைந்த மழை பயிர்கள்", "குறைந்த நீர் பயிர்கள்"],
        "high_profit_crops": ["அதிக லாப பயிர்கள்", "லாபம்", "வருமானம்"],
        "crop_recommendation": ["எந்த பயிர்", "பயிர் பரிந்துரை", "சாகுபடி செய்ய", "பயிர் தேர்வு", "பயிரிட"],
    },
    "kn": {
        "irrigation": ["ನೀರಾವರಿ", "ನೀರು", "ನೀರು ನಿರ್ವಹಣೆ", "ಯಾವಾಗ ನೀರು"],
        "market_price": ["ಮಾರುಕಟ್ಟೆ ಬೆಲೆ", "ಬೆಲೆ", "ಮಂಡಿ", "ಲಾಭ", "ದರ"],
        "crop_rotation": ["ಬೆಳೆ ಪರಿವರ್ತನೆ", "ಬೆಳೆ ಸರದಿ"],
        "intercropping": ["ಮಿಶ್ರ ಬೆಳೆ", "ಅಂತರ ಬೆಳೆ"],
        "fertilizer": ["ರಸಗೊಬ್ಬರ", "ಗೊಬ್ಬರ", "ಯೂರಿಯಾ", "ಎನ್‌ಪಿಕೆ"],
        "weather": ["ಹವಾಮಾನ", "ಮಳೆ", "ತಾಪಮಾನ"],
        "disease": ["ರೋಗ", "ಕೀಟ", "ಹಳದಿ ಎಲೆ", "ಚಿಕಿತ್ಸೆ", "ಔಷಧಿ"],
        "low_rainfall_crops": ["ಕಡಿಮೆ ಮಳೆ ಬೆಳೆಗಳು", "ಕಡಿಮೆ ನೀರು ಬೆಳೆಗಳು", "ಒಣಭೂಮಿ ಬೆಳೆಗಳು"],
        "high_profit_crops": ["ಹೆಚ್ಚು ಲಾಭದಾಯಕ ಬೆಳೆಗಳು", "ಲಾಭದಾಯಕ"],
        "crop_recommendation": ["ಯಾವ ಬೆಳೆ", "ಬೆಳೆ ಶಿಫಾರಸು", "ಬೆಳೆಯಲು"],
    },
    "ml": {
        "irrigation": ["ജലസേചനം", "വെള്ളം", "നന", "എപ്പോൾ നനയ്ക്കണം"],
        "market_price": ["വിപണി വില", "വില", "ലാഭം", "നിരക്ക്", "മാർക്കറ്റ്"],
        "crop_rotation": ["വിള പരിക്രമണം", "വിള മാറ്റം"],
        "intercropping": ["ഇടവിള", "സമ്മിശ്ര കൃഷി"],
        "fertilizer": ["വളം", "യൂറിയ", "രാസവളം", "ജൈവവളം", "എൻപികെ"],
        "weather": ["കാലാവസ്ഥ", "മഴ", "താപനില"],
        "disease": ["രോഗം", "കീടങ്ങൾ", "മഞ്ഞ ഇലകൾ", "പ്രതിവിധി", "മരുന്ന്"],
        "low_rainfall_crops": ["കുറഞ്ഞ മഴ വിളകൾ", "വരൾച്ച വിളകൾ", "കുറഞ്ഞ വെള്ളം"],
        "high_profit_crops": ["കൂടുതൽ ലാഭം തരുന്ന വിളകൾ", "ലാഭകരമായ വിളകൾ"],
        "crop_recommendation": ["ഏത് വിള", "വിള ശുപാർശ", "കൃഷി ചെയ്യാൻ"],
    },
}

class ChatEngine:
    @staticmethod
    def _normalize_context(context: dict):
        context = context or {}
        prediction = context.get("prediction", {}) if isinstance(context.get("prediction", {}), dict) else {}
        weather = context.get("weather", {}) if isinstance(context.get("weather", {}), dict) else {}
        forecast = context.get("forecast", {}) if isinstance(context.get("forecast", {}), dict) else {}
        return prediction, weather, forecast

    @staticmethod
    def _extract_context_payload(context: dict, language: str):
        context = context or {}
        prediction, weather, forecast = ChatEngine._normalize_context(context)
        crop = context.get("crop") or prediction.get("predicted_crop") or prediction.get("top_prediction", {}).get("crop") or "this crop"
        state = context.get("state") or prediction.get("state") or context.get("location") or ""
        district = context.get("district") or prediction.get("district") or ""
        market_data = context.get("market_data") or prediction.get("market_data") or prediction.get("market") or {}
        irrigation_data = context.get("irrigation_data") or prediction.get("irrigation") or {}
        fertilizer_data = context.get("fertilizer_data") or prediction.get("fertilizer") or {}
        return {
            "crop": crop,
            "state": state,
            "district": district,
            "weather": weather,
            "prediction": prediction,
            "forecast": forecast,
            "market_data": market_data,
            "irrigation_data": irrigation_data,
            "fertilizer_data": fertilizer_data,
            "language": normalize_language(language),
        }

    @staticmethod
    def _clean_text(value: str) -> str:
        return re.sub(r"\s+", " ", (value or "").strip().lower())

    @staticmethod
    def _find_explicit_crop(message: str, prediction: dict) -> tuple[str, str]:
        crop_map = {
            "rice": "Rice", "paddy": "Rice", "धान": "Rice", "चावल": "Rice", "వరి": "Rice",
            "அரிசி": "Rice", "நெல்": "Rice", "ಅಕ್ಕಿ": "Rice", "ಭತ್ತ": "Rice", "നെല്ല്": "Rice", "അരി": "Rice",
            "wheat": "Wheat", "गेहूं": "Wheat", "गेहू": "Wheat", "గోధుమ": "Wheat",
            "கோதுமை": "Wheat", "ಗೋಧಿ": "Wheat", "ഗോതമ്പ്": "Wheat",
            "maize": "Maize", "मक्का": "Maize", "మొక్కజొన్న": "Maize",
            "சோளம்": "Maize", "ಮೆಕ್ಕೆಜೋಳ": "Maize", "ചോളം": "Maize",
            "cotton": "Cotton", "कपास": "Cotton", "పత్తి": "Cotton",
            "பருத்தி": "Cotton", "ಹತ್ತಿ": "Cotton", "പരുത്തി": "Cotton",
            "sugarcane": "Sugarcane", "गन्ना": "Sugarcane", "చెరకు": "Sugarcane",
            "கரும்பு": "Sugarcane", "ಕಬ್ಬು": "Sugarcane", "കരിമ്പ്": "Sugarcane",
            "soybean": "Soybean", "सोयाबीन": "Soybean", "சோயாபீன்": "Soybean", "ಸೋಯಾಬೀನ್": "Soybean", "സോയാബീൻ": "Soybean",
            "groundnut": "Groundnut", "मूंगफली": "Groundnut", "వేరుశనగ": "Groundnut",
            "நிலக்கடலை": "Groundnut", "ಶೇಂಗಾ": "Groundnut", "നിലക്കടല": "Groundnut",
            "chickpea": "Chickpea", "gram": "Chickpea", "चना": "Chickpea", "శనగ": "Chickpea",
            "கொண்டைக்கடலை": "Chickpea", "ಕಡಲೆ": "Chickpea", "കടല": "Chickpea",
            "mustard": "Mustard", "सरसों": "Mustard", "ఆవాలు": "Mustard",
            "கடுகு": "Mustard", "ಸಾಸಿವೆ": "Mustard", "കടുക്": "Mustard",
            "millet": "Pearl Millet", "bajra": "Pearl Millet", "बाजरा": "Pearl Millet", "సజ్జలు": "Pearl Millet",
            "கம்பு": "Pearl Millet", "ಸಜ್ಜೆ": "Pearl Millet", "കമ്പം": "Pearl Millet",
            "barley": "Barley", "जौ": "Barley",
            "tomato": "Tomato", "टमाटर": "Tomato", "టమాటా": "Tomato",
            "தக்காளி": "Tomato", "ಟೊಮೆಟೊ": "Tomato",
            "potato": "Potato", "आलू": "Potato", "బంగాళాదుంప": "Potato",
            "உருளைக்கிழங்கு": "Potato", "ಆಲೂಗಡ್ಡೆ": "Potato", "ഉരുളക്കിഴങ്ങ്": "Potato",
            "onion": "Onion", "प्याज़": "Onion", "प्याज": "Onion", "ఉల్లిపాయ": "Onion",
            "வெங்காயம்": "Onion", "ಈರುಳ್ಳಿ": "Onion", "സവോള": "Onion", "ഉള്ളി": "Onion",
            "ragi": "Pearl Millet", "ರಾಗಿ": "Pearl Millet", "sunflower": "Sunflower", "watermelon": "Watermelon"
        }
        
        message_lower = message.lower()
        for term, mapped in crop_map.items():
            if re.search(rf"\b{re.escape(term)}\b", message_lower) or term in message_lower:
                return mapped, "user"
                
        pred_crop = prediction.get("predicted_crop") or "this crop"
        return pred_crop, "prediction"

    @classmethod
    def _detect_intent(cls, message: str, language: str = "en"):
        msg = cls._clean_text(message)
        language = normalize_language(language)
        matched = []

        # 0. Check Greetings
        greeting_words = [
            "hi", "hello", "hey", "namaste", "namaskar", "namaskaram", "good morning",
            "good afternoon", "good evening", "who are you", "what can you do", "help", "सहायता", "సహాయం"
        ]
        if any(w in msg for w in greeting_words) and len(msg.split()) <= 4:
            return "greeting", [w for w in greeting_words if w in msg]

        intent_priority = [
            "low_rainfall_crops",
            "high_profit_crops",
            "irrigation",
            "market_price",
            "crop_rotation",
            "intercropping",
            "fertilizer",
            "weather",
            "disease",
            "crop_recommendation",
        ]

        for intent in intent_priority:
            keywords = INTENT_KEYWORDS.get(language, {}).get(intent, []) + INTENT_KEYWORDS["en"].get(intent, [])
            for keyword in keywords:
                keyword_normalized = cls._clean_text(keyword)
                if keyword_normalized and keyword_normalized in msg:
                    matched.append(keyword)
                    return intent, matched

        if any(word in msg for word in ["recommend", "suggest", "suitable", "best crop", "want to grow"]):
            return "crop_recommendation", ["recommend/suggest/suitable/best crop"]

        # Default to general_agri for all open-ended questions so RAG can retrieve answers
        return "general_agri", matched

    @staticmethod
    def _is_strict_follow_up(message: str) -> bool:
        msg = message.strip().lower()
        vague_words = ["which", "why", "how", "what about that", "explain more"]
        return len(msg.split()) < 5 and any(word in msg for word in vague_words)

    @staticmethod
    def _is_generic_response(text: str) -> bool:
        generic_phrases = [
            "soil suitability",
            "seasonal alignment",
            "feature-impact signals",
            "please ask questions related",
            "unable to fetch ai-generated answer",
            "i could not fetch",
        ]
        return len(text.split()) < 15 or any(phrase in text.lower() for phrase in generic_phrases)

    @staticmethod
    def _build_intent_prompt(intent: str, context: dict, language: str, message: str) -> str:
        language_name = SUPPORTED_LANGUAGES.get(normalize_language(language), "English")
        serialized_weather = json.dumps(context.get("weather", {}), ensure_ascii=False)
        serialized_market = json.dumps(context.get("market_data", {}), ensure_ascii=False)
        serialized_irrigation = json.dumps(context.get("irrigation_data", {}), ensure_ascii=False)
        serialized_prediction = json.dumps(context.get("prediction", {}), ensure_ascii=False)

        rag_context = rag_service.get_context_string(message)

        return (
            "You are AgriSen's expert agricultural assistant. "
            f"Respond only in {language_name}. "
            f"Answer the user's specific query: '{message}' directly and precisely. "
            "Include specific figures, NPK ratios, remedies, prices, or weather details where relevant. "
            f"Crop: {context.get('crop', '')}. State: {context.get('state', '')}. District: {context.get('district', '')}. "
            f"Weather: {serialized_weather}. Market data: {serialized_market}. Irrigation: {serialized_irrigation}. "
            f"\n{rag_context}\n"
            "Format your answer cleanly with bullet points and bold headers."
        )

    @staticmethod
    def get_timeout_message(language: str = "en") -> str:
        return get_language_templates(language)["timeout"]

    @staticmethod
    async def _huggingface_fallback(prompt: str, language: str) -> str:
        hf_api_key = os.getenv("HF_API_KEY")
        if not hf_api_key or hf_api_key.strip() in {"", "YOUR_HF_API_KEY_HERE"} or hf_api_key.startswith("YOUR_"):
            raise RuntimeError("No valid HF_API_KEY configured. Falling back to local engine.")

        api_url = "https://api-inference.huggingface.co/models/meta-llama/Meta-Llama-3-8B-Instruct"
        headers = {"Authorization": f"Bearer {hf_api_key}"}
        templates = get_language_templates(language)
        payload = {
            "inputs": (
                "You are an agricultural expert. Answer clearly, practically, and specifically for farmers.\n"
                f"{templates['prompt']}\n"
                f"{prompt}"
            )
        }

        timeout = httpx.Timeout(7.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(api_url, headers=headers, json=payload)

        if response.status_code == 200:
            result = response.json()
            if isinstance(result, list) and result and "generated_text" in result[0]:
                return result[0]["generated_text"]
            return str(result)

        raise RuntimeError(f"HuggingFace request failed with status {response.status_code}")

    @classmethod
    async def _fallback_response(cls, message: str, intent: str, crop: str, weather: dict, prediction: dict, language: str, context: dict = None) -> str:
        context = context or {}
        prompt = cls._build_intent_prompt(
            intent=intent,
            context={
                "crop": crop,
                "state": context.get("state", ""),
                "district": context.get("district", ""),
                "weather": weather,
                "prediction": prediction,
                "forecast": context.get("forecast", {}),
                "market_data": context.get("market_data", {}),
                "irrigation_data": context.get("irrigation_data", {}),
                "fertilizer_data": context.get("fertilizer_data", {}),
            },
            language=language,
            message=message,
        )
        try:
            llm_text = await cls._huggingface_fallback(prompt, language)
            if cls._is_generic_response(llm_text):
                raise RuntimeError("Generic HuggingFace response")
            return llm_text
        except Exception:
            return cls._rule_based_response(
                intent=intent,
                crop=crop,
                weather=weather,
                prediction=prediction,
                message=message,
                language=language,
                context=context
            )

    @classmethod
    def _rule_based_response(cls, intent: str, crop: str, weather: dict, prediction: dict, message: str, language: str = "en", context: dict = None) -> str:
        context = context or {}
        lang = normalize_language(language)
        
        raw_temp = weather.get("temperature")
        temp = int(raw_temp) if raw_temp is not None and str(raw_temp).replace(".", "", 1).isdigit() else 28
        raw_rain = weather.get("rainfall_probability")
        rain_prob = int(raw_rain) if raw_rain is not None and str(raw_rain).isdigit() else 10
        raw_hum = weather.get("humidity")
        humidity = int(raw_hum) if raw_hum is not None and str(raw_hum).isdigit() else 65

        effective_crop = "your crop" if crop in {"this crop", "this", "any crop", "a crop"} else crop
        local_crop = localize_crop(effective_crop, lang)

        crop_data = rag_service.get_crop_data(effective_crop) or {}
        price = rag_service.get_crop_price(effective_crop)
        state = context.get("state") or prediction.get("state") or ""
        economics = rag_service.get_crop_economics(state, effective_crop)
        rag_facts = rag_service.retrieve(message, k=3)

        # Check if user explicitly named a crop in the message
        explicit_user_crop = crop not in {"this crop", "this", "any crop", "a crop"}

        # 0. GREETINGS
        if intent == "greeting":
            if lang == "hi":
                return (
                    "👋 **नमस्ते! मैं अग्रिसेन का कृषि सहायक हूँ।**\n\n"
                    "आज मैं आपकी खेती में कैसे मदद कर सकता हूँ? आप मुझसे पूछ सकते हैं:\n"
                    "• 🌾 **फसल सुझाव एवं बुवाई गाइड** (उदा: *गेहूं की बुवाई कैसे करें?*)\n"
                    "• 🧪 **उर्वरक एवं NPK मात्रा** (उदा: *धान में कितना यूरिया दें?*)\n"
                    "• 💧 **सिंचाई प्रबंधन** (उदा: *कितने दिन बाद पानी दें?*)\n"
                    "• 💰 **मंडी भाव एवं बाज़ार रुझान** (उदा: *चने का मंडी भाव क्या है?*)\n"
                    "• 🛡️ **रोग एवं कीट नियंत्रण** (उदा: *पत्तियां पीली पड़ने पर क्या करें?*)\n"
                    "• 🌦️ **मौसम पूर्वानुमान**"
                )
            elif lang == "te":
                return (
                    "👋 **నమస్కారం! నేను అగ్రిసెన్ వ్యవసాయ సహాయకుడిని.**\n\n"
                    "నేను మీ వ్యవసాయానికి ఎలా సహాయపడగలను? మీరు నన్ను వీటి గురించి అడగవచ్చు:\n"
                    "• 🌾 **పంటల సిఫార్సులు మరియు సాగు వివరాలు**\n"
                    "• 🧪 **ఎరువులు మరియు NPK మోతాదులు**\n"
                    "• 💧 **నీటిపారుదల యాజమాన్యం**\n"
                    "• 💰 **మండీ ధరలు మరియు మార్కెట్ ధోరణులు**\n"
                    "• 🛡️ **తెగుళ్లు మరియు తెగులు నివారణ**\n"
                    "• 🌦️ **వాతావరణ అంచనా**"
                )
            elif lang == "ta":
                return (
                    "👋 **வணக்கம்! நான் அக்ரிசென் விவசாய உதவியாளர்.**\n\n"
                    "இன்று உங்கள் விவசாயத்திற்கு நான் எவ்வாறு உதவ முடியும்? நீங்கள் என்னிடம் கேட்கலாம்:\n"
                    "• 🌾 **பயிர் பரிந்துரைகள் & சாகுபடி வழிகாட்டி**\n"
                    "• 🧪 **உரங்கள் & NPK அளவுகள்**\n"
                    "• 💧 **நீர்ப்பாசன மேலாண்மை**\n"
                    "• 💰 **சந்தை விலைகள் & போக்குகள்**\n"
                    "• 🛡️ **பூச்சி & நோய் மருந்துகள்**\n"
                    "• 🌦️ **வானிலை முன்னறிவிப்பு**"
                )
            else:
                return (
                    "👋 **Hello! I am AgriSen's AI Agricultural Assistant.**\n\n"
                    "How can I help your farm today? You can ask me about:\n"
                    "• 🌾 **Crop Recommendations & Cultivation Guides** (e.g., *'How to grow Wheat?'*)\n"
                    "• 🧪 **Fertilizers & NPK Schedules** (e.g., *'Fertilizer dose for Rice'*)\n"
                    "• 💧 **Irrigation & Water Management** (e.g., *'When to irrigate?'*)\n"
                    "• 💰 **Mandi Prices & Economic Profit** (e.g., *'Cotton market price'*)\n"
                    "• 🛡️ **Pest & Leaf Disease Remedies** (e.g., *'Yellow leaf treatment'*)\n"
                    "• 🌦️ **Weather Forecast & Rain Insights**"
                )

        # 1. FERTILIZER QUERY
        if intent == "fertilizer":
            chem = crop_data.get("npk") or crop_data.get("fertilizer") or "120:60:40 NPK kg/ha"
            org = crop_data.get("organic") or "FYM @ 10 t/ha or Vermicompost @ 3 t/ha"
            
            if lang == "hi":
                return (
                    f"🌿 **{local_crop} के लिए उर्वरक एवं खाद की सटीक मात्रा**:\n\n"
                    f"• **रासायनिक उर्वरक (NPK)**: `{chem}`\n"
                    f"• **जैविक खाद**: `{org}`\n"
                    f"• **अनुप्रयोग विधि**: 40% नाइट्रोजन बुवाई पर, 30% 20-25 दिन पर (कौंस/कल्ले बनते समय), और 30% फूल आने से पहले दें।\n"
                    f"💡 *सुझाव*: उर्वरक डालने के 12 घंटे के भीतर हल्की सिंचाई अवश्य करें।"
                )
            elif lang == "te":
                return (
                    f"🌿 **{local_crop} కొరకు ఎరువుల వివరాలు**:\n\n"
                    f"• **రసాయన ఎరువులు (NPK)**: `{chem}`\n"
                    f"• **సేంద్రీయ ఎరువులు**: `{org}`\n"
                    f"• **వాడే సమయం**: విత్తే సమయంలో 40% నత్రజని, 20-25 రోజులకు 30%, మరియు పూతకు ముందు 30% వేయండి.\n"
                    f"💡 *చిట్కా*: ఎరువులు వేసిన 12 గంటల్లో నీటిపారుదల చేయండి."
                )
            elif lang == "ta":
                return (
                    f"🌿 **{local_crop} க்கான உர பரிந்துரை மற்றும் அளவு**:\n\n"
                    f"• **இரசாயன உரம் (NPK)**: `{chem}`\n"
                    f"• **இயற்கை உரம்**: `{org}`\n"
                    f"• **உரமிடும் அட்டவணை**: விதைப்பின் போது 40% தழைச்சத்து, 20-25 நாட்களில் 30%, மற்றும் பூக்கும் முன் 30% இடவும்.\n"
                    f"💡 *குறிப்பு*: உரமிட்ட 12 மணி நேரத்திற்குள் லேசான நீர்ப்பாசனம் செய்யவும்."
                )
            elif lang == "kn":
                return (
                    f"🌿 **{local_crop} ಬೆಳೆಗೆ ಗೊಬ್ಬರ ಮತ್ತು NPK ಪ್ರಮಾಣ**:\n\n"
                    f"• **ರಾಸಾಯನಿಕ ಗೊಬ್ಬರ (NPK)**: `{chem}`\n"
                    f"• **ಸಾವಯವ ಗೊಬ್ಬರ**: `{org}`\n"
                    f"• **ಬಳಕೆಯ ವಿಧಾನ**: ಬಿತ್ತನೆ ಸಮಯದಲ್ಲಿ 40% ಸಾರಜನಕ, 20-25 ದಿನಗಳಲ್ಲಿ 30%, ಮತ್ತು ಹೂ ಬಿಡುವ ಮೊದಲು 30% ಹಾಕಿ.\n"
                    f"💡 *ಸಲಹೆ*: ಗೊಬ್ಬರ ಹಾಕಿದ 12 ಗಂಟೆಗಳಲ್ಲಿ ಲಘು ನೀರಾವರಿ ನೀಡಿ."
                )
            elif lang == "ml":
                return (
                    f"🌿 **{local_crop} വളപ്രയോഗവും കൃത്യമായ അളവും**:\n\n"
                    f"• **രാസവളം (NPK)**: `{chem}`\n"
                    f"• **ജൈവവളം**: `{org}`\n"
                    f"• **പ്രയോഗ രീതി**: വിതയ്ക്കുമ്പോൾ 40% നൈട്രജൻ, 20-25 ദിവസത്തിൽ 30%, പൂവിടുന്നതിന് മുൻപ് 30% നൽകുക.\n"
                    f"💡 *നിർദ്ദേശം*: വളം ഇട്ട് 12 മണിക്കൂറിനുള്ളിൽ നനയ്ക്കുക."
                )
            else:
                return (
                    f"🌿 **Fertilizer Recommendation for {effective_crop}**:\n\n"
                    f"• **Chemical NPK Ratio**: `{chem}`\n"
                    f"• **Organic Fertilizer**: `{org}`\n"
                    f"• **Application Schedule**: Apply 40% Nitrogen at sowing, 30% at tillering/crown root stage (20-25 days), and 30% before flowering.\n"
                    f"• **Micro-nutrients**: Add Zinc Sulphate @ 25 kg/ha if soil is deficient.\n"
                    f"💡 *Pro-Tip*: Irrigate within 12 hours after top-dressing fertilizer for best absorption."
                )

        # 2. DISEASE QUERY
        if intent == "disease":
            diseases_text = crop_data.get("diseases")
            if not diseases_text and rag_facts:
                diseases_text = " ".join([f for f in rag_facts if "disease" in f.lower() or "symptoms" in f.lower()])
            
            diseases_text = diseases_text or f"Yellow leaves or spots on {effective_crop} indicate Nitrogen deficiency, water stress, or fungal attack."

            if lang == "hi":
                return (
                    f"🛡️ **{local_crop} में रोग नियंत्रण और निदान**:\n\n"
                    f"• **लक्षण व मुख्य बीमारियाँ**: {diseases_text}\n"
                    f"• **निदान व उपचार**:\n"
                    f"  1. पत्तियों के पीलेपन हेतु: नाइट्रोजन कमी जांचें और हल्की यूरिया या NPK स्प्रे करें।\n"
                    f"  2. फफूंद/धब्बे हेतु: कॉपर ऑक्सीक्लोराइड (3g/L) या मैंकोज़ेब (2g/L) का छिड़काव करें।\n"
                    f"  3. कीट/सफेद मक्खी हेतु: नीम तेल 10,000 ppm (3ml/L) या इमिडाक्लोप्रिड का प्रयोग करें।"
                )
            elif lang == "te":
                return (
                    f"🛡️ **{local_crop} వ్యాధి నిర్ధారణ మరియు చికిత్స**:\n\n"
                    f"• **లక్షణాలు మరియు నివారణ**: {diseases_text}\n"
                    f"• **రక్షణ చర్యలు**: పసుపు ఆకులకు నత్రజని సవరణ చేయండి మరియు శిలీంధ్రాల నివారణకు కాపర్ ఆక్సీక్లోరైడ్ పిచికారీ చేయండి."
                )
            elif lang == "ta":
                return (
                    f"🛡️ **{local_crop} பயிர் நோய் மற்றும் பூச்சி மேலாண்மை**:\n\n"
                    f"• **அறிகுறிகள்**: {diseases_text}\n"
                    f"• **பாதுகாப்பு மற்றும் தீர்வு**:\n"
                    f"  1. மஞ்சள் இலைகளுக்கு: தழைச்சத்து குறைபாட்டை சரிபார்க்கவும், 19:19:19 தெளிக்கவும்.\n"
                    f"  2. பூஞ்சை/புள்ளிகளுக்கு: காப்பர் ஆக்ஸிகுளோரைடு (3g/L) அல்லது மான்கோசெப் (2g/L) தெளிக்கவும்.\n"
                    f"  3. பூச்சி கட்டுப்பாடு: வேப்பெண்ணெய் கரைசல் (3 மிலி/லி) தெளிக்கவும்."
                )
            elif lang == "kn":
                return (
                    f"🛡️ **{local_crop} ರೋಗ ನಿಯಂತ್ರಣ ಮತ್ತು ಚಿಕಿತ್ಸೆ**:\n\n"
                    f"• **ರೋಗಲಕ್ಷಣಗಳು**: {diseases_text}\n"
                    f"• **ಚಿಕಿತ್ಸಾ ಕ್ರಮಗಳು**:\n"
                    f"  1. ಹಳದಿ ಎಲೆಗಳಿಗೆ: ಸಾರಜನಕ ಕೊರತೆ ತಪಾಸಣೆ ಮಾಡಿ ಮತ್ತು NPK 19:19:19 ಸಿಂಪಡಿಸಿ.\n"
                    f"  2. ಶಿಲೀಂಧ್ರ/ಚುಕ್ಕೆ ರೋಗಕ್ಕೆ: ತಾಮ್ರದ ಆಕ್ಸಿಕ್ಲೋರೈಡ್ (3 ಗ್ರಾಂ/ಲೀ) ಅಥವಾ ಮ್ಯಾಂಕೋಜೆಬ್ ಸಿಂಪಡಿಸಿ.\n"
                    f"  3. ಕೀಟ ನಿಯಂತ್ರಣ: ಬೇವಿನ ಎಣ್ಣೆ (3 ಮಿಲಿ/ಲೀ) ಸಿಂಪಡಿಸಿ."
                )
            elif lang == "ml":
                return (
                    f"🛡️ **{local_crop} രോഗബാധയും പ്രതിവിധികളും**:\n\n"
                    f"• **ലക്ഷണങ്ങൾ**: {diseases_text}\n"
                    f"• **പ്രതിരോധ നടപടികൾ**:\n"
                    f"  1. ഇല മഞ്ഞളിപ്പിന്: നൈട്രജൻ കുറവ് പരിഹരിക്കാൻ NPK (19:19:19) തളിക്കുക.\n"
                    f"  2. കുമിൾ രോഗങ്ങൾക്ക്: കോപ്പർ ഓക്സിക്ലോറൈഡ് (3g/L) അല്ലെങ്കിൽ മാങ്കോസെബ് തളിക്കുക.\n"
                    f"  3. കീട നിയന്ത്രണം: വേപ്പെണ്ണ മിശ്രിതം (3 ml/L) പ്രയോഗിക്കുക."
                )
            else:
                return (
                    f"🛡️ **Disease Diagnosis & Treatment for {effective_crop}**:\n\n"
                    f"• **Identified Symptoms & Remedies**: {diseases_text}\n"
                    f"• **Actionable Protection Steps**:\n"
                    f"  1. **Yellow Leaves**: Check lower leaves first. Usually caused by Nitrogen deficiency or waterlogging. Apply light NPK (19:19:19) spray.\n"
                    f"  2. **Fungal Spots / Blight**: Spray Copper Oxychloride @ 3g/L or Mancozeb @ 2g/L water.\n"
                    f"  3. **Pest Control**: Deploy 10 yellow sticky traps per acre and spray Neem Oil (10,000 ppm @ 3 ml/L)."
                )

        # 3. MARKET PRICE / ECONOMICS QUERY
        if intent == "market_price" or intent == "high_profit_crops":
            price_text = f"₹{int(price):,}" if price else "₹2,800 - ₹3,500"
            econ_text = f"Expected Yield: {economics.get('yield_per_acre')} q/acre | Expected Profit: ₹{economics.get('expected_profit_per_acre'):,}/acre" if economics else "Expected Margin: 35-42%"

            if lang == "hi":
                return (
                    f"💰 **{local_crop} मंडी भाव एवं लाभ विश्लेषण**:\n\n"
                    f"• **वर्तमान मंडी भाव**: **{price_text}/क्विंटल**\n"
                    f"• **आर्थिक विश्लेषण**: {econ_text}\n"
                    f"• **बाज़ार रणनीति**: पूरी उपज एक साथ बेचने के बजाय 2-3 किस्तों में बेचें। कटाई से पूर्व एगमार्कनेट पर दैनिक दरों की निगरानी करें।"
                )
            elif lang == "te":
                return (
                    f"💰 **{local_crop} మార్కెట్ ధర మరియు లాభం**:\n\n"
                    f"• **ప్రస్తుత మార్కెట్ ధర**: **{price_text}/క్వింటాల్**\n"
                    f"• **ఆర్థిక వివరాలు**: {econ_text}\n"
                    f"• **సలహా**: ఒకేసారి కాకుండా 2-3 దఫాలుగా అమ్మండి."
                )
            elif lang == "ta":
                return (
                    f"💰 **{local_crop} சந்தை விலை மற்றும் லாப விவரங்கள்**:\n\n"
                    f"• **தற்போதைய சந்தை விலை**: **{price_text}/குவிண்டால்**\n"
                    f"• **பொருளாதார மதிப்பீடு**: {econ_text}\n"
                    f"• **விற்பனை ஆலோசனை**: அறுவடைக்கு பின் முழு விளைச்சலையும் ஒரே நேரத்தில் விற்காமல் 2-3 தவணைகளாக விற்கவும்."
                )
            elif lang == "kn":
                return (
                    f"💰 **{local_crop} ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಲಾಭ ವಿಶ್ಲೇಷಣೆ**:\n\n"
                    f"• **ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ದರ**: **{price_text}/ಕ್ವಿಂಟಾಲ್**\n"
                    f"• **ಆರ್ಥಿಕ ವಿವರ**: {econ_text}\n"
                    f"• **ಮಾರಾಟ ತಂತ್ರ**: ಸಂಪೂರ್ಣ ಇಳುವರಿಯನ್ನು ಒಮ್ಮೆಲೇ ಮಾರದೆ 2-3 ಕಂತುಗಳಲ್ಲಿ ಮಾರಿ ಗರಿಷ್ಠ ಲಾಭ ಪಡೆಯಿರಿ."
                )
            elif lang == "ml":
                return (
                    f"💰 **{local_crop} വിപണി വിലയും ലാഭവിഹിതവും**:\n\n"
                    f"• **നിലവിലെ വിപണി നിരക്ക്**: **{price_text}/ക്വിന്റൽ**\n"
                    f"• **സാമ്പത്തിക വിശകലനം**: {econ_text}\n"
                    f"• **വിപണന തന്ത്രം**: വിളവെടുപ്പിന് ശേഷം ഒന്നിച്ച് വിൽക്കാതെ 2-3 ഘട്ടങ്ങളിലായി വിൽക്കുക."
                )
            else:
                return (
                    f"💰 **Market Price & Economic Analysis for {effective_crop}**:\n\n"
                    f"• **Mandi Price Benchmark**: **{price_text} per quintal**\n"
                    f"• **Economics ({state or 'Regional Market'})**: {econ_text}\n"
                    f"• **Selling Strategy**: Monitor AGMARKNET daily trends. Sell in 2-3 split batches post-harvest to gain peak seasonal prices."
                )

        # 4. IRRIGATION QUERY
        if intent == "irrigation":
            irr_method = crop_data.get("irrigation_method") or crop_data.get("irrigation") or "Drip / Sprinkler Irrigation"
            irr_advice = crop_data.get("irrigation") or f"Maintain optimal moisture. Rain probability is {rain_prob}%."

            if lang == "hi":
                return (
                    f"💧 **{local_crop} सिंचाई प्रबंधन**:\n\n"
                    f"• **अनुशंसित विधि**: `{irr_method}`\n"
                    f"• **मौसम स्थिति**: तापमान {temp}°C | वर्षा संभावना {rain_prob}%\n"
                    f"• **सिंचाई सलाह**: {irr_advice}\n"
                    f"• **पानी बचाएं**: ड्रिप या स्प्रिंकलर प्रणाली से 35-45% पानी की बचत होती है।"
                )
            elif lang == "te":
                return (
                    f"💧 **{local_crop} నీటిపారుదల యాజమాన్యం**:\n\n"
                    f"• **సిఫార్సు చేసిన విధానం**: `{irr_method}`\n"
                    f"• **ప్రస్తుత వాతావరణం**: ఉష్ణోగ్రత {temp}°C | వర్ష సూచన {rain_prob}%\n"
                    f"• **నీటిపారుదల సలహా**: {irr_advice}\n"
                    f"💡 *చిట్కా*: భాష్పీభవన నష్టాన్ని తగ్గించడానికి ఉదయం వేళల్లో మాత్రమే నీరు పెట్టండి."
                )
            elif lang == "ta":
                return (
                    f"💧 **{local_crop} நீர்ப்பாசன மேலாண்மை**:\n\n"
                    f"• **பரிந்துரைக்கப்பட்ட முறை**: `{irr_method}`\n"
                    f"• **வானிலை நிலை**: வெப்பநிலை {temp}°C | மழை வாய்ப்பு {rain_prob}%\n"
                    f"• **பாசன ஆலோசனை**: {irr_advice}\n"
                    f"💡 *குறிப்பு*: நீர் ஆவியாதலை குறைக்க அதிகாலை வேளையில் பாசனம் செய்யவும்."
                )
            elif lang == "kn":
                return (
                    f"💧 **{local_crop} ನೀರಾವರಿ ನಿರ್ವಹಣೆ**:\n\n"
                    f"• **ಶಿಫಾರಸು ಮಾಡಿದ ವಿಧಾನ**: `{irr_method}`\n"
                    f"• **ಹವಾಮಾನ ಸ್ಥಿತಿ**: ತಾಪಮಾನ {temp}°C | ಮಳೆ ಸಂಭವನೀಯತೆ {rain_prob}%\n"
                    f"• **ನೀರಾವರಿ ಸಲಹೆ**: {irr_advice}\n"
                    f"💡 *ಸಲಹೆ*: ಆವಿಯಾಗುವಿಕೆಯನ್ನು ಕಡಿಮೆ ಮಾಡಲು ಮುಂಜಾನೆ ಸಮಯದಲ್ಲಿ ನೀರು ಹಾಯಿಸಿ."
                )
            elif lang == "ml":
                return (
                    f"💧 **{local_crop} ജലസേചന രീതികൾ**:\n\n"
                    f"• **ശുപാർശ ചെയ്യുന്ന രീതി**: `{irr_method}`\n"
                    f"• **കാലാവസ്ഥ**: താപനില {temp}°C | മഴ സാധ്യത {rain_prob}%\n"
                    f"• **നനയ്ക്കൽ നിർദ്ദേശം**: {irr_advice}\n"
                    f"💡 *നിർദ്ദേശം*: അതിരാവിലെ നനയ്ക്കുന്നത് വഴി ബാഷ്പീകരണം കുറയ്ക്കാം."
                )
            else:
                return (
                    f"💧 **Irrigation Management for {effective_crop}**:\n\n"
                    f"• **Recommended Method**: `{irr_method}`\n"
                    f"• **Current Weather**: Temperature **{temp}°C**, Humidity **{humidity}%**, Rain Probability **{rain_prob}%**\n"
                    f"• **Specific Advice**: {irr_advice}\n"
                    f"💡 *Pro-Tip*: Irrigate during early morning hours to minimize evaporation losses."
                )

        # 5. CROP ROTATION & INTERCROPPING
        if intent == "crop_rotation" or intent == "intercropping":
            rotation = crop_data.get("rotation") or "Rotate cereals with nitrogen-fixing pulses like Chickpea or Moong Bean."
            intercrop = crop_data.get("intercropping") or "Pair with companion legumes."

            if lang == "hi":
                return (
                    f"🔄 **{local_crop} के लिए फसल चक्र एवं अंतरफसल**:\n\n"
                    f"• **फसल चक्र**: {rotation}\n"
                    f"• **अंतरफसल साथी**: {intercrop}\n"
                    f"• **मिट्टी लाभ**: नाइट्रोजन स्थिरीकरण, कीट चक्र का टूटना और भूमि उर्वरता में वृद्धि।"
                )
            elif lang == "te":
                return (
                    f"🔄 **{local_crop} కొరకు పంట మార్పిడి మరియు ఇంటర్‌క్రాపింగ్**:\n\n"
                    f"• **పంట మార్పిడి సలహా**: {rotation}\n"
                    f"• **అంతర పంట**: {intercrop}\n"
                    f"• **నేల ప్రయోజనాలు**: నత్రజని స్థిరీకరణ, నేల సారం పెంపు మరియు తెగుళ్ల నివారణ."
                )
            elif lang == "ta":
                return (
                    f"🔄 **{local_crop} பயிர் சுழற்சி மற்றும் ஊடுபயிர்**:\n\n"
                    f"• **பயிர் சுழற்சி முறை**: {rotation}\n"
                    f"• **ஊடுபயிர் சேர்க்கை**: {intercrop}\n"
                    f"• **மண் நன்மைகள்**: தழைச்சத்து பெருக்கம், பூச்சி சுழற்சி முறிவு மற்றும் மண் வளம் மேம்பாடு."
                )
            elif lang == "kn":
                return (
                    f"🔄 **{local_crop} ಬೆಳೆ ಸರದಿ ಮತ್ತು ಅಂತರ ಬೆಳೆ**:\n\n"
                    f"• **ಬೆಳೆ ಸರದಿ ಸಲಹೆ**: {rotation}\n"
                    f"• **ಅಂತರ ಬೆಳೆ ಜೋಡಿ**: {intercrop}\n"
                    f"• **ಮಣ್ಣಿನ ಪ್ರಯೋಜನಗಳು**: ಸಾರಜನಕ ಸ್ಥಿರೀಕರಣ, ಕೀಟ ಚಕ್ರ ಮುರಿಯುವುದು ಮತ್ತು ಫಲವತ್ತತೆ ಹೆಚ್ಚಳ."
                )
            elif lang == "ml":
                return (
                    f"🔄 **{local_crop} വിള പരിക്രമണവും ഇടവിള കൃഷിയും**:\n\n"
                    f"• **വിള മാറ്റ നിർദ്ദേശം**: {rotation}\n"
                    f"• **യോജിച്ച ഇടവിള**: {intercrop}\n"
                    f"• **മണ്ണിന്റെ ഗുണങ്ങൾ**: നൈട്രജൻ വർദ്ധനവ്, കീട നിയന്ത്രണം, മണ്ണിന്റെ ഫലഭൂയിഷ്ഠത."
                )
            else:
                return (
                    f"🔄 **Crop Rotation & Intercropping for {local_crop}**:\n\n"
                    f"• **Suggested Crop Rotation**: {rotation}\n"
                    f"• **Intercropping Pair**: {intercrop}\n"
                    f"• **Soil Benefits**: Nitrogen fixation, pest cycle interruption, improved organic carbon content."
                )

        # 6. LOW RAINFALL CROPS
        if intent == "low_rainfall_crops":
            if lang == "hi":
                return (
                    "🌾 **कम वर्षा और सूखे के लिए सर्वोत्तम फसलें**:\n\n"
                    "1. **बाजरा (Pearl Millet)**: 250-350 मिमी पानी की आवश्यकता, अधिक गर्मी सहने में सक्षम।\n"
                    "2. **चना (Chickpea)**: 250-400 मिमी पानी, गहरी जड़ प्रणाली।\n"
                    "3. **सरसों (Mustard)**: 240-400 मिमी पानी, कम लागत में अधिक लाभ।\n"
                    "4. **मूंगफली (Groundnut)**: 500-700 मिमी पानी, स्प्रिंकलर से उत्तम पैदावार।\n"
                    "5. **ज्वार एवं रागी**: शुष्क भूमि खेती के लिए आदर्श।"
                )
            elif lang == "te":
                return (
                    "🌾 **తక్కువ వర్షపాతం మరియు బెట్టను తట్టుకునే ఉత్తమ పంటలు**:\n\n"
                    "1. **సజ్జలు (Pearl Millet)**: 250-350 మి.మీ నీరు అవసరం, అధిక వేడిని తట్టుకుంటుంది.\n"
                    "2. **శనగ (Chickpea)**: 250-400 మి.మీ నీరు, లోతైన వేరు వ్యవస్థ.\n"
                    "3. **ఆవాలు (Mustard)**: 240-400 మి.మీ నీరు, తక్కువ పెట్టుబడితో అధిక రాబడి.\n"
                    "4. **వేరుశనగ (Groundnut)**: 500-700 మి.మీ నీరు, స్ప్రింక్లర్లతో మంచి దిగుబడి.\n"
                    "5. **జొన్నలు & రాగులు**: మెట్ట ప్రాంతాలకు అత్యుత్తమం."
                )
            elif lang == "ta":
                return (
                    "🌾 **வறட்சியைத் தாங்கும் குறைந்த நீர் பயிர்கள்**:\n\n"
                    "1. **கம்பு (Pearl Millet)**: 250-350 மிமீ நீர் தேவை, அதிக வெப்பத்தைத் தாங்கும்.\n"
                    "2. **கொண்டைக்கடலை (Chickpea)**: 250-400 மிமீ நீர், ஆழமான வேர் அமைப்பு.\n"
                    "3. **கடுகு (Mustard)**: 240-400 மிமீ நீர், குறைந்த செலவில் நல்ல வருமானம்.\n"
                    "4. **நிலக்கடலை (Groundnut)**: 500-700 மிமீ நீர் தேவை.\n"
                    "5. **சோளம் மற்றும் கேழ்வரகு (Ragi)**: மானாவாரி நிலங்களுக்கு ஏற்றது."
                )
            elif lang == "kn":
                return (
                    "🌾 **ಕಡಿಮೆ ಮಳೆ ಮತ್ತು ಒಣಭೂಮಿಗೆ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು**:\n\n"
                    "1. **ಸಜ್ಜೆ (Pearl Millet)**: 250-350 ಮಿ.ಮೀ ನೀರು ಸಾಕು, ಬರ ನಿರೋಧಕ.\n"
                    "2. **ಕಡಲೆ (Chickpea)**: 250-400 ಮಿ.ಮೀ ನೀರು, ಆಳವಾದ ಬೇರು ವ್ಯವಸ್ಥೆ.\n"
                    "3. **ಸಾಸಿವೆ (Mustard)**: 240-400 ಮಿ.ಮೀ ನೀರು, ಉತ್ತಮ ಆದಾಯ.\n"
                    "4. **ಶೇಂಗಾ (Groundnut)**: 500-700 ಮಿ.ಮೀ ನೀರು, ತುಂತುರು ನೀರಾವರಿ ಸೂಕ್ತ.\n"
                    "5. **ಜೋಳ ಮತ್ತು ರಾಗಿ**: ಒಣಬೇಸಾಯಕ್ಕೆ ಅತ್ಯುತ್ತಮ ಬೆಳೆಗಳು."
                )
            elif lang == "ml":
                return (
                    "🌾 **കുറഞ്ഞ മഴയുള്ള പ്രദേശങ്ങൾക്ക് അനുയോജ്യമായ വിളകൾ**:\n\n"
                    "1. **കമ്പം (Pearl Millet)**: 250-350 mm വെള്ളം മതിയാകും, ചൂട് താങ്ങാൻ കഴിവുണ്ട്.\n"
                    "2. **കടല (Chickpea)**: 250-400 mm വെള്ളം, ആഴത്തിലുള്ള വേരുപടലം.\n"
                    "3. **കടുക് (Mustard)**: 240-400 mm വെള്ളം, കുറഞ്ഞ ചെലവിൽ കൂടുതൽ ആദായം.\n"
                    "4. **നിലക്കടല (Groundnut)**: 500-700 mm വെള്ളം.\n"
                    "5. **ചോളവും റാഗിയും**: വരണ്ട പ്രദേശങ്ങൾക്ക് ഏറ്റവും അനുയോജ്യം."
                )
            else:
                return (
                    "🌾 **Top Drought-Tolerant & Low-Water Crops**:\n\n"
                    "1. **Pearl Millet (Bajra)**: Requires 250-350 mm water. Highly resilient to heat.\n"
                    "2. **Chickpea (Gram)**: Requires 250-400 mm water. Deep taproot system.\n"
                    "3. **Mustard**: Requires 240-400 mm water with high oil return.\n"
                    "4. **Groundnut**: Requires 500-700 mm water with sprinkler irrigation.\n"
                    "5. **Sorghum (Jowar)** & **Finger Millet (Ragi)**: Excellent dryland crops."
                )

        # 7. WEATHER QUERY
        if intent == "weather":
            if lang == "hi":
                return (
                    f"🌡️ **वर्तमान मौसम एवं खेती परामर्श**:\n\n"
                    f"• **तापमान**: **{temp}°C**\n"
                    f"• **आर्द्रता (नमी)**: **{humidity}%**\n"
                    f"• **वर्षा की संभावना**: **{rain_prob}%**\n"
                    f"• **कृषि सलाह**: {'बारिश की संभावना अधिक है – अगले 24 घंटे कीटनाशक छिड़काव व सिंचाई टालें।' if rain_prob > 50 else 'मौसम शुष्क है – सुबह के समय सामान्य सिंचाई करें।'}"
                )
            elif lang == "te":
                return (
                    f"🌡️ **ప్రస్తుత వాతావరణం మరియు వ్యవసాయ సలహా**:\n\n"
                    f"• **ఉష్ణోగ్రత**: **{temp}°C**\n"
                    f"• **తేమ**: **{humidity}%**\n"
                    f"• **వర్షపాత సంభావ్యత**: **{rain_prob}%**\n"
                    f"• **రైతులకు సలహా**: {'వర్షం పడే అవకాశం ఉంది – మందుల పిచికారీ మరియు నీటిపారుదల 24 గంటలు వాయిదా వేయండి.' if rain_prob > 50 else 'వాతావరణం పొడిగా ఉంది – ఉదయం వేళల్లో తేలికపాటి నీరు పెట్టండి.'}"
                )
            elif lang == "ta":
                return (
                    f"🌡️ **தற்போதைய வானிலை & விவசாய ஆலோசனை**:\n\n"
                    f"• **வெப்பநிலை**: **{temp}°C**\n"
                    f"• **ஈரப்பதம்**: **{humidity}%**\n"
                    f"• **மழை வாய்ப்பு**: **{rain_prob}%**\n"
                    f"• **விவசாய வழிகாட்டுதல்**: {'மழைக்கு வாய்ப்புள்ளது – அடுத்த 24 மணி நேரத்திற்கு உரம்/மருந்து தெளிப்பதை தவிர்க்கவும்.' if rain_prob > 50 else 'வானிலை வறண்டுள்ளது – காலை வேளையில் பாசனம் செய்யவும்.'}"
                )
            elif lang == "kn":
                return (
                    f"🌡️ **ಪ್ರಸ್ತುತ ಹವಾಮಾನ ಮತ್ತು ಕೃಷಿ ಸಲಹೆ**:\n\n"
                    f"• **ತಾಪಮಾನ**: **{temp}°C**\n"
                    f"• **ತೇವಾಂಶ**: **{humidity}%**\n"
                    f"• **ಮಳೆ ಸಾಧ್ಯತೆ**: **{rain_prob}%**\n"
                    f"• **ಕೃಷಿ ಸಲಹೆ**: {'ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ – ಮುಂದಿನ 24 ಗಂಟೆ ಔಷಧ ಸಿಂಪರಣೆ ಹಾಗೂ ನೀರಾವರಿ ಮುಂದೂಡಿ.' if rain_prob > 50 else 'ಹವಾಮಾನ ಒಣಗಿದೆ – ಮುಂಜಾನೆ ನಿಯಮಿತ ನೀರಾವರಿ ಮಾಡಿ.'}"
                )
            elif lang == "ml":
                return (
                    f"🌡️ **നിലവിലെ കാലാവസ്ഥയും കാർഷിക നിർദ്ദേശവും**:\n\n"
                    f"• **താപനില**: **{temp}°C**\n"
                    f"• **ഈർപ്പം**: **{humidity}%**\n"
                    f"• **മഴ സാധ്യത**: **{rain_prob}%**\n"
                    f"• **കർഷക നിർദ്ദേശം**: {'മഴയ്ക്ക് സാധ്യതയുണ്ട് – അടുത്ത 24 മണിക്കൂർ മരുന്ന് തളിക്കലും നനയും ഒഴിവാക്കുക.' if rain_prob > 50 else 'കാലാവസ്ഥ വരണ്ടതാണ് – രാവിലെ പതിവ് നന നടത്തുക.'}"
                )
            else:
                return (
                    f"🌡️ **Current Weather Telemetry & Forecast**:\n\n"
                    f"• **Temperature**: **{temp}°C**\n"
                    f"• **Humidity**: **{humidity}%**\n"
                    f"• **Rainfall Probability**: **{rain_prob}%**\n"
                    f"• **Farming Impact**: {'Rainfall likely – hold off on immediate spraying/irrigation for 24h.' if rain_prob > 50 else 'Conditions dry – carry out routine irrigation early in the morning.'}"
                )

        # 8. CROP RECOMMENDATION / CULTIVATION ADVICE
        if intent == "crop_recommendation":
            crop_source = context.get("crop_source", "user" if crop not in {"this crop", "this", "any crop", "a crop"} else "prediction")
            explicit_user_crop = crop_source == "user" and crop not in {"this crop", "this", "any crop", "a crop"}
            
            # If user explicitly asked about a specific crop (e.g. Wheat)
            if explicit_user_crop:
                npk = crop_data.get("npk") or "120:60:40 NPK kg/ha"
                irr = crop_data.get("irrigation_method") or "5-6 irrigations (Critical: CRI stage @ 21 days)"
                soil_info = crop_data.get("soil") or "Well-drained loamy or alluvial soil"
                econ_yield = economics.get("yield_per_acre") if economics else "18-22"
                econ_profit = f"₹{economics.get('expected_profit_per_acre'):,}" if economics else "₹35,000 - ₹42,000"

                if lang == "hi":
                    return (
                        f"🌾 **{local_crop} की खेती एवं बुवाई हेतु गाइड**:\n\n"
                        f"• **अनुकूल मिट्टी एवं मौसम**: {soil_info} | रबी सीजन (अक्टूबर-नवंबर बुवाई)\n"
                        f"• **बीज दर एवं उपचार**: 100 किग्रा/हेक्टेयर (थीरम/कार्बोक्सिन 2.5 ग्राम/किग्रा बीज से उपचारित करें)\n"
                        f"• **उर्वरक प्रबंधन**: `{npk}` (40% बुवाई पर, 60% दो किस्तों में top-dress करें)\n"
                        f"• **सिंचाई आवश्यकता**: {irr}\n"
                        f"• **अनुमानित उपज व लाभ**: उपज ~{econ_yield} क्विंटल/एकड़ | अनुमानित लाभ: **{econ_profit}/एकड़**\n"
                        f"💡 *सुझाव*: दीमक और खरपतवार नियंत्रण के लिए पहली सिंचाई पर पेंडिमेथालिन का उपयोग करें।"
                    )
                elif lang == "te":
                    return (
                        f"🌾 **{local_crop} సాగు మరియు యాజమాన్య పద్ధతులు**:\n\n"
                        f"• **నేల మరియు అనుకూల వాతావరణం**: {soil_info}\n"
                        f"• **విత్తన మోతాదు మరియు శుద్ధి**: 100 కేజీ/హెక్టారు (థైరమ్ లేదా కార్బోక్సిన్ 2.5 గ్రా/కేజీ విత్తనానికి పట్టించాలి)\n"
                        f"• **ఎరువుల నిర్వహణ**: `{npk}`\n"
                        f"• **నీటిపారుదల**: {irr}\n"
                        f"• **దిగుబడి మరియు లాభం**: దిగుబడి ~{econ_yield} క్వింటాళ్లు/ఎకరా | అంచనా లాభం: **{econ_profit}/ఎకరా**\n"
                        f"💡 *సలహా*: మొదటి నీటిపారుదల సమయంలో కలుపు నివారణ చర్యలు చేపట్టండి."
                    )
                elif lang == "ta":
                    return (
                        f"🌾 **{local_crop} சாகுபடி மற்றும் விதைப்பு வழிகாட்டி**:\n\n"
                        f"• **மண் மற்றும் பருவம்**: {soil_info}\n"
                        f"• **விதை அளவு மற்றும் நேர்த்தி**: 100 கிலோ/ஹெக்டேர் (திராம் 2.5 கிராம்/கிலோ விதைக்கு)\n"
                        f"• **உர மேலாண்மை**: `{npk}`\n"
                        f"• **பாசன தேவை**: {irr}\n"
                        f"• **எதிர்பார்க்கப்படும் மகசூல் & லாபம்**: மகசூல் ~{econ_yield} குவிண்டால்/ஏக்கர் | லாபம்: **{econ_profit}/ஏக்கர்**\n"
                        f"💡 *குறிப்பு*: விதைத்த 21 நாட்களில் முதல் பாசனம் மிகவும் முக்கியமானது."
                    )
                elif lang == "kn":
                    return (
                        f"🌾 **{local_crop} ಬೇಸಾಯ ಮತ್ತು ಬಿತ್ತನೆ ಮಾರ್ಗದರ್ಶಿ**:\n\n"
                        f"• **ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ**: {soil_info}\n"
                        f"• **ಬೀಜ ಪ್ರಮಾಣ ಮತ್ತು ಉಪಚಾರ**: 100 ಕೆಜಿ/ಹೆಕ್ಟೇರ್ (ಥೈರಾಮ್ 2.5 ಗ್ರಾಂ/ಕೆಜಿ ಬೀಜೋಪಚಾರ)\n"
                        f"• **ಗೊಬ್ಬರ ನಿರ್ವಹಣೆ**: `{npk}`\n"
                        f"• **ನೀರಾವರಿ**: {irr}\n"
                        f"• **ಅಂದಾಜು ಇಳುವರಿ ಮತ್ತು ಲಾಭ**: ಇಳುವರಿ ~{econ_yield} ಕ್ವಿಂಟಾಲ್/ಎಕರೆ | ಅಂದಾಜು ಲಾಭ: **{econ_profit}/ಎಕರೆ**\n"
                        f"💡 *ಸಲಹೆ*: ಬಿತ್ತಿದ 21 ದಿನಗಳ ನಂತರ ಮೊದಲ ನೀರಾವರಿ ನೀಡುವುದು ನಿರ್ಣಾಯಕ."
                    )
                elif lang == "ml":
                    return (
                        f"🌾 **{local_crop} കൃഷിരീതികളും നിർദ്ദേശങ്ങളും**:\n\n"
                        f"• **മണ്ണും കാലാവസ്ഥയും**: {soil_info}\n"
                        f"• **വിത്ത് നിരക്കും പരിചരണവും**: 100 kg/ഹെക്ടർ (തൈറാം 2.5 g/kg വിത്ത് പരിചരണം)\n"
                        f"• **വളപ്രയോഗം**: `{npk}`\n"
                        f"• **ജലസേചന ആവശ്യകത**: {irr}\n"
                        f"• **പ്രതീക്ഷിക്കുന്ന വിളവും ലാഭവും**: വിളവ് ~{econ_yield} ക്വിന്റൽ/ഏക്കർ | ലാഭം: **{econ_profit}/ഏക്കർ**\n"
                        f"💡 *നിർദ്ദേശം*: വിതച്ച് 21-ാം ദിവസം ആദ്യ നനവ് നൽകുക."
                    )
                else:
                    return (
                        f"🌾 **Cultivation & Cultivation Guide for {effective_crop}**:\n\n"
                        f"• **Soil & Season Match**: {soil_info} | Ideal for Rabi / Autumn sowing.\n"
                        f"• **Seed Rate & Treatment**: 100 kg/ha treated with Thiram or Carboxin @ 2.5 g/kg seed.\n"
                        f"• **Nutrient Management (NPK)**: `{npk}`\n"
                        f"• **Water Requirement**: {irr}\n"
                        f"• **Economics ({state or 'Regional Benchmark'})**: Expected Yield: ~{econ_yield} quintal/acre | Expected Profit: **{econ_profit}/acre**\n"
                        f"💡 *Action Plan*: Prepare land with 2 deep plowings + 2-3 tons FYM/acre, and irrigate at Crown Root Initiation (21 days post-sowing)."
                    )

            # Open-ended recommendation query ("which crop should i grow?")
            pred_crop = prediction.get("predicted_crop") or "Wheat"
            xai = prediction.get("xai_explanation", {})
            top_factors = ", ".join([f"{k} ({v})" for k, v in list(xai.items())[:2]]) if isinstance(xai, dict) and xai else "Soil match & climate profile"
            local_pred_crop = localize_crop(pred_crop, lang)

            if lang == "hi":
                return (
                    f"🌾 **मिट्टी और मौसम के आधार पर उपयुक्त फसल सुझाव**:\n\n"
                    f"• **मुख्य अनुशंसित फसल**: **{local_pred_crop} ({pred_crop})**\n"
                    f"• **सिफारिश के मुख्य कारक**: {top_factors}\n"
                    f"• **वर्तमान मौसम प्रोफाइल**: तापमान **{temp}°C**, वर्षा संभावना **{rain_prob}%**\n"
                    f"• **मौसमी विकल्प**:\n"
                    f"  - **खरीफ (मानसून)**: धान/चावल, कपास, मक्का, सोयाबीन\n"
                    f"  - **रबी (सर्दियां)**: गेहूं, सरसों, चना\n"
                    f"  - **कम पानी / शुष्क भूमि**: बाजरा, ज्वार, चना\n\n"
                    f"💡 *सुझाव*: जिस फसल में आपकी रुचि हो (उदा: *'गेहूं की बुवाई कैसे करें'*) पूछें!"
                )
            elif lang == "te":
                return (
                    f"🌾 **నేల మరియు వాతావరణం ఆధారంగా ఉత్తమ పంట సిఫార్సు**:\n\n"
                    f"• **ప్రధాన సిఫార్సు పంట**: **{local_pred_crop} ({pred_crop})**\n"
                    f"• **సిఫార్సు అంశాలు**: {top_factors}\n"
                    f"• **ప్రస్తుత వాతావరణం**: ఉష్ణోగ్రత **{temp}°C**, వర్ష సూచన **{rain_prob}%**\n"
                    f"• **ప్రత్యామ్నాయాలు**:\n"
                    f"  - **ఖరీఫ్**: వరి, పత్తి, మొక్కజొన్న, సోయాబీన్\n"
                    f"  - **రబీ**: గోధుమ, ఆవాలు, శనగ\n"
                    f"  - **తక్కువ నీరు**: సజ్జలు, జొన్నలు, శనగ\n\n"
                    f"💡 *చిట్కా*: మీకు ఆసక్తి ఉన్న పంట గురించి వివరంగా అడగండి!"
                )
            elif lang == "ta":
                return (
                    f"🌾 **மண் மற்றும் வானிலைக்கு ஏற்ற பயிர் பரிந்துரை**:\n\n"
                    f"• **முதன்மை பரிந்துரை பயிர்**: **{local_pred_crop} ({pred_crop})**\n"
                    f"• **காரணிகள்**: {top_factors}\n"
                    f"• **வானிலை**: வெப்பநிலை **{temp}°C**, மழை வாய்ப்பு **{rain_prob}%**\n"
                    f"• **பருவ கால தேர்வுகள்**:\n"
                    f"  - **காரீப்**: நெல், பருத்தி, சோளம், சோயாபீன்\n"
                    f"  - **ரபி**: கோதுமை, கடுகு, கொண்டைக்கடலை\n"
                    f"  - **குறைந்த நீர்**: கம்பு, சோளம், தினை\n\n"
                    f"💡 *குறிப்பு*: குறிப்பிட்ட பயிரின் சாகுபடி முறைகளை அறிய பெயர் குறிப்பிட்டு கேட்கவும்!"
                )
            elif lang == "kn":
                return (
                    f"🌾 **ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನಕ್ಕೆ ಸೂಕ್ತವಾದ ಬೆಳೆ ಶಿಫಾರಸು**:\n\n"
                    f"• **ಮುಖ್ಯ ಶಿಫಾರಸು ಬೆಳೆ**: **{local_pred_crop} ({pred_crop})**\n"
                    f"• **ಶಿಫಾರಸಿನ ಪ್ರಮುಖ ಅಂಶಗಳು**: {top_factors}\n"
                    f"• **ಹವಾಮಾನ ಸ್ಥಿತಿ**: ತಾಪಮಾನ **{temp}°C**, ಮಳೆ ಸಾಧ್ಯತೆ **{rain_prob}%**\n"
                    f"• **ಋತುಮಾನದ ಆಯ್ಕೆಗಳು**:\n"
                    f"  - **ಖಾರೀಫ್**: ಭತ್ತ, ಹತ್ತಿ, ಮೆಕ್ಕೆಜೋಳ, ಸೋಯಾಬೀನ್\n"
                    f"  - **ರಬಿ**: ಗೋಧಿ, ಸಾಸಿವೆ, ಕಡಲೆ\n"
                    f"  - **ಕಡಿಮೆ ನೀರು**: ಸಜ್ಜೆ, ಜೋಳ, ರಾಗಿ\n\n"
                    f"💡 *ಸಲಹೆ*: ನೀವು ಬೆಳೆಯಲು ಇಚ್ಛಿಸುವ ಬೆಳೆಯ ಬಗ್ಗೆ ನೇರವಾಗಿ ಕೇಳಿ!"
                )
            elif lang == "ml":
                return (
                    f"🌾 **മണ്ണും കാലാവസ്ഥയും അടിസ്ഥാനമാക്കിയുള്ള വിള ശുപാർശ**:\n\n"
                    f"• **പ്രധാന ശുപാർശ വിള**: **{local_pred_crop} ({pred_crop})**\n"
                    f"• **ഘടകങ്ങൾ**: {top_factors}\n"
                    f"• **കാലാവസ്ഥ**: താപനില **{temp}°C**, മഴ സാധ്യത **{rain_prob}%**\n"
                    f"• **സീസണൽ വിളകൾ**:\n"
                    f"  - **ഖാരിഫ്**: നെല്ല്, പരുത്തി, ചോളം, സോയാബീൻ\n"
                    f"  - **റബി**: ഗോതമ്പ്, കടുക്, കടല\n"
                    f"  - **കുറഞ്ഞ വെള്ളം**: കമ്പം, ചോളം, റാഗി\n\n"
                    f"💡 *നിർദ്ദേശം*: നിങ്ങൾക്ക് താൽപ്പര്യമുള്ള വിളയെക്കുറിച്ച് കൂടുതൽ ചോദിക്കുക!"
                )
            else:
                return (
                    f"🌾 **Smart Crop Recommendation based on Soil & Location**:\n\n"
                    f"• **Primary Recommended Crop**: **{pred_crop}**\n"
                    f"• **Recommendation Drivers**: {top_factors}\n"
                    f"• **Current Climate Profile**: Temp **{temp}°C**, Rain Prob **{rain_prob}%**\n"
                    f"• **Seasonal Alternatives**:\n"
                    f"  - **Kharif (Monsoon)**: Rice, Cotton, Maize, Soybean\n"
                    f"  - **Rabi (Winter)**: Wheat, Mustard, Chickpea\n"
                    f"  - **Dryland / Low Water**: Pearl Millet (Bajra), Sorghum, Chickpea\n\n"
                    f"💡 *Pro-Tip*: Tell me which crop you're interested in (e.g., *'I want to grow Wheat'*) for step-by-step sowing instructions!"
                )

        # 9. GENERAL / RAG FALLBACK DYNAMIC SYNTHESIS
        if rag_facts:
            facts_formatted = "\n".join([f"• {f}" for f in rag_facts[:3]])
            if lang == "hi":
                return (
                    f"🌱 **{local_crop} हेतु अग्रिसेन विशेषज्ञ सलाह**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *मौसम स्थिति*: तापमान **{temp}°C**, आर्द्रता **{humidity}%**, वर्षा संभावना **{rain_prob}%**।"
                )
            elif lang == "te":
                return (
                    f"🌱 **{local_crop} కొరకు అగ్రిసెన్ నిపుణుల సలహా**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *ప్రస్తుత వాతావరణం*: ఉష్ణోగ్రత **{temp}°C**, తేమ **{humidity}%**, వర్ష సూచన **{rain_prob}%**."
                )
            elif lang == "ta":
                return (
                    f"🌱 **{local_crop} க்கான அக்ரிசென் நிபுணர் வழிகாட்டுதல்**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *வானிலை*: வெப்பநிலை **{temp}°C**, ஈரப்பதம் **{humidity}%**, மழை வாய்ப்பு **{rain_prob}%**."
                )
            elif lang == "kn":
                return (
                    f"🌱 **{local_crop} ಗೆ ಅಗ್ರಿಸೆನ್ ತಜ್ಞರ ಒಳನೋಟಗಳು**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *ಹವಾಮಾನ ಸ್ಥಿತಿ*: ತಾಪಮಾನ **{temp}°C**, ತೇವಾಂಶ **{humidity}%**, ಮಳೆ ಸಾಧ್ಯತೆ **{rain_prob}%**."
                )
            elif lang == "ml":
                return (
                    f"🌱 **{local_crop} കാർഷിക വിവരങ്ങൾ**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *കാലാവസ്ഥ*: താപനില **{temp}°C**, ഈർപ്പം **{humidity}%**, മഴ സാധ്യത **{rain_prob}%**."
                )
            else:
                return (
                    f"🌱 **AgriSen Expert Insights for {local_crop}**:\n\n"
                    f"{facts_formatted}\n\n"
                    f"💡 *Live Weather Status*: Temp **{temp}°C**, Humidity **{humidity}%**, Rain Prob **{rain_prob}%**."
                )

        if lang == "hi":
            return (
                f"🌱 **{local_crop} के लिए अग्रिसेन कृषि परामर्श**:\n\n"
                f"• **मौसम स्थिति**: तापमान **{temp}°C**, वर्षा की संभावना **{rain_prob}%**\n"
                f"• **मुख्य सलाह**: हर 2-3 दिन में फसल का निरीक्षण करें, खेत में पर्याप्त नमी बनाए रखें और फसल विकास के अनुसार खाद डालें।"
            )
        elif lang == "te":
            return (
                f"🌱 **{local_crop} కొరకు అగ్రిసెన్ వ్యవసాయ సలహా**:\n\n"
                f"• **వాతావరణం**: ఉష్ణోగ్రత **{temp}°C**, వర్షపాత సంభావ్యత **{rain_prob}%**\n"
                f"• **ముఖ్య సలహా**: ప్రతి 2-3 రోజులకు పంటను పరిశీలించండి, సరైన నేల తేమను కాపాడండి మరియు దశల వారీగా ఎరువులు వేయండి."
            )
        elif lang == "ta":
            return (
                f"🌱 **{local_crop} க்கான அக்ரிசென் விவசாய ஆலோசனை**:\n\n"
                f"• **வானிலை**: வெப்பநிலை **{temp}°C**, மழை வாய்ப்பு **{rain_prob}%**\n"
                f"• **முக்கிய வழிகாட்டல்**: 2-3 நாட்களுக்கு ஒருமுறை பயிரை கண்காணிக்கவும், தகுந்த ஈரப்பதம் பராமரிக்கவும் மற்றும் வளர்ச்சி நிலைக்கு ஏற்ப உரமிடவும்."
            )
        elif lang == "kn":
            return (
                f"🌱 **{local_crop} ಬೆಳೆಗೆ ಅಗ್ರಿಸೆನ್ ಕೃಷಿ ಸಲಹೆ**:\n\n"
                f"• **ಹವಾಮಾನ**: ತಾಪಮಾನ **{temp}°C**, ಮಳೆ ಸಾಧ್ಯತೆ **{rain_prob}%**\n"
                f"• **ಪ್ರಮುಖ ಸಲಹೆ**: ಪ್ರತಿ 2-3 ದಿನಗಳಿಗೊಮ್ಮೆ ಬೆಳೆಯನ್ನು ಪರೀಕ್ಷಿಸಿ, ಸೂಕ್ತ ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ ಮತ್ತು ಹಂತ ಹಂತವಾಗಿ ಗೊಬ್ಬರ ನೀಡಿ."
            )
        elif lang == "ml":
            return (
                f"🌱 **{local_crop} കൃഷിക്കുള്ള അഗ്രിസെൻ മാർഗ്ഗനിർദ്ദേശം**:\n\n"
                f"• **കാലാവസ്ഥ**: താപനില **{temp}°C**, മഴ സാധ്യത **{rain_prob}%**\n"
                f"• **പ്രധാന നിർദ്ദേശം**: 2-3 ദിവസത്തിലൊരിക്കൽ വിളകൾ പരിശോധിക്കുക, ഈർപ്പം നിലനിർത്തുക, ഘട്ടം ഘട്ടമായി വളം നൽകുക."
            )
        else:
            return (
                f"🌱 **AgriSen Assistance for {local_crop}**:\n\n"
                f"• **Weather**: Temperature **{temp}°C**, Rain Probability **{rain_prob}%**\n"
                f"• **Key Advice**: Inspect crops every 2-3 days, maintain adequate soil moisture, and apply split fertilizers as per crop growth stage."
            )

    @classmethod
    async def _dispatch_intent_response(cls, intent: str, crop: str, weather: dict, prediction: dict, message: str, language: str, context_payload: dict):
        return await cls._fallback_response(message, intent, crop, weather, prediction, language, context_payload)

    @staticmethod
    async def get_response(message: str, context: dict = None, language: str = "en"):
        try:
            # Detect language directly from farmer's message or voice transcription!
            detected_lang = detect_query_language(message, fallback_language=language)
            language = detected_lang

            context_payload = ChatEngine._extract_context_payload(context, language)
            prediction = context_payload["prediction"]
            weather = context_payload["weather"]
            msg = ChatEngine._clean_text(message)
            intent, matched_keywords = ChatEngine._detect_intent(msg, language)
            crop, crop_source = ChatEngine._find_explicit_crop(message, prediction)
            
            # ONLY override crop if user did NOT explicitly specify a crop in their message!
            if crop_source == "prediction" and intent in {"crop_recommendation", "irrigation", "fertilizer", "crop_rotation", "disease"}:
                crop = prediction.get("predicted_crop", crop)

            print("CHATBOT INPUT:", message)
            print("detected intent:", intent)
            print("explicit crop:", crop)
            print("crop_source:", crop_source)
            print(f"selected language: [{language}]")

            context_payload["crop_source"] = crop_source
            answer = await ChatEngine._dispatch_intent_response(
                intent=intent,
                crop=crop,
                weather=weather,
                prediction=prediction,
                message=message,
                language=language,
                context_payload=context_payload,
            )

            crew_payload = {
                "state": (context.get("state") or prediction.get("state") or "Delhi") if isinstance(context, dict) else "Delhi",
                "district": (context.get("district") or prediction.get("district") or "North Delhi") if isinstance(context, dict) else "North Delhi",
                "soil_type": (prediction.get("soil_type") or "Alluvial") if isinstance(prediction, dict) else "Alluvial",
                "previous_crop": (prediction.get("previous_crop") or "Fallow") if isinstance(prediction, dict) else "Fallow",
                "season": (prediction.get("season") or "Kharif") if isinstance(prediction, dict) else "Kharif",
                "weather": weather if isinstance(weather, dict) else {},
                "prediction": prediction if isinstance(prediction, dict) else {},
                "message": message
            }
            try:
                crew_result = AgentCrewOrchestrator.run_crew(crew_payload)
                agent_logs = crew_result.get("logs", [])
            except Exception:
                agent_logs = []

            def build_output(text: str):
                output = {
                    "message": text,
                    "weather": weather if isinstance(weather, dict) else {},
                    "prediction": prediction if isinstance(prediction, dict) else {},
                    "response": text,
                    "agent_logs": agent_logs,
                    "language": language,
                }
                print(f"CHATBOT OUTPUT generated successfully in language [{language}].")
                return output

            return build_output(answer)

        except Exception as e:
            detected_lang = detect_query_language(message, fallback_language=language)
            fallback_text = ChatEngine._rule_based_response("general_farming", "this crop", weather if isinstance(weather, dict) else {}, prediction if isinstance(prediction, dict) else {}, message, detected_lang, context)
            return {
                "message": fallback_text,
                "response": fallback_text,
                "weather": context.get("weather", {}) if isinstance(context, dict) else {},
                "prediction": context.get("prediction", {}) if isinstance(context, dict) else {},
                "agent_logs": [],
                "language": detected_lang,
            }
