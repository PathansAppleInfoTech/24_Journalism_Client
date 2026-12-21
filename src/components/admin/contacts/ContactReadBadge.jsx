export default function ContactReadBadge({ read }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${
        read ? "bg-[#eaf8f0] text-[#1b7f50]" : "bg-[#fff5e7] text-[#9a6210]"
      }`}
    >
      <i
        className={`h-1.5 w-1.5 rounded-full ${
          read ? "bg-[#1f9d63]" : "bg-[#d98a0b]"
        }`}
      />
      {read ? "Read" : "Unread"}
    </span>
  );
}