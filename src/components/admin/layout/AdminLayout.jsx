import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { AdminUIProvider, useAdminUI } from "./AdminUIContext";

import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import AdminBreadcrumbs from "./AdminBreadcrumbs";

import { useAuth } from "../../../context/AuthContext";

import "./AdminLayout.css";

function AdminLayoutContent() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const { sidebarCollapsed, mobileSidebarOpen, closeMobileSidebar } =
    useAdminUI();

  const permissions = user?.permissions ?? null;

  // Data available to all nested admin pages
  const outletContext = {
    user,
    permissions,
  };

  // Close the mobile menu after navigating
  useEffect(() => {
    closeMobileSidebar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Mobile menu: Esc closes, page behind does not scroll,
  // and resizing up to desktop closes it
  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeMobileSidebar();
    };

    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const onBreakpoint = (event) => {
      if (event.matches) closeMobileSidebar();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", onKeyDown);
    desktopQuery.addEventListener("change", onBreakpoint);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onBreakpoint);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileSidebarOpen]);

  return (
    <div
      className={[
        "admin-shell",
        sidebarCollapsed ? "is-sidebar-collapsed" : "",
        mobileSidebarOpen ? "is-mobile-sidebar-open" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <a className="admin-skip-link" href="#admin-main-content">
        Skip to content
      </a>

      <AdminSidebar user={user} permissions={permissions} />

      <div className="admin-main">
        <AdminHeader
          user={user}
          permissions={permissions}
          onLogout={logout}
        />

        <main className="admin-content" id="admin-main-content">
          <div className="admin-content-inner">
            <AdminBreadcrumbs />

            <Outlet context={outletContext} />
          </div>
        </main>
      </div>

      {mobileSidebarOpen && (
        <button
          type="button"
          className="admin-mobile-overlay"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
        />
      )}
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AdminUIProvider>
      <AdminLayoutContent />
    </AdminUIProvider>
  );
}