// frontend/src/contexts/AuthContext.tsx (FULL FIXED)
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import api from "../services/api";

interface User {
  id: string;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
  is_2fa_enabled?: boolean;
  bio?: string;
  phone?: string;
  company?: string;
  job_title?: string;
  website?: string;
  organization?: string;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    totpCode?: string,
  ) => Promise<boolean>;
  register: (data: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem("access_token");
    if (token) {
      try {
        const response = await api.get("/auth/profile/");
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        setUser(null);
      }
    }
    setIsLoading(false);
  };

  const login = async (
    email: string,
    password: string,
    totpCode?: string,
  ): Promise<boolean> => {
    const response = await api.post("/auth/login/", {
      email,
      password,
      totp_code: totpCode || undefined,
    });

    // If 2FA is required, return true so Login page can show 2FA input
    if (response.data.requires_2fa) {
      return true;
    }

    // Store tokens
    localStorage.setItem("access_token", response.data.access);
    localStorage.setItem("refresh_token", response.data.refresh);

    // Set user from response
    if (response.data.user) {
      setUser(response.data.user);
    } else {
      // Fallback: fetch profile
      try {
        const profileRes = await api.get("/auth/profile/");
        setUser(profileRes.data);
      } catch {
        setUser({ id: "1", email, username: email.split("@")[0] });
      }
    }

    return false; // Login complete, no 2FA needed
  };

  const register = async (data: any) => {
    const response = await api.post("/auth/register/", data);
    localStorage.setItem("access_token", response.data.tokens.access);
    localStorage.setItem("refresh_token", response.data.tokens.refresh);
    setUser(response.data.user);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
