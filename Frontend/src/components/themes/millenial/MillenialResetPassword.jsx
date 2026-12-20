
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../../../services/api";

export default function MillenialResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await API.post(
        `/auth/reset-password/${token}`,
        { password, confirmPassword }
      );

      setSuccess(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "This reset link is invalid or has expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mill-reset">
      <motion.section
        className="mill-reset-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Link to="/login" className="mill-back">
          ← Return to sign in
        </Link>

        <div className="mill-emblem">T.</div>

        <span className="mill-overline">
          TRAVELMATE AI / SECURITY
        </span>

        <h1>Create a new password</h1>

        <div className="mill-line" />

        <p>
          Choose a new password to secure your account
          and continue planning your journeys.
        </p>

        {success ? (
          <div className="mill-alert success">
            <h3>Password updated</h3>
            <p>
              Your password has been changed successfully.
              You can now sign in using your new credentials.
            </p>
            <button onClick={() => navigate("/login")}>
              Continue to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label>New password</label>

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <label className="mill-second-label">
              Confirm password
            </label>

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
            />

            <label className="mill-show">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show password
            </label>

            {error && (
              <div className="mill-alert error">{error}</div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </motion.section>

      <style>{`
        .mill-reset {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: 35px 20px;
          background: #f5f3ee;
          color: #282a29;
          font-family: Georgia,'Times New Roman',serif;
        }

        .mill-reset-panel {
          width: 100%;
          max-width: 490px;
          padding: 48px;
          background: #fffefa;
          border: 1px solid #e6e0d5;
          box-shadow: 0 20px 60px rgba(60,50,30,.07);
        }

        .mill-back {
          text-decoration: none;
          color: #77766f;
          font-family: Arial,sans-serif;
          font-size: 12px;
        }

        .mill-emblem {
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          border: 1px solid #b59a70;
          color: #9d8054;
          margin: 35px 0 25px;
          font-size: 23px;
        }

        .mill-overline {
          font-family: Arial,sans-serif;
          letter-spacing: 2px;
          font-size: 10px;
          color: #a28a65;
        }

        .mill-reset-panel h1 {
          font-size: clamp(29px,5vw,38px);
          font-weight: 400;
          line-height: 1.25;
          margin: 17px 0;
        }

        .mill-line {
          height: 1px;
          width: 55px;
          background: #b59a70;
          margin: 22px 0;
        }

        .mill-reset-panel > p {
          font-family: Arial,sans-serif;
          color: #77766f;
          font-size: 13px;
          line-height: 1.9;
          margin-bottom: 28px;
        }

        .mill-reset-panel form > label {
          display: block;
          margin: 17px 0 9px;
          font-family: Arial,sans-serif;
          font-size: 12px;
          color: #55544e;
        }

        .mill-reset-panel form > input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid #ddd7ca;
          background: white;
          outline: none;
          font-family: Arial,sans-serif;
          font-size: 13px;
        }

        .mill-reset-panel form > input:focus {
          border-color: #a28a65;
        }

        .mill-reset-panel form .mill-show {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 12px;
          color: #77766f;
        }

        .mill-reset-panel button {
          width: 100%;
          padding: 16px;
          margin-top: 22px;
          background: #343a35;
          color: white;
          border: none;
          font-family: Arial,sans-serif;
          font-size: 12px;
          cursor: pointer;
          transition: .25s;
        }

        .mill-reset-panel button:hover {
          background: #8c7757;
        }

        .mill-reset-panel button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .mill-alert {
          padding: 15px;
          margin-top: 18px;
          font-family: Arial,sans-serif;
          font-size: 12px;
          line-height: 1.8;
        }

        .mill-alert.error {
          color: #a33b35;
          background: #fbefed;
        }

        .mill-alert.success {
          color: #45664c;
          background: #eef4ed;
        }

        .mill-alert h3 {
          font-size: 16px;
          font-weight: 500;
        }

        @media(max-width:480px) {
          .mill-reset-panel {
            padding: 30px 23px;
          }
        }
      `}</style>
    </main>
  );
}
