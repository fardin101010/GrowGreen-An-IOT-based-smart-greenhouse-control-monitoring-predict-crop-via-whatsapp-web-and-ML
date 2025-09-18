// controllers/deviceController.js
const DeviceState = require("../models/deviceState");

/**
 * Update device state for the authenticated user.
 * Email is ALWAYS taken from req.user.email.
 */
async function setDeviceState(req, res) {
  try {
    const email = req.user?.email; // locked to authenticated user
    if (!email) return res.status(400).json({ error: "Email required" });

    // Normalize booleans: accept truthy/falsy and cast
    const bool = (v) => (typeof v === "boolean" ? v : !!Number(v));
    const { led1, led2, fan, pump, window } = req.body;

    const updated = await DeviceState.findOneAndUpdate(
      { email },
      {
        led1: bool(led1),
        led2: bool(led2),
        fan: bool(fan),
        pump: bool(pump),
        window: bool(window),
        time: new Date(),
      },
      { upsert: true, new: true }
    ).lean();

    return res.json({
      message: "Device state updated",
      state: {
        email,
        led1: !!updated.led1,
        led2: !!updated.led2,
        fan: !!updated.fan,
        pump: !!updated.pump,
        window: !!updated.window,
        time: updated.time,
      },
    });
  } catch (err) {
    console.error("❌ setDeviceState error:", err);
    return res.status(500).json({ error: "Failed to update device state" });
  }
}

/**
 * Get current device state for the authenticated user.
 * Returns defaults (all OFF) if none exists yet.
 */
async function getCurrentDeviceState(req, res) {
  try {
    const email = req.user?.email; // locked to authenticated user
    if (!email) return res.status(400).json({ error: "Email required" });

    const latestState = await DeviceState.findOne({ email })
      .sort({ time: -1 })
      .lean();

    if (!latestState) {
      return res.json({
        led1: false,
        led2: false,
        pump: false,
        fan: false,
        window: false,
        time: null,
      });
    }

    return res.json({
      led1: !!latestState.led1,
      led2: !!latestState.led2,
      pump: !!latestState.pump,
      fan: !!latestState.fan,
      window: !!latestState.window,
      time: latestState.time,
    });
  } catch (err) {
    console.error("❌ getCurrentDeviceState error:", err);
    return res.status(500).json({ error: "Failed to fetch device state" });
  }
}

module.exports = { setDeviceState, getCurrentDeviceState };
