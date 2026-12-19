
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";

import {
  login as loginService,
  logout as logoutService,
  getCurrentUser,
  isAuthenticated as checkAuthentication,
} from "../services/authService";

const AuthContext = createContext(null);

const getStoredUser = () => {
  try {
    return checkAuthentication()
      ? getCurrentUser() || null
      : null;
  } catch (error) {
    console.error("Session restoration failed:", error);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(false);

  const loginLockRef = useRef(false);

  // Session expiration listener.
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setLoading(false);
      loginLockRef.current = false;
    };

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired
      );
    };
  }, []);

  // Login.
  const login = useCallback(async (email, password) => {
    if (loginLockRef.current) {
      return {
        success: false,
        message: "Login is already in progress.",
      };
    }

    loginLockRef.current = true;
    setLoading(true);

    try {
      const loggedInUser = await loginService(email, password);
      const currentUser = loggedInUser || getCurrentUser();

      if (!currentUser || !checkAuthentication()) {
        setUser(null);

        return {
          success: false,
          message: "Unable to establish a valid session.",
        };
      }

      setUser(currentUser);

      return {
        success: true,
        user: currentUser,
      };
    } catch (error) {
      setUser(null);

      return {
        success: false,
        message:
          error?.response?.data?.message ||
          error?.message ||
          "Login failed. Please try again.",
      };
    } finally {
      loginLockRef.current = false;
      setLoading(false);
    }
  }, []);

  // Logout.
  const logout = useCallback(async () => {
    try {
      await logoutService();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setUser(null);
      setLoading(false);
      loginLockRef.current = false;
    }
  }, []);

  // Refresh current user.
  const refreshUser = useCallback(() => {
    const currentUser = getStoredUser();

    setUser(currentUser);

    return currentUser;
  }, []);

  // Update user in context.
  const updateUser = useCallback((updatedUser) => {
    if (
      !updatedUser ||
      typeof updatedUser !== "object" ||
      Array.isArray(updatedUser)
    ) {
      return;
    }

    setUser((previousUser) => {
      if (!previousUser) return previousUser;

      return {
        ...previousUser,
        ...updatedUser,
      };
    });
  }, []);

  // Authentication status.
  const isAuthenticated = useMemo(() => {
    try {
      return Boolean(user) && Boolean(checkAuthentication());
    } catch {
      return false;
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated,
      login,
      logout,
      refreshUser,
      updateUser,
    }),
    [
      user,
      loading,
      isAuthenticated,
      login,
      logout,
      refreshUser,
      updateUser,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook.
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuth must be used within an AuthProvider."
    );
  }

  return context;
}

export default AuthContext;
