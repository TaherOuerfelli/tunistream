import { useState } from "react";
import CardBookmark from "./CardBookmark";
import { useUserData } from "../context/UserDataContext";
import type { MovieData, SeasonData } from "../types/media";

export default function Bookmarks() {
  const [IsEditing, setIsEditing] = useState<boolean>(false);
  const { bookmarks, mediaData } = useUserData();

  const handleEdit = () => {
    setIsEditing(!IsEditing);
  };

  const handleReset = () => {
    // State updates automatically via UserDataContext
  };

  return (
    <>
      {bookmarks.length > 0 && (
        <div className="flex flex-wrap justify-start gap-4 max-w-[23rem] sm:max-w-screen-lg mx-2 h-fit mt-10">
          <div className="flex flex-start w-[90vw] h-fit justify-between">
            <div className="flex flex-row w-fit mt-3 gap-2 ">
              <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentcolor" strokeWidth="2.5" strokeLinecap="butt" strokeLinejoin="bevel">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
              <h1 className="text-xl font-bold">BOOKMARKS</h1>
            </div>
            <div className="h-5">
              <button className="btn btn-circle btn-ghost rounded-full m-0 p-0 hover:scale-125" onClick={handleEdit}>
                <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24" fill={IsEditing ? "currentcolor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="16 3 21 8 8 21 3 21 3 16 16 3"></polygon>
                </svg>
              </button>
            </div>
          </div>
          <div className="divider w-full h-0 m-0"></div>

          {bookmarks.map((bookmark) => {
            let season = "1";
            let episode = "1";
            let progress: number | null = null;

            if (bookmark.startsWith("s")) {
              const seriesBookmarks = mediaData[bookmark] as SeasonData[] | undefined;
              if (seriesBookmarks && Array.isArray(seriesBookmarks)) {
                seriesBookmarks.forEach((seasonData, seasonIndex) => {
                  if (Array.isArray(seasonData)) {
                    seasonData.forEach((episodeData, episodeIndex) => {
                      if (episodeData && episodeData.time !== undefined) {
                        season = String(seasonIndex);
                        episode = String(episodeIndex);
                        progress = episodeData.progress;
                      }
                    });
                  }
                });
              }
            } else {
              progress = mediaData[bookmark] ? (mediaData[bookmark] as MovieData).progress : null;
            }
            return (
              <CardBookmark
                key={bookmark}
                mediaId={bookmark}
                session={season}
                episode={episode}
                progress={progress}
                isEditing={IsEditing}
                callBackFn={handleReset}
                deleteType="B"
              />
            );
          })}
        </div>
      )}
    </>
  );
}
