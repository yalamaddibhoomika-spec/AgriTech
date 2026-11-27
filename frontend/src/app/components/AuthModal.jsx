import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User, Lock, Phone, Mail, MapPin, Globe, Save, LogOut, Check, X, ShieldCheck, Sprout, LogIn, ArrowRightLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { stateDistrictData } from "../../data/india-states-districts";

export const AuthModal = ({ isOpen, onClose, onApplyPreferences, onNavigateToLogin }) => {
  const { user, preferences, login, logout, updatePreferences } = useAuth();
  
  const [activeTab, setActiveTab] = useState("login");
  const [identity, setIdentity] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Farmer");

  // Farm preference form state
  const [prefState, setPrefState] = useState(preferences?.state || "");
  const [prefDistrict, setPrefDistrict] = useState(preferences?.district || "");
  const [prefSoil, setPrefSoil] = useState(preferences?.soil_type || "");
  const [prefLandSize, setPrefLandSize] = useState(preferences?.land_size || "");
  const [prefLanguage, setPrefLanguage] = useState(preferences?.language || "en");
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.name) setIdentity(user.name);
      if (user.phone || user.mobile) setPhone(user.phone || user.mobile);
      if (user.role) setRole(user.role);
    }
    if (preferences) {
      if (preferences.state) setPrefState(preferences.state);
      if (preferences.district) setPrefDistrict(preferences.district);
      if (preferences.soil_type) setPrefSoil(preferences.soil_type);
      if (preferences.land_size) setPrefLandSize(preferences.land_size);
      if (preferences.language) setPrefLanguage(preferences.language);
    }
  }, [user, preferences]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const profile = {
      state: prefState,
      district: prefDistrict,
      soil_type: prefSoil,
      land_size: prefLandSize,
      language: prefLanguage
    };
    
    await login({ identity, phone, mobile: phone, role, profile });
    if (onApplyPreferences) {
      onApplyPreferences(profile);
    }
    onClose();
  };

  const handleSavePreferencesOnly = (e) => {
    e.preventDefault();
    const updated = updatePreferences({
      state: prefState,
      district: prefDistrict,
      soil_type: prefSoil,
      land_size: prefLandSize,
      language: prefLanguage
    });
    
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    
    if (onApplyPreferences) {
      onApplyPreferences(updated);
    }
  };

  const availableDistricts = prefState && stateDistrictData[prefState] 
    ? stateDistrictData[prefState].districts 
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
              <Sprout className="w-7 h-7 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-xl font-bold">SmartAgriculture Profile</h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                Save your location & language preferences to skip setup next time
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-2 mt-6 bg-emerald-800/40 p-1.5 rounded-xl text-xs font-medium">
            <button
              onClick={() => setActiveTab("login")}
              className={`flex-1 py-2 rounded-lg transition-all text-center ${
                activeTab === "login" ? "bg-white text-emerald-900 shadow-sm font-semibold" : "text-emerald-100 hover:text-white"
              }`}
            >
              {user ? "Account Session" : "Farmer Login"}
            </button>
            <button
              onClick={() => setActiveTab("preferences")}
              className={`flex-1 py-2 rounded-lg transition-all text-center ${
                activeTab === "preferences" ? "bg-white text-emerald-900 shadow-sm font-semibold" : "text-emerald-100 hover:text-white"
              }`}
            >
              Saved Preferences
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6">
          {activeTab === "login" ? (
            user ? (
              <div className="space-y-4 text-center py-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{user.name}</h3>
                  <p className="text-xs text-slate-500">{user.email || user.phone || "Farmer Account"}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold">
                    Role: {user.role}
                  </span>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      logout(false);
                      setIdentity("");
                      setPhone("");
                      setRole("Farmer");
                      if (onNavigateToLogin) {
                        onNavigateToLogin();
                      } else {
                        setActiveTab("login");
                      }
                    }}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-4 h-4" /> Sign In to Another Account
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab("preferences")}
                      className="flex-1 py-2.5 px-4 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-sm font-medium transition-all cursor-pointer"
                    >
                      Edit Farm Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logout(false);
                        // Clear form fields so a new account can be entered immediately
                        setIdentity("");
                        setPhone("");
                        setRole("Farmer");
                        setActiveTab("login");
                      }}
                      className="py-2.5 px-4 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Mobile Phone or Email
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={identity}
                      onChange={(e) => {
                        const val = e.target.value;
                        // If user is typing numbers (not an email with @), sanitize non-digits and cap at 10 digits
                        if (/^\d*$/.test(val.replace(/\D/g, "")) && !val.includes("@")) {
                          setIdentity(val.replace(/\D/g, "").slice(0, 10));
                        } else {
                          setIdentity(val);
                        }
                      }}
                      placeholder="e.g. 9876543210 or farmer@agrisen.in"
                      className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:ring-2 outline-none ${
                        !identity.includes("@") && identity.length > 0 && (identity.length < 10 || !/^[6-9]\d{9}$/.test(identity))
                          ? "border-rose-400 focus:ring-rose-500 bg-rose-50/20"
                          : "border-slate-200 focus:ring-emerald-500"
                      }`}
                    />
                  </div>
                  {!identity.includes("@") && identity.length > 0 && identity.length < 10 && (
                    <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                      ⚠️ Mobile number must be 10 digits ({identity.length}/10)
                    </p>
                  )}
                  {!identity.includes("@") && identity.length === 10 && !/^[6-9]\d{9}$/.test(identity) && (
                    <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                      ⚠️ Mobile number must start with 6, 7, 8, or 9
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Select Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="Farmer">🌾 Farmer / Agriculture Owner</option>
                    <option value="Agronomist">🔬 Agronomist / Advisor</option>
                    <option value="Researcher">📚 Researcher / Academic</option>
                  </select>
                </div>

                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-xs text-emerald-800 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Logging in will automatically save your farm location & language settings on this browser for future visits.</span>
                </div>

                <button
                  type="submit"
                  disabled={!identity.includes("@") && identity.length > 0 && (identity.length < 10 || !/^[6-9]\d{9}$/.test(identity))}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4" /> Save Account & Login
                </button>

                {onNavigateToLogin && (
                  <div className="pt-2 text-center border-t border-slate-100">
                    <button
                      type="button"
                      onClick={onNavigateToLogin}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Open Dedicated Login Page
                    </button>
                  </div>
                )}
              </form>
            )
          ) : (
            <form onSubmit={handleSavePreferencesOnly} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">State</label>
                  <select
                    value={prefState}
                    onChange={(e) => {
                      setPrefState(e.target.value);
                      setPrefDistrict("");
                    }}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  >
                    <option value="">Select State</option>
                    {Object.keys(stateDistrictData).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">District</label>
                  <select
                    value={prefDistrict}
                    onChange={(e) => setPrefDistrict(e.target.value)}
                    disabled={!prefState}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none bg-white disabled:bg-slate-50"
                  >
                    <option value="">Select District</option>
                    {availableDistricts.map((dst) => (
                      <option key={dst} value={dst}>{dst}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Soil Type</label>
                  <select
                    value={prefSoil}
                    onChange={(e) => setPrefSoil(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  >
                    <option value="">Select Soil</option>
                    <option value="Loamy">Loamy</option>
                    <option value="Clay">Clay</option>
                    <option value="Sandy">Sandy</option>
                    <option value="Black">Black Soil</option>
                    <option value="Red">Red Soil</option>
                    <option value="Alluvial">Alluvial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Land Size (Acres)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={prefLandSize}
                    onChange={(e) => setPrefLandSize(e.target.value)}
                    placeholder="e.g. 5"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Default Language</label>
                <select
                  value={prefLanguage}
                  onChange={(e) => setPrefLanguage(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="mr">मराठी (Marathi)</option>
                  <option value="pa">ਪੰਜਾਬੀ (Punjabi)</option>
                </select>
              </div>

              {saveSuccess && (
                <div className="p-2.5 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" /> Preferences saved! The app will automatically open with these settings.
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save Default Preferences
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
