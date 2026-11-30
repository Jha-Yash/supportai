import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";

export default function Settings() {
  const [business, setBusiness] = useState(null);
  const [message, setMessage] = useState("");
  const [botToken, setBotToken] = useState("");
  const [telegramMessage, setTelegramMessage] = useState("");

  useEffect(() => {
    api.get("/business").then((res) => setBusiness(res.data));
  }, []);

  if (!business) return <p className="muted">Loading...</p>;

  // Small helpers to edit the products / faqs lists
  const setField = (key, value) => setBusiness({ ...business, [key]: value });
  const updateItem = (list, index, key, value) =>
    setField(list, business[list].map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  const removeItem = (list, index) => setField(list, business[list].filter((_, i) => i !== index));

  const save = async () => {
    try {
      const { name, description, faqs, products } = business;
      const res = await api.put("/business", { name, description, faqs, products });
      setBusiness(res.data);
      setMessage("Saved! The AI will use this right away.");
    } catch (err) {
      setMessage(errorMessage(err));
    }
  };

  const connectTelegram = async () => {
    setTelegramMessage("Connecting...");
    try {
      const res = await api.post("/business/telegram", { botToken });
      setField("telegramBotUsername", res.data.botUsername);
      setBotToken("");
      setTelegramMessage(`Connected to @${res.data.botUsername}`);
    } catch (err) {
      setTelegramMessage(errorMessage(err));
    }
  };

  return (
    <div className="settings">
      <h2>Settings</h2>

      <div className="card">
        <h3>Business</h3>
        <label>Name</label>
        <input value={business.name} onChange={(e) => setField("name", e.target.value)} />
        <label>Description (what you sell, location, timings)</label>
        <textarea rows={3} value={business.description} onChange={(e) => setField("description", e.target.value)} />
      </div>

      <div className="card">
        <h3>Products</h3>
        {business.products.map((p, i) => (
          <div key={i} className="item-row">
            <input placeholder="Name" value={p.name} onChange={(e) => updateItem("products", i, "name", e.target.value)} />
            <input type="number" placeholder="Price" value={p.price} onChange={(e) => updateItem("products", i, "price", e.target.value)} />
            <input placeholder="Description" value={p.description} onChange={(e) => updateItem("products", i, "description", e.target.value)} />
            <button className="secondary" onClick={() => removeItem("products", i)}>
              Remove
            </button>
          </div>
        ))}
        <button className="secondary" onClick={() => setField("products", [...business.products, { name: "", price: "", description: "" }])}>
          + Add product
        </button>
      </div>

      <div className="card">
        <h3>FAQs</h3>
        {business.faqs.map((f, i) => (
          <div key={i} className="item-row">
            <input placeholder="Question" value={f.question} onChange={(e) => updateItem("faqs", i, "question", e.target.value)} />
            <input placeholder="Answer" value={f.answer} onChange={(e) => updateItem("faqs", i, "answer", e.target.value)} />
            <button className="secondary" onClick={() => removeItem("faqs", i)}>
              Remove
            </button>
          </div>
        ))}
        <button className="secondary" onClick={() => setField("faqs", [...business.faqs, { question: "", answer: "" }])}>
          + Add FAQ
        </button>
      </div>

      {message && <div className="success">{message}</div>}
      <button onClick={save}>Save changes</button>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Telegram bot (optional)</h3>
        <p className="muted small">Create a bot with @BotFather on Telegram and paste its token here.</p>
        {business.telegramBotUsername && (
          <p>
            Connected: <b>@{business.telegramBotUsername}</b>
          </p>
        )}
        <div className="item-row">
          <input type="password" placeholder="Bot token" value={botToken} onChange={(e) => setBotToken(e.target.value)} />
          <button onClick={connectTelegram} disabled={!botToken}>
            Connect
          </button>
        </div>
        {telegramMessage && <p className="small">{telegramMessage}</p>}
      </div>
    </div>
  );
}
