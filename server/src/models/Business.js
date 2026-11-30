const mongoose = require("mongoose");

// One owner has one business. FAQs and products are stored inside the
// business because the AI always needs them together.
const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    faqs: [{ question: String, answer: String }],
    products: [{ name: String, price: Number, description: String }],

    // Telegram settings. select: false = never sent to the frontend by default.
    telegramBotToken: { type: String, default: "", select: false },
    telegramBotUsername: { type: String, default: "" },
    webhookSecret: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Business", businessSchema);
