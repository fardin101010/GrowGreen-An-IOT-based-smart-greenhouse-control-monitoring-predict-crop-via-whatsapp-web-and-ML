const mongoose = require("mongoose");

const deviceStateSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
  led1: Boolean,
  led2: Boolean,
  pump: Boolean,
  fan: Boolean,
  window: Boolean,
  time: { type: Date, default: Date.now },
});

module.exports = mongoose.model("DeviceState", deviceStateSchema);
