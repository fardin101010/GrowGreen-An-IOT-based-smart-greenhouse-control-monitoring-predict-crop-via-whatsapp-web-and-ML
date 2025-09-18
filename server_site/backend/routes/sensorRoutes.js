// backend/routes/sensorRoutes.js
const express = require("express");
const router = express.Router();

const sensorController = require("../controllers/sensorController");
const authUser = require("../middleware/authUser");

// DEBUG: confirm we actually reach this router
router.use((req, _res, next) => {
  console.log(`[HTTP] /sensors ${req.method} ${req.originalUrl}`);
  next();
});

// All sensor routes require auth
router.use(authUser);

// POST - Ingest sensor data for the authenticated user
router.post("/", sensorController.postSensorData);

// GET - Latest sensor data with explicit limit (handled/capped in controller)
router.get(
  "/latest/:limit",
  (req, res, next) => {
    const n = Number(req.params.limit);
    req.params.limit = Number.isFinite(n) ? String(n) : "50";
    next();
  },
  sensorController.getLatestSensorData
);

// GET - Default latest sensor data (limit=50)
router.get(
  "/latest",
  (req, res, next) => {
    req.params.limit = "50";
    next();
  },
  sensorController.getLatestSensorData
);

// GET - Recent 50 readings (alias)
router.get(
  "/recent",
  (req, res, next) => {
    req.params.limit = "50";
    next();
  },
  sensorController.getLatestSensorData
);

module.exports = router;
