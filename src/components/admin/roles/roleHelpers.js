import {
  Crown,
  ShieldCheck,
  PenLine,
  Newspaper,
  UserRound,
} from "lucide-react";

export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

export const formatLabel = (value) =>
  String(value || "")
    .split(/[._]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const formatNumber = (value) => Number(value || 0).toLocaleString("en-IN");

export const getActorRole = (auth) =>
  auth?.user?.role ||
  auth?.user?.role_name ||
  auth?.currentUser?.role ||
  auth?.role ||
  "";

export const groupPermissions = (permissions) => {
  const groups = {};

  permissions.forEach((permission) => {
    const keyParts = String(permission.key || "").split(".");
    const groupKey = keyParts[0] || "general";

    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }

    groups[groupKey].push(permission);
  });

  return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
};

const ROLE_ICONS = {
  super_admin: Crown,
  admin: ShieldCheck,
  editor: PenLine,
  reporter: Newspaper,
};

export const getRoleIcon = (name) => ROLE_ICONS[name] || UserRound;

export const ROLE_BADGE = {
  super_admin: "bg-[#f1edfa] text-[#6b4a9c]",
  admin: "bg-[#eef1fb] text-[#4a5fa0]",
  editor: "bg-[#eaf8f0] text-[#1b7f50]",
  reporter: "bg-[#fff5e7] text-[#9a6210]",
};