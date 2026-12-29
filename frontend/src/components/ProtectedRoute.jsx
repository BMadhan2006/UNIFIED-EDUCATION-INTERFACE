import { useEffect } from "react";
import {
  Navigate,
  useNavigate,
} from "react-router-dom";

import {
  getSession,
  getDashboardPath,
  clearSession,
} from "../services/auth";

export default function ProtectedRoute({
  children,
  allowedRole,
}) {
  const navigate = useNavigate();
  const session = getSession();

  const token = session?.token;
  const role = session?.role;

  useEffect(() => {
    if (!token) {
      clearSession();
      return;
    }

    function checkSession() {
      const currentSession = getSession();

      if (!currentSession) {
        clearSession();
        navigate("/", { replace: true });
        return;
      }

      if (
        currentSession.token !== token ||
        currentSession.role !== role
      ) {
        window.location.replace(
          getDashboardPath(currentSession.role)
        );
      }
    }

    const timer = window.setInterval(
      checkSession,
      5000
    );

    window.addEventListener("focus", checkSession);
    window.addEventListener("storage", checkSession);

    document.addEventListener(
      "visibilitychange",
      checkSession
    );

    return () => {
      window.clearInterval(timer);

      window.removeEventListener(
        "focus",
        checkSession
      );

      window.removeEventListener(
        "storage",
        checkSession
      );

      document.removeEventListener(
        "visibilitychange",
        checkSession
      );
    };
  }, [token, role, navigate]);

  if (!session) {
    return <Navigate to="/" replace />;
  }

  if (allowedRole && session.role !== allowedRole) {
    return (
      <Navigate
        to={getDashboardPath(session.role)}
        replace
      />
    );
  }

  return children;
}