import { useCallback, useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../api";
import { useSocketEvent } from "../context/SocketContext";

// Chat as a customer, without Telegram. The message goes through the same
// backend steps: save -> queue -> worker -> AI -> reply comes back over Socket.io.
export default function Simulator() {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get("/simulator").then((res) => {
      setConversationId(res.data.conversation?._id || null);
      setMessages(res.data.messages);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [messages]);

  // LIVE: add messages for the test chat as they arrive
  const onNewMessage = useCallback(
    ({ message, conversation }) => {
      if (conversation.channel !== "simulator") return;
      setConversationId(conversation._id);
      setMessages((list) => (list.some((m) => m._id === message._id) ? list : [...list, message]));
      if (message.sender !== "customer") setWaiting(false);
    },
    []
  );
  useSocketEvent("message:new", onNewMessage);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setError("");
    try {
      const res = await api.post("/simulator", { text });
setText("");
// Only show "AI is typing" if the AI is in charge of this chat
if (res.data.conversation?.mode === "ai") setWaiting(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const examples = ["Hi, what do you sell?", "Price kya hai?", "I want to order 2 today", "Delivery kab tak hogi?"];

  return (
    <div>
      <h2>Test chat</h2>
      <p className="muted">Pretend to be a customer. Try English, Hindi or Hinglish.</p>

      <div className="card chat phone">
        <div className="messages">
          {messages.map((m) => (
            <div key={m._id} className={`bubble ${m.sender === "customer" ? "owner" : "customer"}`}>
              <div>{m.text}</div>
              <div className="meta">{m.sender === "customer" ? "You (customer)" : m.sender === "ai" ? "AI" : "Owner"}</div>
            </div>
          ))}
          {waiting && <div className="muted small">AI is typing...</div>}
          <div ref={bottomRef} />
        </div>
        <div className="samples">
          {examples.map((s) => (
            <button key={s} className="secondary small" onClick={() => setText(s)}>
              {s}
            </button>
          ))}
        </div>
        {error && <div className="error">{error}</div>}
        <form className="composer" onSubmit={send}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message as the customer" />
          <button>Send</button>
        </form>
      </div>
    </div>
  );
}
