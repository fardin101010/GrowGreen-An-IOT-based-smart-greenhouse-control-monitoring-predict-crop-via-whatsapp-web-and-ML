// config/db.js
const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("❌ MONGO_URI is not set. Check your .env file.");
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(uri, {
      // mongoose v7+ uses sensible defaults; options optional
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    // Optional: log the first part of the URI scheme for debugging only
    console.error("URI begins with:", uri.slice(0, 20));
    process.exit(1);
  }
};

module.exports = connectDB;
