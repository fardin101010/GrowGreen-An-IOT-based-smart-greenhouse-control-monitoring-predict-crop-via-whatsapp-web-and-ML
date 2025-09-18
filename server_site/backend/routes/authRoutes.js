// routes/authRoutes.js
const express = require("express");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const Otp = require("../models/otp");
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const authUser = require("../middleware/auth"); // << add
const state = require("../state"); // optional: to clear lastEmail if you want

const router = express.Router();
const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

// transporter as you had it...
const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

// Request OTP (keep your current logic; consider deleting old OTPs first)
router.post("/request-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);

    // optional: clear old OTPs for this email
    await Otp.deleteMany({ email });
    await Otp.create({ email, otpHash });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Your GrowGreen OTP Code",
      text: `Your OTP code is ${otp}. It expires in 5 minutes.`,
    });

    res.json({ message: "OTP sent to email" });
  } catch (err) {
    console.error("OTP send error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// Verify OTP -> issue JWT
router.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp)
    return res.status(400).json({ message: "Email and OTP required" });

  const record = await Otp.findOne({ email }).sort({ createdAt: -1 });
  if (!record)
    return res.status(400).json({ message: "OTP expired or not found" });

  const ok = await bcrypt.compare(otp, record.otpHash);
  if (!ok) return res.status(400).json({ message: "Invalid OTP" });

  await Otp.deleteMany({ email });

  // ensure user exists (register on first OTP verify)
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ email });

  // issue JWT
  const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "7d" });

  res.json({ message: "OTP verified", email, token });
});

/**
 * Logout (logs the email to the server console)
 * Requires Authorization: Bearer <token> or dev fallback in non-production.
 */
router.post("/logout", authUser, async (req, res) => {
  const email = req.user?.email || "unknown";
  console.log(`🔻 logged out ${email}`);

  // OPTIONAL: if you want to clear the last-email cache so WS fallback stops:
  // try { state.setLastEmail(null); } catch (_) {}

  return res.json({ message: "Logged out" });
});

module.exports = router;
