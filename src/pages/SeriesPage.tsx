import CastMember from "../components/Cast";
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useState,useEffect } from 'react';
import Header from "./Header";
import Footer from "./Footer";
import ShowSeasons from "../components/ShowSeasons";
import { ItemScroll } from "../components/ItemScroll";
import { useUserData } from "../context/UserDataContext";
import type { SeasonData } from "../types/media";


const SEARCH_API_KEY:string = import.meta.env.VITE_TMDB_API_KEY;


const formatTime = (time: number): string => {
  const hours = Math.floor(time / 3600);
  const minutes = Math.floor((time % 3600) / 60);
  const seconds = Math.floor(time % 60);

  const formattedHours = String(hours).padStart(2, '0');
  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(seconds).padStart(2, '0');
  if(isNaN(time)) {return "00:00:00"}
  return `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
  
};

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};


export default function SeriesPage(){
    const { seriesID } = useParams();
    const navigate = useNavigate();
    const [seriesIMDB, setSeriesIMDB] = useState<string>('');
    const [seriesData, setMovieData] = useState<any>({});
    const [creditsData, setCreditsData] = useState<any>({});
    const { bookmarks, mediaData, toggleBookmark: toggleUserBookmark } = useUserData();
    const [currentSeason , setCurrentSeason] = useState("1");
    const [currentEpisode , setCurrentEpisode] = useState("1");
    const [currentTime , setCurrentTime] = useState(0);
    const [currentProgress , setCurrentProgress] = useState(0);

    useEffect(() => {
      scrollToTop();
    }, []);

    useEffect(() => {
      let maxSeasonIndex = -1;
      let maxEpisodeIndex = -1;
      const seriesKey = 's' + seriesID;
      const seasonData = mediaData[seriesKey] as SeasonData[] | undefined;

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

      if (maxSeasonIndex !== -1 && maxEpisodeIndex !== -1 && Array.isArray(seasonData)) {
        const latestEpisode = seasonData[maxSeasonIndex]?.[maxEpisodeIndex];
        if (latestEpisode) {
          setCurrentSeason(maxSeasonIndex.toString());
          setCurrentEpisode(maxEpisodeIndex.toString());
          setCurrentTime(latestEpisode.time);
          setCurrentProgress(latestEpisode.progress);
        }
      }
    }, [mediaData, seriesID]);


    useEffect(() => {
      const checkSeriesExistence = async () => {
        try {
          const response = await fetch(
            `https://api.themoviedb.org/3/tv/${seriesID}/external_ids?api_key=${SEARCH_API_KEY}`
          );
          if (response.status === 404) {
            navigate('/not-found');
          } else {
            const data = await response.json();
            setSeriesIMDB(data.imdb_id);
          }
        } catch (error) {
          console.error('Error checking series existence:', error);
        }
      };

      checkSeriesExistence();
    }, [seriesID]);

    useEffect(() => {
      const fetchMovieDetails = async () => {
        try {
          const response = await fetch(
            `https://api.themoviedb.org/3/tv/${seriesID}?api_key=${SEARCH_API_KEY}`
          );
          const data = await response.json();
          setMovieData(data);
          navigate(`/Series/${seriesID}?name=${data.name}`);
          console.log('Movie/Show Details:', data);

            // Fetch movie credits
        const creditsResponse = await fetch(
            `https://api.themoviedb.org/3/tv/${seriesID}/credits?api_key=${SEARCH_API_KEY}`
          );
          const creditData = await creditsResponse.json();
          console.log('Crew Details:', creditData);
          setCreditsData(creditData)


        } catch (error) {
          console.error('Error fetching movie/show details:', error);
        }
      };
  
      fetchMovieDetails();
    }, [seriesID]);


    const toggleBookmark = () => {
      if (seriesID) {
        toggleUserBookmark('s' + seriesID);
      }
    };



    const formatRuntime = (runtime: number | number[] | string): string => {
        const rawValue = Array.isArray(runtime) ? runtime[0] : runtime;
        const minutes = typeof rawValue === 'number' ? rawValue : parseInt(rawValue, 10);
        if (isNaN(minutes) || minutes <= 0) { return "Unavailable"; }
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        
        if (hours === 0) {
          return `${remainingMinutes} min`;
        } else if (remainingMinutes === 0) {
          return `${hours} h`;
        } else {
          return `${hours}h ${remainingMinutes}min`;
        }
      };
    
    let releaseYear = '';
    if (seriesData.first_air_date) {
        releaseYear = seriesData.first_air_date.substring(0, 4);
    }

    const backgroundImage = seriesData.backdrop_path
    ? `https://image.tmdb.org/t/p/original${seriesData.backdrop_path}`
    : '';


    const posterUrl = seriesData.poster_path
    ? `https://image.tmdb.org/t/p/w600_and_h900_bestv2${seriesData.poster_path}`
    : '';


    let directorName = 'Unavailable';
    if (Array.isArray(seriesData.created_by) && seriesData.created_by.length > 0 && seriesData.created_by[0]?.name) {
        directorName = seriesData.created_by[0].name;
    } else if (creditsData.crew) {
        const director = creditsData.crew.find((crewMember: any) => crewMember.job === 'Original Story');
        if (director?.name) { directorName = director.name; }
    }

    let Language = '';
    if (seriesData.original_language) {
        Language = seriesData.original_language.toUpperCase();
    }

    let Country = '';
    if (seriesData.production_countries && seriesData.production_countries.length > 0) {
      Country = seriesData.production_countries[0].name;
    }
    const languageCountry = [Language, Country].filter(Boolean).join(', ') || 'Unavailable';

    let runtime = 'Unavailable';
    if (seriesData.episode_run_time) {
      runtime = formatRuntime(seriesData.episode_run_time);
    }

    let voteAverage = '';
    let voteCount = '';
    if (seriesData.vote_average && seriesData.vote_count) {
      voteAverage = seriesData.vote_average.toFixed(1);
      voteCount = Number(seriesData.vote_count).toLocaleString();
    }
    let seriesName = 'Unavailable';
    if (seriesData.name) {
        seriesName = seriesData.name;
    }

    if (!seriesData || !creditsData) {
        return null; // Render nothing if data is not available yet
    }
    return(
        <>
        <div className="drawer">
        <input id="my-drawer" type="checkbox" className="drawer-toggle" />
        <div className="drawer-content overflow-x-hidden min-h-screen flex flex-col">
        <Header surface="base" />
        <main className="relative flex-1 bg-base-100">
        {backgroundImage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] sm:h-[560px] bg-cover bg-top bg-no-repeat"
            style={{ backgroundImage: `url(${backgroundImage})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-base-100/25 via-base-100/65 to-base-100" />
          </div>
        )}
        <div role="Container" className="relative z-10 flex flex-col w-full justify-center items-center pb-12">
        <div className="w-[calc(100%-1rem)] max-w-[23rem] sm:max-w-screen-lg mx-2">
            <div className="flex flex-col bg-base-300/80 backdrop-blur-md border border-base-content/10 rounded-lg shadow-xl my-6 sm:my-10 overflow-hidden">
            <div className='flex flex-col sm:flex-row w-full'>
            {posterUrl ? <img className="w-full max-w-[240px] sm:max-w-none sm:w-[240px] md:w-[300px] aspect-[2/3] shrink-0 object-cover mx-auto sm:mx-0 mt-5 sm:mt-0 rounded-lg sm:rounded-none sm:rounded-tl-lg shadow-md" src={posterUrl} alt={seriesData.name ? `${seriesData.name} poster` : 'Series poster'} /> : <div className="skeleton w-full max-w-[240px] sm:max-w-none sm:w-[240px] md:w-[300px] aspect-[2/3] shrink-0 mx-auto sm:mx-0 mt-5 sm:mt-0 rounded-lg sm:rounded-none sm:rounded-tl-lg"></div>}
                <div className="flex flex-col flex-1 min-w-0 p-5 sm:p-7 gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight text-base-content break-words">
                          {seriesData.name ? seriesName : <span className="skeleton inline-block h-8 w-48 align-middle" />}
                          {releaseYear ? <span className="badge badge-neutral text-xs sm:text-sm font-medium px-2.5 py-2.5 ml-2 align-middle">{releaseYear}</span> : null}
                        </h1>
                        <div className="tooltip tooltip-left shrink-0" data-tip={bookmarks.includes('s'+seriesID?.toString()) ? `Remove "${seriesName}" from Bookmarks` : "Bookmark"}>
                        <button aria-label={bookmarks.includes('s'+seriesID?.toString()) ? "Remove bookmark" : "Bookmark"} className="btn btn-square btn-sm sm:btn-md bg-base-100/70 border border-base-content/15 hover:bg-base-100 shadow-sm transition-transform hover:scale-105" onClick={toggleBookmark}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill={bookmarks.includes('s'+seriesID?.toString()) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                        </button>
                        </div>
                    </div>
                    
                    <div className="w-full divide-y divide-base-content/10 border-t border-base-content/10 text-sm sm:text-base mt-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 py-2.5">
                          <span className="text-base-content/65 font-normal">Genre</span>
                          {seriesData.genres && seriesData.genres.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {seriesData.genres.map((genre: { name: string }) => (
                                <span key={genre.name} className="badge badge-outline border-base-content/20 bg-base-100/40 text-base-content text-xs sm:text-sm font-medium px-2.5 py-2.5">{genre.name}</span>
                              ))}
                            </div>
                          ) : (
                            <span className="font-medium text-base-content">Unavailable</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
                          <span className="text-base-content/65 font-normal">Creator</span>
                          <span className="font-medium text-base-content">{directorName}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
                          <span className="text-base-content/65 font-normal">Language</span>
                          <span className="font-medium text-base-content">{languageCountry}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
                          <span className="text-base-content/65 font-normal">Episode Duration</span>
                          <span className="font-medium text-base-content">{runtime}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
                          <span className="text-base-content/65 font-normal">Rating</span>
                          {voteAverage ? (
                            <div className="tooltip flex items-center gap-1.5" data-tip="TMDB Rating">
                              <span className="font-semibold text-base-content tabular-nums">{voteAverage}</span>
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" viewBox="0 0 24 24" fill="#facc15" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                              <span className="text-xs sm:text-sm text-base-content/60 font-normal">({voteCount} votes)</span>
                            </div>
                          ) : (
                            <span className="font-medium text-base-content">Unavailable</span>
                          )}
                        </div>
                    </div>

                    <div className="mt-auto pt-3">
                        {seriesData.first_air_date && new Date(seriesData.first_air_date) > new Date() ? (
                          <span className='alert bg-base-100/70 border border-base-content/15 text-sm sm:text-base py-3'>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-info shrink-0 w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            <span>{seriesData.status}</span>
                          </span>
                        ) : (
                          <Link to={`/Watch/Series/${seriesID}/Season/${currentSeason}/Episode/${currentEpisode}?name=${seriesName}&year=${releaseYear}&i=${seriesIMDB}`} className="btn btn-block h-auto min-h-[3rem] py-3 px-4 bg-base-content text-base-100 hover:bg-base-content/85 border-0 text-base sm:text-lg font-semibold gap-2">
                            {currentSeason !== "1" || currentEpisode !== "1" || currentTime !== 0 ? `S${currentSeason}:E${currentEpisode} ${formatTime(currentTime)} (${currentProgress}%)` : `Watch Now S${currentSeason}:E${currentEpisode}`}
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
                          </Link>
                        )}
                    </div>
                </div>
                
            </div>
            {seriesData.overview ?
                <div className="w-full px-5 sm:px-7 py-6 border-t border-base-content/10">
                    <h2 className="font-bold text-xl sm:text-2xl text-base-content mb-3">Overview</h2>
                    <p className="text-sm sm:text-base leading-relaxed font-normal text-base-content/85">{seriesData.overview}</p>
                </div> : null}
                <div className="w-full px-5 sm:px-7 py-6 border-t border-base-content/10">
                  <h2 className="font-bold text-xl sm:text-2xl text-base-content mb-3">Seasons</h2>
                  <ShowSeasons seasonsList={seriesData.seasons} ShowID={seriesData.id} ShowIMDBID={seriesIMDB} ShowName={seriesName} ShowReleaseDate={releaseYear}/>
                </div>
                {Array.isArray(creditsData.cast) && creditsData.cast.length > 0 && (
                <div className="w-full px-5 sm:px-7 py-6 border-t border-base-content/10">
                    <h2 className="text-xl sm:text-2xl font-bold text-base-content mb-3">Cast</h2>
                    <div className="flex flex-col w-full justify-center items-center">
                        <ItemScroll>
                        {creditsData.cast.map((castMember: any) => (
                          <div key={castMember.id} className="w-fit shrink-0">
                              <CastMember caster={castMember}/>
                          </div>
                        ))}
                        </ItemScroll>
                    </div>
                </div>)}
            </div>
        </div>
        </div>
        </main>
        <Footer/>
        </div>

        <div className="drawer-side absolute z-50">
        <label htmlFor="my-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
        <ul className="menu p-4 w-[15rem] min-h-full bg-base-200 text-base-content">
          {/* Sidebar content here */}
          <li><div className="divider"></div></li>
          <li><a className="text-xl font-bold ">Profile</a></li>
          <li><Link to={'/Settings'} className="text-xl font-bold ">Settings</Link></li>
          <li><a className="text-xl font-bold text-red-500/85">Log out</a></li>
          
        </ul>
      </div>
      </div>
        </>
    )
};

