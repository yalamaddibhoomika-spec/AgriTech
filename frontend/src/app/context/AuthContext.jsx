import React, { createContext, useContext, useState, useEffect } from "react";
import { authService } from "../../services/authService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getUser());
  const [preferences, setPreferences] = useState(() => authService.getPreferences());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    // Sync state on load
    const currentUser = authService.getUser();
    const currentPrefs = authService.getPreferences();
    if (currentUser) setUser(currentUser);
    if (currentPrefs) setPreferences(currentPrefs);
  }, []);

  const login = async (loginData) => {
    const loggedUser = await authService.login(loginData);
    setUser(loggedUser);
    const updatedPrefs = authService.getPreferences();
    setPreferences(updatedPrefs);
    setIsAuthModalOpen(false);
    return loggedUser;
  };

  const logout = (clearPreferences = false) => {
    authService.logout(clearPreferences);
    setUser(null);
    if (clearPreferences) {
      setPreferences(null);
    }
  };

  const updatePreferences = (newPrefs) => {
    const updated = authService.savePreferences(newPrefs);
    setPreferences(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        isLoggedIn: !!user,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        login,
        logout,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
