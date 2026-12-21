import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Heading2,
  AlignLeft,
  Image as ImageIcon,
  Quote,
  List,
  Minus,
  Type,
  Video,
  Code,
  Lightbulb,
  X,
} from "lucide-react";

import ArticleMediaPicker from "./ArticleMediaPicker";

import {
  compactInputClass,
  compactTextareaClass,
  iconButtonClass,
} from "./articleEditorStyles";

const BLOCK_TYPES = [
  { value: "paragraph", label: "Paragraph", icon: AlignLeft },
  { value: "heading", label: "Heading", icon: Heading2 },
  { value: "subheading", label: "Subheading", icon: Type },
  { value: "image", label: "Image", icon: ImageIcon },
  { value: "quote", label: "Quote", icon: Quote },
  { value: "list", label: "List", icon: List },
  { value: "video", label: "Video", icon: Video },
  { value: "embed", label: "Embed", icon: Code },
  { value: "callout", label: "Callout", icon: Lightbulb },
  { value: "divider", label: "Divider", icon: Minus },
];

function createBlock(type) {
  switch (type) {
    case "heading":
      return { type, level: 2, text: "" };

    case "list":
      return { type, title: "", ordered: false, items: [""] };

    case "image":
    case "video":
      return {
        type,
        media_id: "",
        src: "",
        url: "",
        alt: "",
        caption: "",
        credit: "",
      };

    case "quote":
      return { type, text: "", attribution: "" };

    case "callout":
      return { type, title: "", text: "" };

    case "divider":
      return { type };

    default:
      return { type, text: "" };
  }
}

export default function ArticleBlockEditor({ blocks = [], onChange }) {
  const updateBlock = (index, changes) => {
    const updated = blocks.map((block, currentIndex) =>
      currentIndex === index ? { ...block, ...changes } : block
    );

    onChange(updated);
  };

  const removeBlock = (index) => {
    onChange(blocks.filter((_, currentIndex) => currentIndex !== index));
  };

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= blocks.length) {
      return;
    }

    const updated = [...blocks];

    [updated[index], updated[targetIndex]] = [
      updated[targetIndex],
      updated[index],
    ];

    onChange(updated);
  };

  const addBlock = (type) => {
    onChange([...blocks, createBlock(type)]);
  };

  const updateListItem = (blockIndex, itemIndex, value) => {
    const items = [...(blocks[blockIndex].items || [])];

    items[itemIndex] = value;

    updateBlock(blockIndex, { items });
  };

  const addListItem = (blockIndex) => {
    const items = [...(blocks[blockIndex].items || []), ""];

    updateBlock(blockIndex, { items });
  };

  const removeListItem = (blockIndex, itemIndex) => {
    const items = blocks[blockIndex].items.filter(
      (_, index) => index !== itemIndex
    );

    updateBlock(blockIndex, {
      items: items.length ? items : [""],
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex justify-end">
        <span className="rounded-full bg-[#f4f5f7] px-3.5 py-1.5 text-[12px] font-semibold text-[#626a76]">
          <strong className="font-extrabold text-[#16181d]">
            {blocks.length}
          </strong>{" "}
          of 200 blocks
        </span>
      </div>

      <div className="flex flex-col gap-4">
        {blocks.map((block, index) => {
          const blockType = BLOCK_TYPES.find(
            (item) => item.value === block.type
          );

          const BlockIcon = blockType?.icon || AlignLeft;

          return (
            <article
              key={`${block.type}-${index}`}
              className="min-w-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#e6e8ec]"
            >
              <div className="flex items-center justify-between gap-3 bg-[#fafbfc] px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
                    <BlockIcon size={15} />
                  </span>

                  <strong className="truncate text-[13px] font-bold text-[#343943]">
                    {blockType?.label || block.type}
                  </strong>

                  <span className="text-[12px] font-semibold text-[#a3a9b4]">
                    #{index + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveBlock(index, -1)}
                    disabled={index === 0}
                    aria-label="Move block up"
                    className={iconButtonClass}
                  >
                    <ChevronUp size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => moveBlock(index, 1)}
                    disabled={index === blocks.length - 1}
                    aria-label="Move block down"
                    className={iconButtonClass}
                  >
                    <ChevronDown size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeBlock(index)}
                    aria-label="Delete block"
                    className={`${iconButtonClass} hover:!bg-[#fff0f2] hover:!text-[#ce2638]`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-3 p-4">
                {/* PARAGRAPH */}

                {block.type === "paragraph" && (
                  <textarea
                    rows={5}
                    value={block.text || ""}
                    placeholder="Write your paragraph"
                    onChange={(event) =>
                      updateBlock(index, { text: event.target.value })
                    }
                    className={compactTextareaClass}
                  />
                )}

                {/* HEADING */}

                {block.type === "heading" && (
                  <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
                    <div className="relative">
                      <select
                        value={block.level || 2}
                        onChange={(event) =>
                          updateBlock(index, {
                            level: Number(event.target.value),
                          })
                        }
                        className={`${compactInputClass} cursor-pointer appearance-none pr-9`}
                      >
                        <option value={2}>Heading 2</option>
                        <option value={3}>Heading 3</option>
                      </select>

                      <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a909b]"
                      />
                    </div>

                    <input
                      type="text"
                      value={block.text || ""}
                      placeholder="Section heading"
                      onChange={(event) =>
                        updateBlock(index, { text: event.target.value })
                      }
                      className={compactInputClass}
                    />
                  </div>
                )}

                {/* SUBHEADING */}

                {block.type === "subheading" && (
                  <input
                    type="text"
                    value={block.text || ""}
                    placeholder="Enter subheading"
                    onChange={(event) =>
                      updateBlock(index, { text: event.target.value })
                    }
                    className={compactInputClass}
                  />
                )}

                {/* IMAGE */}

                {block.type === "image" && (
                  <>
                    <ArticleMediaPicker
                      type="image"
                      value={
                        block.media_id
                          ? {
                              id: block.media_id,
                              url: block.url || block.src,
                              alt_text: block.alt,
                            }
                          : null
                      }
                      onSelect={(media) =>
                        updateBlock(index, {
                          media_id: media?.id || "",
                          src: media?.url || "",
                          url: media?.url || "",
                          alt: media?.alt_text || block.alt || "",
                        })
                      }
                    />

                    <input
                      type="text"
                      value={block.alt || ""}
                      placeholder="Alternative text, describes the image for screen readers"
                      onChange={(event) =>
                        updateBlock(index, { alt: event.target.value })
                      }
                      className={compactInputClass}
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={block.caption || ""}
                        placeholder="Caption"
                        onChange={(event) =>
                          updateBlock(index, { caption: event.target.value })
                        }
                        className={compactInputClass}
                      />

                      <input
                        type="text"
                        value={block.credit || ""}
                        placeholder="Credit"
                        onChange={(event) =>
                          updateBlock(index, { credit: event.target.value })
                        }
                        className={compactInputClass}
                      />
                    </div>
                  </>
                )}

                {/* VIDEO */}

                {block.type === "video" && (
                  <>
                    <ArticleMediaPicker
                      type="video"
                      value={
                        block.media_id
                          ? {
                              id: block.media_id,
                              url: block.url || block.src,
                              original_name: `Video #${block.media_id}`,
                            }
                          : null
                      }
                      onSelect={(media) =>
                        updateBlock(index, {
                          media_id: media?.id || "",
                          src: media?.url || "",
                          url: media?.url || "",
                        })
                      }
                    />

                    <input
                      type="text"
                      value={block.caption || ""}
                      placeholder="Video caption"
                      onChange={(event) =>
                        updateBlock(index, { caption: event.target.value })
                      }
                      className={compactInputClass}
                    />
                  </>
                )}

                {/* QUOTE */}

                {block.type === "quote" && (
                  <>
                    <textarea
                      rows={3}
                      value={block.text || ""}
                      placeholder="Enter the quotation"
                      onChange={(event) =>
                        updateBlock(index, { text: event.target.value })
                      }
                      className={compactTextareaClass}
                    />

                    <input
                      type="text"
                      value={block.attribution || ""}
                      placeholder="Attribution: name, role or source"
                      onChange={(event) =>
                        updateBlock(index, {
                          attribution: event.target.value,
                        })
                      }
                      className={compactInputClass}
                    />
                  </>
                )}

                {/* LIST */}

                {block.type === "list" && (
                  <>
                    <input
                      type="text"
                      value={block.title || ""}
                      placeholder="List title (optional)"
                      onChange={(event) =>
                        updateBlock(index, { title: event.target.value })
                      }
                      className={compactInputClass}
                    />

                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#626a76]">
                      <input
                        type="checkbox"
                        checked={Boolean(block.ordered)}
                        onChange={(event) =>
                          updateBlock(index, {
                            ordered: event.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[#ce2638]"
                      />
                      Numbered list
                    </label>

                    <div className="flex flex-col gap-2.5">
                      {(block.items || [""]).map((item, itemIndex) => (
                        <div
                          key={itemIndex}
                          className="flex items-center gap-2.5"
                        >
                          <span className="w-6 shrink-0 text-center text-[12px] font-bold text-[#a3a9b4]">
                            {itemIndex + 1}
                          </span>

                          <input
                            type="text"
                            value={item}
                            placeholder={`List item ${itemIndex + 1}`}
                            onChange={(event) =>
                              updateListItem(
                                index,
                                itemIndex,
                                event.target.value
                              )
                            }
                            className={`${compactInputClass} flex-1`}
                          />

                          <button
                            type="button"
                            onClick={() => removeListItem(index, itemIndex)}
                            aria-label="Remove list item"
                            className={iconButtonClass}
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => addListItem(index)}
                        className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-[#f1f2f5] px-4 text-[12.5px] font-bold text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                      >
                        <Plus size={14} />
                        Add list item
                      </button>
                    </div>
                  </>
                )}

                {/* CALLOUT */}

                {block.type === "callout" && (
                  <>
                    <input
                      type="text"
                      value={block.title || ""}
                      placeholder="Callout heading"
                      onChange={(event) =>
                        updateBlock(index, { title: event.target.value })
                      }
                      className={compactInputClass}
                    />

                    <textarea
                      rows={3}
                      value={block.text || ""}
                      placeholder="Callout message"
                      onChange={(event) =>
                        updateBlock(index, { text: event.target.value })
                      }
                      className={compactTextareaClass}
                    />
                  </>
                )}

                {/* EMBED */}

                {block.type === "embed" && (
                  <>
                    <input
                      type="text"
                      value={block.url || ""}
                      placeholder="Embed URL"
                      onChange={(event) =>
                        updateBlock(index, { url: event.target.value })
                      }
                      className={compactInputClass}
                    />

                    <input
                      type="text"
                      value={block.title || ""}
                      placeholder="Embed title (optional)"
                      onChange={(event) =>
                        updateBlock(index, { title: event.target.value })
                      }
                      className={compactInputClass}
                    />
                  </>
                )}

                {/* DIVIDER */}

                {block.type === "divider" && (
                  <p className="rounded-2xl border border-dashed border-[#d9dce2] px-4 py-5 text-center text-[13px] text-[#8a909b]">
                    A section separator, shown in the published article.
                  </p>
                )}
              </div>
            </article>
          );
        })}

        {!blocks.length && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#d9dce2] bg-[#fafbfc] px-4 py-10 text-center">
            <div className="mb-1 grid h-12 w-12 place-items-center rounded-full bg-[#f1f2f5] text-[#a3a9b4]">
              <AlignLeft size={22} />
            </div>

            <strong className="text-[14px] font-bold text-[#343943]">
              Start writing your article
            </strong>

            <span className="text-[13px] text-[#7d8491]">
              Add your first content block below.
            </span>
          </div>
        )}
      </div>

      {/* ADD BLOCK */}

      <div className="rounded-2xl bg-[#f7f8fa] p-4 sm:p-5">
        <strong className="mb-3 block text-[13px] font-bold text-[#343943]">
          Add a block
        </strong>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {BLOCK_TYPES.map((type) => {
            const Icon = type.icon;

            return (
              <button
                type="button"
                key={type.value}
                onClick={() => addBlock(type.value)}
                disabled={blocks.length >= 200}
                className="flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-white px-4 text-[12.5px] font-bold text-[#4b535e] ring-1 ring-[#e6e8ec] transition hover:text-[#ce2638] hover:ring-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Icon size={16} className="shrink-0 text-[#ce2638]" />
                <span className="truncate">{type.label}</span>
              </button>
            );
          })}
        </div>

        {blocks.length >= 200 && (
          <span className="mt-3 block text-[12.5px] font-semibold text-[#b42332]">
            Maximum of 200 content blocks reached.
          </span>
        )}
      </div>
    </div>
  );
}