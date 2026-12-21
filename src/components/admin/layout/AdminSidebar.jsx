import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  Newspaper,
  FolderTree,
  Tags,
  Images,
  Clapperboard,
  Megaphone,
  MessageSquare,
  Vote,
  Mail,
  Users,
  ShieldCheck,
  Settings,
  Activity,
  BarChart3,
} from "lucide-react";

import { useAdminUI } from "./AdminUIContext";
import hasPermission from "./adminPermissions";

const menuSections = [
  {
    title: "Workspace",
    items: [
      {
        label: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard.view",
      },
    ],
  },
  {
    title: "Newsroom",
    items: [
      {
        label: "Articles",
        path: "/admin/articles",
        icon: Newspaper,
        permission: "articles.view",
      },
      {
        label: "Categories",
        path: "/admin/categories",
        icon: FolderTree,
        permission: "categories.view",
      },
      {
        label: "Tags",
        path: "/admin/tags",
        icon: Tags,
        permission: "tags.view",
      },
      {
        label: "Media Library",
        path: "/admin/media",
        icon: Images,
        permission: "media.view",
      },
      {
        label: "Stories",
        path: "/admin/stories",
        icon: Clapperboard,
        permission: "stories.view",
      },
    ],
  },
  {
    title: "Audience & Revenue",
    items: [
      {
        label: "Advertisements",
        path: "/admin/advertisements",
        icon: Megaphone,
        permission: "advertisements.view",
      },
      {
        label: "Comments",
        path: "/admin/comments",
        icon: MessageSquare,
        permission: "comments.view",
      },
      {
        label: "Reader Poll",
        path: "/admin/reader-poll",
        icon: Vote,
        permission: "reader_polls.view",
      },
      {
        label: "Contact Messages",
        path: "/admin/contacts",
        icon: Mail,
        permission: "contacts.view",
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Users",
        path: "/admin/users",
        icon: Users,
        permission: "users.view",
      },
      {
        label: "Roles & Permissions",
        path: "/admin/roles",
        icon: ShieldCheck,
        permission: "roles.view",
      },
      {
        label: "Site Settings",
        path: "/admin/settings",
        icon: Settings,
        permission: "settings.view",
      },
      {
        label: "Activity Logs",
        path: "/admin/activity-logs",
        icon: Activity,
        permission: "activity.view",
      },
      {
        label: "Article Analytics",
        path: "/admin/analytics",
        icon: BarChart3,
        permission: "analytics.view",
      },
    ],
  },
];

export default function AdminSidebar({ user, permissions }) {
  const { closeMobileSidebar } = useAdminUI();
  const location = useLocation();

  const navigationRef = useRef(null);
  const firstRender = useRef(true);

  const permissionSource = permissions ?? user?.permissions ?? null;

  const visibleSections = menuSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        hasPermission(permissionSource, item.permission)
      ),
    }))
    .filter((section) => section.items.length > 0);

  const displayName = user?.name || "Administrator";

  const roleName =
    user?.role_label || user?.designation || user?.role || "Admin";

  // Automatically scroll to the active navigation item.
  useEffect(() => {
    const nav = navigationRef.current;

    if (!nav) return;

    const frame = requestAnimationFrame(() => {
      const activeLink = nav.querySelector(
        ".admin-nav-link.active"
      );

      if (!activeLink) return;

      const navRect = nav.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();

      const targetPosition =
        nav.scrollTop +
        linkRect.top -
        navRect.top -
        nav.clientHeight / 2 +
        linkRect.height / 2;

      nav.scrollTo({
        top: Math.max(0, targetPosition),
        behavior: firstRender.current ? "instant" : "smooth",
      });

      firstRender.current = false;
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname, permissions, user?.permissions]);

  return (
    <aside className="admin-sidebar">
      {/* Brand */}

      <div className="admin-sidebar-brand">
        <NavLink
          to="/admin/dashboard"
          className="admin-sidebar-logo-link"
          onClick={closeMobileSidebar}
          aria-label="24 Journalism dashboard"
        >
          <img
            src="/logo.webp"
            alt="24 Journalism"
            className="admin-sidebar-logo"
          />
        </NavLink>
      </div>

      {/* Signed-in editor */}

      <div className="admin-sidebar-profile">
        <div className="admin-avatar">
          {(displayName.trim().charAt(0) || "A").toUpperCase()}
        </div>

        <div className="admin-sidebar-profile-copy">
          <strong>{displayName}</strong>
          <span>{roleName}</span>
        </div>
      </div>

      {/* Navigation */}

      <nav
        ref={navigationRef}
        className="admin-sidebar-nav"
        aria-label="Admin navigation"
      >
        {visibleSections.map((section) => (
          <div className="admin-nav-section" key={section.title}>
            <div className="admin-nav-section-title">
              {section.title}
            </div>

            {section.items.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin/dashboard"}
                  title={item.label}
                  className={({ isActive }) =>
                    `admin-nav-link ${isActive ? "active" : ""}`
                  }
                  onClick={closeMobileSidebar}
                >
                  <Icon size={19} strokeWidth={1.8} />

                  <span className="admin-sidebar-label">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}

      <div className="admin-sidebar-footer">
        <div className="admin-sidebar-footer-line" />

        <span className="admin-sidebar-label">
          24 Journalism CMS
        </span>

        <small>Editorial Workspace</small>
      </div>
    </aside>
  );
}