import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { X, LoaderCircle } from "lucide-react";

import { EMPTY_OPTIONS, getErrorMessage } from "./pollHelpers";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
} from "../articles/articleEditorStyles";

import {
  createReaderPoll,
  updateReaderPoll,
} from "../../../services/admin/readerPollService";

export default function PollEditorModal({ poll, onClose, onSaved }) {
  const isEditing = Boolean(poll?.id);

  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (poll) {
      setQuestion(poll.question || "");

      const existingOptions = Array.isArray(poll.options)
        ? [...poll.options]
            .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
            .map((option) => option.option_text || "")
        : [];

      setOptions([
        existingOptions[0] || "",
        existingOptions[1] || "",
        existingOptions[2] || "",
        existingOptions[3] || "",
      ]);
    } else {
      setQuestion("");
      setOptions(EMPTY_OPTIONS);
    }
  }, [poll]);

  // Esc closes the editor, unless it is saving
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const updateOption = (index, value) => {
    setOptions((current) =>
      current.map((option, optionIndex) =>
        optionIndex === index ? value : option
      )
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleanQuestion = question.trim();
    const cleanOptions = options.map((option) => option.trim());

    if (!cleanQuestion) {
      return toast.error("Poll question is required.");
    }

    if (cleanQuestion.length > 300) {
      return toast.error("Poll question must not exceed 300 characters.");
    }

    if (cleanOptions.length !== 4 || cleanOptions.some((option) => !option)) {
      return toast.error("Please enter all four poll options.");
    }

    if (cleanOptions.some((option) => option.length > 200)) {
      return toast.error("Each poll option must not exceed 200 characters.");
    }

    const uniqueOptions = cleanOptions.map((option) => option.toLocaleLowerCase());

    if (new Set(uniqueOptions).size !== 4) {
      return toast.error("All four poll options must be different.");
    }

    const payload = {
      question: cleanQuestion,
      options: cleanOptions,
    };

    setSaving(true);

    try {
      if (isEditing) {
        await updateReaderPoll(poll.id, payload);
        toast.success("Reader poll updated successfully.");
      } else {
        await createReaderPoll(payload);
        toast.success("Reader poll created as draft.");
      }

      await onSaved?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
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
        aria-labelledby="rp-editor-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="rp-editor-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              {isEditing ? "Edit reader poll" : "Create reader poll"}
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              {isEditing
                ? `Editing poll #${poll.id}`
                : "Write a question and give readers four answers to choose from."}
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
          <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
            <div className="flex flex-col gap-2">
              <label htmlFor="rp-question" className={labelClass}>
                Question <span className="text-[#ce2638]">*</span>
              </label>

              <textarea
                id="rp-question"
                rows={3}
                maxLength={300}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="What would you like to ask your readers?"
                required
                autoFocus
                className={textareaClass}
              />

              <span className={`${hintClass} text-right`}>
                {question.length}/300 characters
              </span>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <h3
                  className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                >
                  Answer options
                </h3>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  Exactly four different options are required.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {options.map((option, index) => (
                  <div key={index} className="flex min-w-0 flex-col gap-2">
                    <label
                      htmlFor={`rp-option-${index}`}
                      className={`${labelClass} flex items-center gap-2`}
                    >
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f1f2f5] text-[12px] font-extrabold text-[#626a76]">
                        {index + 1}
                      </span>
                      Option {index + 1}
                      <span className="text-[#ce2638]">*</span>
                    </label>

                    <input
                      id={`rp-option-${index}`}
                      type="text"
                      maxLength={200}
                      value={option}
                      onChange={(event) => updateOption(index, event.target.value)}
                      placeholder={`Enter option ${index + 1}`}
                      required
                      className={inputClass}
                    />

                    <span className={`${hintClass} text-right`}>
                      {option.length}/200
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {isEditing && (
              <div className="rounded-2xl bg-[#fff7e9] px-5 py-4 text-[13px] leading-relaxed text-[#98702f] ring-1 ring-[#f4e3c4]">
                <strong className="block font-bold">Editing restrictions</strong>
                Polls cannot be edited after voting has started, and closed
                polls cannot be edited.
              </div>
            )}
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
              {saving ? "Saving…" : isEditing ? "Save changes" : "Create poll"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}