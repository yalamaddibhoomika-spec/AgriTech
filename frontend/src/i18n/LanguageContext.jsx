import { createContext, useContext, useEffect, useMemo, useState } from "react";
import en from "./translations/en.json";
import crops from "./translations/crops.json";
import districts from "./translations/districts.json";
import irrigation from "./translations/irrigation.json";
import seasons from "./translations/seasons.json";
import soils from "./translations/soils.json";
import states from "./translations/states.json";
import xai from "./translations/xai.json";
import hi from "./translations/hi.json";
import kn from "./translations/kn.json";
import ml from "./translations/ml.json";
import ta from "./translations/ta.json";
import te from "./translations/te.json";

const STORAGE_KEY = "smartagriculture_language";
const FALLBACK_LANGUAGE = "en";

const resources = {
  en,
  te,
  hi,
  kn,
  ta,
  ml,
};

const entityResources = {
  states,
  districts,
  crops,
  soils,
  seasons,
};

const structuredResources = {
  xai,
  irrigation,
};

export const supportedLanguages = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "ta", label: "தமிழ்" },
  { code: "ml", label: "മലയാളം" },
];

const LanguageContext = createContext(null);

const isBrowser = typeof window !== "undefined";

const getStoredLanguage = () => {
  if (!isBrowser) return FALLBACK_LANGUAGE;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return resources[stored] ? stored : FALLBACK_LANGUAGE;
};

const humanizeKey = (key) =>
  String(key || "")
    .replace(/[_.-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase()) || FALLBACK_LANGUAGE;

const cleanCropName = (value) =>
  String(value ?? "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();

const resolvePath = (source, path) => {
  if (!source || !path) return undefined;
  return String(path)
    .split(".")
    .reduce((accumulator, segment) => (accumulator && accumulator[segment] !== undefined ? accumulator[segment] : undefined), source);
};

const getLocalizedText = (value, language) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") return value;
  return value[language] || value.en || Object.values(value).find((item) => typeof item === "string" && item) || undefined;
};

const getEntityValue = (group, value, language) => {
  const normalized = cleanCropName(value);
  if (!normalized) return normalized;

  const source = entityResources[group]?.[normalized];
  const translated = group === "crops"
    ? getLocalizedText(source?.name, language)
    : getLocalizedText(source, language);
  return translated || normalized;
};

const getStructuredValue = (group, key, field, language) => {
  const source = structuredResources[group]?.[key]?.[field];
  const translated = getLocalizedText(source, language);
  return translated || humanizeKey(key);
};

const createExactTranslator = (dictionary) => (key) => {
  const currentValue = resolvePath(dictionary, key);
  if (currentValue !== undefined && currentValue !== null && currentValue !== "") {
    return currentValue;
  }

  const fallbackValue = resolvePath(en, key);
  if (fallbackValue !== undefined && fallbackValue !== null && fallbackValue !== "") {
    return fallbackValue;
  }

  return humanizeKey(key);
};

const lookupMapValue = (dictionary, group, value) => {
  const exactValue = resolvePath(dictionary?.[group], value);
  if (exactValue !== undefined && exactValue !== null && exactValue !== "") {
    return exactValue;
  }

  const fallbackValue = resolvePath(en?.[group], value);
  if (fallbackValue !== undefined && fallbackValue !== null && fallbackValue !== "") {
    return fallbackValue;
  }

  return value;
};

const createCompoundTranslator = (dictionary, language) => (value) => {
  const raw = cleanCropName(value);
  if (!raw) return raw;

  const exactCrops = getEntityValue("crops", raw, language);
  if (exactCrops !== raw) return exactCrops;
  const exactStates = getEntityValue("states", raw, language);
  if (exactStates !== raw) return exactStates;
  const exactDistricts = getEntityValue("districts", raw, language);
  if (exactDistricts !== raw) return exactDistricts;
  const exactSoils = getEntityValue("soils", raw, language);
  if (exactSoils !== raw) return exactSoils;
  const exactSeasons = getEntityValue("seasons", raw, language);
  if (exactSeasons !== raw) return exactSeasons;

  const separators = /\s*(→|\+|\/|,|&|and)\s*/i;
  if (separators.test(raw)) {
    return raw
      .split(separators)
      .map((part) => {
        if (!part || separators.test(part)) return part;
        const trimmed = cleanCropName(part);
        if (!trimmed) return trimmed;
        return (
          getEntityValue("crops", trimmed, language) ||
          getEntityValue("states", trimmed, language) ||
          getEntityValue("districts", trimmed, language) ||
          getEntityValue("soils", trimmed, language) ||
          getEntityValue("seasons", trimmed, language) ||
          createExactTranslator(dictionary)(trimmed)
        );
      })
      .join(" ")
      .replace(/\s*\+\s*/g, " + ")
      .replace(/\s*→\s*/g, " → ")
      .replace(/\s*,\s*/g, ", ")
      .replace(/\s*&\s*/g, " & ")
      .replace(/\s+and\s+/gi, " and ")
      .trim();
  }

  return createExactTranslator(dictionary)(raw);
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(getStoredLanguage);

  useEffect(() => {
    if (!isBrowser) return;
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const dictionary = resources[language] || en;

  const value = useMemo(() => {
    const t = createExactTranslator(dictionary);
    const translateCompound = createCompoundTranslator(dictionary, language);
    const resetLanguage = () => {
      if (!isBrowser) return;
      window.localStorage.removeItem(STORAGE_KEY);
      setLanguage(FALLBACK_LANGUAGE);
      document.documentElement.lang = FALLBACK_LANGUAGE;
    };

    const translateValue = (group, value) => getEntityValue(group, value, language);
    const translateCropDescription = (crop) => getLocalizedText(entityResources.crops?.[cleanCropName(crop)]?.description, language) || cleanCropName(crop);
    const translateStructured = (group, key, field) => getStructuredValue(group, key, field, language);

    return {
      language,
      changeLanguage: setLanguage,
      setLanguage,
      resetLanguage,
      t,
      translateCompound,
      cleanCropName,
      translateValue,
      translateCropDescription,
      translateStructured,
      translateCrop: (crop) => translateValue("crops", crop),
      translateState: (state) => translateValue("states", state),
      translateDistrict: (district) => translateValue("districts", district),
      translateSoil: (soil) => translateValue("soils", soil),
      translateSeason: (season) => translateValue("seasons", season),
      supportedLanguages,
    };
  }, [dictionary, language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguageContext = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguageContext must be used within a LanguageProvider");
  }
  return context;
};

export { getStoredLanguage };
export { cleanCropName };
