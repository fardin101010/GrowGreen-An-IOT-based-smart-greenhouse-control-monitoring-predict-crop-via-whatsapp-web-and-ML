const User = require("../models/User");

exports.checkUser = async (req, res) => {
  const { email } = req.params;
  try {
    const existingUser = await User.findOne({ email });
    res.json({ exists: !!existingUser });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};
