const mongoose = require("mongoose");

// One conversation = one customer chatting with one business.
// Customer details and lead details are stored right here to keep things simple.
const conversationSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },

    // Who the customer is
    channel: { type: String, enum: ["telegram", "simulator"], required: true },
    chatId: { type: String, required: true }, // Telegram chat id (or a fake id for the simulator)
    customerName: { type: String, default: "Unknown" },

    // "ai" = bot replies automatically, "human" = owner has taken over
    mode: { type: String, enum: ["ai", "human"], default: "ai" },

    // For the inbox list
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },

    // Lead info, filled in by the AI
    isLead: { type: Boolean, default: false },
    leadScore: { type: Number, default: 0 }, // 0-100, how likely to buy
    leadSummary: { type: String, default: "" },
    leadStatus: { type: String, enum: ["new", "contacted", "converted", "lost"], default: "new" },
  },
  { timestamps: true }
);

// The same Telegram user always maps to one conversation per business.
conversationSchema.index({ business: 1, channel: 1, chatId: 1 }, { unique: true });

module.exports = mongoose.model("Conversation", conversationSchema);
