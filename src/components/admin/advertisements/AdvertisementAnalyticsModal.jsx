import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { X, Monitor, Smartphone, Tablet } from "lucide-react";

import { headingFont } from "../articles/articleEditorStyles";

import { getSingleAdvertisementAnalytics } from "../../../services/admin/advertisementService";

const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.response?.data?.error ||
  error?.message || "Unable to load advertisement analytics.";

const formatNumber = (value) => new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const formatDateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  }).format(date);
};

const buildDailyRows = (impressions = [], clicks = []) => {
  const rows = new Map();

  impressions.forEach((item) => {
    if (!item.date) return;
    rows.set(item.date, {
      date: item.date,
      impressions: Number(item.count ?? item.impressions ?? 0),
      clicks: 0,
    });
  });

  clicks.forEach((item) => {
    if (!item.date) return;
    const current = rows.get(item.date) || {
      date: item.date, impressions: 0, clicks: 0,
    };
    current.clicks = Number(item.count ?? item.clicks ?? 0);
    rows.set(item.date, current);
  });

  return Array.from(rows.values()).sort((a, b) => a.date.localeCompare(b.date));
};

const DEVICES = [
  { key: "mobile", label: "Mobile", icon: Smartphone },
  { key: "desktop", label: "Desktop", icon: Monitor },
  { key: "tablet", label: "Tablet", icon: Tablet },
];

export default function AdvertisementAnalyticsModal({ advertisement, from, to, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadAnalytics = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getSingleAdvertisementAnalytics(
          advertisement.id,
          { from, to },
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) setData(response);
      } catch (requestError) {
        if (requestError?.code !== "ERR_CANCELED" && requestError?.name !== "CanceledError") {
          setError(getErrorMessage(requestError));
          toast.error(getErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadAnalytics();

    return () => controller.abort();
  }, [advertisement.id, from, to]);

  // Esc closes the modal
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const summary = data?.summary || {};

  const dailyRows = useMemo(
    () => buildDailyRows(data?.impressionTrend || [], data?.clickTrend || []),
    [data]
  );

  const summaryCards = [
    { label: "Impressions", value: formatNumber(summary.impressions) },
    { label: "Clicks", value: formatNumber(summary.clicks) },
    { label: "Click-through rate", value: `${Number(summary.ctr || 0).toFixed(2)}%` },
  ];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ads-analytics-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div className="min-w-0">
            <h2
              id="ads-analytics-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Advertisement analytics
            </h2>

            <p className="mt-2 truncate text-[13px] text-[#7d8491]">
              {advertisement.title}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2 sm:px-7">
          {loading ? (
            <div className="space-y-4 py-2" aria-busy="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-16 animate-pulse rounded-2xl bg-[#f1f2f5]" />
              ))}
            </div>
          ) : error ? (
            <div role="alert" className="rounded-2xl bg-[#fff4f5] px-5 py-6 text-center text-[13.5px] font-semibold text-[#b42332] ring-1 ring-[#f6d3d8]">
              {error}
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              <p className="text-[13px] text-[#7d8491]">
                Reporting period:{" "}
                <strong className="font-bold text-[#343943]">
                  {formatDateLabel(from)} to {formatDateLabel(to)}
                </strong>
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                {summaryCards.map((card) => (
                  <div key={card.label} className="rounded-2xl bg-[#f7f8fa] p-5">
                    <span className="block text-[12.5px] font-semibold text-[#7d8491]">
                      {card.label}
                    </span>

                    <strong className={`${headingFont} mt-2 block text-[36px] font-bold leading-none text-[#16181d]`}>
                      {card.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div>
                <h3 className={`${headingFont} text-[22px] font-bold leading-none text-[#16181d]`}>
                  Device performance
                </h3>

                <p className="mt-2 text-[13px] text-[#7d8491]">Impressions and clicks across devices.</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {DEVICES.map(({ key, label, icon: Icon }) => (
                    <div key={key} className="rounded-2xl bg-white p-4 ring-1 ring-[#e6e8ec]">
                      <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#7d8491]">
                        <Icon size={15} className="text-[#a3a9b4]" />
                        {label}
                      </span>

                      <strong className="mt-2 block text-[20px] font-extrabold tabular-nums text-[#16181d]">
                        {formatNumber(summary.impressionsByDevice?.[key])}
                      </strong>

                      <small className="mt-0.5 block text-[12px] text-[#8a909b]">
                        {formatNumber(summary.clicksByDevice?.[key])} clicks
                      </small>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className={`${headingFont} text-[22px] font-bold leading-none text-[#16181d]`}>
                  Daily performance
                </h3>

                <p className="mt-2 text-[13px] text-[#7d8491]">Daily recorded impressions and clicks.</p>

                {dailyRows.length ? (
                  <div className="-mx-2 mt-3 overflow-x-auto px-2">
                    <table className="w-full min-w-[460px] border-separate border-spacing-0 text-left">
                      <thead>
                        <tr>
                          {["Date", "Impressions", "Clicks", "CTR"].map((heading) => (
                            <th key={heading} className="whitespace-nowrap border-b border-[#eceef1] px-3 py-3 text-[12px] font-bold text-[#8a909b] first:pl-0">
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {dailyRows.map((row) => (
                          <tr key={row.date} className="group">
                            <td className="whitespace-nowrap border-b border-[#f0f1f3] py-3.5 pl-0 pr-3 text-[13px] font-bold text-[#252a32] group-last:border-b-0">
                              {formatDateLabel(row.date)}
                            </td>

                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 text-[13px] font-semibold tabular-nums text-[#343943] group-last:border-b-0">
                              {formatNumber(row.impressions)}
                            </td>

                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 text-[13px] font-semibold tabular-nums text-[#343943] group-last:border-b-0">
                              {formatNumber(row.clicks)}
                            </td>

                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 group-last:border-b-0">
                              <span className="rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-extrabold tabular-nums text-[#343943]">
                                {row.impressions ? ((row.clicks / row.impressions) * 100).toFixed(2) : "0.00"}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#d9dce2] px-4 py-8 text-center text-[13px] text-[#8a909b]">
                    No impression or click activity was recorded during this period.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <footer className="flex justify-end border-t border-[#eceef1] px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}