import { Brand } from "./Brand";
import { House, ChartNoAxesColumnIncreasing, CalendarCheck, Bell, UserRound, MessagesSquare, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { SyncBadge } from "./SyncBadge";
import { useAuth } from "../auth/useAuth";

const NAV_ITEMS = [
  { to: "/overview", icon: House, label: "Overview" },
  { to: "/progress", icon: ChartNoAxesColumnIncreasing, label: "Progress" },
  { to: "/daily-care", icon: CalendarCheck, label: "Daily Care" },
  { to: "/alerts", icon: Bell, label: "Alerts" },
  { to: "/patient", icon: UserRound, label: "Patient" },
  { to: "/assistant", icon: MessagesSquare, label: "Assistant" },
];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `nav-item${isActive ? " active" : ""}`;
}

export function AppNav() {
  const { account, logout } = useAuth();

  return (
    <>
      <header className="top-bar">
        <Brand />
        <nav aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              <span aria-hidden="true"><item.icon size={22} /></span> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="account-dock">
          <strong>{account?.fullName}</strong>
          <span>Caregiver</span>
          <SyncBadge />
          {account && (
            <button type="button" className="btn" onClick={logout}>
              <LogOut size={18} /> Log out
            </button>
          )}
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} className={navLinkClass}>
            <span className="nav-icon" aria-hidden="true">
              <item.icon size={22} />
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
