
const nodemailer = require("nodemailer");

// Create Gmail SMTP transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 465,

  // Port 465 uses SSL; port 587 uses STARTTLS.
  secure: Number(process.env.SMTP_PORT || 465) === 465,

  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_APP_PASSWORD,
  },
});

// Verify Gmail SMTP connection
const verifyEmailConnection = async () => {
  try {
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_APP_PASSWORD) {
      throw new Error("SMTP email credentials are missing in .env");
    }

    await transporter.verify();

    console.log("Gmail SMTP connection verified successfully.");

    return true;
  } catch (error) {
    console.error("Gmail SMTP connection failed:", error.message);
    throw error;
  }
};

// Reusable function for sending emails
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    if (!to || !subject || (!html && !text)) {
      throw new Error("Recipient, subject, and email content are required.");
    }

    const mailOptions = {
      from: `"TravelMate AI" <${process.env.SMTP_EMAIL}>`,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("Email sent successfully:", info.messageId);

    return info;
  } catch (error) {
    console.error("Email sending failed:", error.message);
    throw error;
  }
};

module.exports = {
  transporter,
  verifyEmailConnection,
  sendEmail,
};
