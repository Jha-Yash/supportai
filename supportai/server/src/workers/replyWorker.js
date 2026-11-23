const { Worker } = require("bullmq");
const connection = require("../config/redis");
const Business = require("../models/Business");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { generateReply } = require("../services/gemini");
const { sendMessage } = require("../services/telegram");
const { emitToBusiness } = require("../socket");

// Runs once for every job in the queue.
async function processReply(job) {
  const conversation = await Conversation.findById(job.data.conversationId);

  // The owner may have taken over while the job was waiting.
  if (!conversation || conversation.mode !== "ai") return "skipped";

  const business = await Business.findById(conversation.business).select("+telegramBotToken");

  // Last 20 messages, so the AI remembers the conversation.
  const history = await Message.find({ conversation: conversation._id }).sort({ createdAt: -1 }).limit(20);
  history.reverse(); // oldest first

  // 1. Ask the AI (the slow part, 1-3 seconds)
  const ai = await generateReply(business, history);

  // 2. Send the reply to the customer on Telegram
  if (conversation.channel === "telegram") {
    await sendMessage(business.telegramBotToken, conversation.chatId, ai.reply);
  }

  // 3. Save the AI reply
  const message = await Message.create({
    conversation: conversation._id,
    business: business._id,
    sender: "ai",
    text: ai.reply,
  });

  // 4. Update the conversation, and mark it as a lead if the customer wants to buy
  conversation.lastMessage = ai.reply;
  conversation.lastMessageAt = new Date();
  if (ai.isLead) {
    conversation.isLead = true;
    conversation.leadScore = Math.max(conversation.leadScore, ai.leadScore); // keep the highest score
    conversation.leadSummary = ai.summary;
  }
  await conversation.save();

  // 5. Show it live on the dashboard
  emitToBusiness(business._id, "message:new", { message, conversation });
  return "replied";
}

function startReplyWorker() {
  const worker = new Worker("ai-replies", processReply, { connection });
  worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed:`, err.message));
  console.log("Reply worker started");
}

module.exports = { startReplyWorker };
