// controllers/cropMLController.js
const path = require("path");
const { execFile } = require("child_process");
const Sensor = require("../models/sensor");

const PYTHON_BIN = process.env.PYTHON_BIN || "python";
const PY_PREDICT = path.join(__dirname, "..", "machine learning", "predict.py");

// Build the JSON payload the Python predictor expects
function buildFeaturePayload(doc) {
  // Only include keys the model was trained on.
  const out = {};
  if (doc == null) return out;

  // Core features (present in your CSV and model)
  if (doc.N != null) out.N = Number(doc.N);
  if (doc.P != null) out.P = Number(doc.P);
  if (doc.K != null) out.K = Number(doc.K);
  if (doc.temperature != null) out.temperature = Number(doc.temperature);
  if (doc.humidity != null) out.humidity = Number(doc.humidity);

  // Extra live fields are NOT passed; the model doesn’t use them.
  return out;
}

/**
 * GET /api/ml/predict/crop
 * Uses the authenticated user's latest sensor reading to predict the best crop.
 */
exports.predictFromLatest = async (req, res) => {
  try {
    const email = req.user?.email;
    if (!email) return res.status(400).json({ error: "Email required" });

    const latest = await Sensor.findOne({ email })
      .sort({ timestamp: -1 })
      .lean();
    if (!latest) return res.status(404).json({ error: "No sensor data yet" });

    const payload = buildFeaturePayload(latest);

    execFile(
      PYTHON_BIN,
      [PY_PREDICT, JSON.stringify(payload)],
      { timeout: 8000 },
      (err, stdout, stderr) => {
        if (err) {
          console.error("predictFromLatest python err:", err);
          return res.status(500).json({ error: "Prediction failed" });
        }
        if (stderr) console.warn("predict.py stderr:", stderr?.toString());

        let out;
        try {
          out = JSON.parse(stdout.toString().trim() || "{}");
        } catch (e) {
          console.error("predictFromLatest parse err:", e, "stdout:", stdout);
          return res.status(500).json({ error: "Bad predictor output" });
        }
        if (out.error) return res.status(400).json(out);

        return res.json({
          crop: out.crop || null,
          top: out.top || [],
          using: Object.keys(payload), // which features went in
          at: latest.timestamp,
        });
      }
    );
  } catch (e) {
    console.error("predictFromLatest exception:", e);
    res.status(500).json({ error: "Internal error" });
  }
};

/**
 * POST /api/ml/predict/crop/manual
 * Optional: Send values in body to get a crop prediction.
 */
exports.predictFromBody = async (req, res) => {
  try {
    const payload = buildFeaturePayload(req.body || {});
    execFile(
      PYTHON_BIN,
      [PY_PREDICT, JSON.stringify(payload)],
      { timeout: 8000 },
      (err, stdout, stderr) => {
        if (err) {
          console.error("predictFromBody python err:", err);
          return res.status(500).json({ error: "Prediction failed" });
        }
        if (stderr) console.warn("predict.py stderr:", stderr?.toString());

        let out;
        try {
          out = JSON.parse(stdout.toString().trim() || "{}");
        } catch (e) {
          console.error("predictFromBody parse err:", e, "stdout:", stdout);
          return res.status(500).json({ error: "Bad predictor output" });
        }
        if (out.error) return res.status(400).json(out);

        return res.json({
          crop: out.crop || null,
          top: out.top || [],
          using: Object.keys(payload),
        });
      }
    );
  } catch (e) {
    console.error("predictFromBody exception:", e);
    res.status(500).json({ error: "Internal error" });
  }
};
