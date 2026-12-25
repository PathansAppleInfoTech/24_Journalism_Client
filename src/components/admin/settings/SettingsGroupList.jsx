import { formatLabel, getGroupIcon } from "./settingsHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function SettingsGroupList({
  groups = [],
  selectedGroup,
  counts = {},
  loading = false,
  disabled = false,
  onSelect,
}) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-[100px]">
      <div className="mb-4">
        <h2
          className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
        >
          Configuration
        </h2>

        <p className="mt-2 text-[13px] text-[#7d8491]">Choose a settings group.</p>
      </div>

      <div className="flex flex-col gap-3">
        {loading && !groups.length
          ? Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="h-[68px] animate-pulse rounded-2xl bg-[#f1f2f5]"
              />
            ))
          : groups.map((group) => {
              const active = selectedGroup === group;
              const Icon = getGroupIcon(group);

              return (
                <button
                  type="button"
                  key={group}
                  aria-pressed={active}
                  onClick={() => onSelect(group)}
                  disabled={disabled}
                  className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "bg-[#16181d] text-white"
                      : "bg-white ring-1 ring-[#e6e8ec] hover:shadow-[0_14px_36px_rgba(18,22,31,0.08)]"
                  }`}
                >
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                      active
                        ? "bg-white/10 text-white"
                        : "bg-[#fff0f2] text-[#ce2638]"
                    }`}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                  </span>

                  <span
                    className={`min-w-0 flex-1 truncate text-[14.5px] font-bold ${
                      active ? "text-white" : "text-[#16181d]"
                    }`}
                  >
                    {formatLabel(group)}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-extrabold ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-[#f1f2f5] text-[#626a76]"
                    }`}
                  >
                    {counts[group] || 0}
                  </span>
                </button>
              );
            })}
      </div>

      <div className="mt-5 rounded-2xl bg-[#f7f8fa] p-5">
        <strong className="block text-[13px] font-bold text-[#343943]">
          Configuration guide
        </strong>

        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#7d8491]">
          Select a group, edit its values and save the changes. They are stored
          in your site settings database.
        </p>
      </div>
    </aside>
  );
}