import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../api";
import { useSocketEvent } from "../context/SocketContext";

const time = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Inbox() {
  const { id } = useParams(); // id of the open conversation (from the URL)
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  // Load the inbox list
  useEffect(() => {
    api.get("/conversations").then((res) => setConversations(res.data));
  }, []);

  // Load the chat when a conversation is opened
  useEffect(() => {
    if (!id) return;
    api.get(`/conversations/${id}/messages`).then((res) => {
      setActive(res.data.conversation);
      setMessages(res.data.messages);
    });
  }, [id]);

  // Scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [messages]);

  // LIVE: the server sends this whenever any new message is saved.
  const onNewMessage = useCallback(
    ({ message, conversation }) => {
      // Move that conversation to the top of the list
      setConversations((list) => [conversation, ...list.filter((c) => c._id !== conversation._id)]);

      // If it's the chat we have open, add the message to the screen
      if (conversation._id === id) {
        setMessages((list) => [...list, message]);
        setActive(conversation);
      }
    },
    [id]
  );
  useSocketEvent("message:new", onNewMessage);

  const toggleMode = async () => {
    const mode = active.mode === "ai" ? "human" : "ai";
    const res = await api.patch(`/conversations/${id}`, { mode });
    setActive(res.data);
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setError("");
    try {
      await api.post(`/conversations/${id}/messages`, { text });
      setText(""); // the message itself shows up through the socket
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="inbox">
      <div className="card convo-list">
        <h3>Inbox</h3>
        {conversations.length === 0 && <p className="muted">No chats yet. Try the Test chat page.</p>}
        {conversations.map((c) => (
          <Link key={c._id} to={`/inbox/${c._id}`} className={`convo-item ${c._id === id ? "selected" : ""}`}>
            <div className="row">
              <b>{c.customerName}</b>
              <span className="muted small">{time(c.lastMessageAt)}</span>
            </div>
            <div className="muted small ellipsis">{c.lastMessage}</div>
            <span className={`tag ${c.mode}`}>{c.mode === "ai" ? "AI" : "You"}</span>
            {c.isLead && <span className="tag lead">Lead</span>}
          </Link>
        ))}
      </div>

      <div className="card chat">
        {!active ? (
          <p className="muted">Select a conversation</p>
        ) : (
          <>
            <div className="chat-header">
              <div>
                <b>{active.customerName}</b>
                <div className="muted small">{active.channel}</div>
              </div>
              <button className={active.mode === "ai" ? "secondary" : ""} onClick={toggleMode}>
                {active.mode === "ai" ? "Take over from AI" : "Hand back to AI"}
              </button>
            </div>

            <div className="messages">
              {messages.map((m) => (
                <div key={m._id} className={`bubble ${m.sender}`}>
                  <div>{m.text}</div>
                  <div className="meta">
                    {m.sender === "customer" ? "Customer" : m.sender === "ai" ? "AI" : "You"} · {time(m.createdAt)}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {error && <div className="error">{error}</div>}
            <form className="composer" onSubmit={send}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a reply (this pauses the AI)" />
              <button>Send</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
