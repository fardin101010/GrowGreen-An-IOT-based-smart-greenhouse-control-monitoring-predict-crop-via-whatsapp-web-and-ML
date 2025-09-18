// middleware/auth.js
"use strict";
const jwt = require("jsonwebtoken");
const state = require("../state"); // in-memory last-email store (already used in server.js)

module.exports = function authUser(req, res, next) {
  try {
    const hdr = req.headers.authorization || "";
    const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;

    // Try JWT first
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const email = decoded.email;

        if (!email) {
          return res.status(401).json({ error: "Unauthorized" });
        }

        req.user = { email };
        req.token = token;
        req.authSource = "jwt";

        // cache last authed email for WS fallback (see server.js)
        try {
          state.setLastEmail(email);
        } catch (_) {
          // non-fatal: state module is best-effort
        }

        return next();
      } catch (_) {
        // fall through to dev mode below
      }
    }

    // Dev fallback (remove in prod)
    if (process.env.NODE_ENV !== "production") {
      const email =
        req.query.email ||
        req.headers["x-email"] ||
        req.body?.email ||
        process.env.DEV_EMAIL;

      if (email) {
        console.warn("⚠️ DEV auth fallback in use for:", email);
        req.user = { email };
        req.token = null;
        req.authSource = "dev";

        try {
          state.setLastEmail(email);
        } catch (_) {}

        return next();
      }
    }

    return res.status(401).json({ error: "Unauthorized" });
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized" });
  }
};
