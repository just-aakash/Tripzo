
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../../../services/api";

export default function GenZResetPassword() {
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
      setError("Your passwords do not match.");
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
        "This reset link is invalid or expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="genz-auth-page genz-reset">
      <div className="genz-orb orb-one" />
      <div className="genz-orb orb-two" />

      <motion.div
        className="genz-reset-card"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Link to="/login" className="genz-back">
          ← Back to Login
        </Link>

        <div className="genz-lock-icon">🔐</div>

        <span className="genz-eyebrow">
          CREATE NEW CREDENTIALS
        </span>

        <h1>
          Reset your <span>password.</span>
        </h1>

        <p className="genz-description">
          Choose a strong new password for your TravelMate
          account. Your next adventure is waiting.
        </p>

        {success ? (
          <div className="genz-message success">
            <h3>Password updated successfully!</h3>
            <p>You can now sign in using your new password.</p>
            <button onClick={() => navigate("/login")}>
              Continue to Login →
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

            <label className="genz-second-label">
              Confirm new password
            </label>

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
            />

            <label className="genz-show-password">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show passwords
            </label>

            {error && (
              <div className="genz-message error">{error}</div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Updating password..." : "Update Password →"}
            </button>
          </form>
        )}
      </motion.div>

      <style>{`
        .genz-reset {
          min-height: 100vh;
          background: #090719;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 35px 20px;
          position: relative;
          overflow: hidden;
          color: white;
          font-family: 'Inter',sans-serif;
        }

        .genz-orb {
          position: absolute;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          filter: blur(100px);
          opacity: .35;
          pointer-events: none;
        }

        .orb-one {
          background: #a855f7;
          top: -130px;
          left: -120px;
        }

        .orb-two {
          background: #06b6d4;
          bottom: -150px;
          right: -100px;
        }

        .genz-reset-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 470px;
          padding: 42px;
          border-radius: 28px;
          background: rgba(24,20,48,.9);
          border: 1px solid rgba(255,255,255,.14);
          box-shadow: 0 25px 80px rgba(0,0,0,.4);
        }

        .genz-back {
          color: #b6a5e9;
          text-decoration: none;
          font-size: 13px;
        }

        .genz-lock-icon {
          margin-top: 32px;
          width: 65px;
          height: 65px;
          display: grid;
          place-items: center;
          border-radius: 20px;
          background: linear-gradient(135deg,#9333ea,#06b6d4);
          font-size: 28px;
        }

        .genz-eyebrow {
          display: block;
          margin-top: 26px;
          color: #c084fc;
          letter-spacing: 3px;
          font-size: 11px;
          font-weight: 800;
        }

        .genz-reset-card h1 {
          font-size: clamp(29px,5vw,39px);
          margin: 13px 0;
        }

        .genz-reset-card h1 span {
          background: linear-gradient(90deg,#d946ef,#22d3ee);
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
        }

        .genz-description {
          color: #aaa4c2;
          line-height: 1.8;
          font-size: 14px;
          margin-bottom: 27px;
        }

        .genz-reset-card form > label {
          display: block;
          margin: 14px 0 9px;
          color: #ddd6fe;
          font-size: 13px;
        }

        .genz-reset-card form > input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          background: #100e24;
          border: 1px solid #373052;
          border-radius: 12px;
          color: white;
          outline: none;
        }

        .genz-reset-card form > input:focus {
          border-color: #c084fc;
        }

        .genz-reset-card .genz-show-password {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 17px;
          font-size: 12px;
          color: #aaa4c2;
        }

        .genz-show-password input {
          width: auto;
        }

        .genz-reset-card button {
          width: 100%;
          padding: 16px;
          margin-top: 22px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(90deg,#9333ea,#0891b2);
          color: white;
          font-weight: 800;
          cursor: pointer;
          transition: .25s;
        }

        .genz-reset-card button:hover {
          transform: translateY(-3px);
        }

        .genz-reset-card button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .genz-message {
          padding: 15px;
          border-radius: 12px;
          margin-top: 18px;
          font-size: 13px;
          line-height: 1.7;
        }

        .genz-message.error {
          color: #fecaca;
          background: rgba(239,68,68,.12);
        }

        .genz-message.success {
          color: #bbf7d0;
          background: rgba(34,197,94,.1);
        }

        .genz-message h3 {
          color: white;
        }

        @media(max-width:480px) {
          .genz-reset-card {
            padding: 28px 22px;
          }
        }
      `}</style>
    </main>
  );
}
