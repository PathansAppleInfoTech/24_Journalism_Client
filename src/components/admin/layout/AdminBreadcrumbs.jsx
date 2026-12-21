import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const routeLabels = {
  admin: "Admin",
  dashboard: "Dashboard",
  articles: "Articles",
  categories: "Categories",
  tags: "Tags",
  media: "Media Library",
  stories: "Stories",
  advertisements: "Advertisements",
  comments: "Comments",
  "reader-poll": "Reader Poll",
  contacts: "Contact Messages",
  users: "Users",
  roles: "Roles & Permissions",
  settings: "Site Settings",
  "activity-logs": "Activity Logs",
  analytics: "Article Analytics",
  create: "Create",
  edit: "Edit",
  view: "View",
};

// These segments describe an action on a record, so on their own
// they are not pages. They show as text, never as links.
const ACTION_SEGMENTS = new Set(["create", "edit", "view"]);

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function formatSegment(segment, previousSegment) {
  if (routeLabels[segment]) {
    return routeLabels[segment];
  }

  if (/^\d+$/.test(segment)) {
    return previousSegment === "articles" ? "Article Details" : "Details";
  }

  return safeDecode(segment)
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function AdminBreadcrumbs() {
  const location = useLocation();

  const segments = location.pathname.split("/").filter(Boolean);

  const adminIndex = segments.indexOf("admin");
  const visibleSegments =
    adminIndex >= 0 ? segments.slice(adminIndex + 1) : segments;

  const breadcrumbs = visibleSegments.map((segment, index) => ({
    segment,
    label: formatSegment(segment, visibleSegments[index - 1]),
    path: `/${segments.slice(0, adminIndex + index + 2).join("/")}`,
    isLast: index === visibleSegments.length - 1,
    isStatic: ACTION_SEGMENTS.has(segment),
  }));

  return (
    <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
      <Link
        to="/admin/dashboard"
        className="admin-breadcrumb-home"
        aria-label="Dashboard"
      >
        <Home size={15} />
      </Link>

      {breadcrumbs.map((item) => (
        <div className="admin-breadcrumb-item" key={item.path}>
          <ChevronRight size={14} aria-hidden="true" />

          {item.isLast ? (
            <span className="admin-breadcrumb-current" aria-current="page">
              {item.label}
            </span>
          ) : item.isStatic ? (
            <span className="admin-breadcrumb-static">{item.label}</span>
          ) : (
            <Link to={item.path}>{item.label}</Link>
          )}
        </div>
      ))}
    </nav>
  );
}