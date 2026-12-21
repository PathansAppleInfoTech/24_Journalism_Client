import { useEffect } from "react";

export default function ConfirmDialog({ dialog, onCancel }) {
  useEffect(() => {
    if (!dialog) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, onCancel]);

  if (!dialog) return null;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-[250] grid place-items-center bg-[#0e1117]/55 p-4 backdrop-blur-sm"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-text"
        className="w-full max-w-md rounded-3xl bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <h2
          id="confirm-dialog-title"
          className="font-[family-name:var(--admin-heading-font)] text-[30px] font-bold leading-none text-[#16181d]"
        >
          {dialog.title}
        </h2>

        <p
          id="confirm-dialog-text"
          className="mt-4 text-[14px] leading-relaxed text-[#626a76]"
        >
          {dialog.message}
        </p>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={dialog.onConfirm}
            className={`h-11 rounded-full px-6 text-[13.5px] font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] ${
              dialog.tone === "brand"
                ? "bg-[#ce2638] hover:bg-[#b51f30]"
                : "bg-[#16181d] hover:bg-[#2a2e37]"
            }`}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}