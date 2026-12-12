export default function Ad({ ad, className = '' }) {
  if (!ad || !ad.is_active || !ad.image_url) {
    return null;
  }

  const width = Number(ad.width) || 1200;
  const height = Number(ad.height) || 300;

  const ratio = width / height;
  const isBanner = ratio >= 2;

  // Banners are cropped to a flatter shape: at least 3:1 on mobile, 4:1 from sm up.
  // Change these two numbers to adjust the height.
  const mobileRatio = isBanner ? Math.max(ratio, 3) : ratio;
  const desktopRatio = isBanner ? Math.max(ratio, 4) : ratio;

  const AdContent = (
    <div
      className="group relative aspect-[var(--ad-m)] w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md sm:aspect-[var(--ad-d)]"
      style={{
        '--ad-m': mobileRatio,
        '--ad-d': desktopRatio,
      }}
    >
      <img
        src={ad.image_url}
        alt={ad.alt_text || ad.title || 'Advertisement'}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
      />

      {/* SUBTLE IMAGE OVERLAY */}
      <div className="pointer-events-none absolute inset-0 bg-black/[0.02] transition-colors duration-300 group-hover:bg-transparent" />

      {/* ADVERTISEMENT LABEL */}
      <span className="absolute bottom-2 left-2 z-10 rounded bg-black/55 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm">
        Advertisement
      </span>

      {ad.advertiser && (
        <span className="absolute bottom-2 right-2 z-10 max-w-[45%] truncate rounded bg-black/55 px-2 py-1 text-[9px] font-medium text-white/90 backdrop-blur-sm">
          {ad.advertiser}
        </span>
      )}
    </div>
  );

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full ${className}`}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Sponsored
        </span>

        {ad.title && (
          <span className="max-w-[65%] truncate text-[10px] text-slate-400">
            {ad.title}
          </span>
        )}
      </div>

      {ad.target_url ? (
        <a
          href={ad.target_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          aria-label={`Advertisement: ${ad.title || ad.advertiser || 'Sponsored content'}`}
          className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2"
        >
          {AdContent}
        </a>
      ) : (
        AdContent
      )}
    </aside>
  );
}