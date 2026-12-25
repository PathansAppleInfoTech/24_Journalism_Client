import {
  SlidersHorizontal,
  Palette,
  Mail,
  Share2,
  Search,
  LayoutDashboard,
  PanelBottom,
  Boxes,
} from "lucide-react";

export const DEFAULT_GROUPS = [
  "general",
  "branding",
  "contact",
  "social",
  "seo",
  "homepage",
  "footer",
];

export const PRIVATE_KEY_PATTERN =
  /(password|secret|token|api[_-]?key|private|credential|smtp|access[_-]?key)/i;

export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

// Decode JSON values returned by the database.
export const parseSettingValue = (value) => {
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export const formatLabel = (value) =>
  String(value || "")
    .replace(/[._-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const isSameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const getSettingType = (value) => {
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";

  if (value !== null && typeof value === "object") {
    return "json";
  }

  return "string";
};

export const getSettingDisplayValue = (value) => {
  if (value === null) return "null";
  if (value === undefined) return "";

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
};

export const getValueFromDraft = (setting, draft) => {
  const type = getSettingType(setting.value);

  if (type === "boolean") {
    return Boolean(draft);
  }

  if (type === "number") {
    if (String(draft).trim() === "") return null;

    const value = Number(draft);

    if (!Number.isFinite(value)) {
      throw new Error(`Invalid number for ${setting.key}.`);
    }

    return value;
  }

  if (type === "json") {
    try {
      return JSON.parse(draft);
    } catch {
      throw new Error(`Invalid JSON format for ${setting.key}.`);
    }
  }

  return String(draft);
};

const GROUP_ICONS = {
  general: SlidersHorizontal,
  branding: Palette,
  contact: Mail,
  social: Share2,
  seo: Search,
  homepage: LayoutDashboard,
  footer: PanelBottom,
};

export const getGroupIcon = (group) => GROUP_ICONS[group] || Boxes;

export const formatUpdated = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};