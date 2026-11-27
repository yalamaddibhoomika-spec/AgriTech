import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageCircle, ArrowRight, Mic, MicOff, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { getChatResponse } from "../../services/apiService";
import { useVoiceAssistant, detectLanguage } from "../hooks/useVoiceAssistant";

const LANGUAGE_NAMES = {
  en: "English",
  hi: "हिन्दी",
  te: "తెలుగు",
  ta: "தமிழ்",
  kn: "ಕನ್ನಡ",
  ml: "മലയാളം",
};

export function Chatbot({
  weather = {},
  prediction = {},
  forecast = {},
  crop = "",
  state = "",
  district = "",
  marketData = {},
  irrigation = {},
  fertilizer = {},
}) {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);

  // Automatically determine the initial language:
  // Use app language directly if set, or fallback to saved preference, or 'en'
  const resolveFarmerLanguage = useCallback(() => {
    if (language) return language;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("smartagriculture_language");
      if (saved) return saved;
    }
    return "en";
  }, [language]);

  const [voiceLang, setVoiceLang] = useState(resolveFarmerLanguage);
  const [messages, setMessages] = useState([
    { role: "bot", text: t("chat_greeting"), language: language || "en" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const currentLang = language || "en";

  // Sync voice language whenever app language changes (including English, Hindi, Telugu, etc.)
  useEffect(() => {
    if (language) {
      setVoiceLang(language);
    }
  }, [language]);

  const quickPrompts = [
    t("low_rainfall_crops"),
    t("irrigation_advice"),
    t("fertilizer_for_rice"),
    t("market_price_trends"),
    t("crop_rotation_ideas"),
  ];

  // ── Voice Assistant ─────────────────────────────────────────────────────
  const handleTranscript = useCallback((text) => {
    // Auto-send the spoken message in farmer's language
    sendMessage(text);
  }, [voiceLang]); // eslint-disable-line react-hooks/exhaustive-deps

  const {
    isSupported: voiceSupported,
    isListening,
    isSpeaking,
    transcript,
    error: voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceAssistant({ language: voiceLang, onTranscript: handleTranscript });

  // ── Scroll to bottom ────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ── External chat event listener ────────────────────────────────────────
  useEffect(() => {
    const handleExternalChat = (e) => {
      setOpen(true);
      if (e.detail?.query) {
        sendMessage(e.detail.query);
      }
    };
    window.addEventListener("agrisen:open_chat", handleExternalChat);
    return () => window.removeEventListener("agrisen:open_chat", handleExternalChat);
  }, []);

  // Stop speaking when chat is closed
  useEffect(() => {
    if (!open) stopSpeaking();
  }, [open, stopSpeaking]);

  // Focus input when chat opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  // ── Send message ────────────────────────────────────────────────────────
  const sendMessage = async (presetMessage) => {
    const rawMessage = typeof presetMessage === "string" ? presetMessage : input;
    const message = (rawMessage || "").trim();
    if (!message || loading) return;

    // Automatically detect the language in which farmer asks question
    const queryLang = detectLanguage(message, "en");
    setVoiceLang(queryLang);

    console.log("CHAT REQUEST:", message, "Auto-detected farmer language:", queryLang);
    setMessages((prev) => [...prev, { role: "user", text: message, language: queryLang }]);
    setInput("");
    setLoading(true);

    try {
      const response = await getChatResponse({
        message,
        weather,
        prediction,
        forecast,
        crop,
        state,
        district,
        market_data: marketData,
        irrigation_data: irrigation,
        fertilizer_data: fertilizer,
        language: queryLang,
      });
      console.log("CHAT RESPONSE:", response);
      const botText = response?.message || response?.response || t("chat_error");
      const respLang = response?.language || queryLang;
      setVoiceLang(respLang);

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: botText,
          agent_logs: response?.agent_logs || [],
          language: respLang,
        },
      ]);

      // Auto-speak bot response in the SAME language the farmer asked the question in!
      if (autoSpeak && voiceSupported) {
        speak(botText, respLang);
      }
    } catch (error) {
      console.log("CHAT RESPONSE:", error);
      const errText = t("chat_error");
      setMessages((prev) => [...prev, { role: "bot", text: errText, language: queryLang }]);
      if (autoSpeak && voiceSupported) speak(errText, queryLang);
    } finally {
      setLoading(false);
    }
  };

  // ── Mic button toggle ───────────────────────────────────────────────────
  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // ── TTS toggle for last bot message ────────────────────────────────────
  const handleSpeakLastResponse = () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    const lastBot = [...messages].reverse().find((m) => m.role === "bot");
    if (lastBot) {
      const targetLang = lastBot.language || detectLanguage(lastBot.text, voiceLang);
      speak(lastBot.text, targetLang);
    }
  };

  const showQuickPrompts = true;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-4 w-80 md:w-96 h-[560px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col"
          >
            {/* ── Header ── */}
            <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white p-4 flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-lg">{t("chat_assistant_title")}</p>
                <p className="text-sm text-emerald-100">{t("chat_assistant_subtitle")}</p>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-100/90 font-normal">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Auto-detects farmer's language</span>
                </div>
              </div>

              {/* Voice controls in header */}
              {voiceSupported && (
                <div className="flex items-center gap-1.5 mt-0.5 flex-shrink-0">
                  {/* Auto-speak toggle */}
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => { setAutoSpeak((v) => !v); stopSpeaking(); }}
                    title={autoSpeak ? t("voice_autospeak_on") : t("voice_autospeak_off")}
                    className={`p-1.5 rounded-full transition-all ${
                      autoSpeak
                        ? "bg-white/25 hover:bg-white/35"
                        : "bg-white/10 hover:bg-white/20 opacity-60"
                    }`}
                  >
                    {autoSpeak ? (
                      <Volume2 className="w-4 h-4 text-white" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-white" />
                    )}
                  </motion.button>

                  {/* Speak last response button */}
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={handleSpeakLastResponse}
                    title={isSpeaking ? t("voice_stop_speaking") : t("voice_read_response")}
                    className={`p-1.5 rounded-full transition-all ${
                      isSpeaking
                        ? "bg-amber-400/80 hover:bg-amber-400"
                        : "bg-white/15 hover:bg-white/25"
                    }`}
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-4 h-4 text-white" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-white/80" />
                    )}
                  </motion.button>
                </div>
              )}
            </div>

            {/* ── Voice listening indicator ── */}
            <AnimatePresence>
              {isListening && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      {/* Animated waveform bars */}
                      <div className="flex items-end gap-0.5 h-5 flex-shrink-0">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <motion.div
                            key={i}
                            className="w-1 bg-emerald-500 rounded-full"
                            animate={{ height: ["40%", "100%", "40%"] }}
                            transition={{
                              duration: 0.7,
                              repeat: Infinity,
                              delay: i * 0.1,
                              ease: "easeInOut",
                            }}
                            style={{ height: "40%" }}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-emerald-700 font-medium truncate">
                        {transcript || t("voice_listening")}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex-shrink-0">
                      {transcript ? (LANGUAGE_NAMES[detectLanguage(transcript, voiceLang)] || "Listening") : (LANGUAGE_NAMES[voiceLang] || "Auto")}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Messages ── */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, index) => (
                <div
                  key={`${msg.role}-${index}`}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] p-3.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-sm"
                        : "bg-slate-100 text-slate-800 border border-slate-200/60 shadow-sm"
                    }`}
                  >
                    {msg.role === "user" ? (
                      msg.text
                    ) : (
                      <div className="space-y-1.5">
                        {msg.text.split("\n").map((line, lIdx) => {
                          if (!line.trim()) return <div key={lIdx} className="h-1" />;

                          const parts = [];
                          let lastIdx = 0;
                          const regex = /(\*\*(.*?)\*\*|`(.*?)`)/g;
                          let match;
                          let keyCounter = 0;

                          while ((match = regex.exec(line)) !== null) {
                            if (match.index > lastIdx) {
                              parts.push(line.substring(lastIdx, match.index));
                            }
                            if (match[1].startsWith && match[1].startsWith("**")) {
                              parts.push(
                                <strong key={keyCounter++} className="font-semibold text-emerald-900">
                                  {match[2]}
                                </strong>
                              );
                            } else if (match[2]) {
                              parts.push(
                                <strong key={keyCounter++} className="font-semibold text-slate-900">
                                  {match[2]}
                                </strong>
                              );
                            } else if (match[3]) {
                              parts.push(
                                <code key={keyCounter++} className="bg-emerald-100 text-emerald-800 font-mono text-xs px-1.5 py-0.5 rounded border border-emerald-200">
                                  {match[3]}
                                </code>
                              );
                            }
                            lastIdx = regex.lastIndex;
                          }
                          if (lastIdx < line.length) {
                            parts.push(line.substring(lastIdx));
                          }

                          return (
                            <p key={lIdx} className="leading-relaxed">
                              {parts.length > 0 ? parts : line}
                            </p>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Per-message speak button for bot messages */}
                  {msg.role === "bot" && voiceSupported && (
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => speak(msg.text, msg.language || detectLanguage(msg.text, voiceLang))}
                      className="mt-1 flex items-center gap-1 text-xs text-slate-400 hover:text-emerald-600 transition-colors"
                      title={t("voice_read_response")}
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{t("voice_listen")}</span>
                      {msg.language && msg.language !== "en" && (
                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded">
                          {LANGUAGE_NAMES[msg.language] || msg.language.toUpperCase()}
                        </span>
                      )}
                    </motion.button>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 p-3 rounded-2xl text-sm text-slate-500">
                    {t("thinking")}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* ── Voice not supported notice ── */}
            {!voiceSupported && (
              <div className="px-4 py-1.5 bg-amber-50 border-t border-amber-100">
                <p className="text-xs text-amber-700">{t("voice_not_supported")}</p>
              </div>
            )}

            {/* ── Input area ── */}
            <div className="p-4 border-t border-slate-100">
              {showQuickPrompts && (
                <div className="mb-3 max-h-24 overflow-y-auto">
                  <div className="flex gap-2 overflow-x-auto whitespace-nowrap py-2 scroll-smooth">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        disabled={loading}
                        className="flex-shrink-0 bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm hover:bg-green-200 transition-all duration-200 cursor-pointer disabled:opacity-60"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 items-center">
                {/* Mic button */}
                {voiceSupported && (
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={handleMicClick}
                    disabled={loading}
                    title={isListening ? t("voice_stop_listening") : t("voice_start_listening")}
                    className={`relative flex-shrink-0 p-3 rounded-xl transition-all disabled:opacity-50 ${
                      isListening
                        ? "bg-red-500 text-white shadow-lg shadow-red-200"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                    }`}
                  >
                    {/* Pulsing ring when listening */}
                    {isListening && (
                      <motion.span
                        className="absolute inset-0 rounded-xl bg-red-400 opacity-40"
                        animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0, 0.4] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                      />
                    )}
                    {isListening ? (
                      <MicOff className="w-5 h-5 relative z-10" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </motion.button>
                )}

                <input
                  ref={inputRef}
                  type="text"
                  value={isListening ? transcript : input}
                  onChange={(e) => !isListening && setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !isListening && sendMessage()}
                  placeholder={isListening ? t("voice_listening") : t("chat_placeholder")}
                  readOnly={isListening}
                  className={`flex-1 p-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm transition-all ${
                    isListening
                      ? "border-emerald-400 bg-emerald-50 text-emerald-800 placeholder-emerald-400"
                      : "border-slate-200 bg-white"
                  }`}
                />

                <button
                  onClick={() => sendMessage()}
                  disabled={loading || isListening}
                  className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white p-3 rounded-xl hover:from-emerald-700 hover:to-emerald-800 transition-all disabled:opacity-60"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              {/* Voice error message */}
              {voiceError && voiceError !== "no-speech" && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-2 text-xs text-red-500 text-center"
                >
                  {t("voice_error_generic")}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((prev) => !prev)}
        className="bg-gradient-to-br from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white p-4 rounded-full shadow-2xl transition-all"
      >
        <MessageCircle className="w-6 h-6" />
      </motion.button>
    </div>
  );
}
