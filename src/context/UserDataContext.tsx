import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import type { MediaData, MovieData, SeasonData, WatchProgressUpdate } from '../types/media';
import {
  deleteWatchProgressCloud,
  fetchUserData,
  migrateLocalDataToCloud,
  readLocalBookmarks,
  readLocalMediaData,
  readLocalTheme,
  removeBookmarkCloud,
  upsertBookmark,
  upsertTheme,
  upsertWatchProgress,
} from '../lib/userDataService';

const PROGRESS_SYNC_INTERVAL_MS = 15_000;

interface UserDataContextValue {
  theme: string;
  bookmarks: string[];
  mediaData: MediaData;
  syncing: boolean;
  setTheme: (nextTheme: string) => void;
  toggleBookmark: (mediaKey: string) => void;
  removeBookmark: (mediaKey: string) => void;
  saveProgress: (payload: WatchProgressUpdate, immediate?: boolean) => void;
  flushProgress: () => void;
  removeProgress: (mediaKey: string) => void;
}

const UserDataContext = createContext<UserDataContextValue | undefined>(undefined);

function applyThemeToDocument(theme: string) {
  document.documentElement.setAttribute('data-theme', theme || 'dark');
}

function applyProgressToMediaData(prev: MediaData, payload: WatchProgressUpdate): MediaData {
  const timeSeconds = Math.max(0, Math.floor(payload.timeSeconds));
  const progressPct = Math.min(100, Math.max(0, Math.floor(payload.progressPct)));

  if (payload.mediaType === 'movie') {
    const rest: MediaData = { ...prev };
    delete rest[payload.mediaKey];
    const movieEntry: MovieData = { time: timeSeconds, progress: progressPct };
    return { [payload.mediaKey]: movieEntry, ...rest };
  }

  const existingSeasons = Array.isArray(prev[payload.mediaKey])
    ? (prev[payload.mediaKey] as SeasonData[]).map((season) => (Array.isArray(season) ? [...season] : []))
    : [];

  if (!Array.isArray(existingSeasons[payload.seasonIndex])) {
    existingSeasons[payload.seasonIndex] = [];
  }
  existingSeasons[payload.seasonIndex][payload.episodeIndex] = {
    time: timeSeconds,
    progress: progressPct,
  };

  const rest: MediaData = { ...prev };
  delete rest[payload.mediaKey];
  return { [payload.mediaKey]: existingSeasons, ...rest };
}

export const UserDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [theme, setThemeState] = useState<string>(() => readLocalTheme());
  const [bookmarks, setBookmarks] = useState<string[]>(() => readLocalBookmarks());
  const [mediaData, setMediaData] = useState<MediaData>(() => readLocalMediaData());
  const [syncing, setSyncing] = useState<boolean>(false);

  const migratedUserIdRef = useRef<string | null>(null);
  const previousUserIdRef = useRef<string | null>(null);
  const pendingProgressRef = useRef<WatchProgressUpdate | null>(null);
  const lastSyncTimestampRef = useRef<number>(0);

  // Keep DOM attribute and localStorage in sync with theme
  useEffect(() => {
    applyThemeToDocument(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Persist bookmarks locally for instant startup and offline/guest use
  useEffect(() => {
    localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Persist mediaData locally for instant startup and offline/guest use
  useEffect(() => {
    localStorage.setItem('mediaData', JSON.stringify(mediaData));
  }, [mediaData]);

  // Sync with Supabase on login and reset local cache on sign-out
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id ?? null;
    const prevUserId = previousUserIdRef.current;
    previousUserIdRef.current = currentUserId;

    // User just signed out — clear user-specific cached data
    if (prevUserId && !currentUserId) {
      migratedUserIdRef.current = null;
      pendingProgressRef.current = null;
      setBookmarks([]);
      setMediaData({});
      return;
    }

    if (!currentUserId) return;

    let cancelled = false;
    const loadAndMigrate = async () => {
      setSyncing(true);
      try {
        if (migratedUserIdRef.current !== currentUserId) {
          await migrateLocalDataToCloud(currentUserId);
          migratedUserIdRef.current = currentUserId;
        }
        const cloud = await fetchUserData(currentUserId);
        if (!cancelled && cloud) {
          setThemeState(cloud.theme);
          setBookmarks(cloud.bookmarks);
          setMediaData(cloud.mediaData);
        }
      } catch (error) {
        console.error('Error syncing user data:', error);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    loadAndMigrate();

    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  const flushProgress = useCallback(() => {
    const pending = pendingProgressRef.current;
    if (!pending || !user?.id) return;
    pendingProgressRef.current = null;
    lastSyncTimestampRef.current = Date.now();
    void upsertWatchProgress(user.id, pending);
  }, [user?.id]);

  // Flush any pending watch progress when hiding tab or closing window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushProgress();
      }
    };
    const handleBeforeUnload = () => {
      flushProgress();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [flushProgress]);

  const setTheme = useCallback(
    (nextTheme: string) => {
      setThemeState(nextTheme);
      applyThemeToDocument(nextTheme);
      localStorage.setItem('theme', nextTheme);
      if (user?.id) {
        void upsertTheme(user.id, nextTheme);
      }
    },
    [user?.id]
  );

  const toggleBookmark = useCallback(
    (mediaKey: string) => {
      setBookmarks((prev) => {
        const exists = prev.includes(mediaKey);
        const next = exists ? prev.filter((item) => item !== mediaKey) : [mediaKey, ...prev];
        if (user?.id) {
          if (exists) {
            void removeBookmarkCloud(user.id, mediaKey);
          } else {
            void upsertBookmark(user.id, mediaKey);
          }
        }
        return next;
      });
    },
    [user?.id]
  );

  const removeBookmark = useCallback(
    (mediaKey: string) => {
      setBookmarks((prev) => prev.filter((item) => item !== mediaKey));
      if (user?.id) {
        void removeBookmarkCloud(user.id, mediaKey);
      }
    },
    [user?.id]
  );

  const saveProgress = useCallback(
    (payload: WatchProgressUpdate, immediate = false) => {
      setMediaData((prev) => applyProgressToMediaData(prev, payload));

      if (!user?.id) return;

      pendingProgressRef.current = payload;
      const now = Date.now();
      if (immediate || now - lastSyncTimestampRef.current >= PROGRESS_SYNC_INTERVAL_MS) {
        pendingProgressRef.current = null;
        lastSyncTimestampRef.current = now;
        void upsertWatchProgress(user.id, payload);
      }
    },
    [user?.id]
  );

  const removeProgress = useCallback(
    (mediaKey: string) => {
      setMediaData((prev) => {
        const next = { ...prev };
        delete next[mediaKey];
        return next;
      });
      if (pendingProgressRef.current?.mediaKey === mediaKey) {
        pendingProgressRef.current = null;
      }
      if (user?.id) {
        void deleteWatchProgressCloud(user.id, mediaKey);
      }
    },
    [user?.id]
  );

  return (
    <UserDataContext.Provider
      value={{
        theme,
        bookmarks,
        mediaData,
        syncing,
        setTheme,
        toggleBookmark,
        removeBookmark,
        saveProgress,
        flushProgress,
        removeProgress,
      }}
    >
      {children}
    </UserDataContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useUserData(): UserDataContextValue {
  const ctx = useContext(UserDataContext);
  if (!ctx) {
    throw new Error('useUserData must be used within a UserDataProvider');
  }
  return ctx;
}
