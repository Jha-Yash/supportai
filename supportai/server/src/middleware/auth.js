const jwt = require("jsonwebtoken");
const Business = require("../models/Business");

// Protects routes: checks the JWT and attaches the user and their business.
async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Not logged in" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.id;
    req.business = await Business.findOne({ owner: payload.id });
    if (!req.business) return res.status(404).json({ message: "Business not found" });
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = protect;
