import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MediaCard from "./MediaCard";
import { useUserData } from "../context/UserDataContext";
import {
  fetchTmdbSection,
  type HomeSectionConfig,
  type SectionIconName,
  type TmdbMediaItem,
} from "../lib/tmdb";

interface MediaSectionProps {
  config: HomeSectionConfig;
  initialCount?: number;
}

export function SectionIcon({ name }: { name: SectionIconName }) {
  const commonProps = {
    xmlns: "http://www.w3.org/2000/svg",
    width: 28,
    height: 28,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "trending":
      return (
        <svg {...commonProps}>
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      );
    case "tv":
      return (
        <svg {...commonProps}>
          <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
          <polyline points="17 2 12 7 7 2" />
        </svg>
      );
    case "action":
      return (
        <svg {...commonProps}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case "comedy":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      );
    case "animation":
      return (
        <svg {...commonProps}>
          <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" />
        </svg>
      );
    case "anime":
      return (
        <svg {...commonProps}>
          {/* Luffy's iconic straw hat with its red ribbon band */}
          <path
            d="M6.65 12.1c1.6.6 3.4.9 5.35.9s3.75-.3 5.35-.9L17.5 14c-1.6.6-3.45.9-5.5.9s-3.9-.3-5.5-.9l.15-1.9Z"
            fill="#ef4444"
            stroke="none"
          />
          <path d="M6.5 14c0-4.1 2.45-6.5 5.5-6.5s5.5 2.4 5.5 6.5" />
          <path d="M6.65 12.1c1.6.6 3.4.9 5.35.9s3.75-.3 5.35-.9" strokeWidth={1.6} />
          <path d="M6.5 14c1.6.6 3.45.9 5.5.9s3.9-.3 5.5-.9" strokeWidth={1.6} />
          <path d="M6.5 13C3.8 13.4 2 14.3 2 15.2c0 1.8 4.48 3.1 10 3.1s10-1.3 10-3.1c0-.9-1.8-1.8-4.5-2.2" />
        </svg>
      );
    case "scifi":
      return (
        <svg {...commonProps}>
          <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
          <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
          <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
          <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
        </svg>
      );
    case "horror":
      return (
        <svg {...commonProps}>
          <path d="M9 10h.01" />
          <path d="M15 10h.01" />
          <path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
        </svg>
      );
    case "thriller":
      return (
        <svg {...commonProps}>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "drama":
      return (
        <svg {...commonProps}>
          <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
          <line x1="7" y1="2" x2="7" y2="22" />
          <line x1="17" y1="2" x2="17" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
        </svg>
      );
  }
}

export default function MediaSection({
  config,
  initialCount = 8,
}: MediaSectionProps) {
  const { theme } = useUserData();
  const isSharpTheme = theme === "black" || theme === "cyberpunk";
  const containerRef = useRef<HTMLDivElement>(null);

  const [shouldFetch, setShouldFetch] = useState(Boolean(config.eager));
  const [items, setItems] = useState<TmdbMediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (shouldFetch) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShouldFetch(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldFetch(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldFetch]);

  useEffect(() => {
    if (!shouldFetch) return;
    let cancelled = false;

    const load = async () => {
      try {
        setIsLoading(true);
        setHasError(false);
        const results = await fetchTmdbSection(config);
        if (!cancelled) {
          setItems(results);
        }
      } catch (error) {
        console.error(`Error fetching section "${config.title}":`, error);
        if (!cancelled) {
          setHasError(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [shouldFetch, config]);

  if (!isLoading && (hasError || items.length === 0)) {
    return null;
  }

  const visibleItems = items.slice(0, initialCount);

  return (
    <section
      id={`section-${config.id}`}
      ref={containerRef}
      className="flex flex-wrap justify-start gap-4 w-[calc(100%-1rem)] max-w-[23rem] sm:max-w-screen-lg mx-2 h-fit mt-10"
    >
      <div className="flex w-full h-fit justify-between items-center">
        <div className="flex flex-row w-fit mt-3 gap-2 items-center">
          <SectionIcon name={config.icon} />
          <h2 className="text-xl font-bold">{config.title}</h2>
        </div>
        {!isLoading && items.length > 0 && (
          <Link
            to={`/home/${config.id}`}
            className="btn btn-ghost btn-sm mt-3 gap-1"
          >
            Show more
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        )}
      </div>
      <div className="divider w-full h-0 m-0"></div>

      {isLoading
        ? Array.from({ length: initialCount }).map((_, index) => (
            <div
              key={index}
              className={`card max-w-[10rem] sm:max-w-[15rem] w-56 h-fit bg-base-100/50 shadow-xl ${
                isSharpTheme ? "rounded-none" : "rounded-md"
              }`}
            >
              <div className="card-body p-0 mb-4">
                <div
                  className={`skeleton w-full aspect-[2/3] ${
                    isSharpTheme ? "rounded-none" : "rounded-t-md rounded-b-none"
                  }`}
                />
                <div className="skeleton h-5 w-3/4 mx-[7%] mt-2" />
                <div className="flex gap-2 mx-[7%] mt-2">
                  <div className="skeleton h-4 w-12" />
                  <div className="skeleton h-4 w-14" />
                </div>
              </div>
            </div>
          ))
        : visibleItems.map((item) => (
            <MediaCard key={`${item.type}-${item.id}`} item={item} />
          ))}
    </section>
  );
}
