// scheduler.js
const cron = require("node-cron");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const dataDir = path.join(__dirname, "machine learning", "data");
const script = path.join(__dirname, "machine learning", "retrain.py");
const PY = process.env.PYTHON_BIN || "python3";

function listFilesSafe(dir) {
  try {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isFile())
      .map((d) => d.name);
  } catch (e) {
    console.error("❌ Failed to read data dir:", e);
    return [];
  }
}

// 🔁 Retrain crop model per user @ 02:00 daily
cron.schedule("0 2 * * *", () => {
  const files = listFilesSafe(dataDir).filter((f) =>
    f.endsWith("_crop_data.csv")
  );
  if (files.length === 0) {
    console.log("[CRON] No crop CSVs found — skipping.");
    return;
  }

  files.forEach((filename) => {
    const safeEmail = filename.replace("_crop_data.csv", "");
    console.log(`[CRON] Retraining crop model for ${safeEmail}`);

    // Pass the user via EMAIL env; retrain.py reads EMAIL and trains crop model
    const cmd = `${PY} "${script}"`;
    exec(
      cmd,
      { env: { ...process.env, EMAIL: safeEmail } },
      (err, stdout, stderr) => {
        if (err) return console.error("❌ Crop train err:", err.message);
        if (stderr && stderr.trim()) console.error(stderr.trim());
        if (stdout && stdout.trim()) console.log(stdout.trim());
      }
    );
  });
});

// Note: Weather cron removed entirely (no weather model anymore).
