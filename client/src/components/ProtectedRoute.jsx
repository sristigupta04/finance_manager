
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/Authcontext";
import Loader from "./common/Loader";

const ProtectedRoute = () => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  // Wait until authentication status is determined.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader
          fullScreen
          text="Verifying your session..."
          size="h-9 w-9"
          color="border-violet-600"
        />
      </div>
    );
  }

  // Block users without a valid authenticated session.
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          message: "Please log in to access your account.",
        }}
      />
    );
  }

  // Allow authenticated users to access protected routes.
  return <Outlet />;
};

export default ProtectedRoute;
