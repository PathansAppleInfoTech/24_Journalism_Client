import { ROLE_STYLES, formatRole, getUserRole } from "./userHelpers";

export function UserRoleBadge({ user }) {
  const role = getUserRole(user);

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${
        ROLE_STYLES[role] || "bg-[#f1f2f4] text-[#5f6671]"
      }`}
    >
      {user.role_label || formatRole(role) || "No role"}
    </span>
  );
}

export function UserStatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${
        active ? "bg-[#eaf8f0] text-[#1b7f50]" : "bg-[#fff0f1] text-[#b82a3a]"
      }`}
    >
      <i
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#1f9d63]" : "bg-[#ce2638]"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}