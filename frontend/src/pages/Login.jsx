import { saveSession, clearSession as clearStoredSession } from "../services/auth";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/login.css";

const roles = [
  {
    value: "ADMIN",
    label: "Admin",
    icon: "🛡️",
  },
  {
    value: "STUDENT",
    label: "Student",
    icon: "🎓",
  },
  {
    value: "STAFF",
    label: "Staff",
    icon: "👨‍🏫",
  },
  {
    value: "PARENT",
    label: "Parent",
    icon: "👨‍👩‍👧",
  },
];

const dashboardRoutes = {
  ADMIN: "/advanced-admin-dashboard",
  STUDENT: "/student-dashboard",
  STAFF: "/teacher-dashboard",
  TEACHER: "/teacher-dashboard",
  PARENT: "/parent-dashboard",
};

function Login() {
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState("STUDENT");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentRole = roles.find(
    (role) => role.value === selectedRole
  );

  const clearSession = () => {
    clearStoredSession();
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setUsername("");
    setPassword("");
    setShowPassword(false);
    setError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);
    clearSession();

    try {
      const response = await api.post("/auth/login", {
        username: username.trim(),
        password,
      });

      const token = response.data?.token;
      const actualRole = response.data?.role;

      if (!token || !actualRole) {
        setError("Invalid authentication response.");
        return;
      }

      const normalizedRole =
        actualRole === "TEACHER" ? "STAFF" : actualRole;

      if (normalizedRole !== selectedRole) {
        setError(
          "This account does not belong to the selected role. Please select the correct account type."
        );
        return;
      }

      const dashboard = dashboardRoutes[actualRole];

      if (!dashboard) {
        setError("Unsupported account role.");
        return;
      }

      saveSession({token,role:actualRole,username:username.trim()});

      navigate(dashboard, { replace: true });

    } catch (err) {
      clearSession();

      const status = err.response?.status;

      if (status === 401) {
        setError("Invalid username or password.");
      } else if (status === 403) {
        setError("Access denied. Please contact the administrator.");
      } else if (status === 429) {
        setError("Too many attempts. Please try again later.");
      } else if (!err.response) {
        setError(
          "Cannot connect to the backend. Please check whether the server is running."
        );
      } else {
        setError(
          err.response.data?.message ||
          "Login failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="uei-login-page">
      <section className="uei-login-card">

        <div className="uei-login-brand">
          <div className="uei-login-logo">🎓</div>

          <h1>Unified Education Interface</h1>

          <p>SMART CAMPUS MANAGEMENT SYSTEM</p>
        </div>

        <div className="uei-login-heading">
          <h2>Welcome Back</h2>
          <p>Select your account type to continue</p>
        </div>

        <div className="uei-role-grid">
          {roles.map((role) => (
            <button
              key={role.value}
              type="button"
              className={`uei-role-button ${
                selectedRole === role.value ? "active" : ""
              }`}
              onClick={() => handleRoleChange(role.value)}
              disabled={loading}
              aria-pressed={selectedRole === role.value}
            >
              <span className="uei-role-icon">
                {role.icon}
              </span>

              <span>{role.label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="uei-login-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>

          <div className="uei-login-field">
            <label htmlFor="username">Username</label>

            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setError("");
              }}
              autoComplete="username"
              disabled={loading}
              required
            />
          </div>

          <div className="uei-login-field">
            <label htmlFor="password">Password</label>

            <div className="uei-password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                autoComplete="current-password"
                disabled={loading}
                required
              />

              <button
                type="button"
                className="uei-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                disabled={loading}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="uei-login-submit"
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : `Sign in as ${currentRole.label}`}
          </button>

        </form>

        <div className="uei-login-notice">
          {selectedRole === "ADMIN" ? (
            <span>
              Administrator accounts are institution-managed.
            </span>
          ) : (
            <div>
              <p>New user?</p>
              <button type="button" className="uei-admissions-button" onClick={() => navigate(`/signup?role=${selectedRole}`)} disabled={loading}>Create a New Account</button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="uei-admissions-button"
          onClick={() => navigate("/admissions")}
          disabled={loading}
        >
          🎓 Admissions Open — Apply Now
        </button>

        <div className="uei-login-footer">
          Secure Campus Portal · UEI
          <br />
          © {new Date().getFullYear()} Unified Education Interface
        </div>

      </section>
    </main>
  );
}

export default Login;
