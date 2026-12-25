import { useState } from "react";

import { Trash2, LoaderCircle, Eye, EyeOff, LockKeyhole } from "lucide-react";

import SwitchRow from "../shared/SwitchRow";

import {
  PRIVATE_KEY_PATTERN,
  formatLabel,
  formatUpdated,
  getSettingDisplayValue,
  getSettingType,
} from "./settingsHelpers";

import {
  hintClass,
  inputClass,
  textareaClass,
} from "../articles/articleEditorStyles";

export default function SettingCard({
  setting,
  draft,
  dirty,
  onChange,
  onDelete,
  deleting,
}) {
  const type = getSettingType(setting.value);

  const [revealed, setRevealed] = useState(false);

  const sensitive = PRIVATE_KEY_PATTERN.test(setting.key);

  const currentValue =
    draft !== undefined ? draft : getSettingDisplayValue(setting.value);

  const longText =
    type === "string" &&
    (String(currentValue).length > 150 ||
      String(currentValue).includes("\n") ||
      /description|content|html|script|code|custom_css|custom_js/i.test(
        setting.key
      ));

  const wide = type === "json" || longText;
  const updated = formatUpdated(setting.updated_at);

  return (
    <article
      className={`min-w-0 rounded-3xl bg-white p-5 transition-shadow focus-within:shadow-[0_0_0_2px_rgba(206,38,56,0.25)] sm:p-6 ${
        dirty ? "ring-2 ring-[#f4d08a]" : "ring-1 ring-[#e6e8ec]"
      } ${wide ? "md:col-span-2" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-[15px] font-bold leading-snug text-[#16181d]">
            {formatLabel(setting.key)}
          </h3>

          <code className="mt-1 block break-all font-[family-name:var(--admin-font)] text-[11.5px] text-[#a3a9b4]">
            {setting.key}
          </code>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {dirty && (
            <span className="rounded-full bg-[#fff5e7] px-2.5 py-1 text-[11px] font-bold text-[#9a6210]">
              Modified
            </span>
          )}

          {sensitive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f1edfa] px-2.5 py-1 text-[11px] font-bold text-[#6b4a9c]">
              <LockKeyhole size={11} />
              Sensitive
            </span>
          )}

          <span className="rounded-full bg-[#f1f2f5] px-2.5 py-1 text-[11px] font-bold capitalize text-[#626a76]">
            {type === "json" ? "JSON" : type}
          </span>

          <button
            type="button"
            onClick={() => onDelete(setting)}
            disabled={deleting}
            title="Delete setting"
            aria-label={`Delete ${setting.key}`}
            className="grid h-8 w-8 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        </div>
      </div>

      <div className="mt-5">
        {type === "boolean" ? (
          <div className="rounded-2xl bg-[#f7f8fa] px-5 py-4">
            <SwitchRow
              label={currentValue ? "Enabled" : "Disabled"}
              description="Toggle this setting on or off."
              checked={Boolean(currentValue)}
              onChange={(event) => onChange(setting, event.target.checked)}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {type === "json" || longText ? (
              <textarea
                value={currentValue}
                spellCheck={false}
                rows={type === "json" ? 7 : 4}
                onChange={(event) => onChange(setting, event.target.value)}
                placeholder="Enter setting value"
                aria-label={formatLabel(setting.key)}
                className={`${textareaClass} font-mono text-[12.5px]`}
              />
            ) : (
              <div className="relative">
                <input
                  type={
                    sensitive && !revealed
                      ? "password"
                      : type === "number"
                        ? "number"
                        : "text"
                  }
                  step={type === "number" ? "any" : undefined}
                  value={currentValue}
                  onChange={(event) => onChange(setting, event.target.value)}
                  placeholder="Enter setting value"
                  aria-label={formatLabel(setting.key)}
                  autoComplete="off"
                  className={`${inputClass} ${sensitive ? "pr-14" : ""}`}
                />

                {sensitive && (
                  <button
                    type="button"
                    onClick={() => setRevealed((value) => !value)}
                    aria-label={revealed ? "Hide value" : "Show value"}
                    className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#858e9a] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                  >
                    {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                )}
              </div>
            )}

            {type === "json" && (
              <span className={hintClass}>
                Enter valid JSON. Strings must be quoted, and objects and arrays
                must use valid JSON syntax.
              </span>
            )}
          </div>
        )}
      </div>

      {updated && (
        <div className="mt-5 border-t border-[#f0f1f3] pt-3 text-[12px] text-[#a3a9b4]">
          Last updated: {updated}
        </div>
      )}
    </article>
  );
}