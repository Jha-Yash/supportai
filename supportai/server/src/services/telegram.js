// Small wrapper around the Telegram Bot API (https://core.telegram.org/bots/api).
// Node 18+ has fetch built in, so no extra library is needed.

async function callTelegram(token, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method} failed: ${data.description}`);
  return data.result;
}

// Checks the token is valid and returns the bot's username.
function getMe(token) {
  return callTelegram(token, "getMe", {});
}

// Tells Telegram: "send every new message for this bot to this URL".
// secret_token is sent back to us in a header on every webhook call.
function setWebhook(token, url, secret) {
  return callTelegram(token, "setWebhook", {
    url,
    secret_token: secret,
    allowed_updates: ["message"],
  });
}

function sendMessage(token, chatId, text) {
  return callTelegram(token, "sendMessage", { chat_id: chatId, text });
}

module.exports = { getMe, setWebhook, sendMessage };
