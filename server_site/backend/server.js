// backend/server.js
const express = require("express");
const cors = require("cors");
const http = require("http");
const dotenv = require("dotenv");

// 1) Env first
dotenv.config();

// 2) DB
const connectDB = require("./config/db");
connectDB();

// 3) Optional last-email state (safe-require)
let state = { getLastEmail: () => ({}) };
try {
  state = require("./state");
} catch (_) {
  /* no-op */
}

// 4) App + server
const app = express();
const server = http.createServer(app);

// 5) CORS
const FRONTENDS = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || FRONTENDS.includes(origin)),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  })
);

// 6) Body parsers
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// 7) Routes
const userRoutes = require("./routes/userRoutes");
const sensorRoutes = require("./routes/sensorRoutes");
const deviceRoutes = require("./routes/deviceRoutes");
const mlRoutes = require("./routes/mlRoutes");
const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes"); // provides /session/attach, etc.

app.use("/users", userRoutes);
app.use("/sensors", sensorRoutes);
app.use("/devices", deviceRoutes);
app.use("/api/ml", mlRoutes);
app.use("/auth", authRoutes);
app.use("/session", sessionRoutes);

// 8) WebSocket ingestion (ESP32 → server)
const { Server } = require("ws");
const wss = new Server({ server });

// Log HTTP→WS upgrades (helps verify the ESP32 actually reaches this server)
server.on("upgrade", (req) => {
  console.log(
    "[WS] HTTP upgrade from",
    req?.socket?.remoteAddress,
    req?.headers?.["user-agent"] || "(no UA)"
  );
});

// Helper to keep numbers as numbers, and leave missing fields undefined
const toNum = (v) =>
  v === undefined || v === null || v === "" ? undefined : Number(v);

const WS_EMAIL_STALENESS_MS = Number(
  process.env.WS_EMAIL_STALENESS_MS || 5 * 60 * 1000 // default 5 minutes
);

// Load models once
const Sensor = require("./models/sensor");
let DeviceState;
try {
  DeviceState = require("./models/deviceState");
} catch (_) {}

wss.on("connection", (ws, req) => {
  console.log("[WS] client connected from", req?.socket?.remoteAddress);

  ws.on("error", (err) => {
    console.error("[WS] socket error:", err && err.message);
  });

  ws.on("close", (code, reason) => {
    console.warn("[WS] client closed:", code, reason?.toString?.());
  });

  ws.on("message", async (message) => {
    try {
      // Optional: raw log (shortened to avoid spam)
      const preview =
        message?.length > 200
          ? String(message).slice(0, 200) + "…"
          : String(message);
      console.log("[WS] RAW:", preview);

      // Parse JSON
      let parsed;
      try {
        parsed = JSON.parse(message);
      } catch (e) {
        console.warn("[WS] Non-JSON message ignored");
        return;
      }

      // Resolve email: payload.email -> last authed (/session/attach) -> DEV_EMAIL
      let email = parsed.email || null;
      let emailSrc = "payload";
      if (!email) {
        const last = state?.getLastEmail?.() || {};
        const fresh =
          last.email && Date.now() - (last.ts || 0) < WS_EMAIL_STALENESS_MS;
        if (fresh) {
          email = last.email;
          emailSrc = "session";
        }
      }
      if (!email && process.env.DEV_EMAIL) {
        email = process.env.DEV_EMAIL;
        emailSrc = "DEV_EMAIL";
      }

      if (!email) {
        console.warn(
          "[WS] No email in payload and no session/DEV fallback; skipping save."
        );
        return;
      }
      console.log(`[WS] using email=${email} via ${emailSrc}`);

      // Shape document — names MUST match models/sensor.js
      const doc = {
        email,
        // core features your model uses
        N: toNum(parsed.N),
        P: toNum(parsed.P),
        K: toNum(parsed.K),
        temperature: toNum(parsed.temperature),
        humidity: toNum(parsed.humidity),

        // extra telemetry for UI
        soilMoisture: toNum(parsed.soilMoisture),
        gas: toNum(parsed.gas),
        light: toNum(parsed.light),
        solarVoltage: toNum(parsed.solarVoltage),
        lm35TempC: toNum(parsed.lm35TempC),

        // device states
        led1: !!parsed.led1,
        led2: !!parsed.led2,
        pump: !!parsed.pump,
        fan: !!parsed.fan,
        window: !!parsed.window,

        timestamp: new Date(),
      };

      // Save sample into "sensors" collection
      try {
        const saved = await new Sensor(doc).save();
        console.log(
          `[WS] saved sensor for ${email} (_id=${saved._id.toString()})`
        );
      } catch (e) {
        console.error("[WS] Sensor.save error:", e.message);
      }

      // Upsert latest device-state (separate collection)
      if (DeviceState) {
        try {
          await DeviceState.findOneAndUpdate(
            { email },
            {
              led1: doc.led1,
              led2: doc.led2,
              pump: doc.pump,
              fan: doc.fan,
              window: doc.window,
              time: new Date(),
            },
            { upsert: true, new: true }
          );
        } catch (e) {
          console.error("[WS] DeviceState upsert error:", e.message);
        }
      }

      // Fan-out to other WS clients (dashboards)
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === 1) {
          client.send(JSON.stringify({ ...parsed, email }));
        }
      });
    } catch (err) {
      console.error("[WS] message error:", err.message);
    }
  });
});

// 9) Health + 404
app.get("/", (_req, res) => res.send("GrowGreen API is running"));
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// 10) Start
const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  console.log("CORS origins:", FRONTENDS);
});
