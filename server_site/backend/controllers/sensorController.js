// controllers/sensorController.js
const Sensor = require("../models/sensor");

const toNum = (v) =>
  v === undefined || v === null || v === "" ? null : Number(v);

/** Save a sensor sample for the authenticated user */
exports.postSensorData = async (req, res) => {
  try {
    const email = req.user?.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const payload = {
      email,
      // core features used by the model
      N: toNum(req.body.N),
      P: toNum(req.body.P),
      K: toNum(req.body.K),
      temperature: toNum(req.body.temperature),
      humidity: toNum(req.body.humidity),

      // extra telemetry you show in UI
      soilMoisture: toNum(req.body.soilMoisture),
      gas: toNum(req.body.gas),
      light: toNum(req.body.light),
      solarVoltage: toNum(req.body.solarVoltage),
      // device states (optional)
      led1: req.body.led1 === true || req.body.led1 === "true",
      led2: req.body.led2 === true || req.body.led2 === "true",
      pump: req.body.pump === true || req.body.pump === "true",
      fan: req.body.fan === true || req.body.fan === "true",
      window: req.body.window === true || req.body.window === "true",

      timestamp: new Date(),
    };

    await new Sensor(payload).save();
    res.status(201).json({ message: "Sensor data saved" });
  } catch (err) {
    console.error("postSensorData error:", err);
    res.status(500).json({ error: "Failed to save sensor data" });
  }
};

/** Get latest N rows for the authenticated user */
exports.getLatestSensorData = async (req, res) => {
  try {
    const email = req.user?.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const rawLimit = Number(req.params.limit || 50);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 500)
      : 50;

    const data = await Sensor.find({ email })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json(data);
  } catch (err) {
    console.error("getLatestSensorData error:", err);
    res.status(500).json({ error: "Failed to fetch sensor data" });
  }
};
