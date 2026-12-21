export interface MovieData {
  time: number;
  progress: number;
}

export interface EpisodeData {
  time: number;
  progress: number;
}

export type SeasonData = (EpisodeData | null | undefined)[];

export type MediaData = {
  [key: string]: MovieData | SeasonData[];
};

export interface WatchProgressUpdate {
  mediaKey: string;
  mediaType: 'movie' | 'series';
  tmdbId: number;
  seasonIndex: number;
  episodeIndex: number;
  timeSeconds: number;
  progressPct: number;
}
