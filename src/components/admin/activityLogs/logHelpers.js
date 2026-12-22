export const PAGE_SIZE = 20;

export const INITIAL_FILTERS = {
  search: "",
  action: "",
  entity_type: "",
  user_id: "",
  date_from: "",
  date_to: "",
};

export const formatNumber = (value) => Number(value || 0).toLocaleString("en-IN");

export const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatAction = (action) => {
  if (!action) return "Unknown action";

  return String(action)
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const parseMeta = (meta) => {
  if (meta === null || meta === undefined || meta === "") {
    return null;
  }

  if (typeof meta !== "string") {
    return meta;
  }

  try {
    return JSON.parse(meta);
  } catch {
    return meta;
  }
};

export const getMetaText = (meta) => {
  const parsed = parseMeta(meta);

  if (parsed === null) {
    return "No metadata recorded.";
  }

  if (typeof parsed === "string") {
    return parsed;
  }

  try {
    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(parsed);
  }
};

export const getUserName = (userName) => userName || "Unknown / Deleted User";