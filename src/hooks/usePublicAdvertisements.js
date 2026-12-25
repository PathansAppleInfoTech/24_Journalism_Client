import { useEffect, useState } from 'react';

import {
  getPublicAdvertisements,
} from '../services/user/publicContentService';

export default function usePublicAdvertisements(placements = []) {
  const placementKey = JSON.stringify(
    [...new Set(placements.filter(Boolean))]
  );

  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const requestedPlacements = JSON.parse(placementKey);

    const fetchAds = async () => {
      if (!requestedPlacements.length) {
        setAdvertisements([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const responses = await Promise.all(
          requestedPlacements.map(async (placement) => {
            try {
              const response = await getPublicAdvertisements(
                placement,
                { signal: controller.signal }
              );

              return response?.data?.advertisements || [];
            } catch (err) {
              if (
                controller.signal.aborted ||
                err?.code === 'ERR_CANCELED'
              ) {
                throw err;
              }

              console.error(
                `Failed to fetch advertisement placement "${placement}":`,
                err
              );

              return [];
            }
          })
        );

        if (controller.signal.aborted) return;

        const rows = responses.flat();

        setAdvertisements(
          rows.filter(
            (ad) => ad.is_active && ad.image_url
          )
        );
      } catch (err) {
        if (
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }

        setAdvertisements([]);
        setError('Unable to load advertisements.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAds();

    return () => controller.abort();
  }, [placementKey]);

  const getAd = (placement) =>
    advertisements.find((ad) => ad.placement === placement) || null;

  return {
    advertisements,
    loading,
    error,
    getAd,
  };
}