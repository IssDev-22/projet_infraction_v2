import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user] = useState({
    username: localStorage.getItem("saferoad_user") || "Admin",
    role:     localStorage.getItem("saferoad_role") || "admin",
  });

  const logout = () => {
    ["saferoad_auth", "saferoad_user", "saferoad_role"].forEach(k =>
      localStorage.removeItem(k)
    );
    window.location.href = "/login";
  };

  const isAdmin = user.role === "admin";

  return (
    <AuthContext.Provider value={{ user, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
