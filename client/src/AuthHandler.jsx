import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "@/context/auth/useAuth";
import Loader from "@/components/common/Loader";
import { ROLE_HOME } from "@/constants/roles.constant";

const AuthHandler = ({ requireAuth = true, allowedRoles }) => {
  const { isAuthenticated, loading, user, shop } = useAuth();
  const location = useLocation();

  if (loading) return <Loader />;
  if (!requireAuth) {
    return isAuthenticated ? (
      <Navigate to={ROLE_HOME[user?.role] ?? "/"} replace />
    ) : (
      <Outlet />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={ROLE_HOME[user?.role] ?? "/"} replace />;
  }

  if (!shop?.onboarding?.completed && location.pathname !== "/setup") {
    return <Navigate to="/setup" replace />;
  }

  if (shop?.onboarding?.completed && location.pathname === "/setup") {
    return <Navigate to={ROLE_HOME[user?.role] ?? "/"} replace />;
  }

  return <Outlet />;
};

export default AuthHandler;
