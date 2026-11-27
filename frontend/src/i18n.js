import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import hi from "./locales/hi.json";
import te from "./locales/te.json";
import ta from "./locales/ta.json";
import kn from "./locales/kn.json";
import ml from "./locales/ml.json";

const resources = {
  en: { translation: { ...en, predict: "Predict Crop", market: "Market Price", profit: "Estimated Profit", noData: "No market data available for this crop" } },
  hi: { translation: { ...hi, predict: "फसल की भविष्यवाणी करें", market: "बाजार मूल्य", profit: "अनुमानित लाभ", noData: "इस फसल के लिए बाजार डेटा उपलब्ध नहीं है" } },
  te: { translation: { ...te, predict: "పంట అంచనా", market: "మార్కెట్ ధర", profit: "అంచనా లాభం", noData: "ఈ పంటకు మార్కెట్ డేటా అందుబాటులో లేదు" } },
  ta: { translation: { ...ta, predict: "பயிர் கணிப்பு", market: "சந்தை விலை", profit: "மதிப்பிடப்பட்ட லாபம்", noData: "இந்த பயிருக்கு சந்தை தரவு இல்லை" } },
  kn: { translation: { ...kn, predict: "ಬೆಳೆ ಊಹೆ", market: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆ", profit: "ಅಂದಾಜು ಲಾಭ", noData: "ಈ ಬೆಳೆಗೆ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಇಲ್ಲ" } },
  ml: { translation: { ...ml, predict: "വിള പ്രവചനം", market: "മാർക്കറ്റ് വില", profit: "അനുമാന ലാഭം", noData: "ഈ വിളയ്ക്ക് മാർക്കറ്റ് ഡാറ്റ ലഭ്യമല്ല" } },
};

const savedLang = localStorage.getItem("lang") || "en";

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

i18n.changeLanguage(savedLang);

export default i18n;
