import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Phone,
  Lock,
  ArrowRight,
  ArrowLeft,
  Sprout,
  ShieldCheck,
  Eye,
  EyeOff,
  LogIn,
  UserCheck,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

const ROLES = [
  { value: "Farmer", label: "🌾 Farmer / Agriculture Owner" },
  { value: "Agronomist", label: "🔬 Agronomist / Advisor" },
  { value: "Researcher", label: "📚 Researcher / Academic" },
];

const HIGHLIGHTS = [
  { icon: "🌦️", label: "Weather Forecast" },
  { icon: "🌱", label: "Crop Intelligence" },
  { icon: "💹", label: "Live Mandi Prices" },
  { icon: "🔬", label: "Leaf Disease AI" },
];

export const LoginPage = ({
  onLogin,
  onSkip,
  onBack,
  loginName,
  setLoginName,
  loginMobile,
  setLoginMobile,
  loginPassword,
  setLoginPassword,
}) => {
  const [tab, setTab] = useState("login");
  const [role, setRole] = useState("Farmer");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mobileValid = loginMobile.length === 10 && /^[6-9]\d{9}$/.test(loginMobile);
  const mobileError =
    loginMobile.length > 0 && !mobileValid
      ? loginMobile.length < 10
        ? `Mobile number must be 10 digits (${loginMobile.length}/10)`
        : "Mobile number must start with 6, 7, 8, or 9"
      : null;

  const handleLogin = async (e) => {
    e.preventDefault();
    if (mobileError) return;
    setIsSubmitting(true);
    try {
      await onLogin({
        identity: loginName || "Farmer",
        phone: loginMobile || "9876543210",
        mobile: loginMobile || "9876543210",
        password: loginPassword || "password",
        role,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuest = (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      onSkip();
      setIsSubmitting(false);
    }, 250);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-100 flex flex-col justify-center items-center px-4 py-12 relative">
      {/* Top Bar Navigation */}
      <div className="w-full max-w-xl flex items-center justify-between mb-6">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 bg-white/80 hover:bg-white text-slate-600 hover:text-emerald-700 rounded-xl text-xs font-semibold shadow-sm border border-slate-200/80 backdrop-blur-sm transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : <div />}

        <button
          type="button"
          onClick={onSkip}
          className="text-xs text-slate-500 hover:text-emerald-700 font-medium transition-colors cursor-pointer"
        >
          Skip &amp; Continue as Guest →
        </button>
      </div>

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl p-8 md:p-10 border border-slate-100 relative overflow-hidden"
      >
        {/* Subtle decorative background glow */}
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-emerald-100/70 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-44 h-44 bg-teal-100/70 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20 text-white">
            <Sprout className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-emerald-800 tracking-tight">
            SmartAgriculture
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1.5">
            AI-Powered Precision Agriculture &amp; Advisory Platform
          </p>

          {/* Mode Switcher Tabs */}
          <div className="flex bg-slate-100 p-1.5 rounded-2xl max-w-xs mx-auto mt-6 border border-slate-200/60">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tab === "login"
                  ? "bg-white text-emerald-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Farmer Login</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("guest")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tab === "guest"
                  ? "bg-white text-emerald-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Guest Access</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="relative z-10">
          <AnimatePresence mode="wait">
            {tab === "login" ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      id="login-name-input"
                      type="text"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/60 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      id="login-mobile-input"
                      type="tel"
                      value={loginMobile}
                      maxLength={10}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setLoginMobile(cleaned);
                      }}
                      placeholder="e.g. 9876543210 (10 digits)"
                      className={`w-full pl-10 pr-4 py-3 bg-slate-50/60 hover:bg-white focus:bg-white border rounded-xl text-sm focus:ring-2 outline-none transition-all ${
                        mobileError
                          ? "border-rose-400 focus:ring-rose-500 bg-rose-50/20"
                          : "border-slate-200 focus:ring-emerald-500"
                      }`}
                    />
                  </div>
                  {mobileError && (
                    <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                      ⚠️ {mobileError}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      id="login-password-input"
                      type={showPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-11 py-3 bg-slate-50/60 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Account Role */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50/60 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all cursor-pointer text-slate-700"
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>

                {/* Info badge */}
                <div className="p-3 bg-emerald-50/80 border border-emerald-100 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Signing in saves your farm profile, state, district, and crop preferences for future sessions.</span>
                </div>

                {/* Submit button */}
                <div className="pt-2">
                  <button
                    id="submit-login-btn"
                    type="submit"
                    disabled={isSubmitting || Boolean(mobileError)}
                    className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-slate-300 disabled:to-slate-400 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <span>Signing In...</span>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        <span>Sign In to Account</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="guest-panel"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-2xl p-5">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Quick Guest Access</span>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Explore all smart farming tools immediately without creating an account. Your session and inputs will be stored locally on this device.
                  </p>
                </div>

                <div className="space-y-2 py-2">
                  {[
                    "AI Crop Recommendation & Suitability Analysis",
                    "Hyperlocal 7-Day Weather & Rainfall Forecasts",
                    "Live Mandi Market Commodity Pricing",
                    "AI Leaf Disease Detection Scanner",
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2.5 text-xs text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    id="guest-submit-btn"
                    type="button"
                    onClick={handleGuest}
                    disabled={isSubmitting}
                    className="w-full py-3.5 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white font-semibold rounded-xl text-sm shadow-lg shadow-slate-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Continue to Farm Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setTab("login")}
                    className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold transition-colors cursor-pointer"
                  >
                    ← Want to sign in with an account? Click here
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Feature Highlights Footer */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center mb-3">
            Integrated Agricultural Intelligence
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {HIGHLIGHTS.map((h) => (
              <div
                key={h.label}
                className="flex items-center justify-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl py-2 px-2 text-center"
              >
                <span className="text-sm">{h.icon}</span>
                <span className="text-[11px] font-medium text-slate-600 truncate">{h.label}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Footer Tagline */}
      <div className="text-center mt-6 text-xs text-slate-500 flex items-center gap-2">
        <Sprout className="w-3.5 h-3.5 text-emerald-600" />
        <span>Empowering farmers with AI-guided agricultural precision</span>
      </div>
    </div>
  );
};
