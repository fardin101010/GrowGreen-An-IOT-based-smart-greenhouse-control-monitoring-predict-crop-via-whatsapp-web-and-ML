// routes/mlRoutes.js
const express = require("express");
const router = express.Router();
const authUser = require("../middleware/authUser");
const cropCtrl = require("../controllers/cropMLController");

// Predict from latest sensor row (auth required)
router.get("/predict/crop", authUser, cropCtrl.predictFromLatest);

// Optional: manual prediction for testing/debugging (auth required here; change if you want)
router.post("/predict/crop/manual", authUser, cropCtrl.predictFromBody);

module.exports = router;
