
import {
  createContext,
  useState,
  useCallback,
  useMemo,
  useContext,
  useEffect,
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
    if (!checkAuthentication()) {
      return null;
    }

    return getCurrentUser() || null;
  } catch (error) {
    console.error("Session restoration failed:", error);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(false);

  // Handle expired sessions.
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setLoading(false);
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
    if (loading) {
      return {
        success: false,
        message: "Login is already in progress.",
      };
    }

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
      setLoading(false);
    }
  }, [loading]);

  // Logout.
  const logout = useCallback(async () => {
    try {
      await logoutService();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setUser(null);
      setLoading(false);
    }
  }, []);

  // Refresh authenticated user.
  const refreshUser = useCallback(() => {
    try {
      const currentUser = getStoredUser();

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      console.error("Unable to refresh user:", error);
      setUser(null);

      return null;
    }
  }, []);

  // Update user information in React state.
  const updateUser = useCallback((updatedUser) => {
    if (
      !updatedUser ||
      typeof updatedUser !== "object" ||
      Array.isArray(updatedUser)
    ) {
      return;
    }

    setUser((previousUser) => {
      if (!previousUser) {
        return previousUser;
      }

      return {
        ...previousUser,
        ...updatedUser,
      };
    });
  }, []);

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

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error(
      "useAuth must be used within an AuthProvider"
    );
  }

  return context;
}

export default AuthContext;
