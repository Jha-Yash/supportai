const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const Business = require("../models/Business");

const router = express.Router();

const makeToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/register -> creates the owner AND their business
router.post("/register", async (req, res) => {
  const { name, email, password, businessName } = req.body;
  if (!name || !email || !password || !businessName) {
    return res.status(400).json({ message: "All fields are required" });
  }
  if (await User.findOne({ email })) return res.status(409).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed });
  await Business.create({
    owner: user._id,
    name: businessName,
    webhookSecret: crypto.randomBytes(24).toString("hex"), // random secret for Telegram
  });

  res.status(201).json({ token: makeToken(user._id), user: { name, email } });
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password || "", user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  res.json({ token: makeToken(user._id), user: { name: user.name, email: user.email } });
});

module.exports = router;
