/**
 * useVoiceAssistant – browser Web Speech API hook
 *
 * Provides:
 *  - startListening / stopListening  → Speech-to-Text (STT)
 *  - speak(text, lang)               → Text-to-Speech (TTS)
 *  - stopSpeaking()                  → cancel TTS
 *  - isListening, isSpeaking         → UI state flags
 *  - transcript                      → live partial transcript
 *  - isSupported                     → browser support flag
 *
 * Language code mapping follows the BCP-47 tags that browsers accept.
 */

import { useCallback, useEffect, useRef, useState } from "react";

// Map app language codes → BCP-47 locale tags for Web Speech API
export const LANG_MAP = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
  kn: "kn-IN",
  ta: "ta-IN",
  ml: "ml-IN",
};

/**
 * Automatically detect language from farmer's text/transcript:
 * 1. Native Unicode script check (Devanagari, Telugu, Tamil, Kannada, Malayalam)
 * 2. Romanized / Transliterated farming keywords
 */
export function detectLanguage(text, defaultLang = "en") {
  if (!text || !text.trim()) return defaultLang;

  // 1. Native Unicode scripts (100% deterministic)
  if (/[\u0900-\u097F]/.test(text)) return "hi"; // Hindi (Devanagari)
  if (/[\u0C00-\u0C7F]/.test(text)) return "te"; // Telugu
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta"; // Tamil
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn"; // Kannada
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml"; // Malayalam

  // 2. Tokenize and normalize
  const lower = " " + text.toLowerCase().replace(/[^\w\s]/g, " ") + " ";
  const tokens = (text.toLowerCase().match(/\b\w+\b/g) || []).filter((w) => w.length > 1);

  const teCues = new Set([
    "namaskaram", "namaskaramu", "ela", "yela", "enti", "yenti", "eppudu", "yepudu",
    "entha", "yentha", "ekkada", "yekkada", "cheppandi", "cheppu", "cheppava", "kavali",
    "kavale", "kavalenu", "undi", "yundi", "unnadi", "unnayi", "ledu", "ledhu", "salaha",
    "salahalu", "dhanyavadalu", "bagundi", "bagunda", "emi", "emiti", "nenu", "naaku",
    "meeku", "manaki", "telugu", "telugulo", "eruvu", "eruvulu", "panta", "pantalu",
    "vari", "godhuma", "mirapa", "patti", "prathi", "cheraku", "neeru", "neellu",
    "varsham", "dhara", "dharalu", "mandulu", "pasupu", "chelu", "purugulu", "purugu",
    "tegu", "tegulu", "nela", "nelalu", "veyali", "veyaali", "pettaali", "pettali",
    "pettandi", "thadi", "tadi", "koyyaali", "koyyali", "kotha", "vithanalu", "vithanam"
  ]);

  const hiCues = new Set([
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
  ]);

  const taCues = new Set([
    "vanakkam", "eppadi", "eppadiirukku", "enna", "eppo", "eppothu", "evvalavu", "enga",
    "engae", "sollunga", "sollu", "venum", "vendum", "irukku", "illai", "aama", "nandri",
    "enakku", "ungalukku", "tamil", "tamilil", "uram", "urangal", "payir", "payirgal",
    "nel", "arisi", "thanneer", "tannir", "mazhai", "vilai", "santhai", "marunthu",
    "vithai", "vidhai", "poochi", "noi", "mann", "pasanam"
  ]);

  const knCues = new Set([
    "namaskara", "hege", "hegidhe", "hegide", "yenu", "enu", "yavaga", "avaga", "eshtu",
    "yelli", "elli", "heli", "heliri", "beku", "idhe", "ide", "illa", "dhanyavada",
    "nanage", "nimage", "kannada", "kannadadalli", "gobba", "gobbar", "gobbara", "bele",
    "beleyu", "akki", "bhatta", "godhi", "male", "marukatte", "beleya",
    "oushadhi", "bithane", "bithana", "roga", "keeta", "mannu", "thota", "hola"
  ]);

  const mlCues = new Set([
    "namaskaram", "enganeyanu", "engane", "enthannu", "enth", "enthanu", "eppol", "ethra",
    "evide", "parayu", "parayamo", "venam", "undu", "illa", "nandi", "enikku", "ningalkku",
    "malayalam", "valam", "valangal", "krishi", "nello", "nel", "ari", "vellam", "mazha",
    "vila", "marunnu", "vithu", "roganivarana", "keedangal"
  ]);

  const enWords = new Set([
    "what", "why", "how", "when", "where", "which", "who", "is", "are", "was", "were",
    "can", "could", "will", "would", "should", "the", "this", "that", "these", "those",
    "for", "with", "from", "about", "tell", "give", "explain", "show", "please", "help",
    "price", "prices", "crop", "crops", "fertilizer", "fertilizers", "weather", "forecast",
    "temperature", "rainfall", "rain", "water", "irrigation", "soil", "disease", "pest",
    "market", "mandi", "yield", "hectare", "acre", "profit", "rotation", "hello", "hi",
    "hey", "good", "morning", "afternoon", "evening", "best", "suitable", "grow", "plant",
    "farming", "farmer", "agriculture", "advice", "recommend", "recommendation", "suggest",
    "suggestion", "organic", "treatment", "prevent", "schedule", "dose", "rate", "cost", "ideas"
  ]);

  let scoreTe = 0;
  let scoreHi = 0;
  let scoreTa = 0;
  let scoreKn = 0;
  let scoreMl = 0;
  let scoreEn = 0;

  for (const token of tokens) {
    if (teCues.has(token)) scoreTe++;
    if (hiCues.has(token)) scoreHi++;
    if (taCues.has(token)) scoreTa++;
    if (knCues.has(token)) scoreKn++;
    if (mlCues.has(token)) scoreMl++;
    if (enWords.has(token)) scoreEn++;
  }

  // Check sub-cues in lower string
  for (const cue of teCues) if (lower.includes(` ${cue} `)) scoreTe++;
  for (const cue of hiCues) if (lower.includes(` ${cue} `)) scoreHi++;
  for (const cue of taCues) if (lower.includes(` ${cue} `)) scoreTa++;
  for (const cue of knCues) if (lower.includes(` ${cue} `)) scoreKn++;
  for (const cue of mlCues) if (lower.includes(` ${cue} `)) scoreMl++;

  const scores = { te: scoreTe, hi: scoreHi, ta: scoreTa, kn: scoreKn, ml: scoreMl, en: scoreEn };
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);

  if (sorted[0][1] > 0) {
    return sorted[0][0];
  }

  return defaultLang;
}

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

const speechSynthesis =
  typeof window !== "undefined" ? window.speechSynthesis : null;

export function useVoiceAssistant({ language = "en", onTranscript } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const finalTranscriptRef = useRef("");

  const isSupported = Boolean(SpeechRecognition && speechSynthesis);

  // ── Speech-to-Text ────────────────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      setError("speech_not_supported");
      return;
    }
    if (isListening) return;

    // Cancel any ongoing TTS before listening
    if (speechSynthesis?.speaking) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    setError(null);
    setTranscript("");
    finalTranscriptRef.current = "";

    const recognition = new SpeechRecognition();
    recognition.lang = LANG_MAP[language] || "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      finalTranscriptRef.current += final;
      setTranscript(finalTranscriptRef.current || interim);
    };

    recognition.onerror = (event) => {
      console.warn("[VoiceAssistant] STT error:", event.error);
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(event.error);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      const finalText = finalTranscriptRef.current.trim();
      if (finalText && typeof onTranscript === "function") {
        onTranscript(finalText);
      }
      setTranscript("");
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isListening, language, onTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // ── Text-to-Speech ────────────────────────────────────────────────────────

  const speak = useCallback(
    (text, lang) => {
      if (!speechSynthesis || !text) return;

      // Cancel previous utterance
      if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
      }

      // Auto-detect target language if not explicitly provided
      const targetLang = lang || detectLanguage(text, language);
      const targetLocale = LANG_MAP[targetLang] || "en-IN";

      // Strip markdown symbols from text so it sounds natural
      const cleanText = text
        .replace(/\*\*(.*?)\*\*/g, "$1")    // bold
        .replace(/\*(.*?)\*/g, "$1")         // italic
        .replace(/`(.*?)`/g, "$1")           // code
        .replace(/#{1,6}\s/g, "")            // headings
        .replace(/\n{2,}/g, ". ")            // paragraph breaks
        .replace(/\n/g, " ")                 // line breaks
        .replace(/\s{2,}/g, " ")             // extra spaces
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLocale;
      utterance.rate = 0.92;
      utterance.pitch = 1;
      utterance.volume = 1;

      // Select best matching voice from browser speech synthesis
      try {
        const voices = speechSynthesis.getVoices?.() || [];
        const matchedVoice = voices.find(
          (v) =>
            v.lang === targetLocale ||
            v.lang.toLowerCase().replace(/_/g, "-") === targetLocale.toLowerCase() ||
            v.lang.toLowerCase().startsWith(targetLang.toLowerCase())
        );
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
      } catch (e) {
        console.warn("[VoiceAssistant] Voice selection error:", e);
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      utteranceRef.current = utterance;
      speechSynthesis.speak(utterance);
    },
    [language]
  );

  const stopSpeaking = useCallback(() => {
    if (speechSynthesis?.speaking) {
      speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      speechSynthesis?.cancel();
    };
  }, []);

  return {
    isSupported,
    isListening,
    isSpeaking,
    transcript,
    error,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
