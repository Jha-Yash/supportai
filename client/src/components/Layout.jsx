import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/inbox", label: "Inbox" },
  { to: "/leads", label: "Leads" },
  { to: "/simulator", label: "Test chat" },
  { to: "/settings", label: "Settings" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">SupportAI</div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className={`live ${connected ? "on" : ""}`}>{connected ? "Live" : "Offline"}</div>
          <div className="muted">{user?.name}</div>
          <button className="link-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
