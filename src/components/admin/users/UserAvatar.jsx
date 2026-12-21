import { getInitials, resolveMediaUrl } from "./userHelpers";

export default function UserAvatar({ user, className = "h-11 w-11" }) {
  const avatarUrl = resolveMediaUrl(user?.avatar_thumb_url || user?.avatar_url);

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        loading="lazy"
        className={`${className} shrink-0 rounded-full bg-[#f1f2f5] object-cover`}
      />
    );
  }

  return (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[12px] font-extrabold text-[#ce2638]`}
    >
      {getInitials(user?.name)}
    </span>
  );
}