export const headingFont = "font-[family-name:var(--admin-heading-font)]";

export const panelClass =
  "min-w-0 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7";

export const labelClass = "text-[13px] font-bold text-[#343943]";

export const hintClass = "text-[12px] text-[#8a909b]";

// Soft fill, no border line. Focus lifts to white with a gentle glow.
export const fieldClass =
  "w-full min-w-0 rounded-2xl bg-[#f1f2f5] px-4 text-[14px] font-medium text-[#16181d] outline-none transition placeholder:font-normal placeholder:text-[#a3a9b4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.06)] disabled:cursor-not-allowed disabled:opacity-60";

export const inputClass = `${fieldClass} h-12`;

export const textareaClass = `${fieldClass} resize-y py-3 leading-relaxed`;

export const selectClass = `${fieldClass} h-12 cursor-pointer appearance-none pr-10`;

export const compactInputClass = `${fieldClass} h-11 text-[13.5px]`;

export const compactTextareaClass = `${fieldClass} resize-y py-3 text-[13.5px] leading-relaxed`;

export const iconButtonClass =
  "grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#f1f2f5] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-35";