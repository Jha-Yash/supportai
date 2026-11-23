const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
    sender: { type: String, enum: ["customer", "ai", "owner"], required: true },
    text: { type: String, required: true },
    // Telegram's id for the incoming update. Used to skip duplicates
    // if Telegram sends the same message twice.
    telegramUpdateId: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);
