import axios from "axios";
import { getSession, clearSession } from "./auth";

const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).trim().replace(/\/+$/, "");

const api = axios.create({
  baseURL: BASE_URL,
});

function isInternalRequest(config) {
  const url = new URL(
    api.getUri(config),
    window.location.origin
  );

  const base = new URL(
    BASE_URL,
    window.location.origin
  );

  return (
    url.origin === base.origin &&
    (
      url.pathname === base.pathname ||
      url.pathname.startsWith(base.pathname + "/")
    )
  );
}

function isPublicAuthRequest(config) {
  const url = new URL(
    api.getUri(config),
    window.location.origin
  );

  const base = new URL(
    BASE_URL,
    window.location.origin
  );

  return [
    `${base.pathname}/auth/login`,
    `${base.pathname}/auth/signup`,
  ].includes(url.pathname.replace(/\/$/, ""));
}

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (
      isInternalRequest(config) &&
      !isPublicAuthRequest(config)
    ) {
      const session = getSession();

      if (
        session?.token &&
        !config.headers.get("Authorization")
      ) {
        config.headers.set(
          "Authorization",
          `Bearer ${session.token}`
        );
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const config = error.config;

    if (
      status === 401 &&
      config &&
      isInternalRequest(config) &&
      !isPublicAuthRequest(config)
    ) {
      const currentToken =
        sessionStorage.getItem("token");

      const requestAuthorization =
        config.headers?.get?.("Authorization") ||
        config.headers?.Authorization;

      if (
        currentToken &&
        requestAuthorization ===
          `Bearer ${currentToken}`
      ) {
        clearSession();

        window.location.replace("/");
      }
    }

    return Promise.reject(error);
  }
);

export default api;