import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
    Plus,
    Search,
    X,
    RefreshCw,
    RotateCcw,
    Trash2,
    Layers,
    CalendarClock,
    Timer,
    Image as ImageIcon,
    LoaderCircle,
    Clapperboard,
} from "lucide-react";

import StoryEditorModal from "../../components/admin/stories/StoryEditorModal";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
    getAdminStories,
    getStoryMedia,
    getStoryArticles,
    deleteAdminStory,
} from "../../services/admin/storyService";

const API_BASE_URL = String(
    import.meta.env.VITE_API || import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

const resolveMediaUrl = (value) => {
    if (!value) return "";

    const url = String(value).trim();

    if (/^(https?:)?\/\//i.test(url) || /^(data:|blob:)/i.test(url)) {
        return url;
    }

    const path = url.startsWith("/") ? url : `/${url}`;

    return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
};

const isCanceled = (error) =>
    error?.code === "ERR_CANCELED" ||
    error?.name === "CanceledError" ||
    error?.name === "AbortError";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const extractRows = (response, key) => {
    const candidates = [
        response?.[key],
        response?.data?.[key],
        response?.items,
        response?.data?.items,
        Array.isArray(response?.data) ? response.data : null,
        Array.isArray(response) ? response : null,
    ];

    return candidates.find(Array.isArray) || [];
};

const formatDate = (value) => {
    if (!value) return "Not scheduled";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};

const getStoryStatus = (story) => {
    if (story.status === "draft") {
        return { label: "Draft", className: "draft" };
    }

    if (story.publish_at) {
        const publishDate = new Date(story.publish_at);

        if (
            !Number.isNaN(publishDate.getTime()) &&
            publishDate.getTime() > Date.now()
        ) {
            return { label: "Scheduled", className: "scheduled" };
        }
    }

    if (story.status === "published") {
        if (story.expires_at) {
            const expiryDate = new Date(story.expires_at);

            if (
                !Number.isNaN(expiryDate.getTime()) &&
                expiryDate.getTime() < Date.now()
            ) {
                return { label: "Expired", className: "expired" };
            }
        }

        return { label: "Published", className: "published" };
    }

    return {
        label: story.status || "Unknown",
        className: "draft",
    };
};

const STATUS_STYLES = {
    published: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
    scheduled: { pill: "bg-[#edf3ff] text-[#3562b0]", dot: "bg-[#2f6fe4]" },
    draft: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
    expired: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
};

const FILTERS = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "scheduled", label: "Scheduled" },
    { value: "draft", label: "Draft" },
    { value: "expired", label: "Expired" },
];

const softFocus =
    "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

function StoryCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]"
        >
            <div className="aspect-[4/5] animate-pulse bg-[#f1f2f5]" />

            <div className="space-y-3 p-4">
                <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#f1f2f5]" />
                <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-[#f1f2f5]" />
                <div className="h-10 animate-pulse rounded-full bg-[#f1f2f5]" />
            </div>
        </div>
    );
}

export default function Stories() {
    const [stories, setStories] = useState([]);
    const [media, setMedia] = useState([]);
    const [articles, setArticles] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshKey, setRefreshKey] = useState(0);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingStory, setEditingStory] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [dialog, setDialog] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        const loadData = async () => {
            setLoading(true);

            const [storiesResult, mediaResult, articlesResult] =
                await Promise.allSettled([
                    getAdminStories(
                        { page: 1, limit: 100 },
                        { signal: controller.signal }
                    ),
                    getStoryMedia({ signal: controller.signal }),
                    getStoryArticles({ signal: controller.signal }),
                ]);

            if (controller.signal.aborted) return;

            if (storiesResult.status === "fulfilled") {
                setStories(extractRows(storiesResult.value, "stories"));
            } else if (!isCanceled(storiesResult.reason)) {
                toast.error(getErrorMessage(storiesResult.reason));
                setStories([]);
            }

            if (mediaResult.status === "fulfilled") {
                setMedia(extractRows(mediaResult.value, "media"));
            } else if (!isCanceled(mediaResult.reason)) {
                console.warn("Could not load story media:", mediaResult.reason);
                setMedia([]);
            }

            if (articlesResult.status === "fulfilled") {
                setArticles(extractRows(articlesResult.value, "articles"));
            } else if (!isCanceled(articlesResult.reason)) {
                console.warn("Could not load linked articles:", articlesResult.reason);
                setArticles([]);
            }

            setLoading(false);
        };

        loadData();

        return () => controller.abort();
    }, [refreshKey]);

    const counts = useMemo(() => {
        const result = {
            all: stories.length,
            published: 0,
            scheduled: 0,
            draft: 0,
            expired: 0,
        };

        stories.forEach((story) => {
            const key = getStoryStatus(story).className;

            if (key in result) result[key] += 1;
        });

        return result;
    }, [stories]);

    const filteredStories = useMemo(() => {
        const query = search.trim().toLowerCase();

        return stories.filter((story) => {
            const matchesSearch =
                !query ||
                [story.title, story.publisher_label, String(story.id)]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(query);

            const status = getStoryStatus(story);

            const matchesStatus =
                statusFilter === "all" || status.className === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [stories, search, statusFilter]);

    const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "all";

    const resetFilters = () => {
        setSearch("");
        setStatusFilter("all");
    };

    const refresh = () => {
        setRefreshKey((current) => current + 1);
    };

    const openCreateModal = () => {
        setEditingStory(null);
        setModalOpen(true);
    };

    const openEditModal = (story) => {
        setEditingStory(story);
        setModalOpen(true);
    };

    const runDelete = async (story) => {
        setDialog(null);
        setDeletingId(story.id);

        try {
            await deleteAdminStory(story.id);

            toast.success("Story deleted successfully.");
            refresh();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setDeletingId(null);
        }
    };

    const handleDelete = (story) => {
        setDialog({
            title: `Delete “${story.title}”?`,
            message: "The story and all of its slides will be deleted. This can’t be undone.",
            confirmLabel: "Delete story",
            tone: "brand",
            onConfirm: () => runDelete(story),
        });
    };

    const summary =
        loading && !stories.length
            ? "Loading stories…"
            : `${stories.length} ${stories.length === 1 ? "story" : "stories"}, ${counts.published} published and ${counts.scheduled} scheduled.`;

    return (
        <div className="flex w-full min-w-0 flex-col gap-6">
            <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />

            {/* PAGE HEAD */}

            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1
                        className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                    >
                        Stories
                    </h1>

                    <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
                        {summary} Create short-form stories, manage slides and control
                        their publishing schedule.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={loading}
                        aria-label="Refresh stories"
                        title="Refresh stories"
                        className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                    </button>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
                    >
                        <Plus size={17} strokeWidth={2.4} />
                        Create story
                    </button>
                </div>
            </div>

            {/* LIBRARY */}

            <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
                <div className="flex flex-col gap-5 border-b border-[#eceef1] p-5 sm:p-6">
                    <div
                        role="group"
                        aria-label="Filter by status"
                        className="-mx-1 flex gap-2 overflow-x-auto overflow-y-hidden px-1 pb-1 touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"          >
                        {FILTERS.map((option) => {
                            const active = statusFilter === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setStatusFilter(option.value)}
                                    className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${active
                                            ? "bg-[#16181d] text-white"
                                            : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                                        }`}
                                >
                                    {option.label}

                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${active
                                                ? "bg-white/15 text-white"
                                                : "bg-white text-[#8a909b]"
                                            }`}
                                    >
                                        {counts[option.value]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                        {/* Full-width search field on mobile; shares the row on larger screens. */}
                        <div
                            className={`box-border flex h-12 w-full min-w-0 flex-none items-center gap-2 overflow-hidden rounded-full bg-[#f1f2f5] px-3 text-[#8a909b] ${softFocus} focus-within:text-[#ce2638] sm:flex-1 sm:gap-3 sm:pl-4 sm:pr-2`}
                        >
                            <Search
                                size={18}
                                className="shrink-0 text-[#8a909b]"
                                aria-hidden="true"
                            />

                            <input
                                type="search"
                                placeholder="Search by title, publisher or story number"
                                aria-label="Search stories"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                className="h-full w-full min-w-0 flex-1 appearance-none bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
                            />

                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch("")}
                                    aria-label="Clear search"
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:w-fit"
                            >
                                <RotateCcw size={14} />
                                Clear filters
                            </button>
                        )}
                    </div>
                </div>

                <div className="p-5 sm:p-6">
                    {loading ? (
                        <div
                            className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                            aria-busy="true"
                        >
                            {Array.from({ length: 5 }).map((_, index) => (
                                <StoryCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : filteredStories.length === 0 ? (
                        <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-10 text-center">
                            <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
                                <Clapperboard size={24} />
                            </div>

                            <h3
                                className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
                            >
                                {hasActiveFilters ? "No matching stories" : "No stories yet"}
                            </h3>

                            <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-[#7d8491]">
                                {hasActiveFilters
                                    ? "Try a different search or status, or clear the filters."
                                    : "Create your first story and add slides to it."}
                            </p>

                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                                >
                                    <RotateCcw size={15} />
                                    Clear filters
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={openCreateModal}
                                    className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
                                >
                                    <Plus size={16} strokeWidth={2.4} />
                                    Create story
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                            {filteredStories.map((story) => {
                                const status = getStoryStatus(story);
                                const style = STATUS_STYLES[status.className] || STATUS_STYLES.draft;

                                const slideCount =
                                    story.slides_count ??
                                    story.slide_count ??
                                    story.slides?.length ??
                                    "—";

                                const coverUrl = story.cover_image_url || story.cover_image_thumb;

                                return (
                                    <article
                                        key={story.id}
                                        className="group flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec] transition-shadow hover:shadow-[0_14px_36px_rgba(18,22,31,0.1)]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(story)}
                                            aria-label={`Manage ${story.title}`}
                                            className="relative block aspect-[4/5] w-full overflow-hidden bg-[#14161b] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ce2638]"
                                        >
                                            {coverUrl ? (
                                                <img
                                                    src={resolveMediaUrl(coverUrl)}
                                                    alt=""
                                                    loading="lazy"
                                                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <span className="absolute inset-0 grid place-items-center text-[#4b5260]">
                                                    <ImageIcon size={34} />
                                                </span>
                                            )}

                                            <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#14161b]/90 via-[#14161b]/30 to-transparent" />

                                            <span
                                                className={`absolute left-3 top-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11.5px] font-bold ${style.pill}`}
                                            >
                                                <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                                                {status.label}
                                            </span>

                                            <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#14161b]/70 px-2.5 py-1.5 text-[11.5px] font-bold text-white backdrop-blur">
                                                <Layers size={12} />
                                                {slideCount}
                                            </span>

                                            <span className="absolute inset-x-4 bottom-4">
                                                <strong className="line-clamp-2 text-[16px] font-bold leading-snug text-white">
                                                    {story.title}
                                                </strong>

                                                <span className="mt-1 block truncate text-[12px] font-semibold text-white/70">
                                                    {story.publisher_label || "No publisher label"}
                                                </span>
                                            </span>
                                        </button>

                                        <div className="flex flex-1 flex-col gap-3 p-4">
                                            <div className="space-y-2 text-[12.5px] text-[#626a76]">
                                                <div className="flex items-center gap-2">
                                                    <CalendarClock
                                                        size={14}
                                                        className="shrink-0 text-[#a3a9b4]"
                                                    />
                                                    <span className="truncate">
                                                        {formatDate(story.publish_at)}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <Timer size={14} className="shrink-0 text-[#a3a9b4]" />
                                                    <span>
                                                        {story.expiry_hours
                                                            ? `Expires after ${story.expiry_hours} hours`
                                                            : "No expiry set"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="mt-auto flex items-center gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(story)}
                                                    className="h-10 flex-1 rounded-full bg-[#16181d] text-[13px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2"
                                                >
                                                    Manage
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={deletingId === story.id}
                                                    onClick={() => handleDelete(story)}
                                                    aria-label={`Delete ${story.title}`}
                                                    title="Delete story"
                                                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {deletingId === story.id ? (
                                                        <LoaderCircle size={16} className="animate-spin" />
                                                    ) : (
                                                        <Trash2 size={16} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {modalOpen && (
                <StoryEditorModal
                    story={editingStory}
                    media={media}
                    articles={articles}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingStory(null);
                    }}
                    onSaved={refresh}
                />
            )}
        </div>
    );
}