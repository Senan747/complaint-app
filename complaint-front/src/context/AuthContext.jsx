import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Admin/agent state restored from localStorage on initial load.
  const [agent, setAgent] = useState(() => {
    try {
      const stored = localStorage.getItem("agent");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Customer state restored from localStorage on initial load.
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Persist agent session.
  const login = (token, agentData) => {
    localStorage.setItem("token", token);
    localStorage.setItem("agent", JSON.stringify(agentData));
    setAgent(agentData);
  };

  // Clear agent session.
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("agent");
    setAgent(null);
  };

  // Check auth state directly from storage to avoid stale React state after refresh.
  const isAuthenticated = () => !!localStorage.getItem("token");

  // Persist customer session.
  const userLogin = (token, userData) => {
    localStorage.setItem("userToken", token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  // Clear customer session.
  const userLogout = () => {
    localStorage.removeItem("userToken");
    localStorage.removeItem("user");
    setUser(null);
  };

  const isUserAuthenticated = () => !!localStorage.getItem("userToken");

  return (
    <AuthContext.Provider
      value={{
        agent,
        login,
        logout,
        isAuthenticated,
        user,
        userLogin,
        userLogout,
        isUserAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
