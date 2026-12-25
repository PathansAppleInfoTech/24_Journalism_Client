
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  const location = useLocation();

  // Automatically scroll to top when navigating
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  }, [location.pathname, location.search]);

  // Show button after scrolling
  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 400);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`group fixed bottom-6 right-5 z-40
        flex items-center gap-2
        rounded-full bg-[#08142a] px-4 py-3
        !text-white shadow-[0_8px_25px_-8px_rgba(8,20,42,0.45)]
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:bg-signal hover:shadow-lg
        focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-signal focus-visible:ring-offset-2
        sm:bottom-8 sm:right-8
        ${
          visible
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-5 scale-90 opacity-0'
        }`}
    >
      <ArrowUp
        size={17}
        strokeWidth={2.5}
        className="transition-transform duration-300 group-hover:-translate-y-1"
      />

      <span className="text-[11px] font-semibold tracking-wide">
        Back to Top
      </span>
    </button>
  );
}
