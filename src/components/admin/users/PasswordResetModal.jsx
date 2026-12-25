import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { X, LoaderCircle, TriangleAlert } from "lucide-react";

import PasswordField from "./PasswordField";
import { getErrorMessage } from "./userHelpers";

import {
  headingFont,
  labelClass,
  hintClass,
} from "../articles/articleEditorStyles";

import { resetUserPassword } from "../../../services/admin/userService";

export default function PasswordResetModal({ user, onClose, onSaved }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // Esc closes the modal, unless it is saving
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (password.length < 12) {
      return toast.error("Password must contain at least 12 characters.");
    }

    if (password !== confirmPassword) {
      return toast.error("Passwords do not match.");
    }

    setSaving(true);

    try {
      const response = await resetUserPassword(user.id, password);

      toast.success(
        response.message ||
          "Password reset successfully. Existing sessions have been revoked."
      );

      onSaved?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const matches = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="users-password-title"
        className="flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="users-password-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Reset password
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Set a new password for {user.name}.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
            <div className="flex items-start gap-3 rounded-2xl bg-[#fff7e9] px-5 py-4 text-[13px] leading-relaxed text-[#98702f] ring-1 ring-[#f4e3c4]">
              <TriangleAlert size={17} className="mt-0.5 shrink-0" />

              <span>
                <strong className="block font-bold">Security notice</strong>
                Resetting the password will revoke all existing refresh-token
                sessions for this user.
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="reset-user-password" className={labelClass}>
                New password <span className="text-[#ce2638]">*</span>
              </label>

              <PasswordField
                id="reset-user-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={12}
                placeholder="Enter new password"
                required
                autoFocus
              />

              <span className={hintClass}>
                {password.length}/12 characters minimum
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="confirm-user-password" className={labelClass}>
                Confirm new password <span className="text-[#ce2638]">*</span>
              </label>

              <PasswordField
                id="confirm-user-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={12}
                placeholder="Enter password again"
                required
              />

              {mismatch && (
                <span className="text-[12.5px] font-bold text-[#ce2638]">
                  Passwords do not match yet.
                </span>
              )}

              {matches && (
                <span className="text-[12.5px] font-bold text-[#1b7f50]">
                  Passwords match.
                </span>
              )}
            </div>
          </div>

          <footer className="flex justify-end gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {saving ? "Resetting…" : "Reset password"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}