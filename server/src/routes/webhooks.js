const express = require("express");
const Business = require("../models/Business");
const { handleIncomingMessage } = require("../services/inbound");

const router = express.Router();

// POST /api/webhooks/telegram/:businessId
// Telegram calls this URL every time a customer messages the bot.
router.post("/telegram/:businessId", async (req, res) => {
  const business = await Business.findById(req.params.businessId).select("+webhookSecret");
  if (!business) return res.sendStatus(404);

  // 1. Check the request really comes from Telegram (it sends our secret back in this header)
  if (req.get("X-Telegram-Bot-Api-Secret-Token") !== business.webhookSecret) {
    return res.sendStatus(401);
  }

  // 2. Ignore anything that isn't text (stickers, photos). Still reply 200,
  //    otherwise Telegram keeps retrying.
  const msg = req.body.message;
  if (!msg || !msg.text) return res.sendStatus(200);

  // 3. Save, show live, and queue the AI reply (all fast)
  await handleIncomingMessage({
    business,
    channel: "telegram",
    chatId: msg.chat.id,
    customerName: msg.from?.first_name || "Unknown",
    text: msg.text,
    telegramUpdateId: req.body.update_id,
  });

  // 4. Answer Telegram right away. The AI reply is sent later by the worker.
  res.sendStatus(200);
});

module.exports = router;
