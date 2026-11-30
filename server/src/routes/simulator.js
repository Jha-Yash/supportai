const express = require("express");
const protect = require("../middleware/auth");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { handleIncomingMessage } = require("../services/inbound");

const router = express.Router();
router.use(protect);

// The simulator lets you chat as a customer from the browser, without Telegram.
// It uses the SAME pipeline as a real Telegram message.

// POST /api/simulator -> send a message as the test customer
router.post("/", async (req, res) => {
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ message: "Message is empty" });

  const result = await handleIncomingMessage({
    business: req.business,
    channel: "simulator",
    chatId: "test-customer",
    customerName: "Test Customer",
    text,
  });
  res.status(202).json(result); // 202 Accepted = the AI reply comes later
});

// GET /api/simulator -> the test customer's chat history
router.get("/", async (req, res) => {
  const conversation = await Conversation.findOne({ business: req.business._id, channel: "simulator", chatId: "test-customer" });
  const messages = conversation ? await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 }) : [];
  res.json({ conversation, messages });
});

module.exports = router;
