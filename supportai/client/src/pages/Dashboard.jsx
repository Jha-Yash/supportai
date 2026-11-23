import { useCallback, useEffect, useState } from "react";
import api from "../api";
import { useSocketEvent } from "../context/SocketContext";

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(() => {
    api.get("/business/stats").then((res) => setStats(res.data));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Refresh the numbers whenever a new message arrives.
  useSocketEvent("message:new", loadStats);

  if (!stats) return <p className="muted">Loading...</p>;

  const cards = [
    { label: "Conversations", value: stats.conversations },
    { label: "Leads", value: stats.leads },
    { label: "Converted", value: stats.converted },
    { label: "AI replies", value: stats.aiReplies },
    { label: "Owner replies", value: stats.ownerReplies },
  ];

  return (
    <div>
      <h2>Dashboard</h2>
      <div className="stats-grid">
        {cards.map((c) => (
          <div key={c.label} className="card stat">
            <div className="stat-value">{c.value}</div>
            <div className="muted">{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
