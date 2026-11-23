const mongoose = require("mongoose");

// The business owner who logs into the dashboard.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true }, // bcrypt hash, never plain text
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
