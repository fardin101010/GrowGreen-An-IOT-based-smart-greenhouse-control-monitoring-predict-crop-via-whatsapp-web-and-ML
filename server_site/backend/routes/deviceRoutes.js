// backend/routes/deviceRoutes.js
const express = require("express");
const router = express.Router();

const authUser = require("../middleware/authUser");
const DeviceState = require("../models/deviceState");

// GET /devices/current - get current device state for logged-in user
router.get("/current", authUser, async (req, res) => {
  try {
    const email = req.user?.email;
    if (!email) return res.status(400).json({ error: "No email in token" });

    const state = await DeviceState.findOne({ email }).lean();
    if (!state) {
      return res.json({
        led1: false,
        led2: false,
        pump: false,
        fan: false,
        window: false,
      });
    }
    res.json({
      led1: !!state.led1,
      led2: !!state.led2,
      pump: !!state.pump,
      fan: !!state.fan,
      window: !!state.window,
      time: state.time,
    });
  } catch (err) {
    console.error("GET /devices/current error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
