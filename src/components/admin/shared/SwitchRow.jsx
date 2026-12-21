export default function SwitchRow({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <span className="min-w-0">
        <strong className="block text-[13.5px] font-bold text-[#252a32]">
          {label}
        </strong>

        {description && (
          <small className="mt-0.5 block text-[12px] text-[#8a909b]">
            {description}
          </small>
        )}
      </span>

      <span className="relative mt-0.5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="peer sr-only"
        />

        <span className="block h-6 w-11 rounded-full bg-[#d9dce2] transition-colors peer-checked:bg-[#ce2638] peer-focus-visible:ring-2 peer-focus-visible:ring-[#16181d] peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />

        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}