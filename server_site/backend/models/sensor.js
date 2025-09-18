// models/sensor.js
const mongoose = require("mongoose");

const sensorSchema = new mongoose.Schema(
  {
    email: { type: String, index: true, required: true },

    // features used by the ML model
    N: Number,
    P: Number,
    K: Number,
    temperature: Number,
    humidity: Number,

    // extra telemetry for UI/monitoring
    soilMoisture: Number,
    gas: Number,
    light: Number,
    solarVoltage: Number,

    // device states (optional)
    led1: Boolean,
    led2: Boolean,
    pump: Boolean,
    fan: Boolean,
    window: Boolean,

    timestamp: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

module.exports = mongoose.model("Sensor", sensorSchema);
