import {
  Pencil,
  Power,
  ShieldCheck,
  KeyRound,
  LoaderCircle,
  Users as UsersIcon,
  Plus,
  RotateCcw,
} from "lucide-react";

import UserAvatar from "./UserAvatar";
import { UserRoleBadge, UserStatusBadge } from "./UserBadges";
import { formatDate, isActiveUser } from "./userHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

const actionButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40";

function SkeletonRow() {
  return (
    <tr aria-hidden="true">
      <td className="px-4 py-4 first:pl-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="w-40 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
            <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#f1f2f5]" />
          </div>
        </div>
      </td>

      {[0, 1, 2, 3, 4, 5].map((cell) => (
        <td key={cell} className="px-4 py-4 last:pr-6">
          <div className="h-3.5 w-20 animate-pulse rounded-full bg-[#f1f2f5]" />
        </td>
      ))}
    </tr>
  );
}

export default function UsersTable({
  users = [],
  loading = false,
  currentUserId,
  isSuperAdmin = false,
  actionId = null,
  editorLoading = false,
  hasActiveFilters = false,
  canManageUser,
  onReset,
  onCreate,
  onEdit,
  onStatusChange,
  onPermissions,
  onPassword,
}) {
  if (!loading && users.length === 0) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <UsersIcon size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          {hasActiveFilters ? "No users found" : "No users yet"}
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "Try changing the filters or search term."
            : "Create your first newsroom user to get started."}
        </p>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        ) : (
          <button
            type="button"
            onClick={onCreate}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            <Plus size={16} strokeWidth={2.4} />
            Add user
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table
        className="w-full min-w-[1080px] border-separate border-spacing-0 text-left"
        aria-busy={loading}
      >
        <thead>
          <tr>
            <th className={headingCell}>User</th>
            <th className={headingCell}>Designation</th>
            <th className={headingCell}>Role</th>
            <th className={headingCell}>Status</th>
            <th className={headingCell}>Last login</th>
            <th className={headingCell}>Joined</th>
            <th className={headingCell}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {loading
            ? Array.from({ length: 6 }).map((_, index) => (
                <SkeletonRow key={index} />
              ))
            : users.map((user) => {
                const active = isActiveUser(user.is_active);
                const manageable = canManageUser(user);
                const isSelf = Number(currentUserId) === Number(user.id);
                const busy = actionId === user.id;

                return (
                  <tr
                    key={user.id}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >
                    <td className={bodyCell}>
                      <div className="flex min-w-[250px] items-center gap-3.5">
                        <UserAvatar user={user} />

                        <div className="min-w-0">
                          <strong className="flex items-center gap-2 text-[14px] font-bold text-[#16181d]">
                            <span className="max-w-[170px] truncate">
                              {user.name}
                            </span>

                            {isSelf && (
                              <span className="rounded-full bg-[#fff0f2] px-2 py-0.5 text-[10.5px] font-extrabold text-[#ce2638]">
                                You
                              </span>
                            )}
                          </strong>

                          <span className="mt-0.5 block max-w-[220px] truncate text-[12.5px] text-[#7d8491]">
                            {user.email}
                          </span>

                          <small className="text-[11.5px] text-[#a3a9b4]">
                            ID #{user.id}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td className={bodyCell}>
                      <span className="block max-w-[160px] break-words text-[13px] leading-snug text-[#626a76]">
                        {user.designation || "—"}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <UserRoleBadge user={user} />
                    </td>

                    <td className={bodyCell}>
                      <UserStatusBadge active={active} />
                    </td>

                    <td className={bodyCell}>
                      <span className="block max-w-[140px] text-[13px] font-medium leading-snug text-[#626a76]">
                        {formatDate(user.last_login_at)}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <span className="block max-w-[140px] text-[13px] font-medium leading-snug text-[#626a76]">
                        {formatDate(user.created_at)}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(user)}
                          disabled={!manageable || editorLoading}
                          title="Edit user"
                          aria-label={`Edit ${user.name}`}
                          className={actionButton}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onStatusChange(user)}
                          disabled={!manageable || busy || (isSelf && active)}
                          title={active ? "Deactivate user" : "Activate user"}
                          aria-label={
                            active
                              ? `Deactivate ${user.name}`
                              : `Activate ${user.name}`
                          }
                          aria-pressed={active}
                          className={`${actionButton} ${
                            active
                              ? "!bg-[#eaf8f0] !text-[#1b7f50] hover:!bg-[#d9f1e3]"
                              : ""
                          }`}
                        >
                          {busy ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : (
                            <Power size={15} />
                          )}
                        </button>

                        {isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => onPermissions(user)}
                              disabled={isSelf}
                              title="Manage individual permissions"
                              aria-label={`Manage permissions for ${user.name}`}
                              className={actionButton}
                            >
                              <ShieldCheck size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => onPassword(user)}
                              title="Reset password"
                              aria-label={`Reset password for ${user.name}`}
                              className={actionButton}
                            >
                              <KeyRound size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}