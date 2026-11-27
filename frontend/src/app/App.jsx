import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Droplets,
  RefreshCcw,
  MessageCircle,
  Leaf,
  Globe,
  IndianRupee,
  CalendarDays,
  TrendingUp,
  Beaker,
  ArrowRight,
  CloudSun,
  Sprout,
  FlaskConical,
  Sun,
  CloudRain,
  BarChart3,
  Wind,
  MapPin,
  Cloud,
  ArrowRightLeft,
  Menu,
  X,
  Cpu,
  Camera,
  User,
  Phone,
  Lock,
  Calendar,
  Download,
  LogIn
} from
  "lucide-react";
import { MapComponent } from "./components/MapComponent";
import { Chatbot } from "./components/Chatbot";
import { CropRecommendationCard } from "./components/CropRecommendationCard";
import { LeafDiseaseScanner } from "./components/LeafDiseaseScanner";
import { AuthModal } from "./components/AuthModal";
import { LoginPage } from "./components/LoginPage";
import { ScheduleModal } from "./components/ScheduleModal";
import { downloadCropSchedulePDF } from "../services/pdfExporter";
import { useAuth } from "./context/AuthContext";
import { useTranslation } from "../i18n/useTranslation";
import { cleanCropName } from "../i18n/LanguageContext";
import { stateDistrictData } from "../data/india-states-districts";
import { reverseGeocode } from "./utils/geocoding";
import { getCropMeta } from "./utils/cropMeta";
import { predictCrop, getChatResponse, getForecast, getWeather, getMarketPrices } from "../services/apiService";

const rotationMap = {
  Rice: ["Rice", "Wheat", "Moong Bean"],
  Chickpea: ["Chickpea", "Wheat", "Maize"],
  Wheat: ["Wheat", "Maize", "Pulses"],
};

const cropDataset = {
  Rice: { yield: 20 },
  Wheat: { yield: 18 },
  Maize: { yield: 22 },
  Cotton: { yield: 12 },
  Sugarcane: { yield: 35 },
  Ragi: { yield: 16 },
  Pulses: { yield: 14 },
};

const regionalTrendsMap = {
  Telangana: ["Rice", "Cotton", "Maize"],
  Karnataka: ["Ragi", "Pulses", "Maize"],
  "Tamil Nadu": ["Rice", "Sugarcane"],
};

const getRotationCropMeta = (cropName = "") => {
  const name = String(cropName).toLowerCase();

  if (name.includes("rice") || name.includes("paddy")) {
    return { emoji: "🌾", gradient: "bg-gradient-to-br from-emerald-400 to-green-600" };
  }
  if (name.includes("wheat")) {
    return { emoji: "🌾", gradient: "bg-gradient-to-br from-amber-300 to-yellow-500" };
  }
  if (name.includes("maize") || name.includes("corn")) {
    return { emoji: "🌽", gradient: "bg-gradient-to-br from-lime-300 to-green-500" };
  }
  if (name.includes("pulses") || name.includes("moong") || name.includes("dal")) {
    return { emoji: "🫘", gradient: "bg-gradient-to-br from-green-300 to-emerald-600" };
  }
  if (name.includes("chickpea") || name.includes("gram")) {
    return { emoji: "🫘", gradient: "bg-gradient-to-br from-green-700 to-emerald-900" };
  }
  if (name.includes("vegetable")) {
    return { emoji: "🥬", gradient: "bg-gradient-to-br from-teal-400 to-green-600" };
  }
  if (name.includes("tomato")) {
    return { emoji: "🍅", gradient: "bg-gradient-to-br from-rose-400 to-red-600" };
  }
  if (name.includes("potato")) {
    return { emoji: "🥔", gradient: "bg-gradient-to-br from-yellow-400 to-amber-700" };
  }
  if (name.includes("banana")) {
    return { emoji: "🍌", gradient: "bg-gradient-to-br from-yellow-300 to-yellow-500" };
  }
  if (name.includes("mango")) {
    return { emoji: "🥭", gradient: "bg-gradient-to-br from-orange-400 to-amber-600" };
  }
  if (name.includes("cotton")) {
    return { emoji: "☁️", gradient: "bg-gradient-to-br from-slate-300 to-slate-500" };
  }
  if (name.includes("sugarcane")) {
    return { emoji: "🎋", gradient: "bg-gradient-to-br from-green-400 to-emerald-700" };
  }
  if (name.includes("groundnut") || name.includes("peanut")) {
    return { emoji: "🥜", gradient: "bg-gradient-to-br from-orange-400 to-amber-600" };
  }
  if (name.includes("mustard")) {
    return { emoji: "🌱", gradient: "bg-gradient-to-br from-yellow-300 to-yellow-600" };
  }

  return { emoji: "🌿", gradient: "bg-gradient-to-br from-slate-300 to-slate-500" };
};

const getCardStyle = (cropName = "") => {
  const name = String(cropName).toLowerCase();

  if (name.includes("rice")) {
    return "bg-emerald-50 border-emerald-100";
  }
  if (name.includes("wheat")) {
    return "bg-amber-50 border-amber-100";
  }
  if (name.includes("moong") || name.includes("pulses") || name.includes("dal")) {
    return "bg-green-50 border-green-100";
  }

  return "bg-slate-50 border-slate-200";
};

const normalizeConfidence = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const percentage = numeric <= 1 ? numeric * 100 : numeric;
  return Math.max(0, Math.min(100, percentage));
};

function parseNPK(npkString) {
  if (!npkString) return { nitrogen: 0, phosphorus: 0, potassium: 0 };

  const match = npkString.match(/(\d+):(\d+):(\d+)/);
  if (!match) return { nitrogen: 0, phosphorus: 0, potassium: 0 };

  return {
    nitrogen: Number(match[1]),
    phosphorus: Number(match[2]),
    potassium: Number(match[3])
  };
};

function getCropEmoji(crop) {
  const map = {
    Rice: "🌾",
    Wheat: "🌾",
    Maize: "🌽",
    Chickpea: "🫘",
    "Moong Bean": "🌱",
    Pulses: "🌱",
    Vegetables: "🥬"
  };
  return map[crop] || "🌿";
}

const formatConfidence = (value) => {
  const normalized = normalizeConfidence(value);

  if (!normalized || normalized === 0) {
    return {
      label: "Low",
      width: 0,
      isLow: true,
    };
  }

  return {
    label: `${Math.round(normalized)}%`,
    width: normalized,
    isLow: false,
  };
};

const getWeatherIcon = (condition) => {
  switch (condition) {
    case "Rain": return "🌧️";
    case "Clouds": return "☁️";
    case "Clear": return "☀️";
    default: return "🌤️";
  }
};

const getIrrigationMethod = (soil, rainfall, moisture) => {
  if (rainfall > 70) return "rainfed";
  if (soil === "Sandy") return "drip";
  if (soil === "Loamy") return "sprinkler";
  return "drip";
};

const generateIrrigationText = (method, weatherData, xaiData, translateStructured) => {
  const rainProbability = Number(weatherData?.rain_probability ?? weatherData?.rainfall_probability ?? 0);

  if (method === "rainfed" || rainProbability > 70) {
    return translateStructured("irrigation", "rain_expected", "description");
  }

  if (Number(xaiData?.moisture ?? weatherData?.humidity ?? 0) > 70) {
    return translateStructured("irrigation", "soil_moist", "description");
  }

  return translateStructured("irrigation", method, "description");
};

const processForecast = (data) => {
  if (!data || !data.list) return { weekly: [], hourly: {} };

  const daily = {};
  const hourly = {};
  const targetHours = [6, 9, 12, 15, 18, 21];

  data.list.forEach(item => {
    const [date, time] = item.dt_txt.split(" ");
    const hour = parseInt(time.split(":")[0]);

    if (!daily[date]) daily[date] = [];
    daily[date].push({ temp: item.main.temp, condition: item.weather[0].main });

    if (targetHours.includes(hour)) {
      if (!hourly[date]) hourly[date] = [];

      const formattedTime = hour < 12 ? `${hour}AM` : (hour === 12 ? `12PM` : `${hour - 12}PM`);

      hourly[date].push({
        time: formattedTime,
        _hour: hour,
        temp: Math.round(item.main.temp),
        humidity: item.main.humidity,
        condition: item.weather[0].main
      });
    }
  });

  Object.keys(hourly).forEach(date => {
    const dayData = hourly[date];

    targetHours.forEach(hour => {
      const exists = dayData.find(d => d._hour === hour);

      if (!exists) {
        const closest = data.list.find(item => {
          const [d] = item.dt_txt.split(" ");
          return d === date;
        });

        if (closest) {
          const formattedTime = hour < 12 ? `${hour}AM` : (hour === 12 ? `12PM` : `${hour - 12}PM`);
          dayData.push({
            time: formattedTime,
            _hour: hour,
            temp: Math.round(closest.main.temp),
            humidity: closest.main.humidity,
            condition: closest.weather[0].main
          });
        }
      }
    });

    dayData.sort((a, b) => a._hour - b._hour);
  });

  const weekly = Object.keys(daily).map(date => {
    const temps = daily[date];
    const avg = temps.reduce((a, b) => a + b.temp, 0) / temps.length;

    return {
      date,
      temp: Math.round(avg),
      condition: daily[date][Math.floor(daily[date].length / 2)].condition
    };
  });

  return { weekly, hourly };
};

const getIrrigationAdvice = (weather, hourlyForecast, t = (value) => value) => {
  if (!weather) return t("no_data");

  const { humidity, temperature } = weather;

  const rainSoon = hourlyForecast.some(
    h => h.condition === "Rain"
  );

  if (rainSoon) {
    return t("irrigation_rain_expected");
  }

  if (humidity > 85) {
    return t("irrigation_soil_moist");
  }

  if (temperature > 35 && humidity < 40) {
    return t("irrigation_extreme_heat");
  }

  if (temperature > 30) {
    return t("irrigation_warm_conditions");
  }

  return t("irrigation_stable_conditions");
};

const validateCropWithWeather = (crop, weather) => {
  return typeof cleanCropName === "function" ? cleanCropName(crop) : crop;
};

const filterSeasonalByWeather = (seasonalCrops, weather) => {
  if (!weather) return seasonalCrops;

  const { humidity } = weather;

  return seasonalCrops.map(crop => {
    return typeof cleanCropName === "function" ? cleanCropName(crop) : crop;
  });
};

const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

const toSafeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const inputStyle =
  "w-full p-4 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all";

export default function App() {
  const { user, preferences, isAuthModalOpen, openAuthModal, closeAuthModal, login, updatePreferences } = useAuth();
  const { t, language, changeLanguage, resetLanguage, translateCrop, translateState, translateDistrict, translateSoil, translateSeason, translateCompound, translateValue, translateCropDescription, translateStructured, supportedLanguages } = useTranslation();
  const currentLang = language || "en";
  const [marketData, setMarketData] = useState(null);
  const [marketMarkets, setMarketMarkets] = useState([]);
  const [marketMatchType, setMarketMatchType] = useState("exact");
  const [marketEconomics, setMarketEconomics] = useState(null);
  const [marketRegionalTrends, setMarketRegionalTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showLocationPopup, setShowLocationPopup] = useState(() => !preferences?.state);
  const [locationChoice, setLocationChoice] = useState(null);
  const [languageReturnStep, setLanguageReturnStep] = useState("input");
  const isPopStateRef = useRef(false);
  const isMountedRef = useRef(false);

  const getInitialTab = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get("tab");
      const validTabs = [
        "weather", "irrigation", "rotation", "intercrop", "fertilizer",
        "market", "profit", "disease", "agents", "regional", "calendar"
      ];
      if (urlTab && validTabs.includes(urlTab)) {
        return urlTab;
      }
    }
    return "weather";
  };

  const getInitialStep = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlStep = params.get("step");
      const validSteps = ["language", "input", "login", "dashboard"];
      if (urlStep && validSteps.includes(urlStep)) {
        return urlStep;
      }
    }
    return preferences?.state && preferences?.district ? "dashboard" : (user ? "input" : "language");
  };

  const getInitialChatOpen = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("chat") === "true";
    }
    return false;
  };

  const [step, setStep] = useState(getInitialStep);
  const [chatOpen, setChatOpen] = useState(getInitialChatOpen);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [activeTab, setActiveTab] = useState(getInitialTab);

  // Listen for Browser Back / Forward button navigation (popstate event)
  useEffect(() => {
    const handlePopState = (event) => {
      isPopStateRef.current = true;
      const state = event.state;

      if (state && state.isAppHistory) {
        if (state.step) setStep(state.step);
        if (state.activeTab) setActiveTab(state.activeTab);
        if (typeof state.chatOpen === "boolean") setChatOpen(state.chatOpen);
      } else {
        const params = new URLSearchParams(window.location.search);
        const urlTab = params.get("tab");
        const urlStep = params.get("step");
        const urlChat = params.get("chat") === "true";

        if (urlTab) setActiveTab(urlTab);
        else setActiveTab("weather");

        if (urlStep) setStep(urlStep);

        setChatOpen(urlChat);
      }

      setTimeout(() => {
        isPopStateRef.current = false;
      }, 50);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Synchronize activeTab, step, and chatOpen state changes with Browser History API
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    params.set("tab", activeTab);
    params.set("step", step);
    if (chatOpen) params.set("chat", "true");
    else params.delete("chat");

    const newUrl = `${window.location.pathname}?${params.toString()}`;

    if (!isMountedRef.current) {
      isMountedRef.current = true;
      window.history.replaceState(
        { step, activeTab, chatOpen, isAppHistory: true },
        "",
        newUrl
      );
      return;
    }

    if (isPopStateRef.current) {
      return;
    }

    const currentState = window.history.state;
    if (
      currentState &&
      currentState.isAppHistory &&
      currentState.step === step &&
      currentState.activeTab === activeTab &&
      currentState.chatOpen === chatOpen
    ) {
      return;
    }

    window.history.pushState(
      { step, activeTab, chatOpen, isAppHistory: true },
      "",
      newUrl
    );
  }, [step, activeTab, chatOpen]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [weeklyForecast, setWeeklyForecast] = useState([]);
  const [hourlyForecast, setHourlyForecast] = useState([]);
  const [hourlyDataMap, setHourlyDataMap] = useState({});
  const [forecastData, setForecastData] = useState(null);
  const [weather, setWeather] = useState(null);
  const [predictedCrop, setPredictedCrop] = useState("Rice");
  const [chatMessages, setChatMessages] = useState([{ role: "assistant", text: t("chat_greeting") }]);
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [locationSearch, setLocationSearch] = useState(preferences?.state || "");
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [districtSearch, setDistrictSearch] = useState(preferences?.district || "");
  const [showDistrictSuggestions, setShowDistrictSuggestions] = useState(false);
  const [mapCoordinates, setMapCoordinates] = useState([20.5937, 78.9629]); // Default: India center
  const [exactLocation, setExactLocation] = useState(null);

  // Sequential Login Form State (Name, Mobile, Password)
  const [loginName, setLoginName] = useState(() => user?.name || "");
  const [loginMobile, setLoginMobile] = useState(() => user?.phone || user?.mobile || "");
  const [loginPassword, setLoginPassword] = useState("");
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.name) setLoginName(user.name);
      if (user.phone || user.mobile) setLoginMobile(user.phone || user.mobile);
    }
  }, [user]);

  // Form state auto-populated from saved farmer profile preferences
  const [soilType, setSoilType] = useState(preferences?.soil_type || "Alluvial");
  const [previousCrop, setPreviousCrop] = useState(preferences?.previous_crop || "");
  const [season, setSeason] = useState(preferences?.season || "kharif");
  const [landSize, setLandSize] = useState(preferences?.land_size || "5");
  const [state, setState] = useState(preferences?.state || "");
  const [district, setDistrict] = useState(preferences?.district || "");

  // Auto-restore saved preferences on component mount
  useEffect(() => {
    if (preferences) {
      if (preferences.state) {
        setState(preferences.state);
        setLocationSearch(preferences.state);
        setLocationChoice("manual");
        setShowLocationPopup(false);
        const stateData = stateDistrictData[preferences.state];
        if (stateData) setMapCoordinates(stateData.coordinates);
      }
      if (preferences.district) {
        setDistrict(preferences.district);
        setDistrictSearch(preferences.district);
      }
      if (preferences.soil_type) setSoilType(preferences.soil_type);
      if (preferences.land_size) setLandSize(preferences.land_size);
      if (preferences.season) setSeason(preferences.season);
      if (preferences.previous_crop) setPreviousCrop(preferences.previous_crop);
      if (preferences.language && preferences.language !== language) {
        changeLanguage(preferences.language);
      }
      if ((user || (preferences.state && preferences.district)) && step === "language") {
        setStep(preferences.state && preferences.district ? "dashboard" : "input");
      }
    }
  }, [preferences, user]);
  const [intercropping, setIntercropping] = useState([]);
  const [irrigation, setIrrigation] = useState(null);
  const [fertilizer, setFertilizer] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [irrigationAdvice, setIrrigationAdvice] = useState(null);
  const [seasonalCrops, setSeasonalCrops] = useState(["Rice", "Wheat", "Maize", "Cotton", "Sugarcane"]);
  const predictedCropDisplay = useMemo(
    () => translateCompound(validateCropWithWeather(predictedCrop, weather)),
    [predictedCrop, weather, translateCompound]
  );
  const rotationData = prediction?.crop_rotation || [];
  const safeRotation = Array.isArray(rotationData)
    ? rotationData
    : String(rotationData)
        .split("→")
        .map((item) => item.trim())
        .filter(Boolean);
  const fertilizerRaw = prediction?.fertilizer;
  const npk = parseNPK(prediction?.fertilizer?.amount);
  const xaiData = prediction?.xai_explanation || {};
  const predictionData = useMemo(() => {
    const topCrop = prediction?.top_prediction?.crop || prediction?.predicted_crop || predictedCrop || "Rice";
    const topConfidence = normalizeConfidence(
      prediction?.top_prediction?.confidence ?? prediction?.confidence_score ?? 0
    );

    const alternativesRaw = Array.isArray(prediction?.alternatives)
      ? prediction.alternatives
      : (Array.isArray(prediction?.alternative_crops)
        ? prediction.alternative_crops.map((crop) => ({ crop, confidence: 0 }))
        : []);

    const normalizedAlternatives = alternativesRaw
      .map((item) => {
        if (typeof item === "string") {
          return { crop: item, confidence: 0 };
        }

        return {
          crop: item?.crop || item?.name || "",
          confidence: normalizeConfidence(item?.confidence ?? item?.value ?? 0),
        };
      })
      .filter((item) => item.crop);

    const explicitTop = normalizedAlternatives.find(
      (item) => item.crop.toLowerCase() === topCrop.toLowerCase()
    );

    const top_prediction = {
      crop: topCrop,
      confidence: explicitTop ? (explicitTop.confidence || topConfidence) : topConfidence,
    };

    const deduped = [
      top_prediction,
      ...normalizedAlternatives.filter((item) => item.crop.toLowerCase() !== top_prediction.crop.toLowerCase()),
    ];

    const alternatives = deduped
      .sort((a, b) => b.confidence - a.confidence)
      .filter((item, index, arr) => arr.findIndex((x) => x.crop.toLowerCase() === item.crop.toLowerCase()) === index);

    const topIndex = alternatives.findIndex((item) => item.crop.toLowerCase() === top_prediction.crop.toLowerCase());
    if (topIndex > 0) {
      const [topItem] = alternatives.splice(topIndex, 1);
      alternatives.unshift(topItem);
    }

    return {
      top_prediction: alternatives[0] || top_prediction,
      alternatives,
      predictions: alternatives.map((item) => ({
        crop: item.crop,
        confidence: normalizeConfidence(item.confidence),
      })),
    };
  }, [prediction, predictedCrop]);

  const cropMap = {
    Chickpea: "Gram",
    Rice: "Rice",
    Groundnut: "Groundnut",
  };
  const selectedCommodity = cropMap[predictedCrop] || predictedCrop;

  const openLanguageSelector = (returnStep = "input") => {
    setLanguageReturnStep(returnStep);
    setShowHeaderMenu(false);
    setStep("language");
  };

  const resetPredictionSession = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("agrisen_language");
      window.localStorage.removeItem("agrisen_location");
      window.localStorage.removeItem("smartagriculture_language");
      window.localStorage.removeItem("smartagriculture_location");
    }

    resetLanguage();
    setShowHeaderMenu(false);
    setLanguageReturnStep("input");
    setStep("language");
    setShowLocationPopup(true);
    setLocationChoice(null);
    setChatOpen(false);
    setActiveTab("weather");
    setSelectedDay(null);
    setWeeklyForecast([]);
    setHourlyForecast([]);
    setHourlyDataMap({});
    setForecastData(null);
    setWeather(null);
    setPredictedCrop("Rice");
    setChatMessages([{ role: "assistant", text: t("chat_greeting") }]);
    setChatInput("");
    setIsTyping(false);
    setLocationSearch("");
    setShowLocationSuggestions(false);
    setDistrictSearch("");
    setShowDistrictSuggestions(false);
    setMapCoordinates([20.5937, 78.9629]);
    setExactLocation(null);
    setSoilType("");
    setPreviousCrop("");
    setSeason("");
    setLandSize("");
    setState("");
    setDistrict("");
    setIntercropping([]);
    setIrrigation(null);
    setFertilizer(null);
    setPrediction(null);
    setIrrigationAdvice(null);
    setSeasonalCrops(["Rice", "Wheat", "Maize", "Cotton", "Sugarcane"]);
    setMarketData(null);
    setMarketMarkets([]);
    setMarketMatchType("exact");
    setMarketEconomics(null);
    setMarketRegionalTrends([]);
    setError("");
    setLoading(false);
  };

  useEffect(() => {
    const fetchMarketData = async () => {
      if (step !== "dashboard" || !state || !district || !selectedCommodity) {
        return;
      }

      try {
        setLoading(true);
        setError("");

        console.log("STATE:", state);
        console.log("DISTRICT:", district);
        console.log("CROP:", selectedCommodity);

        const result = await getMarketPrices({
          state,
          district,
          commodity: selectedCommodity,
          land_size: landSize,
        });

        console.log("MARKET REQUEST PAYLOAD:", {
          state,
          district,
          commodity: selectedCommodity,
          land_size: landSize,
        });
        console.log("MARKET RESPONSE PAYLOAD:", result);

        const markets = result?.markets || [];
        if (!markets.length) {
          setError(t("noData"));
          return;
        }

        const bestMarket = markets[0];
        setMarketData(bestMarket);
        setMarketMarkets(markets);
        setMarketMatchType(result.match_type || "top_markets");
        setMarketEconomics({
          yield_per_acre: Number(result?.yield_per_acre ?? 0),
          price_per_quintal: Number(result?.price_per_quintal ?? bestMarket?.price ?? 0),
          source: result?.source || bestMarket?.source || "",
        });
        setMarketRegionalTrends(Array.isArray(result?.regional_trends) ? result.regional_trends : []);

        setError("");
      } catch (err) {
        console.error("Market data error:", err);
        setError(t("noData"));
      } finally {
        setLoading(false);
      }
    };

    fetchMarketData();
  }, [step, state, district, selectedCommodity]);

  const markets = marketMarkets || [];
  const bestMarket = markets[0] || marketData;
  const marketPrice = Number(bestMarket?.price);
  const hasPrice = marketPrice && marketPrice > 0;
  const displayPrice = hasPrice ? `₹${marketPrice}` : t("noData");
  const cropForYield = predictionData?.top_prediction?.crop || predictedCrop || "Rice";
  const yieldPerAcre = Number.isFinite(Number(marketEconomics?.yield_per_acre)) && Number(marketEconomics?.yield_per_acre) > 0
    ? Number(marketEconomics?.yield_per_acre)
    : Math.max(1, cropDataset[cropForYield]?.yield ?? 0);
  const landSizeValue = Math.max(1, toSafeNumber(landSize, 1));
  const inputCost = 25000;
  const [profit, setProfit] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [margin, setMargin] = useState(null);
  const isProfitPositive = profit !== null ? profit >= 0 : false;
  const bestPrice = markets.length ? Number(markets[0]?.price || 0) : 0;
  const worstPrice = markets.length ? Number(markets[markets.length - 1]?.price || 0) : 0;
  const difference = markets.length ? bestPrice - worstPrice : 0;
  const economicsSource = marketEconomics?.source || bestMarket?.source || "";

  useEffect(() => {
    const marketPriceValue = toSafeNumber(bestMarket?.price, 0);

    if (!bestMarket || marketPriceValue <= 0) {
      setProfit(null);
      setRevenue(null);
      setMargin(null);
      return;
    }

    const calculatedRevenue = yieldPerAcre * landSizeValue * marketPriceValue;
    const transportCost = calculatedRevenue * 0.05;
    const laborReserve = calculatedRevenue * 0.08;
    const riskBuffer = calculatedRevenue * 0.1;
    const acreageInputCost = inputCost * landSizeValue;
    const calculatedProfit = Math.max(
      0,
      calculatedRevenue - acreageInputCost - transportCost - laborReserve - riskBuffer
    );
    const rawMargin = calculatedRevenue > 0 ? (calculatedProfit / calculatedRevenue) * 100 : 0;
    const calculatedMargin = calculatedRevenue > 0 ? clampNumber(rawMargin, 5, 65) : 0;

    setRevenue(Number.isFinite(calculatedRevenue) ? calculatedRevenue : 0);
    setProfit(Number.isFinite(calculatedProfit) ? calculatedProfit : 0);
    setMargin(Number.isFinite(calculatedMargin) ? calculatedMargin : 0);
  }, [bestMarket, yieldPerAcre, landSizeValue, inputCost]);

  useEffect(() => {
    console.log("MARKET DATA:", marketData);
  }, [marketData]);

  const rainfallValue = Number(weather?.rain_probability ?? weather?.rainfall_probability ?? 0);
  const moistureValue = Number(weather?.humidity ?? xaiData?.moisture ?? 0);
  const normalizedSoilType = String(soilType || "").toLowerCase();
  const irrigationSoil = normalizedSoilType.includes("sandy")
    ? "Sandy"
    : normalizedSoilType.includes("loamy")
      ? "Loamy"
      : soilType;
  const irrigationMethod = getIrrigationMethod(irrigationSoil, rainfallValue, moistureValue);
  const irrigationText = generateIrrigationText(irrigationMethod, weather, xaiData, translateStructured);

  console.log("FERTILIZER RAW:", fertilizerRaw);
  console.log("NPK STRING:", prediction?.fertilizer?.amount || "");
  console.log("PARSED NPK:", npk);
  console.log("Rotation:", prediction?.crop_rotation);

  const priceTrends = hasPrice
    ? [
        { label: t("last_week"), value: marketPrice * 0.97, change: "+3.2%", up: true },
        { label: t("last_month"), value: marketPrice * 0.91, change: "+9.8%", up: true },
        { label: t("last_year"), value: marketPrice * 1.03, change: "-6.3%", up: false },
      ]
    : [];

    const regionalTrendsSource = Array.isArray(marketRegionalTrends) && marketRegionalTrends.length > 0
      ? marketRegionalTrends
      : (regionalTrendsMap[state] || []).map((crop, index) => ({
          crop,
          percentage: Math.max(25, 55 - index * 15),
        }));

    const regionalTrends = regionalTrendsSource
      .map((item) => ({
        name: item.name || item.crop || item.label || item.title || "",
        value: Number(item.percentage ?? item.value ?? item.percent ?? 0),
        source: item.source || "local_dataset",
      }))
      .filter((item) => item.name && Number.isFinite(item.value));

    console.log("REGIONAL TRENDS STATE:", regionalTrends);

  const generateXAI = (predictionData, weatherData, forecastRawData) => {
    const shap = predictionData?.xai_explanation || {};
    const shapSignal = Object.keys(shap).length > 0;

    const normalizedSoil = (soilType || "").toLowerCase();
    const predicted = predictionData?.predicted_crop || predictedCrop;
    const soilProfiles = {
      loamy: translateStructured("xai", "soil_profile_loamy", "description"),
      clay: translateStructured("xai", "soil_profile_clay", "description"),
      sandy: translateStructured("xai", "soil_profile_sandy", "description"),
      silt: translateStructured("xai", "soil_profile_loamy", "description"),
      black: translateStructured("xai", "soil_profile_black", "description"),
      alluvial: translateStructured("xai", "soil_profile_alluvial", "description"),
      red: translateStructured("xai", "soil_profile_red", "description"),
      laterite: translateStructured("xai", "soil_profile_red", "description"),
    };

    const soil = soilProfiles[normalizedSoil] ||
      `${translateCompound(predicted)} ${t("xai.soilDescription")}`;

    const rainProbability = Number(weatherData?.rainfall_probability ?? 0);
    const rainfall = rainProbability < 20
      ? translateStructured("irrigation", "rain_expected", "description")
      : t("xai.rainfallDescription");

    const seasonNow = (season || "").toLowerCase();
    const hasForecast = Array.isArray(forecastRawData?.list) && forecastRawData.list.length > 0;
    const rainySlots = hasForecast
      ? forecastRawData.list.filter((item) => item?.weather?.[0]?.main === "Rain").length
      : 0;

    const seasonAlignmentMap = {
      kharif: translateStructured("xai", "season_kharif", "description"),
      rabi: translateStructured("xai", "season_rabi", "description"),
      zaid: translateStructured("xai", "season_zaid", "description"),
    };

    const seasonBase = seasonAlignmentMap[seasonNow] ||
      t("xai.seasonalDescription");

    const seasonText = hasForecast
      ? (rainySlots > 0
          ? `${seasonBase} ${t("xai.rainfallDescription")}`
          : `${seasonBase} ${t("xai.marketDescription")}`)
      : `${seasonBase} ${t("xai.marketDescription")}`;

    const market = t("xai.marketDescription");

    return {
      soil: shapSignal ? soil : `${soil} ${t("xai.marketDescription")}`,
      season: seasonText,
      rainfall,
      market,
    };
  };

  const xaiText = useMemo(
    () => generateXAI(prediction, weather, forecastData),
    [prediction, weather, forecastData, season, soilType, predictedCrop, language]
  );

  // Indian states for auto-suggestions
  const indianStates = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal"];


  const filteredStates = indianStates.filter((stateName) =>
    stateName.toLowerCase().includes(locationSearch.toLowerCase())
  );

  // Get districts for selected state
  const availableDistricts = state && stateDistrictData[state] ?
    stateDistrictData[state].districts :
    [];

  const filteredDistricts = availableDistricts.filter((districtName) =>
    districtName.toLowerCase().includes(districtSearch.toLowerCase())
  );

  // Handle geolocation for auto-fill
  useEffect(() => {
    if (locationChoice === "auto" && step === "input") {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setExactLocation({ lat: latitude, lng: longitude });
            setMapCoordinates([latitude, longitude]);

            // Use reverse geocoding API to get state/district
            // TODO: This will use actual API when configured in geocoding.ts
            const result = await reverseGeocode(latitude, longitude);

            if (result.success && result.state) {
              setState(result.state);

              // If district is also detected via API (when implemented)
              if (result.district) {
                setDistrict(result.district);
                setDistrictSearch(result.district);
              }

              // Update map to show state area
              const stateData = stateDistrictData[result.state];
              if (stateData) {
                setMapCoordinates(stateData.coordinates);
              }
            } else {
              // Fallback if API doesn't work
              alert(t("unable_detect_exact_location"));
            }
          },
          (error) => {
            console.error("Geolocation error:", error.message || error);
            // Fallback: Allow manual location entry
            setLocationChoice("manual");
            // Show user-friendly error message
            alert(
              error.code === 1 ?
                t("location_access_denied") :
                error.code === 2 ?
                  t("unable_to_determine_location") :
                  error.code === 3 ?
                    t("location_request_timed_out") :
                    t("unable_to_access_location")
            );
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        );
      } else {
        // Geolocation not supported
        console.warn(t("geolocation_not_supported"));
        setLocationChoice("manual");
        alert(t("geolocation_not_supported"));
      }
    }
  }, [locationChoice, step]);
  // Update map coordinates when state changes
  useEffect(() => {
    if (state && stateDistrictData[state]) {
      setMapCoordinates(stateDistrictData[state].coordinates);
    }
  }, [state]);

  useEffect(() => {
    if (step === "dashboard" && weather) {
      const fetchPrediction = async () => {
        try {
          const requestData = {
            state: state,
            district: district,
            soil_type: soilType,
            season: season,
            previous_crop: previousCrop || "Unknown",  // ✅ CRITICAL FIX
            temperature: weather.temperature,
            humidity: weather.humidity,
            rainfall: weather.rainfall_probability || 0,
            language: currentLang
          };

console.log("🚀 FINAL REQUEST:", requestData);

const response = await predictCrop(requestData);
          console.log("API RAW:", response);
          const predictionPayload = response?.data ?? response;
          setPrediction(predictionPayload);
          setPredictedCrop(predictionPayload?.predicted_crop || "Rice");
          setIntercropping(predictionPayload?.intercropping || []);
          setIrrigation(predictionPayload?.irrigation || null);
          setFertilizer(predictionPayload?.fertilizer || null);
          console.log("FULL PREDICTION:", predictionPayload);
          console.log("ROTATION:", predictionPayload?.crop_rotation);
          console.log("🌾 Prediction:", predictionPayload);
          console.log("🌿 Intercropping:", predictionPayload?.intercropping);
          console.log("🔁 Rotation:", predictionPayload?.crop_rotation);
          console.log("💧 Irrigation:", predictionPayload?.irrigation);
          console.log("🧪 Fertilizer:", predictionPayload?.fertilizer);
        } catch (err) {
          console.error(err);
        }
      };

      fetchPrediction();
    }
  }, [step, weather, state, district, soilType, season, previousCrop]);

  useEffect(() => {
    if (prediction?.xai_explanation) {
      console.log("FINAL XAI USED:", prediction.xai_explanation);
    }
  }, [prediction]);

  useEffect(() => {
    console.log("PREDICTION FULL:", prediction);
  }, [prediction]);

  useEffect(() => {
    if (step === "dashboard" && mapCoordinates && mapCoordinates.length === 2) {
      const fetchData = async () => {
        const lat = mapCoordinates[0];
        const lon = mapCoordinates[1];

        const weatherData = await getWeather(lat, lon);
        console.log("🌦 WEATHER RESPONSE:", weatherData);
        setWeather(weatherData);

        const forecastData = await getForecast(lat, lon);
        console.log("📊 FORECAST RESPONSE:", forecastData);
        setForecastData(forecastData);
        const processed = processForecast(forecastData);

        setWeeklyForecast(processed.weekly);
        setHourlyDataMap(processed.hourly);

        const firstDay = processed.weekly[0]?.date;
        const currentHourly = firstDay ? (processed.hourly[firstDay] || []) : [];
        if (firstDay) {
          setHourlyForecast(currentHourly);
          setSelectedDay(firstDay);
        }

        const irrigationAdv = getIrrigationAdvice(weatherData, currentHourly, t);
        setIrrigationAdvice(irrigationAdv);

        setSeasonalCrops(prev => filterSeasonalByWeather(prev, weatherData));
      };

      fetchData();
    }
  }, [step, mapCoordinates]);

  const tabs = [
    { id: "agents", icon: Cpu, label: "Agent Crew" },
    { id: "weather", icon: CloudSun, label: t("weather") },
    { id: "irrigation", icon: Droplets, label: t("irrigation") },
    { id: "rotation", icon: RefreshCcw, label: t("crop_rotation") },
    { id: "intercrop", icon: Leaf, label: t("intercropping") },
    { id: "fertilizer", icon: Beaker, label: t("fertilizers") },
    { id: "profit", icon: IndianRupee, label: t("estimated_profit") },
    { id: "calendar", icon: CalendarDays, label: t("seasonal_calendar") },
    { id: "market", icon: TrendingUp, label: t("market") },
    { id: "regional", icon: Globe, label: t("regional_trends") }];


  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatMessages((prev) => [...prev, { role: "user", text: userMessage }]);
    setChatInput("");
    setIsTyping(true);

    try {
      const apiResponse = await getChatResponse({
        message: userMessage,
        location: state,
        crop: predictionData?.top_prediction?.crop || predictedCrop || "",
        state,
        district,
        weather,
        prediction,
        forecast: forecastData,
        market_data: {
          bestMarket,
          markets,
          marketEconomics,
          marketRegionalTrends,
        },
        irrigation_data: {
          irrigation,
          irrigationAdvice,
          irrigationMethod,
          irrigationText,
        },
        fertilizer_data: {
          fertilizer,
          fertilizerRaw,
          npk,
        },
        language: currentLang
      });
      console.log("Prediction Response:", apiResponse); // User requested trace inside component
      setChatMessages((prev) => [...prev, { role: "assistant", text: apiResponse.response }]);
    } catch (e) {
      console.error(e);
      setChatMessages((prev) => [...prev, { role: "assistant", text: t("chat_offline") }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickQuestion = (question) => {
    setChatInput(question);
    setTimeout(() => {
      handleChatSubmit();
    }, 100);
  };

  if (step === "dashboard" && prediction === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-100 p-6">
        <div className="text-center p-8 bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-bounce shadow-md">
            <Sprout className="w-8 h-8 text-emerald-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Loading Farm Intelligence</h3>
          <p className="text-xs text-slate-500 leading-relaxed mb-4">
            Fetching crop AI predictions, local weather forecast, and market prices for {state || "your farm"}...
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full animate-pulse rounded-full w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-100">
      {/* FARMER AUTH & PREFERENCE MODAL */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        onNavigateToLogin={() => {
          closeAuthModal();
          setStep("login");
        }}
        onApplyPreferences={(p) => {
          if (p.state) setState(p.state);
          if (p.district) setDistrict(p.district);
          if (p.soil_type) setSoilType(p.soil_type);
          if (p.land_size) setLandSize(p.land_size);
          if (p.language) changeLanguage(p.language);
          if (p.state && p.district && step === "language") setStep("input");
        }}
      />

      {/* LOCATION ACCESS POPUP */}
      <AnimatePresence>
        {showLocationPopup &&
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowLocationPopup(false)}>

            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full border border-slate-100">

              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                  <Globe className="w-8 h-8 text-emerald-600" />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-slate-800 text-center mb-3">
                Allow Location Access
              </h2>

              <p className="text-slate-600 text-center mb-8 leading-relaxed">
                To provide accurate crop recommendations and weather insights, SmartAgriculture needs access to your current location.
              </p>

              <div className="space-y-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setLocationChoice("auto");
                    setState("Andhra Pradesh"); // Auto-detected location
                    setShowLocationPopup(false);
                  }}
                  className="w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white py-4 rounded-xl font-semibold shadow-lg transition-all">

                  Allow Location
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setLocationChoice("manual");
                    setShowLocationPopup(false);
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-4 rounded-xl font-semibold transition-all">

                  Enter Location Manually
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        }
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* LANGUAGE SELECTION SCREEN */}
        {step === "language" &&
          <motion.div
            key="language"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex items-center justify-center p-6">

            <div className="text-center max-w-4xl w-full">
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-12">

                <div className="flex justify-center mb-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-3xl flex items-center justify-center shadow-2xl">
                    <Sprout className="w-10 h-10 text-white" />
                  </div>
                </div>
                <h1 className="text-6xl font-bold text-emerald-700 mb-4">
                  {t("app_title")}
                </h1>
                <p className="text-xl text-slate-600">
                  {t("platform_title")}
                </p>
              </motion.div>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}>

                <p className="text-lg text-slate-600 mb-8">{t("select_language")}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
                  {supportedLanguages.map((lang, index) =>
                    <motion.button
                      key={lang.label}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                      whileHover={{ scale: 1.05, y: -5 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        changeLanguage(lang.code);
                        if (user || (preferences?.state && preferences?.district)) {
                          setStep("input");
                        } else {
                          setStep("login");
                        }
                      }}
                      className="bg-white hover:bg-emerald-50 shadow-lg hover:shadow-xl rounded-2xl py-6 px-8 text-lg font-medium text-slate-800 border-2 border-transparent hover:border-emerald-200 transition-all">

                      {lang.label}
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>
        }

        {/* STEP 2: DEDICATED FARMER LOGIN PAGE */}
        {step === "login" &&
          <LoginPage
            onLogin={async (data) => {
              await login(data);
              setStep("input");
            }}
            onSkip={() => setStep("input")}
            onBack={() => setStep("language")}
            loginName={loginName}
            setLoginName={setLoginName}
            loginMobile={loginMobile}
            setLoginMobile={setLoginMobile}
            loginPassword={loginPassword}
            setLoginPassword={setLoginPassword}
          />
        }

        {/* FARM DETAILS INPUT FORM */}
        {step === "input" &&
          <motion.div
            key="input"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className="min-h-screen flex items-center justify-center px-6 py-12">

            <div className="w-full max-w-5xl bg-white shadow-2xl rounded-3xl p-10 border border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                    <Sprout className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-emerald-700">
                      {t("farm_details")}
                    </h2>
                    <p className="text-slate-500 text-sm">
                      {t("farm_details_description")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!user && (
                    <button
                      id="input-login-btn"
                      type="button"
                      onClick={() => setStep("login")}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-0 rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition-all"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Login</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold shadow-sm transition-all"
                  >
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>{user ? user.name : (preferences?.state ? `Profile: ${preferences.state}` : "Profile")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep("language")}
                    className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium transition-all"
                  >
                    <Globe className="w-4 h-4 text-slate-500" />
                    <span>{currentLang.toUpperCase()}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}>

                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t("soil_type")}
                  </label>
                  <select
                    className={inputStyle}
                    value={soilType}
                    onChange={(e) => setSoilType(e.target.value)}>

                    <option value="">{t("select_soil_type")}</option>
                    {["Red Sandy", "Red Loamy", "Alluvial", "Black Cotton", "Laterite", "Forest", "Sandy Loam", "Desert Sandy", "Mountain"].map(soil => (
                      <option key={soil} value={soil}>{translateSoil(soil)}</option>
                    ))}
                  </select>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 }}>

                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t("previous_crop")}
                  </label>
                  <input
                    placeholder={t("previous_crop_placeholder")}
                    className={inputStyle}
                    value={previousCrop}
                    onChange={(e) => setPreviousCrop(e.target.value)} />

                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}>

                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t("crop_season")}
                  </label>
                  <select
                    className={inputStyle}
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}>

                    <option value="">{t("select_season")}</option>
                    <option value="rabi">{translateSeason("Rabi")}</option>
                    <option value="kharif">{translateSeason("Kharif")}</option>
                    <option value="zaid">{translateSeason("Zaid")}</option>
                  </select>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 }}>

                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t("land_size")}
                  </label>
                  <input
                    placeholder={t("land_size_placeholder")}
                    type="number"
                    className={inputStyle}
                    value={landSize}
                    onChange={(e) => setLandSize(e.target.value)} />

                </motion.div>

                {locationChoice === "manual" &&
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="relative">

                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      {t("location_state")}
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        placeholder={t("search_state_placeholder")}
                        className="w-full pl-12 p-4 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all"
                        value={locationSearch || state}
                        onChange={(e) => {
                          setLocationSearch(e.target.value);
                          setState(e.target.value);
                          setShowLocationSuggestions(true);
                        }}
                        onFocus={() => setShowLocationSuggestions(true)} />


                      {/* Auto-suggestions Dropdown */}
                      {showLocationSuggestions && locationSearch && filteredStates.length > 0 &&
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">

                          {filteredStates.map((stateName) =>
                            <button
                              key={stateName}
                              onClick={() => {
                                setState(stateName);
                                setLocationSearch(stateName);
                                setShowLocationSuggestions(false);
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-emerald-50 transition-colors flex items-center gap-2 border-b border-slate-100 last:border-b-0">

                              <MapPin className="w-4 h-4 text-emerald-600" />
                              <span className="text-slate-700">{translateState(stateName)}</span>
                            </button>
                          )}
                        </motion.div>
                      }
                    </div>
                  </motion.div>
                }

                {locationChoice === "auto" &&
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}>

                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      {t("detected_location")}
                    </label>
                    <div className="w-full p-4 border border-emerald-200 rounded-xl bg-emerald-50 flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-emerald-600" />
                      <span className="text-slate-700 font-medium">{translateState(state)}</span>
                    </div>
                  </motion.div>
                }

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 }}
                  className="relative">

                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t("district")}
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      placeholder={state ? t("search_district_placeholder") : t("select_state_first")}
                      className="w-full pl-12 p-4 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all disabled:bg-slate-100"
                      value={districtSearch || district}
                      onChange={(e) => {
                        setDistrictSearch(e.target.value);
                        setDistrict(e.target.value);
                        setShowDistrictSuggestions(true);
                      }}
                      onFocus={() => setShowDistrictSuggestions(true)}
                      disabled={!state} />


                    {/* District Auto-suggestions Dropdown */}
                    {showDistrictSuggestions && districtSearch && filteredDistricts.length > 0 &&
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute z-10 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">

                        {filteredDistricts.map((districtName) =>
                          <button
                            key={districtName}
                            onClick={() => {
                              setDistrict(districtName);
                              setDistrictSearch(districtName);
                              setShowDistrictSuggestions(false);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-emerald-50 transition-colors flex items-center gap-2 border-b border-slate-100 last:border-b-0">

                            <MapPin className="w-4 h-4 text-emerald-600" />
                            <span className="text-slate-700">{translateDistrict(districtName)}</span>
                          </button>
                        )}
                      </motion.div>
                    }
                  </div>
                </motion.div>

                {/* Map Component */}
                {state &&
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}>

                    <MapComponent
                      state={state}
                      district={district}
                      coordinates={mapCoordinates}
                      onLocationSelect={(lat, lng) => {
                        setExactLocation({ lat, lng });
                      }} />

                  </motion.div>
                }
              </div>

              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  updatePreferences({
                    state,
                    district,
                    soil_type: soilType,
                    land_size: landSize,
                    language: currentLang
                  });
                  setStep("dashboard");
                }}
                disabled={!soilType || !season || !state || !district}
                className="mt-10 w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:from-slate-300 disabled:to-slate-400 text-white py-5 rounded-2xl flex justify-center items-center gap-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all disabled:cursor-not-allowed">

                {t("predict")} <ArrowRight size={22} />
              </motion.button>
            </div>
          </motion.div>
        }

        {/* DASHBOARD */}
        {step === "dashboard" &&
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 md:px-6 py-8 md:py-12">

            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mb-8">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Updated Logo with deep farm green gradient and subtle agricultural texture */}
                    <div className="relative w-12 h-12 bg-gradient-to-br from-[#0F3D1E] to-[#1E6F3E] rounded-2xl flex items-center justify-center shadow-lg overflow-hidden">
                      {/* Subtle agricultural grid texture overlay at 6% opacity */}
                      <div
                        className="absolute inset-0 opacity-[0.06]"
                        style={{
                          backgroundImage: `repeating-linear-gradient(0deg, rgba(255,255,255,0.1) 0px, transparent 1px, transparent 10px), repeating-linear-gradient(90deg, rgba(255,255,255,0.1) 0px, transparent 1px, transparent 10px)`,
                          backgroundSize: '10px 10px'
                        }} />

                      <Sprout className="w-6 h-6 text-white relative z-10" />
                    </div>
                    <div>
                      <h1 className="text-3xl font-bold text-emerald-700">{t("app_title")}</h1>
                      <p className="text-sm text-slate-600">{t("crop_intelligence_dashboard")}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-4 md:mt-0 ml-auto">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-slate-600" htmlFor="dashboard-language-switcher">
                        {t("language")}
                      </label>
                      <select
                        id="dashboard-language-switcher"
                        value={currentLang}
                        onChange={(event) => changeLanguage(event.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                      >
                        {supportedLanguages.map((item) => (
                          <option key={item.code} value={item.code}>{item.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="hidden md:flex items-center gap-3">
                      {!user && (
                        <button
                          id="dashboard-login-btn"
                          onClick={() => setStep("login")}
                          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-0 rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Login</span>
                        </button>
                      )}
                      <button
                        onClick={openAuthModal}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
                      >
                        <User className="w-4 h-4 text-emerald-600" />
                        <span>{user ? user.name : (state ? `${state}, ${district}` : "Farmer Profile")}</span>
                      </button>
                      <button
                        onClick={() => setStep("input")}
                        className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
                      >
                        <span>✏️ Edit Farm Details</span>
                      </button>
                    </div>

                    <div className="relative md:hidden">
                      <button
                        type="button"
                        onClick={() => setShowHeaderMenu((value) => !value)}
                        className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm"
                        aria-label="Dashboard actions"
                      >
                        {showHeaderMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                      </button>

                      {showHeaderMenu && (
                      <div className="absolute right-0 mt-3 w-72 rounded-2xl border border-slate-200 bg-white shadow-2xl p-4 z-20">
                        <div className="flex flex-col gap-2">
                          {!user && (
                            <button
                              onClick={() => {
                                setShowHeaderMenu(false);
                                setStep("login");
                              }}
                              className="w-full rounded-xl border-0 bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-left text-sm font-bold text-white flex items-center gap-2 shadow-md"
                            >
                              <LogIn className="w-4 h-4" />
                              <span>Login to Account</span>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setShowHeaderMenu(false);
                              openAuthModal();
                            }}
                            className="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-800 hover:bg-emerald-100 flex items-center gap-2"
                          >
                            <User className="w-4 h-4 text-emerald-600" />
                            <span>{user ? user.name : "Farmer Profile"}</span>
                          </button>
                          <button
                            onClick={() => {
                              setShowHeaderMenu(false);
                              setStep("input");
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <span>✏️ Edit Farm Details</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

              {/* TOP GRID - RECOMMENDATION + XAI */}
              <div className="grid lg:grid-cols-2 gap-6 mb-8">
                {/* LEFT: RECOMMENDED CROP */}
                <motion.div
                  initial={{ opacity: 0, x: -40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white rounded-3xl shadow-xl p-8 md:p-10 border border-slate-100">

                  <div className="flex items-center gap-3 mb-6">
                    <Sprout className="text-emerald-600 w-6 h-6" />
                    <h3 className="text-2xl font-bold text-emerald-700">
                      {t("recommended_crop")}
                    </h3>
                  </div>

                  <div className="mb-8">
                    {(() => {
                      const topMeta = getCropMeta(predictionData.top_prediction.crop);
                      const topConfidence = formatConfidence(predictionData.top_prediction.confidence);

                      return (
                        <>
                          <div className="flex items-center gap-2 mb-2">
                            <p className="text-5xl font-bold text-slate-800">{translateCrop(predictionData.top_prediction.crop)}</p>
                            <span className="text-3xl ml-2">{topMeta.icon}</span>
                          </div>
                          <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-lg text-slate-500">

                            {t("confidence")} <span className={topConfidence.isLow ? "text-gray-400 font-semibold italic" : "text-emerald-600 font-semibold"}>{topConfidence.label}</span>
                          </motion.p>

                          {/* Estimated Market Price Badge */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold shadow-sm">
                              <span>💰 Estimated Market Price:</span>
                              <span className="text-emerald-700 font-bold text-base">{displayPrice} / quintal</span>
                            </div>

                            <button
                              onClick={() => setIsScheduleModalOpen(true)}
                              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                            >
                              <Calendar className="w-4 h-4" />
                              <span>View Schedule</span>
                            </button>

                            <button
                              onClick={() => {
                                downloadCropSchedulePDF({
                                  farmerName: user?.name || "Farmer",
                                  mobile: user?.mobile || "N/A",
                                  cropName: predictionData.top_prediction.crop,
                                  soilType: soilType || "Alluvial",
                                  season: season || "Kharif",
                                  state: state || "Telangana",
                                  district: district || "Hyderabad",
                                  landSize: landSize || 1,
                                  startDate: new Date()
                                });
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl text-xs shadow-md transition-all cursor-pointer"
                            >
                              <Download className="w-4 h-4 text-emerald-400" />
                              <span>Download PDF</span>
                            </button>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  <div className="space-y-5">
                    {predictionData.predictions.map((item, index) => {
                      const meta = getCropMeta(item.crop);
                      const { label, width, isLow } = formatConfidence(item.confidence);
                      const confidence = Math.round(width);
                      const isTopPrediction =
                        item.crop.toLowerCase() === predictionData.top_prediction.crop.toLowerCase();

                      return (
                      <motion.div
                        key={item.crop}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + index * 0.1 }}>

                        <div className="flex justify-between items-center mb-2 text-sm font-medium">
                          <span className="text-slate-700 flex items-center gap-2">
                            <span className="text-base">{meta.icon}</span>
                            <span>{translateCrop(item.crop)}</span>
                          </span>
                          <span className={isLow ? "text-gray-400 italic" : "text-slate-600"}>
                            {label}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-gray-200 rounded-full mt-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${confidence}%` }}
                            style={{ width: `${confidence}%` }}
                            transition={{ duration: 1, delay: 0.5 + index * 0.1 }}
                            className={`h-3 rounded-full transition-all duration-500 ${isTopPrediction ? "bg-green-500" : "bg-gray-400"}`} />

                        </div>
                      </motion.div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* RIGHT: XAI EXPLANATION */}
                <div className="bg-white rounded-2xl p-6 shadow-md">
                  <h2 className="text-xl font-semibold mb-4 text-green-700">
                    {t("whyThisCrop")}
                  </h2>

                  {Object.keys(xaiData).length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-4 p-5 rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-green-100 hover:border-green-300 hover:shadow-lg transition-all duration-300 ease-in-out hover:scale-[1.02] cursor-default">
                        <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-green-100 flex-shrink-0">
                          <Beaker className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-800 text-lg">{translateStructured("xai", "soil_match", "title")}</h3>
                          <p className="text-gray-600 text-sm mt-1">{xaiText.soil}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 p-5 rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-green-100 hover:border-green-300 hover:shadow-lg transition-all duration-300 ease-in-out hover:scale-[1.02] cursor-default">
                        <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-green-100 flex-shrink-0">
                          <Sun className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-800 text-lg">{translateStructured("xai", "seasonal", "title")}</h3>
                          <p className="text-gray-600 text-sm mt-1">{xaiText.season}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 p-5 rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-green-100 hover:border-green-300 hover:shadow-lg transition-all duration-300 ease-in-out hover:scale-[1.02] cursor-default">
                        <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-green-100 flex-shrink-0">
                          <Droplets className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-800 text-lg">{translateStructured("xai", "rainfall", "title")}</h3>
                          <p className="text-gray-600 text-sm mt-1">{xaiText.rainfall}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 p-5 rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-green-100 hover:border-green-300 hover:shadow-lg transition-all duration-300 ease-in-out hover:scale-[1.02] cursor-default">
                        <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-green-100 flex-shrink-0">
                          <TrendingUp className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-800 text-lg">{translateStructured("xai", "market", "title")}</h3>
                          <p className="text-gray-600 text-sm mt-1">{xaiText.market}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500">{t("no_data")}</p>
                  )}
                </div>
              </div>

              {/* FEATURE TABS */}
              {(() => {
                const tabs = [
                  { id: "weather", label: t("weather"), icon: CloudSun },
                  { id: "irrigation", label: t("irrigation"), icon: Droplets },
                  { id: "rotation", label: t("crop_rotation"), icon: RefreshCcw },
                  { id: "intercrop", label: t("intercropping"), icon: Leaf },
                  { id: "fertilizer", label: t("fertilizer"), icon: Beaker },
                  { id: "market", label: "💰 Market Price", icon: TrendingUp },
                  { id: "profit", label: t("estimated_profit"), icon: IndianRupee },
                  { id: "disease", label: "📷 Leaf Scanner", icon: Camera },
                  { id: "agents", label: "🤖 Agent Crew", icon: Cpu },
                ];
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-white rounded-2xl shadow-lg p-3 md:p-4 mb-8 overflow-x-auto">

                    <div className="flex gap-3 min-w-max md:min-w-0 md:flex-wrap md:justify-start">
                      {tabs.map((tab, index) => {
                        const Icon = tab.icon;
                        return (
                          <motion.button
                            key={tab.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.6 + index * 0.05 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex flex-col items-center min-w-[110px] p-4 rounded-xl transition-all ${activeTab === tab.id ?
                                "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg" :
                                "bg-slate-50 hover:bg-slate-100 text-slate-700"}`
                            }>

                            <Icon className="w-5 h-5 mb-2" />
                            <span className="text-xs font-medium text-center leading-tight">
                              {tab.label}
                            </span>
                          </motion.button>);

                      })}
                    </div>
                  </motion.div>
                );
              })()}

              {/* TAB CONTENT */}
              <AnimatePresence mode="wait">
                {/* WEATHER TAB */}
                {activeTab === "weather" &&
                  <motion.div
                    key="weather"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-6">

                    {/* Current Weather Card */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-gradient-to-br from-sky-100 via-emerald-50 to-emerald-100 rounded-3xl shadow-xl p-8 border border-sky-200">

                      <div className="flex items-start justify-between mb-6">
                        <div>
                          <div className="flex items-center gap-2 text-slate-600 mb-2">
                            <MapPin className="w-4 h-4" />
                            <p className="text-sm font-medium">{state || t("your_location")}</p>
                          </div>
                          <h3 className="text-5xl font-bold text-slate-800 mb-2">{weather ? weather.temperature : 0}°C</h3>
                          <p className="text-lg text-slate-600">{weather ? weather.conditions : t("unavailable")}</p>
                        </div>
                        <div className="text-6xl">{getWeatherIcon(weather ? weather.conditions : "Clouds")}</div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <div className="flex items-center gap-2 text-blue-600 mb-2">
                            <Droplets className="w-5 h-5" />
                            <p className="text-xs font-medium">{t("humidity")}</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-800">{weather?.humidity ?? 0}%</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <div className="flex items-center gap-2 text-sky-600 mb-2">
                            <CloudRain className="w-5 h-5" />
                            <p className="text-xs font-medium">{t("rain_probability")}</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-800">{weather?.rainfall_probability ?? 0}%</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <div className="flex items-center gap-2 text-slate-600 mb-2">
                            <Wind className="w-5 h-5" />
                            <p className="text-xs font-medium">{t("wind_speed")}</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-800">{weather?.wind_speed ?? 0} km/h</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <div className="flex items-center gap-2 text-orange-600 mb-2">
                            <Sun className="w-5 h-5" />
                            <p className="text-xs font-medium">{t("uv_index")}</p>
                          </div>
                          <p className="text-2xl font-bold text-slate-800">6</p>
                        </div>
                      </div>
                    </motion.div>

                    {/* Weekly Weather Forecast */}
                    <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8">
                      <h4 className="text-xl font-semibold text-slate-800 mb-4">{t("weekly_weather_forecast")}</h4>
                      <div className="grid grid-cols-7 gap-3 mb-6">
                        {weeklyForecast.map((day, index) => {
                          const dayName = day.date ? new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' }) : day.day;
                          const isSelected = selectedDay === (day.date || day.day);
                          const icon = day.icon || getWeatherIcon(day.condition);

                          return (
                            <motion.button
                              key={day.date || day.day}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              onClick={() => {
                                const newSelectedDay = (day.date || day.day);
                                setSelectedDay(isSelected ? null : newSelectedDay);
                                if (!isSelected && hourlyDataMap[newSelectedDay]) {
                                  setHourlyForecast(hourlyDataMap[newSelectedDay]);
                                }
                              }}
                              className={`bg-gradient-to-br rounded-2xl p-4 text-center border-2 transition-all ${isSelected ?
                                  "from-emerald-100 to-emerald-200 border-emerald-400 shadow-md" :
                                  "from-slate-50 to-slate-100 border-slate-200 hover:border-emerald-300"}`
                              }>

                              <p className="text-sm text-slate-700 font-semibold mb-2">{dayName}</p>
                              <p className="text-3xl mb-2">{icon}</p>
                              <p className="text-lg font-bold text-slate-800">{day.temp}°C</p>
                            </motion.button>);

                        })}
                      </div>

                      {/* Hourly Forecast - Shows when a day is selected */}
                      {selectedDay &&
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-6 pt-6 border-t border-slate-200">

                          <h5 className="text-lg font-semibold text-slate-800 mb-4">
                            Hourly Forecast - {selectedDay}
                          </h5>
                          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                            {hourlyForecast.map((hourlyData, index) => {
                              const Icon = hourlyData.condition === "Rain" ? CloudRain : (hourlyData.condition === "Clouds" ? Cloud : Sun);
                              const isRainy = hourlyData.condition === "Rain";
                              const isCloudy = hourlyData.condition === "Clouds";
                              let iconColor = isRainy ? "text-[#38BDF8]" : (isCloudy ? "text-[#94A3B8]" : "text-[#FACC15]");

                              return (
                                <motion.div
                                  key={hourlyData.time}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: index * 0.05 }}
                                  className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4 text-center border border-slate-200">

                                  <p className="text-sm text-slate-600 font-medium mb-3">{hourlyData.time}</p>
                                  <Icon className={`w-8 h-8 mx-auto mb-3 ${iconColor}`} />
                                  <p className="text-xl font-bold text-slate-800 mb-2">{hourlyData.temp}°C</p>
                                  <div className="flex items-center justify-center gap-1 text-xs text-slate-600">
                                    <Droplets className="w-3 h-3" />
                                    <span>{hourlyData.humidity}%</span>
                                  </div>
                                </motion.div>);

                            })}
                          </div>
                        </motion.div>
                      }
                    </div>

                    {/* Farmer-Friendly Hints */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-6 border-2 border-emerald-200">

                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
                            <Droplets className="w-5 h-5 text-white" />
                          </div>
                          <h5 className="font-semibold text-emerald-700">{t("irrigation_status")}</h5>
                        </div>
                        <p className="text-slate-700 text-sm">{t("good_irrigation_conditions_today")}</p>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 }}
                        className="bg-gradient-to-br from-sky-50 to-blue-100 rounded-2xl p-6 border-2 border-sky-200">

                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-sky-600 rounded-lg flex items-center justify-center">
                            <CloudRain className="w-5 h-5 text-white" />
                          </div>
                          <h5 className="font-semibold text-sky-700">{t("rain_alert")}</h5>
                        </div>
                        <p className="text-slate-700 text-sm">{t("light_rain_expected_evening")}</p>
                      </motion.div>
                    </div>
                  </motion.div>
                }

                {/* IRRIGATION TAB */}
                {activeTab === "irrigation" &&
                  <motion.div
                    key="irrigation"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white rounded-3xl shadow-xl p-6 md:p-8">

                    <div className="flex items-center gap-3 mb-6">
                      <Droplets className="w-6 h-6 text-blue-600" />
                      <h3 className="text-2xl font-semibold text-slate-800">
                        {translateStructured("irrigation", "recommendation", "title")}
                      </h3>
                    </div>
                    <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-100">
                      <p className="text-3xl font-bold text-blue-600 mb-3">{translateStructured("irrigation", irrigationMethod, "title")}</p>
                      <p className="text-slate-600 leading-relaxed">
                        {irrigationText}
                      </p>
                    </div>
                  </motion.div>
                }

                {/* PROFIT TAB */}
                {activeTab === "profit" &&
                  <motion.div
                    key="profit"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white rounded-3xl shadow-xl p-6 md:p-8">

                    <div className="flex items-center gap-3 mb-6">
                      <IndianRupee className="w-6 h-6 text-emerald-600" />
                      <h3 className="text-2xl font-semibold text-slate-800">
                        {t("estimated_profit")}
                      </h3>
                    </div>
                    <div className={`${isProfitPositive ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"} rounded-2xl p-8 border-2 text-center`}>
                      <p className={`text-6xl font-bold mb-4 ${isProfitPositive ? "text-green-600" : "text-red-600"}`}>
                        {profit !== null ? `${isProfitPositive ? "↑" : "↓"} ₹${Math.round(Math.abs(profit)).toLocaleString("en-IN")}` : "--"}
                      </p>
                      <p className="text-slate-600 text-lg">{t("profit_per_acre")}</p>
                      <p className="mt-2 text-sm text-slate-500">
                        {hasPrice
                          ? `Estimated yield: ${yieldPerAcre} quintals/acre at ₹${marketPrice} per quintal`
                          : t("no_data_available_per_quintal")}
                      </p>
                      {economicsSource === "local_dataset" && (
                        <p className="mt-2 text-xs font-medium text-emerald-700">
                          {t("source_local_dataset_estimation")}
                        </p>
                      )}
                      <div className="mt-6 grid grid-cols-3 gap-4">
                        <div className="bg-white rounded-xl p-4">
                          <p className="text-sm text-slate-500">{t("input_cost")}</p>
                          <p className="text-xl font-semibold text-slate-800">₹{inputCost.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="bg-white rounded-xl p-4">
                          <p className="text-sm text-slate-500">{t("revenue")}</p>
                          <p className="text-xl font-semibold text-slate-800">{revenue !== null ? `₹${Math.round(revenue).toLocaleString("en-IN")}` : "--"}</p>
                        </div>
                        <div className="bg-white rounded-xl p-4">
                          <p className="text-sm text-slate-500">{t("margin")}</p>
                          <p className={`text-xl font-semibold ${isProfitPositive ? "text-green-600" : "text-red-600"}`}>{margin !== null ? `${margin.toFixed(1)}%` : "--"}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                }

                {/* OTHER TABS - Placeholder */}
                {!["weather", "irrigation", "profit"].includes(activeTab) &&
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white rounded-3xl shadow-xl p-6 md:p-8">

                    {/* CROP ROTATION */}
                    {activeTab === "rotation" && <CropRecommendationCard rotation={safeRotation} />}

                    {/* INTERCROPPING */}
                    {activeTab === "intercrop" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <Leaf className="w-6 h-6 text-emerald-600" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            {t("intercropping_suggestions")}
                          </h3>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                          {(intercropping.length > 0 ? intercropping.map(i => ({ main: translateCompound(predictedCropDisplay || "Main Crop"), companion: translateCompound(i), benefit: t("ml_recommended_intercrop"), bgColor: "from-emerald-50 to-emerald-100", borderColor: "border-emerald-300" })) : [
                            { main: translateCompound("Rice"), companion: translateCompound("Beans"), benefit: t("nitrogen_fixation"), bgColor: "from-emerald-50 to-emerald-100", borderColor: "border-emerald-300" },
                            { main: translateCompound("Rice"), companion: translateCompound("Vegetables"), benefit: t("space_optimization"), bgColor: "from-green-50 to-green-100", borderColor: "border-green-300" },
                            { main: translateCompound("Rice"), companion: translateCompound("Fish Farming"), benefit: t("additional_income"), bgColor: "from-blue-50 to-blue-100", borderColor: "border-blue-300" }]).
                            map((item, index) =>
                              <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`bg-gradient-to-br ${item.bgColor} rounded-2xl p-5 border-2 ${item.borderColor} hover:shadow-lg transition-shadow`}>

                                <p className="text-xs text-slate-600 font-medium mb-1 uppercase tracking-wide">{t("main_crop")}</p>
                                <p className="font-semibold text-slate-800 text-xl mb-4">{item.main}</p>
                                <p className="text-xs text-slate-600 font-medium mb-1 uppercase tracking-wide">{t("compatible_with")}</p>
                                <p className="font-semibold text-emerald-700 text-lg mb-3">{item.companion}</p>
                                <div className="bg-white/60 backdrop-blur-sm rounded-lg px-3 py-2 mt-3">
                                  <p className="text-xs text-slate-700">
                                    <span className="font-semibold">{t("benefit")}</span> {item.benefit}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                        </div>
                      </div>
                    }

                    {/* FERTILIZER */}
                    {activeTab === "fertilizer" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <Beaker className="w-6 h-6 text-emerald-600" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            {t("fertilizer_recommendation")}
                          </h3>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                          {/* Organic Fertilizer Section */}
                          <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-[#ECFDF5] rounded-3xl p-6 border-2 border-emerald-200">

                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center">
                                <span className="text-2xl">🌿</span>
                              </div>
                              <h4 className="text-xl font-bold text-emerald-800">
                                {t("organic_fertilizers")}
                              </h4>
                            </div>

                            <div className="space-y-3">
                              {(fertilizer ? [{ name: fertilizer?.type, quantity: "Recommended" }] : [
                                { name: "Compost", quantity: 300 },
                                { name: "Vermicompost", quantity: 200 },
                                { name: "Neem Cake", quantity: 100 }]).
                                map((item, index) =>
                                  <motion.div
                                    key={item.name}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 + index * 0.1 }}
                                    className="bg-white rounded-xl p-4 flex justify-between items-center">

                                    <span className="font-medium text-slate-700">{item.name}</span>
                                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-semibold">
                                      {item.quantity} kg/acre
                                    </span>
                                  </motion.div>
                                )}
                            </div>

                            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
                              {t("organic_fertilizers_description")}
                            </p>
                          </motion.div>

                          {/* Inorganic Fertilizer Section */}
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-[#FFF7ED] rounded-3xl p-6 border-2 border-orange-200">

                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-12 h-12 bg-orange-600 rounded-xl flex items-center justify-center">
                                <span className="text-2xl">🧪</span>
                              </div>
                              <h4 className="text-xl font-bold text-orange-800">
                                {t("inorganic_fertilizers")}
                              </h4>
                            </div>

                            <div className="space-y-3">
                              {(fertilizer ? [{ name: fertilizer?.amount, quantity: "Standard" }] : [
                                { name: "Urea", quantity: 50 },
                                { name: "DAP", quantity: 25 },
                                { name: "Potash", quantity: 20 }]).
                                map((item, index) =>
                                  <motion.div
                                    key={item.name}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3 + index * 0.1 }}
                                    className="bg-white rounded-xl p-4 flex justify-between items-center">

                                    <span className="font-medium text-slate-700">{item.name}</span>
                                    <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-semibold">
                                      {item.quantity} kg/acre
                                    </span>
                                  </motion.div>
                                )}
                            </div>

                            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
                              {t("inorganic_fertilizers_description")}
                            </p>
                          </motion.div>
                        </div>

                        {/* NPK Summary */}
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.6 }}
                          className="mt-6 bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border border-slate-200">

                          <p className="font-semibold text-slate-800 mb-3">{t("npk_nutrient_requirements")}</p>
                          <div className="grid grid-cols-3 gap-4">
                            {[
                              { nutrient: t("nitrogen_nutrient"), value: `${npk.nitrogen} kg/acre` },
                              { nutrient: t("phosphorus_nutrient"), value: `${npk.phosphorus} kg/acre` },
                              { nutrient: t("potassium_nutrient"), value: `${npk.potassium} kg/acre` }].
                              map((item) =>
                                <div key={item.nutrient} className="text-center">
                                  <p className="text-xs text-slate-600 mb-1">{item.nutrient}</p>
                                  <p className="text-lg font-bold text-slate-800">{item.value}</p>
                                </div>
                              )}
                          </div>
                        </motion.div>
                      </div>
                    }

                    {/* MARKET PRICE */}
                    {activeTab === "market" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <TrendingUp className="w-6 h-6 text-emerald-600" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            {t("market")}
                          </h3>
                        </div>
                        {loading ? (
                          <div className="bg-white rounded-2xl p-6 border border-slate-200 text-slate-600">
                            {t("loading_market_data")}
                          </div>
                        ) : !marketData ? (
                          <div className="bg-red-50 rounded-2xl p-6 border border-red-200 text-red-700">
                            {error || t("noData")}
                          </div>
                        ) : (
                          <>
                            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl p-6 mb-6 border border-emerald-200">
                              <p className="text-sm text-slate-600 mb-2">
                                {selectedCommodity} • {bestMarket?.district || "--"} • ₹{Math.round(bestMarket?.price || 0)}
                              </p>
                              <p className="text-4xl font-bold text-emerald-600 mb-1">{displayPrice}</p>
                              <p className="text-sm text-slate-500">{t("per_quintal")}</p>
                              {marketMatchType !== "exact" && (
                                <p className="mt-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
                                  {t("showing_nearest_available_data")}
                                </p>
                              )}
                            </div>
                            {markets.length > 1 ? (
                              <div className="space-y-2 mb-6">
                                {markets.slice(1).map((m, index) => (
                                  <div key={index} className="bg-white rounded-xl p-4 border border-slate-200 text-slate-700">
                                    {m.district}, {m.state} — ₹{Math.round(m.price || 0)}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                            {markets.length > 1 ? (
                              <div className="mb-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-slate-700">
                                📊 Price difference: ₹{Math.round(difference)}
                              </div>
                            ) : null}
                            {hasPrice ? (
                              <div className="space-y-3">
                                {priceTrends.map((item, index) => (
                                  <motion.div
                                    key={item.label}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="flex justify-between items-center bg-white rounded-xl p-4 border border-slate-200">

                                    <span className="text-slate-700 font-medium">{item.label}</span>
                                    <div className="text-right">
                                      <p className="font-semibold text-slate-800">₹{Math.round(item.value)}</p>
                                      <p className={`text-sm ${item.up ? 'text-green-600' : 'text-red-600'}`}>
                                        {item.change}
                                      </p>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            ) : null}
                          </>
                        )}
                      </div>
                    }

                    {/* REGIONAL TRENDS */}
                    {activeTab === "regional" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <Globe className="w-6 h-6 text-emerald-600" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            {t("regional_crop_trends")}
                          </h3>
                        </div>
                        <p className="text-slate-600 mb-6">{t("popular_crops_in_region")}</p>
                        <div className="space-y-4">
                          {regionalTrends.length > 0 ? regionalTrends.map((item, index) => (
                            <motion.div
                              key={item.name}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}>

                              <div className="flex justify-between mb-2">
                                <span className="font-medium text-slate-700">{translateCrop(item.name)}</span>
                                <span className="text-sm text-slate-600">{item.value}%</span>
                              </div>
                              <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${item.value}%` }}
                                  transition={{ duration: 1, delay: 0.3 + index * 0.1 }}
                                  className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-3 rounded-full" />

                              </div>
                            </motion.div>
                          )) : <p className="text-slate-600">{t("no_data")}</p>}
                        </div>
                      </div>
                    }

                    {/* SEASONAL CALENDAR */}
                    {activeTab === "calendar" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <CalendarDays className="w-6 h-6 text-emerald-600" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            {t("seasonal_crop_calendar")}
                          </h3>
                        </div>
                        <p className="text-slate-600 mb-6">{t("simple_guide_for_sowing_and_harvesting_times")}</p>

                        {/* Legend */}
                        <div className="flex gap-4 mb-8 flex-wrap">
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-emerald-500 rounded"></div>
                            <span className="text-sm text-slate-600 font-medium">{t("legend_kharif")}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-orange-500 rounded"></div>
                            <span className="text-sm text-slate-600 font-medium">{t("legend_rabi")}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-blue-500 rounded"></div>
                            <span className="text-sm text-slate-600 font-medium">{t("legend_zaid")}</span>
                          </div>
                        </div>

                        {/* Season Sections */}
                        <div className="space-y-8">
                          {/* Kharif Season */}
                          <div>
                            <h4 className="text-xl font-bold text-emerald-700 mb-4 flex items-center gap-2">
                              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                              {t("kharif_season_monsoon_crops")}
                            </h4>
                            <div className="grid md:grid-cols-3 gap-4">
                                {[
                                { crop: translateCrop("Rice"), emoji: "🌾", sowing: "June – July", harvest: "October – November" },
                                { crop: translateCrop("Maize"), emoji: "🌽", sowing: "July – August", harvest: "October – November" },
                                { crop: translateCrop("Cotton"), emoji: "🌱", sowing: "May – June", harvest: "November – January" }].
                                map((item, index) =>
                                  <motion.div
                                    key={item.crop}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-2 border-emerald-200 rounded-2xl p-6">

                                    <div className="text-4xl mb-3">{item.emoji}</div>
                                    <h5 className="text-xl font-bold text-emerald-800 mb-4">{item.crop}</h5>
                                    <div className="space-y-2 text-sm">
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("sowing")}</p>
                                        <p className="text-slate-700 font-semibold">{item.sowing}</p>
                                      </div>
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("harvesting")}</p>
                                        <p className="text-slate-700 font-semibold">{item.harvest}</p>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                            </div>
                          </div>

                          {/* Rabi Season */}
                          <div>
                            <h4 className="text-xl font-bold text-orange-700 mb-4 flex items-center gap-2">
                              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                              {t("rabi_season_winter_crops")}
                            </h4>
                            <div className="grid md:grid-cols-3 gap-4">
                                {[
                                { crop: translateCrop("Wheat"), emoji: "🌾", sowing: "October – November", harvest: "March – April" },
                                { crop: translateCrop("Mustard"), emoji: "🌻", sowing: "October – November", harvest: "February – March" },
                                { crop: translateCrop("Chickpea"), emoji: "🫘", sowing: "October – November", harvest: "March – April" }].
                                map((item, index) =>
                                  <motion.div
                                    key={item.crop}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3 + index * 0.1 }}
                                    className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-200 rounded-2xl p-6">

                                    <div className="text-4xl mb-3">{item.emoji}</div>
                                    <h5 className="text-xl font-bold text-orange-800 mb-4">{item.crop}</h5>
                                    <div className="space-y-2 text-sm">
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("sowing")}</p>
                                        <p className="text-slate-700 font-semibold">{item.sowing}</p>
                                      </div>
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("harvesting")}</p>
                                        <p className="text-slate-700 font-semibold">{item.harvest}</p>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                            </div>
                          </div>

                          {/* Zaid Season */}
                          <div>
                            <h4 className="text-xl font-bold text-blue-700 mb-4 flex items-center gap-2">
                              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                              {t("zaid_season_summer_crops")}
                            </h4>
                            <div className="grid md:grid-cols-3 gap-4">
                                {[
                                { crop: translateCrop("Groundnut"), emoji: "🥜", sowing: "March – April", harvest: "June – July" },
                                { crop: translateCrop("Watermelon"), emoji: "🍉", sowing: "February – March", harvest: "May – June" },
                                { crop: translateCrop("Cucumber"), emoji: "🥒", sowing: "February – March", harvest: "April – May" }].
                                map((item, index) =>
                                  <motion.div
                                    key={item.crop}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.6 + index * 0.1 }}
                                    className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl p-6">

                                    <div className="text-4xl mb-3">{item.emoji}</div>
                                    <h5 className="text-xl font-bold text-blue-800 mb-4">{item.crop}</h5>
                                    <div className="space-y-2 text-sm">
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("sowing")}</p>
                                        <p className="text-slate-700 font-semibold">{item.sowing}</p>
                                      </div>
                                      <div>
                                        <p className="text-slate-500 font-medium">{t("harvesting")}</p>
                                        <p className="text-slate-700 font-semibold">{item.harvest}</p>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    }

                    {/* AGENT CREW COLLABORATION BOARD */}
                    {activeTab === "agents" &&
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <Cpu className="w-6 h-6 text-emerald-600 animate-pulse" />
                          <h3 className="text-2xl font-semibold text-slate-800">
                            10-Agent Collaborative Planning Crew
                          </h3>
                        </div>
                        <p className="text-slate-600 mb-6 font-medium">
                          Our Multi-Agent Crew collaborates autonomously to build your precision agricultural action plan.
                        </p>

                        <div className="grid lg:grid-cols-3 gap-6">
                          {/* Left Column: List of 10 Agents */}
                          <div className="lg:col-span-1 bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-3">
                            <h4 className="font-bold text-slate-700 mb-4 border-b pb-2 flex items-center gap-2">
                              👨‍🌾 Crew Members
                            </h4>
                            {[
                              { icon: "👨‍🌾", name: "Farm Manager", role: "Orchestrator" },
                              { icon: "🌦️", name: "Weather Agent", role: "Forecast Analyst" },
                              { icon: "🌱", name: "Soil Agent", role: "NPK & pH Specialist" },
                              { icon: "🌾", name: "Crop Agent", role: "Crop Selector" },
                              { icon: "🐛", name: "Pest Agent", role: "Plant Protection" },
                              { icon: "💧", name: "Irrigation Agent", role: "Water Planner" },
                              { icon: "📈", name: "Yield Agent", role: "Yield Estimator" },
                              { icon: "💰", name: "Market Agent", role: "Price Forecaster" },
                              { icon: "🧠", name: "Recommendation Agent", role: "Synthesizer" },
                              { icon: "📊", name: "Monitoring Agent", role: "Continuous Auditor" }
                            ].map((ag) => (
                              <div key={ag.name} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                                <span className="text-2xl">{ag.icon}</span>
                                <div>
                                  <p className="text-sm font-semibold text-slate-800">{ag.name}</p>
                                  <p className="text-xs text-slate-500">{ag.role}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Right Column: Interaction/Thought Logs */}
                          <div className="lg:col-span-2 space-y-4">
                            <h4 className="font-bold text-slate-700 mb-2 flex items-center gap-2">
                              💬 Collaboration Log
                            </h4>
                            {prediction?.agent_logs && prediction.agent_logs.length > 0 ? (
                              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                                {prediction.agent_logs.map((log, idx) => (
                                  <motion.div
                                    key={log.agent}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden"
                                  >
                                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
                                    <div className="flex items-start gap-4 mt-1">
                                      <div className="text-3xl p-2 bg-slate-50 rounded-xl border border-slate-100 flex-shrink-0">
                                        {log.icon}
                                      </div>
                                      <div className="flex-1">
                                        <div className="flex items-center justify-between mb-1">
                                          <h5 className="font-bold text-emerald-800">{log.agent}</h5>
                                          <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                            {log.role}
                                          </span>
                                        </div>
                                        <p className="text-xs italic text-slate-500 mb-2">
                                          💡 Thought: {log.thought}
                                        </p>
                                        <p className="text-sm text-slate-700 leading-relaxed bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/50">
                                          {log.message}
                                        </p>
                                      </div>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center p-12 bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-center">
                                <Cpu className="w-12 h-12 text-slate-300 mb-3 animate-pulse" />
                                <p className="font-medium text-slate-600">No active collaboration log.</p>
                                <p className="text-sm text-slate-400 mt-1">Click &apos;Predict Suitable Crop&apos; in inputs to trigger the agent crew!</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    }

                    {/* LEAF DISEASE SCANNER */}
                    {activeTab === "disease" &&
                      <motion.div
                        key="disease"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}>
                        <LeafDiseaseScanner initialCrop={predictedCrop || "Rice"} />
                      </motion.div>
                    }
                  </motion.div>
                }
              </AnimatePresence>
            </div>
          </motion.div>
        }
      </AnimatePresence>

      <ScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        cropData={{ crop: predictionData?.top_prediction?.crop }}
        farmerProfile={{
          identity: user?.name,
          phone: user?.mobile,
          land_size: landSize,
          state: state,
          district: district,
          soil_type: soilType,
          season: season
        }}
      />

      <Chatbot
        weather={weather || {}}
        prediction={prediction || {}}
        forecast={forecastData || {}}
        crop={predictionData?.top_prediction?.crop || predictedCrop || ""}
        state={state || ""}
        district={district || ""}
        marketData={{ bestMarket, markets, marketEconomics, marketRegionalTrends }}
        irrigation={irrigation || {}}
        fertilizer={{ fertilizer, fertilizerRaw, npk }}
      />
    </div>);

}

function AnimatedXai({
  icon: Icon,
  label,
  text,
  value,
  delay = 0





}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-5 border border-emerald-200 flex gap-3 hover:shadow-md transition-shadow">

      <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="text-white" size={20} />
      </div>
      <div className="flex-1">
        <div className="flex items-start justify-between gap-3 mb-1">
          <p className="font-semibold text-emerald-700">{label}</p>
          <span className="text-sm font-semibold text-slate-600">{value}%</span>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-3">{text}</p>
        <div className="w-full bg-emerald-200/70 h-2 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.8, delay: delay + 0.1 }}
            className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600" />
        </div>
      </div>
    </motion.div>);

}