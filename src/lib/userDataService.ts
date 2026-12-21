import { supabase } from './supabase';
import type { MediaData, MovieData, SeasonData, WatchProgressUpdate } from '../types/media';

export interface CloudUserData {
  theme: string;
  bookmarks: string[];
  mediaData: MediaData;
}

interface BookmarkRow {
  media_key: string;
  media_type: 'movie' | 'series';
  tmdb_id: number;
  created_at: string;
}

interface WatchProgressRow {
  media_key: string;
  media_type: 'movie' | 'series';
  tmdb_id: number;
  season_index: number;
  episode_index: number;
  time_seconds: number;
  progress_pct: number;
  updated_at: string;
}

export const parseMediaKey = (
  mediaKey: string
): { mediaType: 'movie' | 'series'; tmdbId: number } | null => {
  if (!mediaKey || mediaKey.length < 2) return null;
  const prefix = mediaKey[0];
  const tmdbId = Number.parseInt(mediaKey.slice(1), 10);
  if (!Number.isFinite(tmdbId)) return null;
  if (prefix === 'm') return { mediaType: 'movie', tmdbId };
  if (prefix === 's') return { mediaType: 'series', tmdbId };
  return null;
};

export const rowsToMediaData = (rows: WatchProgressRow[]): MediaData => {
  // Sort newest first so Object.keys(mediaData) orders recently watched items first
  const sorted = [...rows].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  const mediaData: MediaData = {};
  for (const row of sorted) {
    if (row.media_type === 'movie') {
      if (!mediaData[row.media_key]) {
        mediaData[row.media_key] = {
          time: row.time_seconds,
          progress: row.progress_pct,
        };
      }
    } else {
      const existing = mediaData[row.media_key] as SeasonData[] | undefined;
      const seasons: SeasonData[] = Array.isArray(existing) ? [...existing] : [];
      if (!Array.isArray(seasons[row.season_index])) {
        seasons[row.season_index] = [];
      }
      seasons[row.season_index][row.episode_index] = {
        time: row.time_seconds,
        progress: row.progress_pct,
      };
      mediaData[row.media_key] = seasons;
    }
  }
  return mediaData;
};

export const mediaDataToRows = (
  userId: string,
  mediaData: MediaData
): Omit<WatchProgressRow, 'updated_at'>[] => {
  const rows: Omit<WatchProgressRow, 'updated_at'>[] = [];
  for (const [mediaKey, entry] of Object.entries(mediaData)) {
    const parsed = parseMediaKey(mediaKey);
    if (!parsed) continue;

    if (parsed.mediaType === 'movie' && entry && !Array.isArray(entry)) {
      const movie = entry as MovieData;
      rows.push({
        user_id: userId,
        media_key: mediaKey,
        media_type: 'movie',
        tmdb_id: parsed.tmdbId,
        season_index: 0,
        episode_index: 0,
        time_seconds: Math.max(0, Math.floor(movie.time || 0)),
        progress_pct: Math.min(100, Math.max(0, Math.floor(movie.progress || 0))),
      } as Omit<WatchProgressRow, 'updated_at'> & { user_id: string });
    } else if (parsed.mediaType === 'series' && Array.isArray(entry)) {
      entry.forEach((season, seasonIndex) => {
        if (!Array.isArray(season)) return;
        season.forEach((episode, episodeIndex) => {
          if (!episode || episode.time === undefined) return;
          rows.push({
            user_id: userId,
            media_key: mediaKey,
            media_type: 'series',
            tmdb_id: parsed.tmdbId,
            season_index: seasonIndex,
            episode_index: episodeIndex,
            time_seconds: Math.max(0, Math.floor(episode.time || 0)),
            progress_pct: Math.min(100, Math.max(0, Math.floor(episode.progress || 0))),
          } as Omit<WatchProgressRow, 'updated_at'> & { user_id: string });
        });
      });
    }
  }
  return rows;
};

export async function fetchUserData(userId: string): Promise<CloudUserData | null> {
  if (!supabase) return null;

  const [settingsRes, bookmarksRes, progressRes] = await Promise.all([
    supabase
      .from('user_settings')
      .select('theme')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('bookmarks')
      .select('media_key, media_type, tmdb_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('watch_progress')
      .select('media_key, media_type, tmdb_id, season_index, episode_index, time_seconds, progress_pct, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
  ]);

  if (settingsRes.error) console.error('Error fetching user settings:', settingsRes.error);
  if (bookmarksRes.error) console.error('Error fetching bookmarks:', bookmarksRes.error);
  if (progressRes.error) console.error('Error fetching watch progress:', progressRes.error);

  const bookmarkRows = (bookmarksRes.data ?? []) as BookmarkRow[];
  const progressRows = (progressRes.data ?? []) as WatchProgressRow[];

  return {
    theme: settingsRes.data?.theme || localStorage.getItem('theme') || 'dark',
    bookmarks: bookmarkRows.map((row) => row.media_key),
    mediaData: rowsToMediaData(progressRows),
  };
}

export async function upsertTheme(userId: string, theme: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('user_settings').upsert(
    {
      user_id: userId,
      theme,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) console.error('Error saving theme:', error);
}

export async function upsertBookmark(userId: string, mediaKey: string): Promise<void> {
  if (!supabase) return;
  const parsed = parseMediaKey(mediaKey);
  if (!parsed) return;
  const { error } = await supabase.from('bookmarks').upsert(
    {
      user_id: userId,
      media_key: mediaKey,
      media_type: parsed.mediaType,
      tmdb_id: parsed.tmdbId,
    },
    { onConflict: 'user_id,media_key' }
  );
  if (error) console.error('Error adding bookmark:', error);
}

export async function removeBookmarkCloud(userId: string, mediaKey: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('bookmarks')
    .delete()
    .eq('user_id', userId)
    .eq('media_key', mediaKey);
  if (error) console.error('Error removing bookmark:', error);
}

export async function upsertWatchProgress(
  userId: string,
  payload: WatchProgressUpdate
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('watch_progress').upsert(
    {
      user_id: userId,
      media_key: payload.mediaKey,
      media_type: payload.mediaType,
      tmdb_id: payload.tmdbId,
      season_index: payload.seasonIndex,
      episode_index: payload.episodeIndex,
      time_seconds: Math.max(0, Math.floor(payload.timeSeconds)),
      progress_pct: Math.min(100, Math.max(0, Math.floor(payload.progressPct))),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,media_key,season_index,episode_index' }
  );
  if (error) console.error('Error saving watch progress:', error);
}

export async function deleteWatchProgressCloud(userId: string, mediaKey: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('watch_progress')
    .delete()
    .eq('user_id', userId)
    .eq('media_key', mediaKey);
  if (error) console.error('Error deleting watch progress:', error);
}

export function readLocalBookmarks(): string[] {
  try {
    const raw = localStorage.getItem('bookmarks');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function readLocalMediaData(): MediaData {
  try {
    const raw = localStorage.getItem('mediaData');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as MediaData) : {};
  } catch {
    return {};
  }
}

export function readLocalTheme(): string {
  return localStorage.getItem('theme') || 'dark';
}

export async function migrateLocalDataToCloud(userId: string): Promise<void> {
  if (!supabase) return;

  const localTheme = readLocalTheme();
  const localBookmarks = readLocalBookmarks();
  const localMediaData = readLocalMediaData();

  // Only push settings if user has no cloud settings yet
  const { data: existingSettings } = await supabase
    .from('user_settings')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (!existingSettings) {
    await upsertTheme(userId, localTheme);
  }

  // Merge local bookmarks without deleting cloud bookmarks
  const bookmarkRows = localBookmarks
    .map((mediaKey) => {
      const parsed = parseMediaKey(mediaKey);
      if (!parsed) return null;
      return {
        user_id: userId,
        media_key: mediaKey,
        media_type: parsed.mediaType,
        tmdb_id: parsed.tmdbId,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (bookmarkRows.length > 0) {
    const { error } = await supabase
      .from('bookmarks')
      .upsert(bookmarkRows, { onConflict: 'user_id,media_key', ignoreDuplicates: true });
    if (error) console.error('Error migrating bookmarks:', error);
  }

  // Merge local watch progress, keeping whichever time_seconds is further along
  const localProgressRows = mediaDataToRows(userId, localMediaData) as (Omit<
    WatchProgressRow,
    'updated_at'
  > & { user_id: string })[];

  if (localProgressRows.length > 0) {
    const { data: existingProgress } = await supabase
      .from('watch_progress')
      .select('media_key, season_index, episode_index, time_seconds')
      .eq('user_id', userId);

    const existingMap = new Map<string, number>();
    for (const row of existingProgress ?? []) {
      existingMap.set(
        `${row.media_key}:${row.season_index}:${row.episode_index}`,
        row.time_seconds
      );
    }

    const toUpsert = localProgressRows
      .filter((row) => {
        const key = `${row.media_key}:${row.season_index}:${row.episode_index}`;
        const existingTime = existingMap.get(key);
        return existingTime === undefined || row.time_seconds > existingTime;
      })
      .map((row) => ({ ...row, updated_at: new Date().toISOString() }));

    if (toUpsert.length > 0) {
      const { error } = await supabase
        .from('watch_progress')
        .upsert(toUpsert, { onConflict: 'user_id,media_key,season_index,episode_index' });
      if (error) console.error('Error migrating watch progress:', error);
    }
  }
}
