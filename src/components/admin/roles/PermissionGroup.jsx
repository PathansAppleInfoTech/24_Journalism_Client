import SwitchRow from "../shared/SwitchRow";

import { formatLabel } from "./roleHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function PermissionGroup({
  group,
  items,
  canEdit,
  onToggle,
  onGroupToggle,
}) {
  const grantedInGroup = items.filter((permission) => permission.granted).length;
  const allEnabled = grantedInGroup === items.length;
  const percent = items.length ? (grantedInGroup / items.length) * 100 : 0;

  return (
    <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
        <div className="min-w-0">
          <h3
            className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            {formatLabel(group)}
          </h3>

          <span className="mt-2 block text-[12.5px] text-[#7d8491]">
            {grantedInGroup} of {items.length} enabled
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div
            className="hidden h-2 w-28 overflow-hidden rounded-full bg-[#f1f2f5] sm:block"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-[#ce2638] transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => onGroupToggle(items, !allEnabled)}
              className="h-9 rounded-full bg-[#f1f2f5] px-4 text-[12.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              {allEnabled ? "Disable all" : "Enable all"}
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-[#f0f1f3] border-t border-[#f0f1f3]">
        {items.map((permission) => (
          <div key={permission.id || permission.key} className="px-5 py-4 sm:px-6">
            <SwitchRow
              label={permission.label || formatLabel(permission.key)}
              description={
                <code className="block break-all font-[family-name:var(--admin-font)] text-[11.5px] text-[#a3a9b4]">
                  {permission.key}
                </code>
              }
              checked={Boolean(permission.granted)}
              disabled={!canEdit}
              onChange={(event) => onToggle(permission.key, event.target.checked)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}