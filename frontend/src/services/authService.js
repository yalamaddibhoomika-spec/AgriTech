import { loginUserApi, updateProfileApi } from "./apiService";

const AUTH_KEY = "agrisen_auth_user";
const PROFILE_KEY = "agrisen_farmer_profile";

export const authService = {
  // Get currently logged-in user or guest
  getUser() {
    try {
      const data = localStorage.getItem(AUTH_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error("Error reading auth state:", e);
      return null;
    }
  },

  // Save authenticated user session
  setUser(user) {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    } catch (e) {
      console.error("Error saving auth state:", e);
    }
  },

  // Get saved farmer profile preferences (location, soil, language, etc.)
  getPreferences() {
    try {
      const data = localStorage.getItem(PROFILE_KEY);
      if (data) return JSON.parse(data);
      
      // Fallback check on old keys
      const legacyLang = localStorage.getItem("agrisen_language") || localStorage.getItem("smartagriculture_language");
      return legacyLang ? { language: legacyLang } : null;
    } catch (e) {
      console.error("Error reading farmer profile:", e);
      return null;
    }
  },

  // Save farmer profile preferences
  savePreferences(prefs) {
    try {
      const existing = this.getPreferences() || {};
      const updated = { ...existing, ...prefs, updatedAt: new Date().toISOString() };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
      
      if (prefs.language) {
        localStorage.setItem("agrisen_language", prefs.language);
      }

      // Sync to backend MongoDB database
      const user = this.getUser();
      if (user?.id) {
        updateProfileApi({
          user_id: user.id,
          state: updated.state,
          district: updated.district,
          soil_type: updated.soil_type,
          land_size: updated.land_size,
          language: updated.language
        }).catch(err => console.warn("Backend DB profile sync warning:", err));
      }

      return updated;
    } catch (e) {
      console.error("Error saving farmer profile:", e);
      return null;
    }
  },

  // Perform quick login or guest login with phone / email & sync to MongoDB
  async login({ identity, password, phone, mobile, role = "Farmer", profile = {} }) {
    const userPhone = phone || mobile || (identity && !identity.includes("@") ? identity : null);
    const userName = identity ? (identity.includes("@") ? identity.split("@")[0] : identity) : (userPhone ? `Farmer (${String(userPhone).slice(-4)})` : "Registered Farmer");

    let user = {
      id: "usr_" + Math.random().toString(36).substring(2, 9),
      name: userName,
      email: identity?.includes("@") ? identity : null,
      phone: userPhone,
      mobile: userPhone,
      role,
      isLoggedIn: true,
      token: "jwt_agrisen_" + Date.now(),
    };

    // Store in backend MongoDB database asynchronously
    try {
      const apiRes = await loginUserApi({
        identity: identity || userName,
        phone: userPhone,
        mobile: userPhone,
        password,
        role,
        profile
      });
      if (apiRes?.user?.id) {
        user = { ...user, id: apiRes.user.id, ...apiRes.user, isLoggedIn: true };
      }
    } catch (err) {
      console.warn("Backend MongoDB login sync warning:", err);
    }

    this.setUser(user);
    if (Object.keys(profile).length > 0) {
      this.savePreferences(profile);
    }
    return user;
  },

  // Logout user (optionally keep farm preferences for quick re-login)
  logout(clearPreferences = false) {
    localStorage.removeItem(AUTH_KEY);
    if (clearPreferences) {
      localStorage.removeItem(PROFILE_KEY);
    }
  }
};
