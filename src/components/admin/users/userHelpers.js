export const PAGE_SIZE = 20;

export const KNOWN_ROLES = ["reporter", "editor", "admin", "super_admin"];

export const ROLE_FILTERS = ["super_admin", "admin", "editor", "reporter"];

export const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  designation: "",
  bio: "",
  role: "reporter",
};

export const ROLE_STYLES = {
  super_admin: "bg-[#f1edfa] text-[#6b4a9c]",
  admin: "bg-[#eef1fb] text-[#4a5fa0]",
  editor: "bg-[#eaf8f0] text-[#1b7f50]",
  reporter: "bg-[#fff5e7] text-[#9a6210]",
};

export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

export const formatRole = (role) =>
  String(role || "")
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const formatDate = (value) => {
  if (!value) return "Never";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const isActiveUser = (value) =>
  value === true || value === 1 || value === "1" || value === "true";

export const getInitials = (name) =>
  String(name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "U";

export const resolveMediaUrl = (value) => {
  if (!value) return "";

  const url = String(value).trim();

  if (/^(https?:)?\/\//i.test(url) || /^(data:|blob:)/i.test(url)) {
    return url;
  }

  const base = String(
    import.meta.env.VITE_API || import.meta.env.VITE_API_URL || ""
  ).replace(/\/+$/, "");

  const path = url.startsWith("/") ? url : `/${url}`;

  return base ? `${base}${path}` : path;
};

export const getUserRole = (user) => user?.role || user?.role_name || "";