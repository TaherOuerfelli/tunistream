import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import '../styles/videoplayer.css';

interface VideoProps {
  Name: string;
  mediaType: string;
  sessionIndex: string;
  episodeIndex: string;
}

const PlaceholderVideoPlayer: React.FC<VideoProps> = ({ Name, mediaType, sessionIndex, episodeIndex }) => {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  };

  const exitFullscreenIfActive = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div className="absolute top-0 inset-x-0 flex items-center justify-between gap-4 px-4 sm:px-10 pt-5 z-50">
        <h1 className="text-white/80 text-base sm:text-xl truncate min-w-0">
          {Name}{' '}
          {mediaType === "movie" ? null : (
            <span className="text-gray-400 font-thin">S{sessionIndex}:E{episodeIndex}</span>
          )}
        </h1>

        <Link
          to="/Home"
          className="btn btn-ghost btn-sm sm:btn-md shrink-0 text-base sm:text-2xl font-bold bg-gradient-to-r from-blue-600 via-green-500 to-indigo-400 text-transparent bg-clip-text"
          onClick={exitFullscreenIfActive}
        >
          TUNISTREAM.CLUB
        </Link>
      </div>

      <div className="absolute inset-x-0 bottom-0 pb-3 sm:pb-2 px-4 sm:px-6 z-50">
        <div className="flex items-center justify-between w-full">
          <div className="flex flex-row items-center gap-1">
            <button className="btn btn-ghost opacity-70 px-2" aria-label="Loading stream">
              <span className="loading loading-spinner loading-md"></span>
            </button>

            <button className="hidden sm:flex btn btn-ghost px-3 opacity-50" disabled aria-label="Rewind 10 seconds">
              <svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 2v6h6M2.66 15.57a10 10 0 1 0 .57-8.38" />
              </svg>
            </button>
            <button className="hidden sm:flex btn btn-ghost px-3 opacity-50" disabled aria-label="Forward 10 seconds">
              <svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38" />
              </svg>
            </button>
          </div>

          <button className="btn btn-ghost px-3" onClick={toggleFullScreen} aria-label="Toggle fullscreen">
            {isFullscreen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="-mx-[0.1rem]" width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlaceholderVideoPlayer;


