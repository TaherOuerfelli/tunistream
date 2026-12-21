import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useUserData } from '../context/UserDataContext';
import type { SeasonData } from '../types/media';

const SEARCH_API_KEY:string = import.meta.env.VITE_TMDB_API_KEY;

interface InfoProps {
    name: string;
    season_number: number;
    id: string;
}

interface ShowProps {
    seasonsList: InfoProps[];
    ShowID: string;
    ShowIMDBID: string;
    ShowName:string;
    ShowReleaseDate:string;
}

const ShowSeasons: React.FC<ShowProps> = ({ seasonsList, ShowID , ShowIMDBID , ShowName , ShowReleaseDate }) => {
    const [selectedSeason, setSelectedSeason] = useState<number>(1);
    const [seasonEpisodes, setSeasonEpisodes] = useState<Record<string, any>>({});
    const { mediaData: watchData } = useUserData();
    const navigate = useNavigate();
    const seriesSeasons = Array.isArray(watchData[`s${ShowID}`])
        ? (watchData[`s${ShowID}`] as SeasonData[])
        : undefined;
    const getEpisodeProgress = (seasonNum: number, episodeNum: number): number | undefined => {
        const seasonList = seriesSeasons?.[seasonNum];
        if (!Array.isArray(seasonList)) return undefined;
        return seasonList[episodeNum]?.progress;
    };

    useEffect(() => {
        const fetchSeasonEpisodes = async () => {
            if (ShowID && selectedSeason !== null) {
                const response = await fetch(`https://api.themoviedb.org/3/tv/${ShowID}/season/${selectedSeason}?api_key=${SEARCH_API_KEY}`);
                const data = await response.json();
                setSeasonEpisodes(prevState => ({
                    ...prevState,
                    [selectedSeason]: data.episodes
                }));
                console.log(seasonEpisodes);
            }
        };

        fetchSeasonEpisodes();
    }, [selectedSeason, ShowID]);

      useEffect(() => {
        let maxSeasonIndex = -1;
        let maxEpisodeIndex = -1;
        
        Object.keys(watchData).forEach(mediaID => {
          if (ShowID && mediaID.slice(1) === ShowID.toString()) { // remove the "s"
            const seasonData = watchData[mediaID] as SeasonData[] | null;
            if (Array.isArray(seasonData)) {
              seasonData.forEach((season, seasonIndex) => {
                if (Array.isArray(season)) {
                  season.forEach((episode, episodeIndex) => {
                    if (episode && episode.time !== undefined) {
                      if (seasonIndex > maxSeasonIndex || (seasonIndex === maxSeasonIndex && episodeIndex > maxEpisodeIndex)) {
                        maxSeasonIndex = seasonIndex;
                        maxEpisodeIndex = episodeIndex;
                        
                      }
                    }
                  });
                }
              });
            }
          }
        });
        if (maxSeasonIndex !== -1 && maxEpisodeIndex !== -1) {
            setSelectedSeason(maxSeasonIndex);
        }
      }, [watchData,ShowID]);

    const handleSeasonClick = (seasonNumber: number) => {
        seasonNumber !== selectedSeason && setSelectedSeason(seasonNumber);
    };
    if(!seasonsList) return <p>Series details are unavailable.</p>
    return (
        <>
            <ul className="menu menu-horizontal flex-wrap gap-1 p-1.5 bg-base-200/80 rounded-lg text-sm sm:text-base font-medium w-full">
                {seasonsList.map(season => (
                    <li key={season.season_number} onClick={() => handleSeasonClick(season.season_number)}>
                        <a className={season.season_number === selectedSeason ? "bg-base-content text-base-100 hover:bg-base-content/90 hover:text-base-100 font-semibold" : "text-base-content/75 hover:text-base-content"}>{season.name}</a>
                    </li>
                ))}
            </ul>

            {seasonsList.map(season => (
                selectedSeason === season.season_number && (
                    <div key={season.season_number} className="overflow-x-auto w-full mt-3 rounded-lg border border-base-content/10 bg-base-100/30">
                        <table className="table w-full">
                            <thead>
                                <tr className="border-b border-base-content/10 text-xs uppercase tracking-wider text-base-content/60">
                                    <th className="w-12 sm:w-16 text-center">#</th>
                                    <th>Episode</th>
                                    <th className="w-20 sm:w-24 text-right">Duration</th>
                                    <th className="w-20 text-center">Progress</th>
                                </tr>
                            </thead>
                            <tbody>
                                
                                {seasonEpisodes[season.season_number] && seasonEpisodes[season.season_number].map((episode: any) => {
                                    const epProgress = getEpisodeProgress(season.season_number, episode.episode_number);
                                    const isUnaired = episode.air_date && new Date(episode.air_date) > new Date();
                                    return (
                                    <tr key={episode.id} className={`border-b border-base-content/5 last:border-b-0 ${epProgress !== undefined ? 'bg-base-200/40' : ''} hover:bg-base-100/60 transition-colors ${isUnaired ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`} onClick={() => !isUnaired && navigate(`/Watch/Series/${ShowID}/Season/${season.season_number}/Episode/${episode.episode_number}?name=${ShowName}&year=${ShowReleaseDate}&epID=${episode.id}&ssID=${season.id}&i=${ShowIMDBID}`)}>
                                        <td className="text-center align-middle">
                                            <span className="badge badge-neutral badge-sm sm:badge-md font-medium tabular-nums">{episode.episode_number}</span>
                                        </td>
                                        <td className="text-sm sm:text-base font-medium text-base-content align-middle min-w-[160px]">
                                            {episode.name}
                                            {isUnaired ? <span className='badge badge-ghost badge-sm ml-2 text-xs whitespace-nowrap'>Not aired yet</span> : null}
                                        </td>
                                        <td className='text-xs sm:text-sm text-base-content/70 text-right align-middle whitespace-nowrap tabular-nums'>
                                            {episode.runtime ? `${episode.runtime} min` : '—'}
                                        </td>
                                        <td className="text-center align-middle">
                                            <div className={`radial-progress text-[10px] font-medium tabular-nums ${epProgress && epProgress > 0 ? 'text-primary' : 'text-base-content/35'}`} style={{ "--value": epProgress !== undefined ? `${epProgress}` : '0', "--size": "2.4rem", "--thickness": "3.5px" } as any} role="progressbar">
                                                <span className="text-base-content/80">{epProgress !== undefined ? `${epProgress}%` : '0%'}</span>
                                            </div>
                                        </td>
                                    </tr>
                                    );
                                })}

                                    {seasonEpisodes[season.season_number] && seasonEpisodes[season.season_number].length === 0 ? (
                                        <tr>
                                            <td colSpan={4}>
                                                <div className='flex flex-row items-center gap-3 bg-base-200/60 rounded-lg p-4 text-sm sm:text-base text-base-content/80'>
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 text-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                                                    <p>Episodes are currently not available for this season.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : !seasonEpisodes[season.season_number] && (
                                        <tr>
                                            <td colSpan={4} className="text-sm sm:text-base text-base-content/70 py-6 text-center">
                                                Loading <span className="loading loading-dots loading-sm ml-1 align-middle"></span>
                                            </td>
                                        </tr>
                                    )}

                            </tbody>
                        </table>
                    </div>
                )
            ))}
        </>
    );
};

export default ShowSeasons;
