const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

// The instructions: who the AI is, what it knows, and what to return.
function buildPrompt(business) {
  const products = business.products.map((p) => `- ${p.name}: Rs ${p.price}. ${p.description || ""}`).join("\n");
  const faqs = business.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n");

  return `You are the customer support assistant for "${business.name}".
About: ${business.description}

PRODUCTS:
${products || "None"}

FAQS:
${faqs || "None"}

RULES:
- Answer only using the products and FAQs above. If you don't know, say a team member will reply soon. Never invent prices.
- Reply in the same language as the customer (English, Hindi or Hinglish).
- Keep replies short, 1-3 sentences.

Also decide if this customer is a lead (wants to buy, asks price, wants to order or book).

Return ONLY this JSON:
{"reply": "your reply", "isLead": true or false, "leadScore": number 0-100, "summary": "one line about what the customer wants"}`;
}

// history = list of saved messages, oldest first
async function generateReply(business, history) {
  // Gemini uses role "user" for the customer and "model" for our side.
  const contents = history.map((m) => ({
    role: m.sender === "customer" ? "user" : "model",
    parts: [{ text: m.text }],
  }));

  const response = await ai.models.generateContent({
    model: MODEL,
    contents,
    config: {
      systemInstruction: buildPrompt(business),
      responseMimeType: "application/json", // ask for JSON instead of plain text
    },
  });

  return parseAIResponse(response.text);
}

// Never trust AI output blindly. If the JSON is broken, use safe defaults.
function parseAIResponse(text) {
  try {
    const data = JSON.parse(text);
    return {
      reply: data.reply || "Thanks! A team member will reply soon.",
      isLead: data.isLead === true,
      leadScore: Math.min(100, Math.max(0, Number(data.leadScore) || 0)),
      summary: data.summary || "",
    };
  } catch {
    return { reply: "Thanks! A team member will reply soon.", isLead: false, leadScore: 0, summary: "" };
  }
}

module.exports = { generateReply, parseAIResponse };
