import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { X, ChevronDown, LoaderCircle } from "lucide-react";

import { formatLabel } from "./settingsHelpers";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
  selectClass,
} from "../articles/articleEditorStyles";

function SelectBox({ id, value, onChange, children, required }) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={onChange}
        required={required}
        className={selectClass}
      >
        {children}
      </select>

      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8a909b]"
      />
    </div>
  );
}

export default function AddSettingModal({
  groups,
  selectedGroup,
  existingKeys,
  onClose,
  onAdd,
  saving,
}) {
  const [key, setKey] = useState("");
  const [group, setGroup] = useState(selectedGroup || "general");
  const [type, setType] = useState("string");
  const [value, setValue] = useState("");

  // Esc closes the modal, unless it is saving
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanKey = key.trim().toLowerCase();

    if (!/^[a-z][a-z0-9_.-]{0,79}$/.test(cleanKey)) {
      return toast.error(
        "Use a valid setting key: letters, numbers, dots, hyphens or underscores."
      );
    }

    if (existingKeys.has(cleanKey)) {
      return toast.error("A setting with this key already exists.");
    }

    let parsedValue;

    if (type === "boolean") {
      parsedValue = value === "true";
    } else if (type === "number") {
      if (!value.trim() || !Number.isFinite(Number(value))) {
        return toast.error("Enter a valid number.");
      }

      parsedValue = Number(value);
    } else if (type === "json") {
      try {
        parsedValue = JSON.parse(value);
      } catch {
        return toast.error("Enter valid JSON.");
      }
    } else {
      parsedValue = value;
    }

    onAdd({
      key: cleanKey,
      group,
      value: parsedValue,
    });
  };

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
        aria-labelledby="settings-add-title"
        className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="settings-add-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Add new setting
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Create a new website configuration value.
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
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
            <div className="flex flex-col gap-2">
              <label htmlFor="setting-key" className={labelClass}>
                Setting key <span className="text-[#ce2638]">*</span>
              </label>

              <input
                id="setting-key"
                value={key}
                onChange={(event) => setKey(event.target.value)}
                placeholder="e.g. site_name"
                maxLength={80}
                required
                autoFocus
                className={inputClass}
              />

              <span className={hintClass}>
                Use lowercase letters, numbers, dots, hyphens and underscores.
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="setting-group" className={labelClass}>
                  Settings group <span className="text-[#ce2638]">*</span>
                </label>

                <SelectBox
                  id="setting-group"
                  value={group}
                  onChange={(event) => setGroup(event.target.value)}
                >
                  {groups.map((item) => (
                    <option key={item} value={item}>
                      {formatLabel(item)}
                    </option>
                  ))}
                </SelectBox>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="setting-type" className={labelClass}>
                  Value type
                </label>

                <SelectBox
                  id="setting-type"
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value);
                    setValue("");
                  }}
                >
                  <option value="string">Text</option>
                  <option value="number">Number</option>
                  <option value="boolean">Boolean</option>
                  <option value="json">JSON / Object / Array</option>
                </SelectBox>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="setting-value" className={labelClass}>
                Setting value <span className="text-[#ce2638]">*</span>
              </label>

              {type === "boolean" ? (
                <SelectBox
                  id="setting-value"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  required
                >
                  <option value="">Choose value</option>
                  <option value="true">True / Enabled</option>
                  <option value="false">False / Disabled</option>
                </SelectBox>
              ) : type === "json" ? (
                <textarea
                  id="setting-value"
                  rows={6}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder={'{"example": true}'}
                  spellCheck={false}
                  required
                  className={`${textareaClass} font-mono text-[12.5px]`}
                />
              ) : (
                <input
                  id="setting-value"
                  type={type === "number" ? "number" : "text"}
                  step={type === "number" ? "any" : undefined}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="Enter value"
                  required
                  className={inputClass}
                />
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
              {saving ? "Adding…" : "Add setting"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}