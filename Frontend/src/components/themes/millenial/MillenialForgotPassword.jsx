
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../../../services/api";

export default function MillenialForgotPassword() {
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
        "Unable to send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mill-forgot">
      <motion.section
        className="mill-forgot-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Link to="/login" className="mill-back">
          ← Return to sign in
        </Link>

        <div className="mill-emblem">T.</div>

        <span className="mill-overline">
          TRAVELMATE AI / ACCOUNT
        </span>

        <h1>Forgot your password?</h1>

        <div className="mill-line" />

        <p>
          It happens. Enter the email address associated
          with your account, and we'll send you a secure
          password reset link.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit}>
            <label>Email address</label>

            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {error && (
              <div className="mill-alert error">{error}</div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send recovery link"}
            </button>
          </form>
        ) : (
          <div className="mill-alert success">
            <h3>Request received</h3>
            <p>{message}</p>
            <p>
              If the account exists, a reset link has been sent.
              Please check your inbox and spam folder.
            </p>
          </div>
        )}

        <div className="mill-bottom">
          Already remember it? <Link to="/login">Sign in</Link>
        </div>
      </motion.section>

      <style>{`
        .mill-forgot {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: 35px 20px;
          background: #f5f3ee;
          color: #282a29;
          font-family: Georgia, 'Times New Roman', serif;
        }

        .mill-forgot-panel {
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

        .mill-forgot-panel h1 {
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

        .mill-forgot-panel > p {
          font-family: Arial,sans-serif;
          color: #77766f;
          font-size: 13px;
          line-height: 1.9;
          margin-bottom: 30px;
        }

        .mill-forgot-panel form label {
          display: block;
          margin-bottom: 10px;
          font-family: Arial,sans-serif;
          font-size: 12px;
          color: #55544e;
        }

        .mill-forgot-panel form input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid #ddd7ca;
          background: #fff;
          outline: none;
          font-family: Arial,sans-serif;
          font-size: 13px;
        }

        .mill-forgot-panel form input:focus {
          border-color: #a28a65;
        }

        .mill-forgot-panel button {
          width: 100%;
          padding: 16px;
          margin-top: 22px;
          background: #343a35;
          color: white;
          border: none;
          font-family: Arial,sans-serif;
          font-size: 12px;
          letter-spacing: .5px;
          cursor: pointer;
          transition: .25s;
        }

        .mill-forgot-panel button:hover {
          background: #8c7757;
        }

        .mill-forgot-panel button:disabled {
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

        .mill-bottom {
          margin-top: 32px;
          text-align: center;
          font-family: Arial,sans-serif;
          font-size: 12px;
          color: #77766f;
        }

        .mill-bottom a {
          color: #8c7757;
          font-weight: bold;
          text-decoration: none;
        }

        @media(max-width:480px) {
          .mill-forgot-panel {
            padding: 30px 23px;
          }
        }
      `}</style>
    </main>
  );
}
