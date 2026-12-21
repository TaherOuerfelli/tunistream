import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUserData } from "../context/UserDataContext";
import type { TmdbMediaItem } from "../lib/tmdb";

interface MediaCardProps {
  item: TmdbMediaItem;
}

export default function MediaCard({ item }: MediaCardProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isHovered, setHovered] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const navigate = useNavigate();
  const { theme } = useUserData();

  const isSharpTheme = theme === "black" || theme === "cyberpunk";
  const cardType = item.type === "movie" ? "Movie" : "Series";

  useEffect(() => {
    setHasError(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  }, [item.posterUrl]);

  const handleClick = () => {
    navigate(`/${item.type === "movie" ? "Movie" : "Series"}/${item.id}`);
  };

  return (
    <div
      className={`card z-10 ${
        isSharpTheme ? "rounded-none" : "rounded-md"
      } p-0 btn max-w-[10rem] sm:max-w-[15rem] h-fit bg-base-100/50 shadow-xl ${
        theme === "light" || theme === "cyberpunk"
          ? "hover:border-1 border-black"
          : theme === "black"
          ? "hover:border-1 border-gray-300/50"
          : "hover:border-1 border-gray-600/50"
      } transition-all duration-150 w-56`}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="card-body relative mb-4 p-0 w-full">
        <div
          className={`relative w-full aspect-[2/3] overflow-hidden ${
            isSharpTheme ? "rounded-none" : "rounded-t-md"
          }`}
        >
          {item.rating !== null && (
            <span
              className={`transition-all duration-300 ${
                isHovered ? "text-white scale-110" : "text-gray-300"
              } text-xs bg-base-300/90 ${
                isSharpTheme ? "rounded-none" : "rounded-md"
              } font-medium tracking-wider w-fit px-2 py-0.5 absolute right-[7%] top-[5%] z-10 flex items-center gap-1`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="text-warning"
                aria-hidden="true"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              {item.rating.toFixed(1)}
            </span>
          )}
          {isLoading && (
            <div
              className={`skeleton absolute inset-0 w-full h-full ${
                isSharpTheme ? "rounded-none" : "rounded-t-md rounded-b-none"
              }`}
            />
          )}
          {hasError ? (
            <div className="absolute inset-0 flex items-center justify-center bg-base-200 p-3 text-center text-xs text-base-content/60">
              {item.title}
            </div>
          ) : (
            <img
              ref={imgRef}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                isLoading ? "opacity-0" : "opacity-100"
              } ${isSharpTheme ? "rounded-none" : "rounded-t-md"}`}
              src={item.posterUrl}
              alt={`${item.title} Poster`}
              loading="lazy"
              decoding="async"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
            />
          )}
        </div>
        <h2
          title={item.title}
          className="card-title text-[1.05rem] sm:text-xl justify-center sm:justify-start mx-[7%] line-clamp-1 text-left w-[86%]"
        >
          {item.title}
        </h2>
        <div className="card-actions justify-center sm:justify-start mx-[7%] mt-2">
          {item.releaseYear && (
            <span className="badge text-xs sm:text-[0.875rem] p-2 mr-2 sm:mr-0">
              {item.releaseYear}
            </span>
          )}
          <div className="badge text-xs sm:text-[0.875rem] badge-outline p-2">
            {cardType}
          </div>
        </div>
      </div>
    </div>
  );
}
