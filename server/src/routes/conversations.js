const express = require("express");
const protect = require("../middleware/auth");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Business = require("../models/Business");
const { sendMessage } = require("../services/telegram");
const { emitToBusiness } = require("../socket");

const router = express.Router();
router.use(protect);

// GET /api/conversations -> inbox, newest first
router.get("/", async (req, res) => {
  const conversations = await Conversation.find({ business: req.business._id }).sort({ lastMessageAt: -1 });
  res.json(conversations);
});

// GET /api/conversations/leads -> only leads, highest score first
router.get("/leads", async (req, res) => {
  const leads = await Conversation.find({ business: req.business._id, isLead: true }).sort({ leadScore: -1 });
  res.json(leads);
});

// GET /api/conversations/:id/messages -> one full chat
router.get("/:id/messages", async (req, res) => {
  // Filtering by business means an owner can never open another owner's chat.
  const conversation = await Conversation.findOne({ _id: req.params.id, business: req.business._id });
  if (!conversation) return res.status(404).json({ message: "Conversation not found" });

  const messages = await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 });
  res.json({ conversation, messages });
});

// POST /api/conversations/:id/messages -> owner replies manually
router.post("/:id/messages", async (req, res) => {
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ message: "Message is empty" });

  const conversation = await Conversation.findOne({ _id: req.params.id, business: req.business._id });
  if (!conversation) return res.status(404).json({ message: "Conversation not found" });

  if (conversation.channel === "telegram") {
    const business = await Business.findById(req.business._id).select("+telegramBotToken");
    await sendMessage(business.telegramBotToken, conversation.chatId, text);
  }

  const message = await Message.create({ conversation: conversation._id, business: req.business._id, sender: "owner", text });

  // When the owner replies, the AI stops so they don't both answer.
  conversation.mode = "human";
  conversation.lastMessage = text;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  emitToBusiness(req.business._id, "message:new", { message, conversation });
  res.status(201).json(message);
});

// PATCH /api/conversations/:id -> change AI/human mode or lead status
router.patch("/:id", async (req, res) => {
  const updates = {};
  if (req.body.mode) updates.mode = req.body.mode; // "ai" or "human"
  if (req.body.leadStatus) updates.leadStatus = req.body.leadStatus; // new / contacted / converted / lost

  const conversation = await Conversation.findOneAndUpdate(
    { _id: req.params.id, business: req.business._id },
    updates,
    { new: true, runValidators: true } // runValidators checks the enum values
  );
  if (!conversation) return res.status(404).json({ message: "Conversation not found" });
  res.json(conversation);
});

module.exports = router;
