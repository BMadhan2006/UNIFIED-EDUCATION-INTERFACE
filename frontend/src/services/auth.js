const roleDashboards = {
  ADMIN: "/advanced-admin-dashboard",
  STUDENT: "/student-dashboard",
  STAFF: "/teacher-dashboard",
  PARENT: "/parent-dashboard",
};

export function getDashboardPath(role) {
  const normalizedRole = String(role || "").toUpperCase();

  return Object.hasOwn(roleDashboards, normalizedRole)
    ? roleDashboards[normalizedRole]
    : null;
}

export function getSession() {
  const token = sessionStorage.getItem("token");

  const role = (
    sessionStorage.getItem("role") || ""
  ).toUpperCase();

  const username =
    sessionStorage.getItem("username") || "";

  if (!token || isTokenExpired(token) || !getDashboardPath(role)) {
    return null;
  }

  return {
    token,
    role,
    username,
  };
}

export function saveSession({ token, role, username }) {
  const normalizedRole = String(role || "").toUpperCase();

  if (!token || isTokenExpired(token) || !getDashboardPath(normalizedRole)) {
    throw new Error("Invalid authentication session");
  }

  sessionStorage.setItem("token", token);
  sessionStorage.setItem("role", normalizedRole);
  sessionStorage.setItem("username", username || "");
}

export function clearSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("username");
  sessionStorage.removeItem("profileImage");
  ["token","role","username","profileImage"].forEach((key) => localStorage.removeItem(key));
}

export function isAuthenticated() {
  return getSession() !== null;
}
export function getTokenExpiration(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3 || parts.some((part) => !part)) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return Number.isFinite(payload.exp) ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const expiry = getTokenExpiration(token);
  return expiry === null || Date.now() >= expiry;
}
