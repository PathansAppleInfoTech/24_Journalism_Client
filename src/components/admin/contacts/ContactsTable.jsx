import {
  Eye,
  Mail,
  MailOpen,
  Trash2,
  LoaderCircle,
  Inbox,
  RotateCcw,
} from "lucide-react";

import ContactReadBadge from "./ContactReadBadge";
import { formatDate, getInitials, isMessageRead } from "./contactHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

const actionButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45";

function SkeletonRow() {
  return (
    <tr aria-hidden="true">
      <td className="px-4 py-4 first:pl-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="w-32 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
            <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#f1f2f5]" />
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="h-3.5 w-28 animate-pulse rounded-full bg-[#f1f2f5]" />
      </td>

      <td className="px-4 py-4">
        <div className="w-64 space-y-2">
          <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-[#f1f2f5]" />
        </div>
      </td>

      {[0, 1, 2].map((cell) => (
        <td key={cell} className="px-4 py-4 last:pr-6">
          <div className="h-3.5 w-20 animate-pulse rounded-full bg-[#f1f2f5]" />
        </td>
      ))}
    </tr>
  );
}

export default function ContactsTable({
  messages = [],
  loading = false,
  actionId = null,
  hasActiveFilters = false,
  onReset,
  onView,
  onReadStatusChange,
  onDelete,
}) {
  if (!loading && messages.length === 0) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <Inbox size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          {hasActiveFilters ? "No messages found" : "Your inbox is empty"}
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "Try a different search term or status, or clear the filters."
            : "Messages submitted through your website will appear here."}
        </p>

        {hasActiveFilters && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table
        className="w-full min-w-[1000px] border-separate border-spacing-0 text-left"
        aria-busy={loading}
      >
        <thead>
          <tr>
            <th className={headingCell}>Contact</th>
            <th className={headingCell}>Subject</th>
            <th className={headingCell}>Message</th>
            <th className={headingCell}>Received</th>
            <th className={headingCell}>Status</th>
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
            : messages.map((message) => {
                const read = isMessageRead(message.is_read);
                const busy = actionId === message.id;

                return (
                  <tr
                    key={message.id}
                    className={`group transition-colors hover:bg-[#fafbfc] ${
                      read ? "" : "bg-[#fffbfb]"
                    }`}
                  >
                    <td className={bodyCell}>
                      <div className="flex min-w-[210px] items-center gap-3">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            read ? "bg-transparent" : "bg-[#ce2638]"
                          }`}
                          title={read ? undefined : "Unread"}
                          aria-hidden="true"
                        />

                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[12px] font-extrabold text-[#ce2638]">
                          {getInitials(message.name)}
                        </span>

                        <div className="min-w-0">
                          <strong
                            className={`block max-w-[160px] truncate text-[13.5px] text-[#16181d] ${
                              read ? "font-semibold" : "font-extrabold"
                            }`}
                          >
                            {message.name || "Unknown sender"}
                          </strong>

                          <span className="mt-0.5 block max-w-[160px] truncate text-[12px] text-[#8a909b]">
                            {message.email || "No email"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className={bodyCell}>
                      <strong
                        className={`line-clamp-2 max-w-[190px] text-[13px] leading-snug text-[#343943] ${
                          read ? "font-semibold" : "font-extrabold"
                        }`}
                      >
                        {message.subject || "No subject"}
                      </strong>
                    </td>

                    <td className={bodyCell}>
                      <button
                        type="button"
                        onClick={() => onView(message)}
                        title="Read full message"
                        className="line-clamp-2 max-w-[320px] text-left text-[13.5px] leading-relaxed text-[#626a76] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                      >
                        {message.message}
                      </button>
                    </td>

                    <td className={bodyCell}>
                      <span className="block max-w-[140px] text-[13px] font-medium leading-snug text-[#626a76]">
                        {formatDate(message.created_at)}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <ContactReadBadge read={read} />
                    </td>

                    <td className={bodyCell}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onView(message)}
                          title="View message"
                          aria-label={`View message from ${message.name || "this sender"}`}
                          className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#e7e9ed] hover:text-[#16181d]`}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onReadStatusChange(message, !read)}
                          disabled={busy}
                          title={read ? "Mark as unread" : "Mark as read"}
                          aria-label={read ? "Mark as unread" : "Mark as read"}
                          className={`${actionButton} ${
                            read
                              ? "bg-[#f4f5f7] text-[#626a76] hover:bg-[#e7e9ed] hover:text-[#16181d]"
                              : "bg-[#eaf8f0] text-[#1b7f50] hover:bg-[#d9f1e3]"
                          }`}
                        >
                          {busy ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : read ? (
                            <Mail size={16} />
                          ) : (
                            <MailOpen size={16} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(message)}
                          disabled={busy}
                          title="Delete message"
                          aria-label="Delete message"
                          className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#fff0f2] hover:text-[#ce2638]`}
                        >
                          <Trash2 size={15} />
                        </button>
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