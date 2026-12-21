import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import Results from "./Results";
import MediaCard from "../components/MediaCard";
import { SectionIcon } from "../components/MediaSection";
import { useAuth } from "../context/AuthContext";
import { useUserData } from "../context/UserDataContext";
import {
  fetchTmdbSectionPage,
  HOME_SECTIONS,
  type TmdbMediaItem,
} from "../lib/tmdb";

const SEARCH_API_KEY: string = import.meta.env.VITE_TMDB_API_KEY;

interface SearchResult {
  id: number;
  type: string;
  title: string;
  releaseYear: string;
  posterUrl: string;
}

interface RawSearchResult {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
}

export default function SectionPage() {
  const { sectionId } = useParams<{ sectionId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("Search") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const { user, signOut } = useAuth();
  const { theme } = useUserData();
  const isSharpTheme = theme === "black" || theme === "cyberpunk";

  const [isFocused, setIsFocused] = useState(false);
  const [isSticky, setSticky] = useState(false);
  const stickyElementRef = useRef<HTMLDivElement>(null);

  const section = HOME_SECTIONS.find(
    (entry) => entry.id.toLowerCase() === (sectionId ?? "").toLowerCase()
  );

  const [items, setItems] = useState<TmdbMediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [sectionId]);

  useEffect(() => {
    if (!section) {
      setItems([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadInitial = async () => {
      try {
        setIsLoading(true);
        setHasError(false);
        const result = await fetchTmdbSectionPage(section, 1);
        if (!cancelled) {
          setItems(result.items);
          setPage(result.page);
          setTotalPages(result.totalPages);
        }
      } catch (error) {
        console.error(`Error fetching section "${section.title}":`, error);
        if (!cancelled) {
          setHasError(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [section]);

  const handleLoadMore = async () => {
    if (!section || isLoadingMore || page >= totalPages) return;

    const nextPage = page + 1;
    try {
      setIsLoadingMore(true);
      const result = await fetchTmdbSectionPage(section, nextPage);
      setItems((prev) => {
        const seen = new Set(prev.map((item) => `${item.type}-${item.id}`));
        const uniqueNext = result.items.filter(
          (item) => !seen.has(`${item.type}-${item.id}`)
        );
        return [...prev, ...uniqueNext];
      });
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.error(`Error loading page ${nextPage} for "${section.title}":`, error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (searchQuery) {
      setSearchParams({ Search: searchQuery });
    } else {
      setSearchParams({});
    }

    let cancelled = false;

    const fetchSearchResults = async () => {
      if (searchQuery.trim() === "") {
        setSearchResults([]);
        setSearching(false);
        return;
      }

      try {
        setSearching(true);
        const response = await fetch(
          `https://api.themoviedb.org/3/search/multi?api_key=${SEARCH_API_KEY}&include_adult=false&query=${encodeURIComponent(
            searchQuery
          )}`
        );
        const data = (await response.json()) as { results?: RawSearchResult[] };
        const rawResults = Array.isArray(data.results) ? data.results : [];

        const results: SearchResult[] = rawResults
          .filter(
            (result) =>
              (result.media_type === "movie" || result.media_type === "tv") &&
              Boolean(result.poster_path)
          )
          .map((result) => ({
            id: result.id,
            type: result.media_type as string,
            title: result.title || result.name || "Untitled",
            releaseYear: result.release_date
              ? result.release_date.substring(0, 4)
              : result.first_air_date?.substring(0, 4) || "",
            posterUrl: `https://image.tmdb.org/t/p/w600_and_h900_bestv2${result.poster_path}`,
          }));

        if (!cancelled) {
          setSearchResults(results);
        }
      } catch (error) {
        console.error("Error fetching search results:", error);
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void fetchSearchResults();
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, setSearchParams]);

  useEffect(() => {
    const handleScroll = () => {
      const stickyElement = stickyElementRef.current;
      if (!stickyElement) return;

      const rect = stickyElement.getBoundingClientRect();
      const threshold = window.innerWidth <= 640 ? 100 : 5;
      setSticky(rect.top <= threshold);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="drawer">
      <input id="my-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content min-h-screen flex flex-col">
        <Header isSticky={isSticky} />

        <div
          ref={stickyElementRef}
          className="pointer-events-none flex justify-center items-center sticky top-[63px] sm:top-1 left-1/4 my-10 z-40 h-14 w-[99vw]"
        >
          <div
            className={`h-fit w-full transition-all duration-400 ${
              isSticky ? "mx-[12%] sm:mx-[28%]" : "mx-[10%] sm:mx-[27%]"
            } mt-2`}
          >
            <label
              className={`input input-bordered pointer-events-auto z-40 flex items-center w-full gap-2 my-1 shadow-lg shadow-black/20 transition-all duration-400 ${
                isFocused || !isSticky ? "h-14 bg-base-300" : "h-10 bg-base-200"
              } ${
                theme === "light" || theme === "cyberpunk"
                  ? "border-1 border-black bg-gray-800"
                  : "border-1 border-gray"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 16 16"
                fill="currentColor"
                className={`${
                  isFocused || !isSticky ? "h-[18px] w-[18px]" : "h-4 w-4"
                } opacity-70`}
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M9.965 11.026a5 5 0 1 1 1.06-1.06l2.755 2.754a.75.75 0 1 1-1.06 1.06l-2.755-2.754ZM10.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="text"
                spellCheck="false"
                value={searchQuery}
                className="grow"
                placeholder="Search"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  window.scrollTo({ top: 0, behavior: "auto" });
                }}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col w-full justify-center items-center flex-1">
          {searchQuery ? (
            <Results results={searchResults} ISsearching={searching} />
          ) : !section ? (
            <div className="flex flex-col items-center gap-4 my-20 px-4 text-center">
              <h1 className="text-2xl font-bold">Section not found</h1>
              <Link to="/Home" className="btn btn-primary btn-sm">
                Back to Home
              </Link>
            </div>
          ) : (
            <section className="flex flex-wrap justify-start gap-4 w-[calc(100%-1rem)] max-w-[23rem] sm:max-w-screen-lg mx-2 h-fit mt-4">
              <div className="flex w-full h-fit justify-between items-center">
                <div className="flex flex-row w-fit mt-3 gap-2 items-center">
                  <SectionIcon name={section.icon} />
                  <h1 className="text-xl font-bold">{section.title}</h1>
                </div>
                <Link to="/Home" className="btn btn-ghost btn-sm mt-3 gap-1">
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
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                  Home
                </Link>
              </div>
              <div className="divider w-full h-0 m-0"></div>

              {isLoading ? (
                Array.from({ length: 12 }).map((_, index) => (
                  <div
                    key={index}
                    className={`card max-w-[10rem] sm:max-w-[15rem] w-56 h-fit bg-base-100/50 shadow-xl ${
                      isSharpTheme ? "rounded-none" : "rounded-md"
                    }`}
                  >
                    <div className="card-body p-0 mb-4">
                      <div
                        className={`skeleton w-full aspect-[2/3] ${
                          isSharpTheme
                            ? "rounded-none"
                            : "rounded-t-md rounded-b-none"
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
              ) : hasError ? (
                <div className="w-full text-center py-12 text-base-content/70">
                  Failed to load {section.title.toLowerCase()}. Please try again later.
                </div>
              ) : (
                <>
                  {items.map((item) => (
                    <MediaCard key={`${item.type}-${item.id}`} item={item} />
                  ))}
                  {page < totalPages && (
                    <div className="w-full flex justify-center mt-8">
                      <button
                        type="button"
                        className="btn btn-outline btn-wide"
                        onClick={() => void handleLoadMore()}
                        disabled={isLoadingMore}
                      >
                        {isLoadingMore ? (
                          <>
                            <span className="loading loading-spinner loading-sm" />
                            Loading...
                          </>
                        ) : (
                          "Load more"
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>

        <div className="h-20"></div>
        <Footer />
      </div>

      <div className="drawer-side absolute z-50">
        <label
          htmlFor="my-drawer"
          aria-label="close sidebar"
          className="drawer-overlay"
        ></label>
        <ul className="menu p-4 w-[15rem] min-h-full bg-base-200 text-base-content">
          <li>
            <div className="divider"></div>
          </li>
          {user ? (
            <>
              <li className="menu-title truncate">{user.email}</li>
              <li>
                <Link to={"/profile"} className="text-xl font-bold">
                  Profile
                </Link>
              </li>
              <li>
                <Link to={"/Settings"} className="text-xl font-bold">
                  Settings
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="text-xl font-bold text-red-500/85"
                >
                  Log out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to={"/login"} className="text-xl font-bold">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to={"/signup"} className="text-xl font-bold">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to={"/Settings"} className="text-xl font-bold">
                  Settings
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
}
