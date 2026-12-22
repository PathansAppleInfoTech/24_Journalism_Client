import { useMemo } from "react";

import { Search, X, ShieldAlert, Lock } from "lucide-react";

import PermissionGroup from "./PermissionGroup";

import {
  ROLE_BADGE,
  formatLabel,
  formatNumber,
  getRoleIcon,
  groupPermissions,
} from "./roleHelpers";

import { headingFont } from "../articles/articleEditorStyles";

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

export default function RolePermissionsPanel({
  role,
  permissions = [],
  loading = false,
  search,
  onSearchChange,
  canEdit,
  isSuperAdmin,
  isProtectedRole,
  onEnableAll,
  onDisableAll,
  onToggle,
  onGroupToggle,
}) {
  const groups = useMemo(() => groupPermissions(permissions), [permissions]);

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return groups;

    return groups
      .map(([group, items]) => [
        group,
        items.filter((permission) =>
          [permission.key, permission.label, group]
            .join(" ")
            .toLowerCase()
            .includes(term)
        ),
      ])
      .filter(([, items]) => items.length > 0);
  }, [groups, search]);

  if (!role) {
    return (
      <div className="grid min-h-[360px] place-items-center rounded-3xl bg-white p-8 text-center ring-1 ring-[#e6e8ec]">
        <div>
          <h3
            className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
          >
            Select a role
          </h3>

          <p className="mt-3 max-w-[320px] text-[14px] leading-relaxed text-[#7d8491]">
            Choose a role from the list to view and configure its permissions.
          </p>
        </div>
      </div>
    );
  }

  const Icon = getRoleIcon(role.name);
  const grantedCount = permissions.filter((permission) => permission.granted).length;
  const totalCount = permissions.length;
  const percent = totalCount ? (grantedCount / totalCount) * 100 : 0;
  const users = Number(role.user_count || 0);

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {/* ROLE HEADER */}

      <div className="rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
              <Icon size={24} strokeWidth={1.8} />
            </span>

            <div className="min-w-0">
              <h2
                className={`${headingFont} text-[34px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
              >
                {role.label || formatLabel(role.name)}
              </h2>

              <p className="mt-2 text-[13px] text-[#7d8491]">
                {formatNumber(users)} {users === 1 ? "user" : "users"} assigned.
                Configure which actions this role can perform.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-bold ${
              ROLE_BADGE[role.name] || "bg-[#f1f2f4] text-[#5f6671]"
            }`}
          >
            {formatLabel(role.name)}
          </span>
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-semibold text-[#626a76]">
              <strong
                className={`${headingFont} mr-1.5 text-[30px] font-bold leading-none text-[#16181d]`}
              >
                {grantedCount}
              </strong>
              of {totalCount} permissions granted
            </span>

            <span className="text-[12.5px] font-bold tabular-nums text-[#8a909b]">
              {Math.round(percent)}%
            </span>
          </div>

          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#f1f2f5]">
            <div
              className="h-full rounded-full bg-[#ce2638] transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* NOTICES */}

      {isProtectedRole && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#fff7e9] px-5 py-4 text-[13px] leading-relaxed text-[#98702f] ring-1 ring-[#f4e3c4]">
          <Lock size={17} className="mt-0.5 shrink-0" />

          <span>
            <strong className="block font-bold">Protected role</strong>
            Super Administrator has unconditional access. Its permission matrix
            cannot be modified.
          </span>
        </div>
      )}

      {!isSuperAdmin && (
        <div className="flex items-start gap-3 rounded-2xl bg-[#f7f8fa] px-5 py-4 text-[13px] leading-relaxed text-[#626a76]">
          <ShieldAlert size={17} className="mt-0.5 shrink-0" />

          <span>
            <strong className="block font-bold text-[#343943]">
              View-only access
            </strong>
            Only Super Administrators can modify role permission configurations.
          </span>
        </div>
      )}

      {/* TOOLBAR */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          className={`flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-[#f1f2f5] pl-4 pr-2 text-[#8a909b] ${softFocus} focus-within:text-[#ce2638]`}
        >
          <Search size={17} className="shrink-0" aria-hidden="true" />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search permissions"
            aria-label="Search permissions"
            className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] [&::-webkit-search-cancel-button]:hidden"
          />

          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEnableAll}
              disabled={loading || !permissions.length}
              className="h-11 rounded-full bg-[#eaf8f0] px-5 text-[13px] font-bold text-[#1b7f50] transition-colors hover:bg-[#d9f1e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Enable all
            </button>

            <button
              type="button"
              onClick={onDisableAll}
              disabled={loading || !permissions.length}
              className="h-11 rounded-full bg-[#f1f2f5] px-5 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Disable all
            </button>
          </div>
        )}
      </div>

      {/* GROUPS */}

      {loading ? (
        <div className="flex flex-col gap-5" aria-busy="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-48 animate-pulse rounded-3xl bg-[#f1f2f5]"
            />
          ))}
        </div>
      ) : permissions.length === 0 ? (
        <div className="grid min-h-[260px] place-items-center rounded-3xl bg-white p-8 text-center ring-1 ring-[#e6e8ec]">
          <div>
            <h3
              className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
            >
              No permissions available
            </h3>

            <p className="mt-3 max-w-[320px] text-[14px] leading-relaxed text-[#7d8491]">
              The permission definitions could not be loaded.
            </p>
          </div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="grid min-h-[200px] place-items-center rounded-3xl bg-white p-8 text-center ring-1 ring-[#e6e8ec]">
          <div>
            <h3
              className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
            >
              No matching permissions
            </h3>

            <p className="mt-3 text-[14px] text-[#7d8491]">
              Try another permission search.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {filteredGroups.map(([group, items]) => (
            <PermissionGroup
              key={group}
              group={group}
              items={items}
              canEdit={canEdit}
              onToggle={onToggle}
              onGroupToggle={onGroupToggle}
            />
          ))}
        </div>
      )}
    </section>
  );
}