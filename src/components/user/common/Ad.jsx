import { useEffect, useRef } from 'react';

import axiosInstance from '../../../api/axiosInstance';

import {
  recordAdvertisementImpression,
} from '../../../services/user/publicContentService';

import usePublicAdvertisements from '../../../hooks/usePublicAdvertisements';

// API configuration
const API_BASE_URL = String(
  import.meta.env.VITE_API_URL ||
  axiosInstance.defaults.baseURL ||
  '/api'
).replace(/\/+$/, '');

const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');

// Resolve backend image paths
const getImageUrl = (imageUrl) => {
  if (!imageUrl) return '';

  // Preserve external, data and blob URLs
  if (
    /^(https?:)?\/\//i.test(imageUrl) ||
    /^(data:|blob:)/i.test(imageUrl)
  ) {
    return imageUrl;
  }

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

// Fixed ad heights by placement
const AD_HEIGHTS = {
  sidebar_rectangle: 'h-[250px]',
  home_sidebar: 'h-[250px]',
  article_sidebar: 'h-[250px]',

  homepage_banner: 'h-[150px] sm:h-[200px]',
  home_top: 'h-[150px] sm:h-[200px]',
  search_banner: 'h-[150px] sm:h-[200px]',
  analytics_banner: 'h-[150px] sm:h-[200px]',

  article_inline: 'h-[180px] sm:h-[220px]',
  article_content: 'h-[180px] sm:h-[220px]',
  footer: 'h-[150px] sm:h-[200px]',
  mobile: 'h-[180px]',
};

export default function Ad({
  ad: suppliedAd,
  placement,
  placements,
  className = '',
}) {
  const requestedPlacements =
    placements ||
    (placement ? [placement] : []);

  const { advertisements, loading } =
    usePublicAdvertisements(
      suppliedAd ? [] : requestedPlacements
    );

  const ad = suppliedAd || advertisements[0] || null;

  const recordedIds = useRef(new Set());

  useEffect(() => {
    if (!ad?.id) return;

    const id = Number(ad.id);

    if (recordedIds.current.has(id)) return;

    recordedIds.current.add(id);

    recordAdvertisementImpression(id).catch((error) => {
      console.error(
        'Failed to record advertisement impression:',
        error
      );
    });
  }, [ad?.id]);

  if (loading && !ad) return null;

  if (!ad || !ad.is_active || !ad.image_url) {
    return null;
  }

  // Resolve desktop and mobile images
  const desktopImage = getImageUrl(ad.image_url);
  const mobileImage = getImageUrl(ad.mobile_image_url);

  // Use the actual ad placement when available
  const adPlacement =
    ad.placement ||
    placement ||
    requestedPlacements[0] ||
    '';

  // Fixed height for each placement
  const heightClass =
    AD_HEIGHTS[adPlacement] || 'h-[250px]';

  // Tracked advertisement click URL
  const trackedClickUrl = ad.id
    ? `${API_BASE_URL}/advertisements/${ad.id}/click`
    : ad.target_url;

  const AdContent = (
    <div
      className={`group relative w-full ${heightClass} overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md`}
    >
      <picture className="absolute inset-0 block h-full w-full">
        {mobileImage && (
          <source
            media="(max-width: 639px)"
            srcSet={mobileImage}
          />
        )}

        <img
          src={desktopImage}
          alt={
            ad.alt_text ||
            ad.title ||
            'Advertisement'
          }
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.015]"
        />
      </picture>

      {/* Subtle overlay */}
      <div className="pointer-events-none absolute inset-0 bg-black/[0.02] transition-colors duration-300 group-hover:bg-transparent" />

      {/* Advertisement label */}
      <span className="absolute bottom-2 left-2 z-10 rounded bg-black/55 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm">
        Advertisement
      </span>

      {/* Advertiser */}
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
          href={trackedClickUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          aria-label={`Advertisement: ${
            ad.title || ad.advertiser || 'Sponsored content'
          }`}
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