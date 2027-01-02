import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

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
  Check,
} from "lucide-react";

import ArticleMediaPicker from "./ArticleMediaPicker";

import {
  compactInputClass,
  compactTextareaClass,
  iconButtonClass,
} from "./articleEditorStyles";

// ============================================
// BLOCK TYPES
// ============================================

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

// ============================================
// CREATE BLOCK
// ============================================

function createBlock(type) {
  switch (type) {
    case "heading":
      return {
        type,
        level: 2,
        text: "",
      };

    case "list":
      return {
        type,
        title: "",
        ordered: false,
        items: [""],
      };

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
      return {
        type,
        text: "",
        attribution: "",
      };

    case "callout":
      return {
        type,
        title: "",
        text: "",
      };

    case "divider":
      return { type };

    default:
      return {
        type,
        text: "",
      };
  }
}

// ============================================
// HEADING LEVEL SELECT
// Fixed with React Portal
// Prevents dropdown clipping and layering issues.
// ============================================

function HeadingLevelSelect({ value = 2, onChange }) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);

  const options = [
    {
      value: 2,
      label: "Heading 2",
      description: "Section heading",
    },
    {
      value: 3,
      label: "Heading 3",
      description: "Subheading",
    },
  ];

  const selected =
    options.find(
      (option) => option.value === Number(value)
    ) || options[0];

  // ============================================
  // CALCULATE DROPDOWN POSITION
  // ============================================

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;

    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    const viewportPadding = 12;
    const gap = 8;

    const belowSpace =
      window.innerHeight -
      rect.bottom -
      gap -
      viewportPadding;

    const aboveSpace =
      rect.top -
      gap -
      viewportPadding;

    // Approximate dropdown height.
    const estimatedHeight = 112;

    // Place above when there isn't enough room below.
    const placeAbove =
      belowSpace < estimatedHeight &&
      aboveSpace > belowSpace;

    const availableSpace = Math.max(
      60,
      Math.min(
        200,
        placeAbove ? aboveSpace : belowSpace
      )
    );

    const menuHeight = Math.min(
      estimatedHeight,
      availableSpace
    );

    const width = Math.min(
      rect.width,
      window.innerWidth - viewportPadding * 2
    );

    const left = Math.max(
      viewportPadding,
      Math.min(
        rect.left,
        window.innerWidth - width - viewportPadding
      )
    );

    let top = placeAbove
      ? rect.top - gap - menuHeight
      : rect.bottom + gap;

    // Keep dropdown within the viewport.
    top = Math.max(
      viewportPadding,
      Math.min(
        top,
        window.innerHeight -
          viewportPadding -
          menuHeight
      )
    );

    setPosition({
      top,
      left,
      width,
      maxHeight: availableSpace,
    });
  }, []);

  // ============================================
  // OPEN AND POSITION DROPDOWN
  // ============================================

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return undefined;
    }

    updatePosition();

    const handleViewportChange = () => {
      updatePosition();
    };

    window.addEventListener(
      "resize",
      handleViewportChange
    );

    window.addEventListener(
      "scroll",
      handleViewportChange,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleViewportChange
      );

      window.removeEventListener(
        "scroll",
        handleViewportChange,
        true
      );
    };
  }, [open, updatePosition]);

  // ============================================
  // OUTSIDE CLICK AND ESCAPE
  // ============================================

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      const clickedTrigger =
        triggerRef.current?.contains(event.target);

      const clickedMenu =
        menuRef.current?.contains(event.target);

      if (clickedTrigger || clickedMenu) {
        return;
      }

      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);

        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  // ============================================
  // SELECT HEADING LEVEL
  // ============================================

  const chooseLevel = (level) => {
    onChange(level);

    setOpen(false);

    triggerRef.current?.focus();
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <>
      {/* TRIGGER */}

      <div className="relative w-full">

        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => {
            setOpen((current) => !current);
          }}
          className={`${compactInputClass} flex w-full cursor-pointer items-center justify-between gap-3 text-left transition-all duration-200 ${
            open
              ? "border-[#ce2638] bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
              : "hover:border-[#c9cdd5]"
          }`}
        >
          <span className="min-w-0">
            <span className="block text-[13px] font-bold text-[#343943]">
              {selected.label}
            </span>
          </span>

          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

      </div>

      {/* PORTAL DROPDOWN */}

      {open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              zIndex: 99999,
            }}
            className="overflow-y-auto rounded-xl border border-[#e8eaf0] bg-white p-1.5 shadow-[0_18px_45px_rgba(20,25,35,0.20)]"
          >
            <div
              id={listboxId}
              role="listbox"
              aria-label="Heading level"
            >
              {options.map((option) => {
                const active =
                  Number(value) === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() =>
                      chooseLevel(option.value)
                    }
                    className={`relative flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active
                        ? "bg-[#fff0f2] text-[#ce2638]"
                        : "text-[#343943] hover:bg-[#f4f5f7]"
                    }`}
                  >
                    <span>
                      <span className="block text-[12.5px] font-bold">
                        {option.label}
                      </span>

                      <span className="mt-0.5 block text-[10.5px] text-[#8a909b]">
                        {option.description}
                      </span>
                    </span>

                    {active && (
                      <Check
                        size={16}
                        className="shrink-0 text-[#ce2638]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

// ============================================
// ARTICLE BLOCK EDITOR
// ============================================

export default function ArticleBlockEditor({
  blocks = [],
  onChange,
}) {

  // ============================================
  // UPDATE BLOCK
  // ============================================

  const updateBlock = (index, changes) => {
    const updated = blocks.map(
      (block, currentIndex) =>
        currentIndex === index
          ? { ...block, ...changes }
          : block
    );

    onChange(updated);
  };

  // ============================================
  // REMOVE BLOCK
  // ============================================

  const removeBlock = (index) => {
    onChange(
      blocks.filter(
        (_, currentIndex) => currentIndex !== index
      )
    );
  };

  // ============================================
  // MOVE BLOCK
  // ============================================

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;

    if (
      targetIndex < 0 ||
      targetIndex >= blocks.length
    ) {
      return;
    }

    const updated = [...blocks];

    [
      updated[index],
      updated[targetIndex],
    ] = [
      updated[targetIndex],
      updated[index],
    ];

    onChange(updated);
  };

  // ============================================
  // ADD BLOCK
  // ============================================

  const addBlock = (type) => {
    if (blocks.length >= 200) return;

    onChange([
      ...blocks,
      createBlock(type),
    ]);
  };

  // ============================================
  // LIST ITEMS
  // ============================================

  const updateListItem = (
    blockIndex,
    itemIndex,
    value
  ) => {
    const items = [
      ...(blocks[blockIndex].items || []),
    ];

    items[itemIndex] = value;

    updateBlock(blockIndex, { items });
  };

  const addListItem = (blockIndex) => {
    const items = [
      ...(blocks[blockIndex].items || []),
      "",
    ];

    updateBlock(blockIndex, { items });
  };

  const removeListItem = (
    blockIndex,
    itemIndex
  ) => {
    const items = blocks[blockIndex].items.filter(
      (_, index) => index !== itemIndex
    );

    updateBlock(blockIndex, {
      items: items.length ? items : [""],
    });
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="flex min-w-0 flex-col gap-5">

      {/* BLOCK COUNT */}

      <div className="flex justify-end">
        <span className="rounded-full bg-[#f4f5f7] px-3.5 py-1.5 text-[12px] font-semibold text-[#626a76]">
          <strong className="font-extrabold text-[#16181d]">
            {blocks.length}
          </strong>{" "}
          of 200 blocks
        </span>
      </div>

      {/* BLOCK LIST */}

      <div className="flex flex-col gap-4">

        {blocks.map((block, index) => {
          const blockType = BLOCK_TYPES.find(
            (item) => item.value === block.type
          );

          const BlockIcon =
            blockType?.icon || AlignLeft;

          return (
            <article
              key={`${block.type}-${index}`}
              className="min-w-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#e6e8ec]"
            >

              {/* BLOCK HEADER */}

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

                {/* BLOCK ACTIONS */}

                <div className="flex items-center gap-1">

                  <button
                    type="button"
                    onClick={() =>
                      moveBlock(index, -1)
                    }
                    disabled={index === 0}
                    aria-label="Move block up"
                    className={iconButtonClass}
                  >
                    <ChevronUp size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      moveBlock(index, 1)
                    }
                    disabled={
                      index === blocks.length - 1
                    }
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

              {/* BLOCK CONTENT */}

              <div className="flex min-w-0 flex-col gap-3 p-4">

                {/* PARAGRAPH */}

                {block.type === "paragraph" && (
                  <textarea
                    rows={5}
                    value={block.text || ""}
                    placeholder="Write your paragraph"
                    onChange={(event) =>
                      updateBlock(index, {
                        text: event.target.value,
                      })
                    }
                    className={compactTextareaClass}
                  />
                )}

                {/* HEADING */}

                {block.type === "heading" && (
                  <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">

                    <HeadingLevelSelect
                      value={block.level || 2}
                      onChange={(level) =>
                        updateBlock(index, { level })
                      }
                    />

                    <input
                      type="text"
                      value={block.text || ""}
                      placeholder="Section heading"
                      onChange={(event) =>
                        updateBlock(index, {
                          text: event.target.value,
                        })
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
                      updateBlock(index, {
                        text: event.target.value,
                      })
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
                          alt:
                            media?.alt_text ||
                            block.alt ||
                            "",
                        })
                      }
                    />

                    <input
                      type="text"
                      value={block.alt || ""}
                      placeholder="Alternative text, describes the image for screen readers"
                      onChange={(event) =>
                        updateBlock(index, {
                          alt: event.target.value,
                        })
                      }
                      className={compactInputClass}
                    />

                    <div className="grid gap-3 sm:grid-cols-2">

                      <input
                        type="text"
                        value={block.caption || ""}
                        placeholder="Caption"
                        onChange={(event) =>
                          updateBlock(index, {
                            caption: event.target.value,
                          })
                        }
                        className={compactInputClass}
                      />

                      <input
                        type="text"
                        value={block.credit || ""}
                        placeholder="Credit"
                        onChange={(event) =>
                          updateBlock(index, {
                            credit: event.target.value,
                          })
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
                        updateBlock(index, {
                          caption: event.target.value,
                        })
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
                        updateBlock(index, {
                          text: event.target.value,
                        })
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
                        updateBlock(index, {
                          title: event.target.value,
                        })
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

                      {(block.items || [""]).map(
                        (item, itemIndex) => (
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
                              onClick={() =>
                                removeListItem(
                                  index,
                                  itemIndex
                                )
                              }
                              aria-label="Remove list item"
                              className={iconButtonClass}
                            >
                              <X size={15} />
                            </button>

                          </div>
                        )
                      )}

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
                        updateBlock(index, {
                          title: event.target.value,
                        })
                      }
                      className={compactInputClass}
                    />

                    <textarea
                      rows={3}
                      value={block.text || ""}
                      placeholder="Callout message"
                      onChange={(event) =>
                        updateBlock(index, {
                          text: event.target.value,
                        })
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
                        updateBlock(index, {
                          url: event.target.value,
                        })
                      }
                      className={compactInputClass}
                    />

                    <input
                      type="text"
                      value={block.title || ""}
                      placeholder="Embed title (optional)"
                      onChange={(event) =>
                        updateBlock(index, {
                          title: event.target.value,
                        })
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

        {/* EMPTY STATE */}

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

      {/* =====================================
          ADD BLOCK
      ===================================== */}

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
                <Icon
                  size={16}
                  className="shrink-0 text-[#ce2638]"
                />

                <span className="truncate">
                  {type.label}
                </span>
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