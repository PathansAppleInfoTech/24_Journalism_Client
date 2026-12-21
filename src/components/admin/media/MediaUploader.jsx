import { useRef, useState } from "react";

import { UploadCloud, LoaderCircle } from "lucide-react";

export default function MediaUploader({ uploading, progress, onFilesSelected }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const selected = Array.from(files || []);

    if (selected.length) {
      onFilesSelected(selected);
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  let zoneStyle = "border-[#d9dce2] bg-white";

  if (dragging) zoneStyle = "border-[#ce2638] bg-[#fff7f8]";
  else if (uploading) zoneStyle = "border-[#e6b3bb] bg-[#fffafb]";

  let title = "Drag and drop files here";

  if (uploading) title = "Uploading your files…";
  else if (dragging) title = "Drop to upload";

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-2 border-dashed px-6 py-8 transition-colors sm:px-10 ${zoneStyle}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!uploading) setDragging(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);

        if (!uploading) {
          handleFiles(event.dataTransfer.files);
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        disabled={uploading}
        onChange={(event) => handleFiles(event.target.files)}
      />

      <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          {uploading ? (
            <LoaderCircle size={24} className="animate-spin" />
          ) : (
            <UploadCloud size={24} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <strong className="block text-[16px] font-bold text-[#16181d]">
            {title}
          </strong>

          <span
            className="mt-1 block text-[13.5px] text-[#7d8491]"
            aria-live="polite"
          >
            {uploading
              ? `${progress}% completed`
              : "Upload images and videos to your media library."}
          </span>

          {!uploading && (
            <span className="mt-1 block text-[12px] text-[#a3a9b4]">
              Up to 50 MB per file and 10 files per request.
            </span>
          )}
        </div>

        {!uploading && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#16181d] px-7 text-[14px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2"
          >
            Browse files
          </button>
        )}
      </div>

      {uploading && (
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="absolute inset-x-0 bottom-0 h-1.5 bg-[#f1dfe2]"
        >
          <div
            className="h-full bg-[#ce2638] transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}