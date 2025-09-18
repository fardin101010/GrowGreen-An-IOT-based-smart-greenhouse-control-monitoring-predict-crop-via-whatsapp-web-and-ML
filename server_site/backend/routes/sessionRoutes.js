// backend/routes/sessionRoutes.js
const router = require("express").Router();
const state = require("../state");

// Attach / refresh the active email (call this right after login)
router.post("/attach", (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "email required" });
  state.setLastEmail(email);
  return res.json({ ok: true, email, ts: Date.now() });
});

// Optional: clear on logout
router.post("/detach", (_req, res) => {
  state.clearLastEmail();
  return res.json({ ok: true });
});

// Optional: check who is attached (for debugging)
router.get("/whoami", (_req, res) => {
  const last = state.getLastEmail();
  res.json({
    email: last.email || null,
    ts: last.ts || 0,
    ageMs: last.ts ? Date.now() - last.ts : null,
  });
});

module.exports = router;
