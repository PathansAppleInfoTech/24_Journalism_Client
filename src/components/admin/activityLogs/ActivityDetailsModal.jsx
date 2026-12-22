import { useEffect } from "react";
import toast from "react-hot-toast";

import { X, Copy } from "lucide-react";

import {
  formatAction,
  formatDateTime,
  getMetaText,
  getUserName,
} from "./logHelpers";

import { headingFont } from "../articles/articleEditorStyles";

export default function ActivityDetailsModal({ loading, log, onClose }) {
  // Esc closes the modal
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const metaText = log ? getMetaText(log.meta) : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(metaText);
      toast.success("Metadata copied.");
    } catch {
      toast.error("Could not copy the metadata.");
    }
  };

  const details = log
    ? [
        { label: "User", value: getUserName(log.user_name) },
        { label: "Email", value: log.user_email || "—" },
        { label: "Designation", value: log.user_designation || "—" },
        { label: "User ID", value: log.user_id ?? "—" },
        { label: "Entity type", value: log.entity_type || "—" },
        { label: "Entity ID", value: log.entity_id ?? "—" },
        { label: "IP address", value: log.ip || "—" },
        { label: "Date and time", value: formatDateTime(log.created_at) },
      ]
    : [];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-details-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="activity-details-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Activity details
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              A full record of what happened.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
          {loading ? (
            <div className="space-y-4" aria-busy="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
                />
              ))}
            </div>
          ) : log ? (
            <>
              <div className="rounded-2xl bg-[#fff0f2] p-6">
                <span className="text-[12px] font-bold text-[#b32233]">
                  Action
                </span>

                <h3
                  className={`${headingFont} mt-2 break-words text-[34px] font-bold leading-none text-[#16181d]`}
                >
                  {formatAction(log.action)}
                </h3>

                <span className="mt-2 block text-[12.5px] text-[#8a909b]">
                  Log #{log.id}
                </span>
              </div>

              <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
                {details.map((detail) => (
                  <div
                    key={detail.label}
                    className="border-b border-[#f0f1f3] py-4"
                  >
                    <dt className="text-[12px] font-semibold text-[#8a909b]">
                      {detail.label}
                    </dt>

                    <dd className="mt-1 break-words text-[14px] font-bold text-[#252a32]">
                      {detail.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3
                      className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                    >
                      Metadata
                    </h3>

                    <p className="mt-2 text-[13px] text-[#7d8491]">
                      Additional information recorded for this action.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#f1f2f5] px-4 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                </div>

                <pre className="mt-4 max-h-[300px] overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-[#14161b] p-5 font-mono text-[12.5px] leading-[1.8] text-[#d3d7de]">
                  {metaText}
                </pre>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d9dce2] px-4 py-10 text-center text-[13.5px] text-[#8a909b]">
              Activity details are unavailable.
            </div>
          )}
        </div>

        <footer className="flex justify-end border-t border-[#eceef1] px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}