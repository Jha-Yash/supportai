import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useSocketEvent } from "../context/SocketContext";

const STATUSES = ["new", "contacted", "converted", "lost"];

export default function Leads() {
  const [leads, setLeads] = useState([]);

  const loadLeads = useCallback(() => {
    api.get("/conversations/leads").then((res) => setLeads(res.data));
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  // The AI may find a new lead with any new message, so reload live.
  useSocketEvent("message:new", loadLeads);

  const changeStatus = async (id, leadStatus) => {
    await api.patch(`/conversations/${id}`, { leadStatus });
    loadLeads();
  };

  return (
    <div>
      <h2>Leads</h2>
      <div className="card">
        {leads.length === 0 ? (
          <p className="muted">No leads yet. The AI marks a chat as a lead when the customer wants to buy.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Score</th>
                <th>What they want</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l._id}>
                  <td>
                    <b>{l.customerName}</b>
                  </td>
                  <td>
                    <span className={`score ${l.leadScore >= 75 ? "hot" : "warm"}`}>{l.leadScore}</span>
                  </td>
                  <td className="small">{l.leadSummary}</td>
                  <td>
                    <select value={l.leadStatus} onChange={(e) => changeStatus(l._id, e.target.value)}>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <Link to={`/inbox/${l._id}`}>Open chat</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
