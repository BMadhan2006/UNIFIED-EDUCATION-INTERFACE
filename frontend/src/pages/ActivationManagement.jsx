
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/login.css";

const roles = [
  { value: "STUDENT", label: "Student", icon: "🎓" },
  { value: "STAFF", label: "Staff", icon: "👨‍🏫" },
  { value: "PARENT", label: "Parent", icon: "👨‍👩‍👧" },
];

function ActivationManagement() {
  const navigate = useNavigate();

  const [role, setRole] = useState("STUDENT");
  const [profileId, setProfileId] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);

  const token = sessionStorage.getItem("token");
  const currentRole = sessionStorage.getItem("role");

  const idLabel =
    role === "STUDENT"
      ? "Student ID"
      : role === "STAFF"
      ? "Staff ID"
      : "Parent ID";

  const placeholder =
    role === "STUDENT"
      ? "Example: STU001"
      : role === "STAFF"
      ? "Example: T014"
      : "Example: PAR0002";

  const clearMessages = () => {
    setResult(null);
    setError("");
    setSuccess("");
    setCopied(false);
  };

  const handleRoleChange = (value) => {
    setRole(value);
    setProfileId("");
    clearMessages();
  };

  const handleRequest = async (action) => {
    if (loading) return;

    clearMessages();

    if (!token || currentRole !== "ADMIN") {
      setError("Administrator access required.");
      return;
    }

    if (!profileId.trim()) {
      setError(`Please enter the ${idLabel}.`);
      return;
    }

    const confirmed = window.confirm(
      action === "revoke"
        ? `Revoke activation code for ${profileId.trim()}?`
        : `Generate activation code for ${profileId.trim()}? Any previous unused code will become invalid.`
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response = await api.post(
        `/admin/activation/${action}`,
        {
          role,
          profileId: profileId.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (action === "generate") {
        if (!response.data.activationCode) {
          setError("No activation code received.");
          return;
        }

        setResult(response.data);
        setSuccess(
          "Activation code generated successfully."
        );
      } else {
        setSuccess(
          "Activation code revoked successfully."
        );
      }
    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        setError(
          "Your session has expired. Please login again."
        );
      } else if (status === 403) {
        setError("Administrator access required.");
      } else if (status === 404) {
        setError(
          err.response?.data?.message ||
          "Profile or activation code not found."
        );
      } else if (status === 409) {
        setError(
          err.response?.data?.message ||
          "Profile already registered or email already linked."
        );
      } else if (status === 400) {
        setError(
          err.response?.data?.message ||
          "Invalid profile details."
        );
      } else if (!err.response) {
        setError("Cannot connect to backend server.");
      } else {
        setError("Operation failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    if (!result?.activationCode) return;

    try {
      await navigator.clipboard.writeText(
        result.activationCode
      );

      setCopied(true);
    } catch {
      setError(
        "Unable to copy automatically. Select and copy the code manually."
      );
    }
  };

  if (!token || currentRole !== "ADMIN") {
    return (
      <main className="uei-login-page">
        <section className="uei-login-card">
          <h2>Access Denied</h2>

          <p style={{ color: "#cbd5e1" }}>
            This page is available only to administrators.
          </p>

          <button
            className="uei-login-submit"
            onClick={() => navigate("/")}
          >
            Back to Login
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="uei-login-page">
      <section
        className="uei-login-card"
        style={{ maxWidth: "650px" }}
      >
        <div className="uei-login-brand">
          <div className="uei-login-logo">🛡️</div>

          <h1>Account Activation Management</h1>

          <p>UEI ADMINISTRATION PORTAL</p>
        </div>

        <div className="uei-login-heading">
          <h2>Generate Activation Code</h2>

          <p>
            Enable first-time account registration
          </p>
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

        {success && (
          <div
            role="status"
            style={{
              padding: "14px",
              background: "rgba(34,197,94,0.12)",
              border: "1px solid #22c55e",
              borderRadius: "10px",
              color: "#4ade80",
              marginBottom: "16px",
            }}
          >
            {success}
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleRequest("generate");
          }}
        >
          <div className="uei-login-field">
            <label htmlFor="profileId">
              {idLabel}
            </label>

            <input
              id="profileId"
              type="text"
              value={profileId}
              placeholder={placeholder}
              onChange={(event) => {
                setProfileId(event.target.value);
                clearMessages();
              }}
              maxLength={255}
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
              ? "Processing..."
              : "🔑 Generate Activation Code"}
          </button>
        </form>

        {result && (
          <div
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "14px",
              padding: "20px",
              marginTop: "24px",
              color: "#e2e8f0",
            }}
          >
            <h3 style={{ color: "#60a5fa" }}>
              Activation Code Details
            </h3>

            <p>
              <strong>Account Type:</strong>{" "}
              {result.role}
            </p>

            <p>
              <strong>Profile ID:</strong>{" "}
              {result.profileId}
            </p>

            <div className="uei-login-field">
              <label htmlFor="generatedCode">
                Generated Activation Code
              </label>

              <input
                id="generatedCode"
                type="text"
                value={result.activationCode}
                readOnly
                onFocus={(event) =>
                  event.target.select()
                }
                style={{
                  fontFamily: "monospace",
                  fontSize: "14px",
                  textAlign: "center",
                }}
              />
            </div>

            <button
              type="button"
              className="uei-login-submit"
              onClick={copyCode}
              disabled={loading}
            >
              {copied
                ? "✓ Code Copied"
                : "📋 Copy Activation Code"}
            </button>

            <p>
              <strong>Validity:</strong>{" "}
              {result.validityHours} hours
            </p>

            <p>
              <strong>Usage:</strong> One-time use
            </p>

            <p
              style={{
                color: "#fbbf24",
                fontSize: "13px",
              }}
            >
              Share this code securely with the
              verified account owner. The code
              cannot be retrieved after leaving
              this page.
            </p>
          </div>
        )}

        <button
          type="button"
          className="uei-admissions-button"
          onClick={() => handleRequest("revoke")}
          disabled={loading}
          style={{
            color: "#f87171",
            borderColor: "#ef4444",
            marginTop: "20px",
          }}
        >
          Revoke Activation Code
        </button>

        <div
          className="uei-login-notice"
          style={{ textAlign: "left" }}
        >
          <strong>Security Information</strong>

          <p>• Codes expire after 24 hours.</p>

          <p>• Each code can be used only once.</p>

          <p>
            • Generating a new code invalidates
            the previous code.
          </p>

          <p>
            • Already registered profiles cannot
            receive new activation codes.
          </p>
        </div>

        <button
          type="button"
          className="uei-admissions-button"
          onClick={() => navigate("/dashboard")}
          disabled={loading}
        >
          ← Back to Admin Dashboard
        </button>

        <div className="uei-login-footer">
          Secure Account Management · UEI
          <br />
          Administrator Access Only
        </div>
      </section>
    </main>
  );
}

export default ActivationManagement;
