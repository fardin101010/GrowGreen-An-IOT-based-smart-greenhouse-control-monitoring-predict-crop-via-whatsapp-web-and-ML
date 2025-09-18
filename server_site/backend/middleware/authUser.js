// backend/middleware/authUser.js
const jwt = require("jsonwebtoken");
const admin = require("firebase-admin");
const state = require("../state");

// Init Firebase Admin
if (!admin.apps.length) {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({ credential: admin.credential.cert(svc) });
    console.log("Firebase Admin initialized from FIREBASE_SERVICE_ACCOUNT");
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp();
    console.log(
      "Firebase Admin initialized from GOOGLE_APPLICATION_CREDENTIALS"
    );
  } else {
    console.warn(
      "Firebase Admin NOT configured. Google ID tokens won't verify."
    );
  }
}

function parseBearer(req) {
  const h = req.headers.authorization || req.headers.Authorization;
  if (!h) return null;
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1] : null;
}

function looksLikeFirebaseIdToken(token) {
  try {
    const [h, p] = token.split(".");
    const header = JSON.parse(Buffer.from(h, "base64").toString("utf8"));
    const payload = JSON.parse(Buffer.from(p, "base64").toString("utf8"));
    return (
      header?.alg === "RS256" &&
      typeof payload?.iss === "string" &&
      payload.iss.includes("securetoken.google.com")
    );
  } catch {
    return false;
  }
}

module.exports = async function authUser(req, res, next) {
  const token = parseBearer(req);

  // ---- DEV FALLBACK (no token) ----
  if (!token && process.env.NODE_ENV !== "production") {
    const last = state.getLastEmail?.() || {};
    const email =
      req.headers["x-email"] ||
      req.query.email ||
      req.body?.email ||
      last.email ||
      process.env.DEV_EMAIL;

    if (email) {
      console.warn(
        `⚠️ DEV auth fallback for ${email} on ${req.method} ${req.originalUrl}`
      );
      req.user = { email, provider: "dev" };
      try {
        state.setLastEmail(email);
      } catch {}
      return next();
    }

    console.warn("Auth: Missing bearer AND no dev fallback email.");
    return res
      .status(401)
      .json({ error: "Missing Authorization Bearer token" });
  }

  // ---- With token ----
  if (!token) {
    console.warn("Auth: Missing Authorization Bearer token");
    return res
      .status(401)
      .json({ error: "Missing Authorization Bearer token" });
  }

  // Firebase token
  if (looksLikeFirebaseIdToken(token)) {
    if (!admin.apps.length) {
      console.warn("Firebase token provided but Admin not configured.");
      return res.status(401).json({
        error:
          "Firebase Admin not configured on server. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT.",
      });
    }
    try {
      const decoded = await admin.auth().verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: decoded.email,
        provider: "firebase",
      };
      console.log(`Auth OK (firebase) for ${decoded.email}`);
      if (req.user?.email) state.setLastEmail(req.user.email);
      return next();
    } catch (e) {
      console.warn("Firebase verify failed:", e?.errorInfo?.code || e.message);
      return res.status(401).json({ error: "Invalid Firebase token" });
    }
  }

  // Our OTP JWT
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET not set");
    return res.status(500).json({ error: "Server misconfiguration" });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = { id: decoded.id, email: decoded.email, provider: "jwt" };
    console.log(`Auth OK (jwt) for ${decoded.email}`);
    if (req.user?.email) state.setLastEmail(req.user.email);
    return next();
  } catch (e) {
    console.warn("JWT verify failed:", e.message);
    return res.status(401).json({ error: "Invalid token" });
  }
};
