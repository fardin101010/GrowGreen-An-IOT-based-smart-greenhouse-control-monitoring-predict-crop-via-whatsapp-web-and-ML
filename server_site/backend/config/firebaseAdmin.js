// utils/firebaseAdmin.js
const admin = require("firebase-admin");

/**
 * You can initialize Firebase Admin in either of two ways:
 * 1) Set GOOGLE_APPLICATION_CREDENTIALS to a service-account JSON path
 * 2) Put the JSON in an env var FIREBASE_SERVICE_ACCOUNT (stringified)
 */
if (!admin.apps.length) {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(svc),
    });
  } else {
    // Will look for GOOGLE_APPLICATION_CREDENTIALS path if set
    admin.initializeApp();
  }
}

module.exports = admin;
