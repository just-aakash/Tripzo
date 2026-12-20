
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const { sendEmail } = require("../services/emailService");

// ===============================
// REGISTER
// ===============================

const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      age,
      experienceMode,
    } = req.body;

    if (!name || !email || !password || !age) {
      return res.status(400).json({
        message: "Please fill all required fields.",
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      age,
      experienceMode:
        experienceMode === "classic" ? "classic" : "dynamic",
    });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Account created successfully.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        age: user.age,
        experienceMode: user.experienceMode,
      },
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Server error during registration.",
    });
  }
};

// ===============================
// LOGIN
// ===============================

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        age: user.age,
        experienceMode: user.experienceMode,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Server error during login.",
    });
  }
};

// ===============================
// FORGOT PASSWORD
// ===============================

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    const successMessage =
      "If an account with this email exists, a password reset link has been sent.";

    if (!user) {
      return res.status(200).json({
        message: successMessage,
      });
    }

    const resetToken = crypto
      .randomBytes(32)
      .toString("hex");

    const hashedResetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.passwordResetToken = hashedResetToken;

    user.passwordResetExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is missing from backend .env");
    }

    const resetLink =
      `${frontendUrl.replace(/\/$/, "")}/reset-password/${resetToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Reset Your TravelMate AI Password",

        text: `
Hello ${user.name},

We received a request to reset your TravelMate AI account password.

Use this link to reset your password:

${resetLink}

This link expires in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email.

TravelMate AI Team
        `,

        html: `
          <div style="
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: auto;
            padding: 30px;
            background: #f8fafc;
            border-radius: 12px;
          ">
            <h2 style="color: #2563eb;">TravelMate AI</h2>

            <h3>Password Reset Request</h3>

            <p>Hello ${user.name},</p>

            <p>
              We received a request to reset your
              TravelMate AI account password.
            </p>

            <p>
              Click the button below to create a new password.
            </p>

            <a
              href="${resetLink}"
              style="
                display: inline-block;
                padding: 14px 24px;
                background: #2563eb;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
              "
            >
              Reset Password
            </a>

            <p style="margin-top: 25px;">
              This link expires in <strong>15 minutes</strong>
              and can only be used once.
            </p>

            <p>
              If you did not request this, you can safely ignore this email.
            </p>

            <hr />

            <p style="color: #64748b; font-size: 12px;">
              TravelMate AI Team
            </p>
          </div>
        `,
      });
    } catch (emailError) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;

      await user.save();

      throw emailError;
    }

    return res.status(200).json({
      message: successMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      message: "Unable to process your password reset request right now.",
    });
  }
};

// ===============================
// RESET PASSWORD
// ===============================

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    // Validate token

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        message: "Invalid or expired password reset link.",
      });
    }

    // Validate new password

    if (!password || typeof password !== "string") {
      return res.status(400).json({
        message: "Please enter your new password.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters.",
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        message: "Passwords do not match.",
      });
    }

    // Hash the token received from the URL

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find user with a valid, unexpired reset token

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired password reset link.",
      });
    }

    // Hash and update the new password

    user.password = await bcrypt.hash(password, 10);

    // Invalidate the reset link

    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    return res.status(200).json({
      message: "Password reset successfully. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      message: "Unable to reset password right now.",
    });
  }
};

// ===============================
// EXPORT CONTROLLERS
// ===============================

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
};
