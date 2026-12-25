import { useEffect, useState } from 'react';
import { getPublicStories } from '../services/user/publicContentService';

function normalizeStory(story) {
    const slides = Array.isArray(story.slides)
        ? story.slides
        : [];

    return {
        ...story,

        id: story.id,
        title: story.title,

        cover:
            story.cover_image_url ||
            story.cover_image_thumb ||
            '',

        slides: slides.map((slide) => ({
            ...slide,

            image:
                slide.media_url ||
                slide.media_thumb_url ||
                '',

            caption:
                slide.headline ||
                slide.description ||
                '',

            duration_sec: Number(slide.duration_sec || 6),
        })),
    };
}

export default function usePublicStories() {
    const [stories, setStories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        const fetchStories = async () => {
            setLoading(true);
            setError('');

            try {
                const response = await getPublicStories({
                    signal: controller.signal,
                });


                if (controller.signal.aborted) return;


                const rows =
                    response?.data?.stories ||
                    response?.data?.data?.stories ||
                    [];

                setStories(
                    rows
                        .map(normalizeStory)
                        .filter(
                            (story) =>
                                story.cover &&
                                story.slides.length > 0 &&
                                story.slides.every((slide) => slide.image)
                        )
                );
            } catch (err) {
                if (
                    controller.signal.aborted ||
                    err?.code === 'ERR_CANCELED'
                ) {
                    return;
                }

                console.error('Failed to fetch stories:', err);

                setStories([]);
                setError(
                    err?.response?.data?.message ||
                    'Unable to load newsroom updates.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchStories();

        return () => controller.abort();
    }, []);

    return {
        stories,
        loading,
        error,
    };
}