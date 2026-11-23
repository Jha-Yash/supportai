const express = require("express");
const protect = require("../middleware/auth");
const Business = require("../models/Business");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const telegram = require("../services/telegram");

const router = express.Router();
router.use(protect);

// GET /api/business -> profile, FAQs, products
router.get("/", (req, res) => res.json(req.business));

// PUT /api/business -> update profile, FAQs and products
router.put("/", async (req, res) => {
  const { name, description, faqs, products } = req.body;
  const business = await Business.findByIdAndUpdate(
    req.business._id,
    { name, description, faqs, products },
    { new: true }
  );
  res.json(business);
});

// POST /api/business/telegram -> connect a Telegram bot
router.post("/telegram", async (req, res) => {
  const { botToken } = req.body;
  if (!botToken) return res.status(400).json({ message: "Bot token is required" });

  try {
    const bot = await telegram.getMe(botToken); // fails if the token is wrong
    const business = await Business.findById(req.business._id).select("+webhookSecret");

    // Tell Telegram where to send messages for this bot
    const url = `${process.env.PUBLIC_URL}/api/webhooks/telegram/${business._id}`;
    await telegram.setWebhook(botToken, url, business.webhookSecret);

    business.telegramBotToken = botToken;
    business.telegramBotUsername = bot.username;
    await business.save();
    res.json({ botUsername: bot.username });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /api/business/stats -> numbers for the dashboard
router.get("/stats", async (req, res) => {
  const b = req.business._id;
  res.json({
    conversations: await Conversation.countDocuments({ business: b }),
    leads: await Conversation.countDocuments({ business: b, isLead: true }),
    converted: await Conversation.countDocuments({ business: b, isLead: true, leadStatus: "converted" }),
    aiReplies: await Message.countDocuments({ business: b, sender: "ai" }),
    ownerReplies: await Message.countDocuments({ business: b, sender: "owner" }),
  });
});

module.exports = router;
