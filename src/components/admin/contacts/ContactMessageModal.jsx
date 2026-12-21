import { useEffect } from "react";

import { X, Trash2, Mail, MailOpen, Reply, LoaderCircle } from "lucide-react";

import ContactReadBadge from "./ContactReadBadge";
import { formatDate, getInitials, isMessageRead } from "./contactHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function ContactMessageModal({
  message,
  loading = false,
  actionLoading = false,
  escapeEnabled = true,
  onClose,
  onReadStatusChange,
  onDelete,
}) {
  // Esc closes the modal, unless a confirmation is open on top of it
  useEffect(() => {
    if (!message || !escapeEnabled || loading || actionLoading) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [message, escapeEnabled, loading, actionLoading, onClose]);

  if (!message) return null;

  const read = isMessageRead(message.is_read);

  const replyHref = message.email
    ? `mailto:${message.email}?subject=${encodeURIComponent(
        `Re: ${message.subject || "Your message"}`
      )}`
    : null;

  const meta = [
    { label: "Subject", value: message.subject || "No subject", wide: true },
    { label: "Received on", value: formatDate(message.created_at) },
    { label: "Message ID", value: `#${message.id}` },
  ];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !actionLoading) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="contacts-modal-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="contacts-modal-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Message details
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Message #{message.id}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={actionLoading}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        {loading ? (
          <div className="space-y-4 px-6 py-6 sm:px-7" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[15px] font-extrabold text-[#ce2638]">
                  {getInitials(message.name)}
                </span>

                <div className="min-w-0">
                  <strong className="block text-[16px] font-bold text-[#16181d]">
                    {message.name || "Unknown sender"}
                  </strong>

                  {message.email ? (
                    <a
                      href={`mailto:${message.email}`}
                      className="mt-0.5 block break-words text-[13px] text-[#7d8491] transition-colors hover:text-[#ce2638]"
                    >
                      {message.email}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-[13px] text-[#7d8491]">
                      No email address
                    </span>
                  )}
                </div>

                <span className="ml-auto shrink-0">
                  <ContactReadBadge read={read} />
                </span>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4">
                {meta.map((item) => (
                  <div key={item.label} className={item.wide ? "col-span-2" : ""}>
                    <dt className="text-[12px] font-semibold text-[#8a909b]">
                      {item.label}
                    </dt>

                    <dd className="mt-1 break-words text-[13.5px] font-bold text-[#252a32]">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 rounded-2xl bg-[#f7f8fa] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#8a909b]">
                    Message
                  </span>

                  <span className="text-[12px] text-[#a3a9b4]">
                    {String(message.message || "").length.toLocaleString("en-IN")}{" "}
                    characters
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-[1.8] text-[#343943]">
                  {message.message || "No message content."}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={() => onDelete(message)}
                disabled={actionLoading}
                className="mr-auto inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={16} />
                Delete
              </button>

              <button
                type="button"
                onClick={() => onReadStatusChange(message, !read)}
                disabled={actionLoading}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : read ? (
                  <Mail size={16} />
                ) : (
                  <MailOpen size={16} />
                )}
                {actionLoading
                  ? "Updating…"
                  : read
                    ? "Mark as unread"
                    : "Mark as read"}
              </button>

              {replyHref && (
                <a
                  href={replyHref}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
                >
                  <Reply size={16} />
                  Reply by email
                </a>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  );
}