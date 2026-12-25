import { LoaderCircle } from "lucide-react";

export default function SettingsSaveBar({
  count,
  groupName,
  saving = false,
  loading = false,
  onSave,
  onDiscard,
}) {
  return (
    <section
      aria-label="Unsaved setting changes"
      className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-[#14161b] p-4 text-white shadow-[0_18px_48px_rgba(18,22,31,0.3)] sm:px-6"
    >
      <div className="flex items-center gap-3">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#f4a01c]" />

        <div>
          <strong className="block text-[14px] font-bold">
            {count} unsaved {count === 1 ? "change" : "changes"}
          </strong>

          <span className="text-[12.5px] text-white/60">
            In the {groupName} group. Save them to publish to the site.
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className="h-11 rounded-full bg-white/10 px-5 text-[13.5px] font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-45"
        >
          Discard
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving || loading}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.35)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <LoaderCircle size={16} className="animate-spin" />}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </section>
  );
}