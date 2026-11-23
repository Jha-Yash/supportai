const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const replyQueue = require("../queues/replyQueue");
const { emitToBusiness } = require("../socket");

/**
 * Handles one incoming customer message (from Telegram or the simulator).
 * Only FAST work happens here, so the webhook can answer Telegram quickly.
 * The slow AI reply is done later by the worker.
 */
async function handleIncomingMessage({ business, channel, chatId, customerName, text, telegramUpdateId }) {
  // 1. Skip duplicates: Telegram may send the same update again if we were slow.
  if (telegramUpdateId) {
    const already = await Message.findOne({ business: business._id, telegramUpdateId });
    if (already) return { duplicate: true };
  }

  // 2. Find this customer's conversation, or create it the first time.
  const conversation = await Conversation.findOneAndUpdate(
    { business: business._id, channel, chatId: String(chatId) },
    { customerName },
    { upsert: true, new: true }
  );

  // 3. Save the message
  const message = await Message.create({
    conversation: conversation._id,
    business: business._id,
    sender: "customer",
    text,
    telegramUpdateId,
  });

  conversation.lastMessage = text;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // 4. Show it live on the owner's dashboard
  emitToBusiness(business._id, "message:new", { message, conversation });

  // 5. If the AI is in charge, add a job to the queue. The worker will reply.
  if (conversation.mode === "ai") {
    await replyQueue.add("reply", { conversationId: conversation._id.toString() }, { jobId: `reply-${message._id}` });
  }

  return { message, conversation };
}

module.exports = { handleIncomingMessage };
