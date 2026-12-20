
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../../../services/api";

export default function GenZForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await API.post(
        "/auth/forgot-password",
        { email: email.trim() }
      );

      setMessage(response.data.message);
      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="genz-auth-page genz-forgot">
      <div className="genz-orb orb-one" />
      <div className="genz-orb orb-two" />

      <motion.div
        className="genz-forgot-card"
        initial={{ opacity: 0, y: 35, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <Link to="/login" className="genz-back">
          ← Back to Login
        </Link>

        <div className="genz-lock-icon">✦</div>

        <span className="genz-eyebrow">
          ACCOUNT RECOVERY
        </span>

        <h1>
          Forgot your <span>password?</span>
        </h1>

        <p className="genz-description">
          No worries! Enter your registered email and
          we'll send you a secure link to get back into
          your TravelMate account.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit}>
            <label>Email address</label>

            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {error && (
              <div className="genz-message error">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Sending link..." : "Send reset link →"}
            </button>
          </form>
        ) : (
          <div className="genz-message success">
            <div className="genz-success-icon">✓</div>
            <h3>Check your inbox!</h3>
            <p>{message}</p>
            <p>
              If your account exists, a reset link has
              been sent. Check your spam folder too.
            </p>
          </div>
        )}

        <div className="genz-footer">
          Remember your password?{" "}
          <Link to="/login">Sign in</Link>
        </div>
      </motion.div>

      <style>{`
        .genz-auth-page {
          min-height: 100vh;
          background: #090719;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 35px 20px;
          position: relative;
          overflow: hidden;
          color: white;
          font-family: 'Inter', sans-serif;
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

        .genz-forgot-card {
          width: 100%;
          max-width: 470px;
          padding: 42px;
          border: 1px solid rgba(255,255,255,.14);
          border-radius: 28px;
          background: rgba(24,20,48,.88);
          backdrop-filter: blur(25px);
          box-shadow: 0 25px 80px rgba(0,0,0,.4);
          position: relative;
          z-index: 1;
        }

        .genz-back {
          color: #b6a5e9;
          text-decoration: none;
          font-size: 13px;
        }

        .genz-lock-icon {
          margin-top: 35px;
          width: 65px;
          height: 65px;
          display: grid;
          place-items: center;
          border-radius: 20px;
          background: linear-gradient(135deg,#9333ea,#06b6d4);
          font-size: 30px;
        }

        .genz-eyebrow {
          display: block;
          margin-top: 28px;
          font-size: 11px;
          letter-spacing: 3px;
          color: #c084fc;
          font-weight: 800;
        }

        .genz-forgot-card h1 {
          font-size: clamp(29px,5vw,40px);
          line-height: 1.15;
          margin: 12px 0;
          font-weight: 850;
        }

        .genz-forgot-card h1 span {
          background: linear-gradient(90deg,#d946ef,#22d3ee);
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
        }

        .genz-description {
          color: #aaa4c2;
          line-height: 1.8;
          font-size: 14px;
          margin-bottom: 28px;
        }

        .genz-forgot-card label {
          display: block;
          font-size: 13px;
          margin-bottom: 10px;
          color: #ddd6fe;
        }

        .genz-forgot-card input {
          width: 100%;
          box-sizing: border-box;
          padding: 16px;
          background: #100e24;
          border: 1px solid #373052;
          border-radius: 12px;
          color: white;
          outline: none;
          font-size: 14px;
        }

        .genz-forgot-card input:focus {
          border-color: #c084fc;
          box-shadow: 0 0 0 3px rgba(192,132,252,.15);
        }

        .genz-forgot-card button {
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

        .genz-forgot-card button:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 30px rgba(147,51,234,.3);
        }

        .genz-forgot-card button:disabled {
          opacity: .6;
          cursor: not-allowed;
          transform: none;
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

        .genz-success-icon {
          font-size: 32px;
        }

        .genz-message h3 {
          color: white;
        }

        .genz-footer {
          text-align: center;
          margin-top: 30px;
          color: #aaa4c2;
          font-size: 13px;
        }

        .genz-footer a {
          color: #d8b4fe;
          font-weight: bold;
          text-decoration: none;
        }

        @media(max-width:480px) {
          .genz-forgot-card {
            padding: 28px 22px;
          }
        }
      `}</style>
    </main>
  );
}
