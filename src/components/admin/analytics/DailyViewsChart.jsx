import { useId, useMemo, useState } from "react";

import { BarChart3 } from 'lucide-react';
import { formatDate, formatNumber } from "./analyticsHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function DailyViewsChart({ data, loading = false }) {
  const gradientId = useId().replace(/:/g, "");
  const [hoverIndex, setHoverIndex] = useState(null);

  const chart = useMemo(() => {
    const rows = Array.isArray(data) ? data : [];

    if (!rows.length) return null;

    const width = 840;
    const height = 270;
    const left = 55;
    const right = 20;
    const top = 18;
    const bottom = 48;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const values = rows.map((row) => Number(row.views || 0));
    const maxValue = Math.max(1, ...values);
    const scaleMax = maxValue === 1 ? 1 : Math.ceil(maxValue * 1.12);

    const points = rows.map((row, index) => {
      const x =
        rows.length === 1
          ? left + plotWidth / 2
          : left + (index / (rows.length - 1)) * plotWidth;

      const y = top + (1 - Number(row.views || 0) / scaleMax) * plotHeight;

      return {
        x,
        y,
        views: Number(row.views || 0),
        uniqueVisitors: Number(row.unique_visitors || 0),
        date: row.date,
      };
    });

    const linePath = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");

    const areaPath = `${linePath} L ${points[points.length - 1].x} ${
      top + plotHeight
    } L ${points[0].x} ${top + plotHeight} Z`;

    const tickCount = 4;

    const ticks = Array.from({ length: tickCount + 1 }, (_, index) => {
      const value = Math.round((scaleMax / tickCount) * (tickCount - index));
      const y = top + (index / tickCount) * plotHeight;

      return { value, y };
    });

    const labelIndexes = Array.from(
      new Set([
        0,
        Math.round((rows.length - 1) / 4),
        Math.round((rows.length - 1) / 2),
        Math.round(((rows.length - 1) * 3) / 4),
        rows.length - 1,
      ])
    );

    const labels = labelIndexes.map((index) => ({
      x: points[index].x,
      text: formatDate(rows[index].date, { year: false }),
    }));

    return {
      width,
      height,
      left,
      top,
      plotWidth,
      plotHeight,
      points,
      linePath,
      areaPath,
      ticks,
      labels,
    };
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-4 p-1" aria-busy="true">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="h-12 animate-pulse rounded-2xl bg-[#f1f2f5]"
          />
        ))}
      </div>
    );
  }

  if (!chart) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <BarChart3 size={24} />
        </div>

        <h3
          className={`${headingFont} text-[26px] font-bold leading-none text-[#16181d]`}
        >
          No daily view data
        </h3>

        <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-[#7d8491]">
          There are no recorded article views for this date range.
        </p>
      </div>
    );
  }

  const handlePointerMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();

    if (!rect.width) return;

    const x = ((event.clientX - rect.left) / rect.width) * chart.width;

    let nearest = 0;
    let best = Infinity;

    chart.points.forEach((point, index) => {
      const distance = Math.abs(point.x - x);

      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });

    setHoverIndex(nearest);
  };

  const hovered = hoverIndex !== null ? chart.points[hoverIndex] : null;
  const showDots = chart.points.length <= 20;

  const tooltipLeft = hovered
    ? Math.min(Math.max((hovered.x / chart.width) * 100, 12), 88)
    : 0;

  return (
    <div className="relative">
      <div className="mb-2 flex items-center gap-2 pl-1 text-[12.5px] font-semibold text-[#626a76]">
        <i className="h-2 w-2 rounded-full bg-[#ce2638]" />
        Article views
      </div>

      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label="Daily article views line chart"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIndex(null)}
        className="block h-auto w-full touch-pan-y overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ce2638" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ce2638" stopOpacity="0.005" />
          </linearGradient>
        </defs>

        {chart.ticks.map((tick, index) => (
          <g key={`tick-${index}`}>
            <line
              x1={chart.left}
              y1={tick.y}
              x2={chart.left + chart.plotWidth}
              y2={tick.y}
              stroke="#eceef1"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            <text
              x={chart.left - 12}
              y={tick.y + 4}
              textAnchor="end"
              fill="#959ba5"
              fontSize="11"
            >
              {formatNumber(tick.value)}
            </text>
          </g>
        ))}

        <path d={chart.areaPath} fill={`url(#${gradientId})`} />

        <path
          d={chart.linePath}
          fill="none"
          stroke="#ce2638"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {showDots &&
          chart.points.map((point, index) => (
            <circle
              key={`point-${index}`}
              cx={point.x}
              cy={point.y}
              r="4"
              fill="#fff"
              stroke="#ce2638"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ))}

        {hovered && (
          <g pointerEvents="none">
            <line
              x1={hovered.x}
              y1={chart.top}
              x2={hovered.x}
              y2={chart.top + chart.plotHeight}
              stroke="#ce2638"
              strokeOpacity="0.3"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            <circle
              cx={hovered.x}
              cy={hovered.y}
              r="6"
              fill="#ce2638"
              stroke="#fff"
              strokeWidth="2.5"
            />
          </g>
        )}

        {chart.labels.map((label, index) => (
          <text
            key={`label-${index}`}
            x={label.x}
            y={chart.top + chart.plotHeight + 29}
            textAnchor="middle"
            fill="#959ba5"
            fontSize="11"
          >
            {label.text}
          </text>
        ))}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute z-10 min-w-[150px] -translate-x-1/2 -translate-y-full rounded-2xl bg-[#16181d] px-4 py-3 text-white shadow-[0_14px_36px_rgba(18,22,31,0.3)]"
          style={{
            left: `${tooltipLeft}%`,
            top: `${(hovered.y / chart.height) * 100}%`,
            marginTop: -14,
          }}
        >
          <span className="block text-[12px] font-semibold text-white/60">
            {formatDate(hovered.date)}
          </span>

          <strong className="mt-1 block text-[15px] font-extrabold tabular-nums">
            {formatNumber(hovered.views)} views
          </strong>

          <span className="mt-0.5 block text-[12px] text-white/60">
            {formatNumber(hovered.uniqueVisitors)} unique visitors
          </span>
        </div>
      )}
    </div>
  );
}