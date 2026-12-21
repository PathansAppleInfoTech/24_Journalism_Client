import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ExternalLink,
  Plus,
  ShieldCheck,
  LogOut,
  ChevronDown,
} from "lucide-react";

import { useAdminUI } from "./AdminUIContext";
import hasPermission from "./adminPermissions";

const IST = "Asia/Kolkata";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: IST,
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: IST,
});

function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="admin-header-meta">
      <span>{dateFormatter.format(now)}</span>

      <span className="admin-header-clock">
        <i className="admin-live-dot" aria-hidden="true" />
        {timeFormatter.format(now).toUpperCase()} IST
      </span>
    </div>
  );
}

export default function AdminHeader({ user, permissions, onLogout }) {
  const navigate = useNavigate();

  const { sidebarCollapsed, toggleSidebar, toggleMobileSidebar } =
    useAdminUI();

  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const searchRef = useRef(null);

  const displayName = user?.name || "Administrator";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const roleName =
    user?.role_label || user?.designation || user?.role || "Administrator";

  const permissionSource = permissions ?? user?.permissions ?? null;
  const canCreateArticle = hasPermission(permissionSource, "articles.create");

  const shortcutLabel = useMemo(() => {
    if (
      typeof navigator !== "undefined" &&
      /Mac|iPhone|iPad/i.test(navigator.platform || "")
    ) {
      return "⌘K";
    }

    return "Ctrl K";
  }, []);

  // Ctrl/⌘ + K focuses search
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Esc closes the profile menu
  useEffect(() => {
    if (!profileOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [profileOpen]);

  const handleSearch = (event) => {
    event.preventDefault();

    const term = searchTerm.trim();
    if (!term) return;

    navigate(`/admin/articles?search=${encodeURIComponent(term)}`);
    setSearchTerm("");
    searchRef.current?.blur();
  };

  const handleLogout = async () => {
    setProfileOpen(false);

    if (typeof onLogout === "function") {
      await onLogout();
    }
  };

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <button
          type="button"
          className="admin-icon-button admin-mobile-menu-button"
          onClick={toggleMobileSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={21} />
        </button>

        <button
          type="button"
          className="admin-icon-button admin-desktop-sidebar-button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>

        <div className="admin-header-context">
          <div className="admin-header-title">Newsroom</div>
          <LiveClock />
        </div>
      </div>

      <div className="admin-header-right">
        <form className="admin-search" role="search" onSubmit={handleSearch}>
          <Search size={17} aria-hidden="true" />

          <input
            ref={searchRef}
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search articles"
            aria-label="Search articles"
          />

          <kbd aria-hidden="true">{shortcutLabel}</kbd>
        </form>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="admin-icon-button"
          title="View live site"
          aria-label="View live site"
        >
          <ExternalLink size={19} />
        </a>

        {canCreateArticle && (
          <Link to="/admin/articles/new" className="admin-primary-action">
            <Plus size={17} strokeWidth={2.4} />
            <span>New article</span>
          </Link>
        )}

        <div className="admin-profile-wrapper">
          <button
            type="button"
            className="admin-profile-trigger"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            onClick={() => setProfileOpen((current) => !current)}
          >
            <div className="admin-avatar admin-avatar-header">
              {initials || "A"}
            </div>

            <div className="admin-profile-trigger-copy">
              <strong>{displayName}</strong>
              <span>{roleName}</span>
            </div>

            <ChevronDown
              size={16}
              className={profileOpen ? "rotate-180" : ""}
            />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                className="admin-dropdown-backdrop"
                aria-label="Close profile menu"
                onClick={() => setProfileOpen(false)}
              />

              <div className="admin-profile-dropdown" role="menu">
                <div className="admin-dropdown-user">
                  <div className="admin-avatar">{initials || "A"}</div>

                  <div>
                    <strong>{displayName}</strong>
                    <span>{user?.email || "Admin account"}</span>
                  </div>
                </div>

                <div className="admin-dropdown-divider" />

                <div className="admin-dropdown-info">
                  <ShieldCheck size={16} />
                  <span>Signed in as {roleName}</span>
                </div>

                {typeof onLogout === "function" && (
                  <>
                    <div className="admin-dropdown-divider" />

                    <button
                      type="button"
                      className="admin-dropdown-logout"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <LogOut size={17} />
                      <span>Sign out</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}