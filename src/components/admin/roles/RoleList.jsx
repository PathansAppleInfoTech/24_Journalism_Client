import { Check } from "lucide-react";

import { formatLabel, formatNumber, getRoleIcon } from "./roleHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function RoleList({
  roles = [],
  selectedRole,
  loading = false,
  saving = false,
  onSelect,
}) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-[100px]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2
            className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Roles
          </h2>

          <p className="mt-2 text-[13px] text-[#7d8491]">
            Select a role to manage its access.
          </p>
        </div>

        <span className="rounded-full bg-[#f1f2f5] px-3 py-1.5 text-[12px] font-extrabold text-[#626a76]">
          {roles.length}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-[84px] animate-pulse rounded-2xl bg-[#f1f2f5]"
            />
          ))
        ) : roles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9dce2] px-4 py-8 text-center text-[13px] text-[#8a909b]">
            No roles found.
          </div>
        ) : (
          roles.map((role) => {
            const selected = selectedRole?.id === role.id;
            const Icon = getRoleIcon(role.name);

            return (
              <button
                type="button"
                key={role.id}
                aria-pressed={selected}
                onClick={() => onSelect(role)}
                disabled={saving}
                className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                  selected
                    ? "bg-[#16181d] text-white"
                    : "bg-white ring-1 ring-[#e6e8ec] hover:shadow-[0_14px_36px_rgba(18,22,31,0.08)]"
                }`}
              >
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${
                    selected
                      ? "bg-white/10 text-white"
                      : "bg-[#fff0f2] text-[#ce2638]"
                  }`}
                >
                  <Icon size={20} strokeWidth={1.8} />
                </span>

                <span className="min-w-0 flex-1">
                  <strong
                    className={`block truncate text-[15px] font-bold ${
                      selected ? "text-white" : "text-[#16181d]"
                    }`}
                  >
                    {role.label || formatLabel(role.name)}
                  </strong>

                  <span
                    className={`mt-0.5 block text-[12.5px] ${
                      selected ? "text-white/65" : "text-[#7d8491]"
                    }`}
                  >
                    {formatNumber(role.user_count)}{" "}
                    {Number(role.user_count) === 1 ? "user" : "users"}
                  </span>
                </span>

                {selected && (
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#ce2638] text-white">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="mt-5 rounded-2xl bg-[#f7f8fa] p-5">
        <strong className="block text-[13px] font-bold text-[#343943]">
          How roles work
        </strong>

        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#7d8491]">
          Role permissions set the default access for every user assigned to
          that role. Individual overrides can still be applied from the Users
          page.
        </p>
      </div>
    </aside>
  );
}