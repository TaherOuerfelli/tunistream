export type MediaType = "movie" | "tv";

export interface TmdbMediaItem {
  id: number;
  type: MediaType;
  title: string;
  releaseYear: string;
  posterUrl: string;
  rating: number | null;
}

export type SectionIconName =
  | "trending"
  | "tv"
  | "action"
  | "comedy"
  | "animation"
  | "anime"
  | "scifi"
  | "horror"
  | "thriller"
  | "drama";

export interface HomeSectionConfig {
  id: string;
  title: string;
  icon: SectionIconName;
  endpoint: string;
  mediaType?: MediaType;
  eager?: boolean;
}

export const HOME_SECTIONS: HomeSectionConfig[] = [
  {
    id: "trending",
    title: "TRENDING",
    icon: "trending",
    endpoint: "/trending/all/week",
    eager: true,
  },
  {
    id: "popular-series",
    title: "POPULAR SERIES",
    icon: "tv",
    endpoint: "/discover/tv?sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "tv",
    eager: true,
  },
  {
    id: "action",
    title: "ACTION",
    icon: "action",
    endpoint: "/discover/movie?with_genres=28&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
    eager: true,
  },
  {
    id: "comedy",
    title: "COMEDY",
    icon: "comedy",
    endpoint: "/discover/movie?with_genres=35&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
  {
    id: "animation",
    title: "ANIMATION",
    icon: "animation",
    endpoint:
      "/discover/movie?with_genres=16&without_keywords=210024&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
  {
    id: "anime",
    title: "ANIME",
    icon: "anime",
    endpoint:
      "/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&vote_count.gte=50",
    mediaType: "tv",
  },
  {
    id: "scifi",
    title: "SCI-FI",
    icon: "scifi",
    endpoint: "/discover/movie?with_genres=878&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
  {
    id: "horror",
    title: "HORROR",
    icon: "horror",
    endpoint: "/discover/movie?with_genres=27&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
  {
    id: "thriller",
    title: "THRILLER",
    icon: "thriller",
    endpoint: "/discover/movie?with_genres=53&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
  {
    id: "drama",
    title: "DRAMA",
    icon: "drama",
    endpoint: "/discover/movie?with_genres=18&sort_by=popularity.desc&vote_count.gte=100",
    mediaType: "movie",
  },
];

interface RawTmdbResult {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  vote_average?: number;
}

interface TmdbSectionPageResult {
  items: TmdbMediaItem[];
  page: number;
  totalPages: number;
}

const sectionCache = new Map<string, TmdbSectionPageResult>();

export async function fetchTmdbSectionPage(
  config: HomeSectionConfig,
  page = 1
): Promise<TmdbSectionPageResult> {
  const cacheKey = `${config.id}:p${page}`;
  const cached = sectionCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const apiKey = import.meta.env.VITE_TMDB_API_KEY as string | undefined;
  if (!apiKey) {
    return { items: [], page, totalPages: 0 };
  }

  const separator = config.endpoint.includes("?") ? "&" : "?";
  const url = `https://api.themoviedb.org/3${config.endpoint}${separator}api_key=${apiKey}&include_adult=false&page=${page}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status}) for ${config.id}`);
  }

  const data = (await response.json()) as {
    results?: RawTmdbResult[];
    page?: number;
    total_pages?: number;
  };
  const rawResults = Array.isArray(data.results) ? data.results : [];

  const items: TmdbMediaItem[] = [];
  for (const result of rawResults) {
    const resolvedType = config.mediaType ?? result.media_type;
    if (resolvedType !== "movie" && resolvedType !== "tv") continue;
    if (!result.poster_path) continue;

    const rawDate =
      resolvedType === "movie" ? result.release_date : result.first_air_date;

    items.push({
      id: result.id,
      type: resolvedType,
      title: result.title || result.name || "Untitled",
      releaseYear: rawDate ? rawDate.substring(0, 4) : "",
      posterUrl: `https://image.tmdb.org/t/p/w500${result.poster_path}`,
      rating:
        typeof result.vote_average === "number" && result.vote_average > 0
          ? Number(result.vote_average.toFixed(1))
          : null,
    });
  }

  const result: TmdbSectionPageResult = {
    items,
    page: data.page ?? page,
    totalPages: Math.min(data.total_pages ?? 1, 500),
  };

  sectionCache.set(cacheKey, result);
  return result;
}

export async function fetchTmdbSection(
  config: HomeSectionConfig
): Promise<TmdbMediaItem[]> {
  const result = await fetchTmdbSectionPage(config, 1);
  return result.items;
}
