
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import "../styles/login.css";

const roles = [
  { value: "STUDENT", label: "Student", icon: "🎓" },
  { value: "STAFF", label: "Staff", icon: "👨‍🏫" },
  { value: "PARENT", label: "Parent", icon: "👨‍👩‍👧" },
];

const emptyForm = {
  profileId: "",
  email: "",
  activationCode: "",
  username: "",
  password: "",
  confirmPassword: "",
};

function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedRole = searchParams.get("role");

  const [role, setRole] = useState(
    roles.some((item) => item.value === requestedRole)
      ? requestedRole
      : "STUDENT"
  );

  const [form, setForm] = useState({ ...emptyForm });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const currentRole = roles.find(
    (item) => item.value === role
  );

  const idLabel =
    role === "STUDENT"
      ? "Student ID"
      : role === "STAFF"
      ? "Staff ID"
      : "Parent ID";

  const handleRoleChange = (value) => {
    setRole(value);
    setForm({ ...emptyForm });
    setError("");
    setShowPassword(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSignup = async (event) => {
    event.preventDefault();

    if (loading || success) return;

    setError("");

    if (
      Object.values(form).some(
        (value) => !value.trim()
      )
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (
      !/^[a-zA-Z0-9._-]{4,30}$/.test(
        form.username.trim()
      )
    ) {
      setError(
        "Username must contain 4 to 30 letters, numbers, dots, underscores or hyphens."
      );
      return;
    }

    if (
      !/^[A-Za-z0-9_-]{32}$/.test(
        form.activationCode.trim()
      )
    ) {
      setError("Please enter a valid activation code.");
      return;
    }

    if (
      form.password.length < 8 ||
      new TextEncoder().encode(form.password).length > 72
    ) {
      setError(
        "Password must have at least 8 characters and at most 72 bytes."
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/signup", {
        role,
        profileId: form.profileId.trim(),
        email: form.email.trim().toLowerCase(),
        activationCode: form.activationCode.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      if (response.status !== 201) {
        setError("Unexpected registration response.");
        return;
      }

      setSuccess(true);
      setForm({ ...emptyForm });

    } catch (err) {
      const status = err.response?.status;

      if (status === 409) {
        setError(
          err.response?.data?.message ||
          "An account already exists with these details."
        );
      } else if (status === 400) {
        setError(
          err.response?.data?.message ||
          "Invalid registration details or activation code."
        );
      } else if (status === 429) {
        setError(
          "Too many attempts. Please try again later."
        );
      } else if (!err.response) {
        setError(
          "Cannot connect to the backend server."
        );
      } else {
        setError(
          "Registration failed. Please try again."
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

        {success ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "48px" }}>✅</div>

            <h2 style={{ color: "#4ade80" }}>
              Account Created Successfully
            </h2>

            <p style={{ color: "#cbd5e1" }}>
              Your {currentRole.label} account is ready.
              You can now sign in using your new username
              and password.
            </p>

            <button
              type="button"
              className="uei-login-submit"
              onClick={() => navigate("/", { replace: true })}
            >
              Go to Login
            </button>
          </div>
        ) : (
          <>
            <div className="uei-login-heading">
              <h2>Create Your Account</h2>
              <p>Select your account type</p>
            </div>

            <div
              className="uei-role-grid"
              style={{
                gridTemplateColumns:
                  "repeat(3, minmax(0, 1fr))",
              }}
            >
              {roles.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`uei-role-button ${
                    role === item.value ? "active" : ""
                  }`}
                  onClick={() =>
                    handleRoleChange(item.value)
                  }
                  disabled={loading}
                  aria-pressed={role === item.value}
                >
                  <span className="uei-role-icon">
                    {item.icon}
                  </span>

                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {error && (
              <div
                className="uei-login-error"
                role="alert"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSignup}>

              <div className="uei-login-field">
                <label htmlFor="profileId">
                  {idLabel}
                </label>

                <input
                  id="profileId"
                  name="profileId"
                  type="text"
                  placeholder={`Enter your ${idLabel}`}
                  value={form.profileId}
                  onChange={handleChange}
                  maxLength={255}
                  disabled={loading}
                  required
                />
              </div>

              <div className="uei-login-field">
                <label htmlFor="email">
                  Registered Email
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter registered email"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  maxLength={255}
                  disabled={loading}
                  required
                />
              </div>

              <div className="uei-login-field">
                <label htmlFor="activationCode">
                  Activation Code
                </label>

                <input
                  id="activationCode"
                  name="activationCode"
                  type="password"
                  placeholder="Enter activation code"
                  value={form.activationCode}
                  onChange={handleChange}
                  autoComplete="off"
                  maxLength={32}
                  disabled={loading}
                  required
                />

                <p
                  style={{
                    color: "#94a3b8",
                    fontSize: "12px",
                  }}
                >
                  Obtain your activation code from
                  the administrator.
                </p>
              </div>

              <div className="uei-login-field">
                <label htmlFor="username">
                  Create Username
                </label>

                <input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Choose your username"
                  value={form.username}
                  onChange={handleChange}
                  autoComplete="username"
                  minLength={4}
                  maxLength={30}
                  disabled={loading}
                  required
                />
              </div>

              <div className="uei-login-field">
                <label htmlFor="password">
                  Create Password
                </label>

                <div className="uei-password-wrapper">
                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword ? "text" : "password"
                    }
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    disabled={loading}
                    required
                  />

                  <button
                    type="button"
                    className="uei-password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    disabled={loading}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="uei-login-field">
                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showPassword ? "text" : "password"
                  }
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  maxLength={72}
                  disabled={loading}
                  required
                />
              </div>

              <button
                type="submit"
                className="uei-login-submit"
                disabled={loading}
              >
                {loading
                  ? "Creating account..."
                  : `Create ${currentRole.label} Account`}
              </button>

            </form>

            <div className="uei-login-notice">
              Already have an account?
            </div>

            <button
              type="button"
              className="uei-admissions-button"
              onClick={() => navigate("/")}
              disabled={loading}
            >
              Back to Login
            </button>
          </>
        )}

        <div className="uei-login-footer">
          Secure Account Registration · UEI
          <br />
          © {new Date().getFullYear()} Unified Education Interface
        </div>

      </section>
    </main>
  );
}

export default Signup;
