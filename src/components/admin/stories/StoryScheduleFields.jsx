import { labelClass, hintClass, inputClass } from "../articles/articleEditorStyles";

const toLocalDateTimeValue = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "scheduled", label: "Scheduled" },
];

export default function StoryScheduleFields({
  status,
  scheduledAt,
  onStatusChange,
  onScheduledAtChange,
  error = "",
}) {
  const minimumDateTime = toLocalDateTimeValue(new Date(Date.now() + 60 * 1000));

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={`${labelClass} mb-3`}>Status</legend>

        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="story-status"
                value={option.value}
                checked={status === option.value}
                onChange={() => onStatusChange(option.value)}
                className="peer sr-only"
              />

              <span className="inline-flex h-10 items-center rounded-full bg-[#f1f2f5] px-5 text-[13px] font-bold text-[#626a76] transition-colors hover:bg-[#e7e9ed] peer-checked:bg-[#16181d] peer-checked:text-white peer-checked:hover:bg-[#16181d] peer-focus-visible:ring-2 peer-focus-visible:ring-[#ce2638]">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {status === "scheduled" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="story-scheduled-at" className={labelClass}>
            Publication date and time
            <span className="ml-1 text-[#ce2638]">*</span>
          </label>

          <input
            id="story-scheduled-at"
            type="datetime-local"
            value={scheduledAt}
            min={minimumDateTime}
            onChange={(event) => onScheduledAtChange(event.target.value)}
            required
            className={inputClass}
          />

          <span className={hintClass}>
            Choose a future date and time. The story is published by the
            scheduled publishing process.
          </span>

          {error && (
            <span role="alert" className="text-[12.5px] font-bold text-[#ce2638]">
              {error}
            </span>
          )}
        </div>
      )}
    </div>
  );
}