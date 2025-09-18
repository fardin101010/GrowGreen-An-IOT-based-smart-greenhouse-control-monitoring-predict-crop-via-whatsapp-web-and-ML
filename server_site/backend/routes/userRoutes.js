const express = require("express");
const router = express.Router();
const { checkUser } = require("../controllers/userController");

// ✅ Only allow checking if user exists
router.get("/:email", checkUser);

module.exports = router;
