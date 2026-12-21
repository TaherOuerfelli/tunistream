import { makeProviders, makeStandardFetcher, makeSimpleProxyFetcher, targets, FullScraperEvents, ScrapeMedia, StreamFile, Qualities } from '../../providers/lib/index';
import VideoPlayer from '../components/VideoPlayer';
import LoadingSources, { SourceInfoState, SourceStatus } from '../components/LoadingSources';
import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import StreamNotFound from '../components/StreamNotFound';
import PlaceholderVideoPlayer from '../components/PlaceholderVideoPlayer';

const proxyUrl = import.meta.env.VITE_PROXY_URL_LINK;

const providers = makeProviders({
  fetcher: makeStandardFetcher(fetch),
  proxiedFetcher: makeSimpleProxyFetcher(proxyUrl ? proxyUrl : '', fetch),
  target: targets.ANY,
});

interface watchProps {
  MediaType: string;
}

const initialSourceInfo: SourceInfoState = {
  ID: '',
  status: '',
  per: 0,
  discovered: false,
  embedID: '',
  embedSource: '',
  found: false,
};

const Watch: React.FC<watchProps> = ({ MediaType }) => {
  const { mediaID } = useParams();
  const { sessionIndex } = useParams();
  const { epIndex } = useParams();

  const [startPlay, setStartPlay] = useState(false);
  const [DoneFetching, setDoneFetching] = useState(false);
  const [FoundStream, setFoundStream] = useState(false);
  const [provider_id, setProviderId] = useState('');
  const [StreamLink, setStreamLink] = useState('');
  const [StreamType, setStreamType] = useState<"hls" | "file">('file');
  const [StreamQuality, setStreamQuality] = useState<Record<Qualities, StreamFile> | null>(null);
  const [mediaInfo, setMediaInfo] = useState<ScrapeMedia>(
    MediaType === "movie"
      ? {
          type: 'movie',
          title: '',
          releaseYear: 0,
          tmdbId: mediaID || '',
        }
      : {
          type: 'show',
          episode: {
            number: epIndex ? +epIndex : 0,
            tmdbId: '',
          },
          season: {
            number: sessionIndex ? +sessionIndex : 0,
            tmdbId: '',
          },
          title: '',
          releaseYear: 0,
          tmdbId: mediaID || '',
        }
  );

  const [sourceInfo, setSourceInfo] = useState<SourceInfoState>(initialSourceInfo);
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [sourceStatuses, setSourceStatuses] = useState<Record<string, SourceStatus>>({});

  // Extract search parameters using useSearchParams
  const [searchParams] = useSearchParams();
  useEffect(() => {
    const title = searchParams.get('name');
    const releaseYear = searchParams.get('year');
    const episodeID = searchParams.get('epID');
    const sessionID = searchParams.get('ssID');
    const IMDBID = searchParams.get('i');

    if (title && releaseYear) {
      MediaType === "movie"
        ? setMediaInfo({
            type: "movie",
            title: title,
            releaseYear: +releaseYear,
            tmdbId: mediaID || '',
            imdbId: IMDBID || '',
          })
        : setMediaInfo({
            type: "show",
            title: title,
            releaseYear: +releaseYear,
            episode: {
              number: epIndex ? +epIndex : 0,
              tmdbId: episodeID ? episodeID : '',
            },
            season: {
              number: sessionIndex ? +sessionIndex : 0,
              tmdbId: sessionID ? sessionID : '',
            },
            tmdbId: mediaID || '',
            imdbId: IMDBID || '',
          });
    }
  }, [searchParams, MediaType, mediaID, sessionIndex, epIndex]);

  useEffect(() => {
    if (!mediaInfo.title || !mediaInfo.releaseYear) return;

    let cancelled = false;
    let currentSourceId = '';
    let embedIdToScraper: Record<string, string> = {};

    setStartPlay(false);
    setDoneFetching(false);
    setFoundStream(false);
    setProviderId('');
    setStreamLink('');
    setStreamQuality(null);
    setSourceInfo(initialSourceInfo);
    setSourceIds([]);
    setSourceStatuses({});

    const eventListeners: FullScraperEvents = {
      init: (evt) => {
        if (cancelled) return;
        setSourceIds(evt.sourceIds);
        setSourceStatuses({});
      },
      start: (id) => {
        if (cancelled) return;
        if (embedIdToScraper[id]) {
          setSourceInfo(prev => ({
            ...prev,
            ID: currentSourceId,
            status: 'pending',
            per: 0,
            discovered: true,
            embedID: embedIdToScraper[id],
            embedSource: currentSourceId,
          }));
          setSourceStatuses(prev => ({
            ...prev,
            [currentSourceId]: { status: 'pending', per: 0 },
          }));
        } else {
          currentSourceId = id;
          embedIdToScraper = {};
          setSourceInfo({
            ID: id,
            status: 'pending',
            per: 0,
            discovered: false,
            embedID: '',
            embedSource: '',
            found: false,
          });
          setSourceStatuses(prev => ({
            ...prev,
            [id]: { status: 'pending', per: 0 },
          }));
        }
      },
      discoverEmbeds: (evt) => {
        if (cancelled) return;
        currentSourceId = evt.sourceId;
        embedIdToScraper = Object.fromEntries(
          evt.embeds.map(e => [e.id, e.embedScraperId])
        );
        const firstEmbed = evt.embeds[0]?.embedScraperId ?? '';
        setSourceInfo(prev => ({
          ...prev,
          ID: evt.sourceId,
          discovered: evt.embeds.length > 0,
          embedID: firstEmbed,
          embedSource: evt.sourceId,
          per: 0,
        }));
        if (evt.sourceId) {
          setProviderId(evt.sourceId);
        }
      },
      update: (evt) => {
        if (cancelled) return;
        const targetSourceId = embedIdToScraper[evt.id] ? currentSourceId : evt.id;
        setSourceStatuses(prev => ({
          ...prev,
          [targetSourceId]: {
            status: evt.status,
            per: evt.percentage,
          },
        }));
        setSourceInfo(prev => ({
          ...prev,
          ID: targetSourceId,
          status: evt.status,
          per: evt.percentage,
        }));
      },
    };

    const fetchData = async () => {
      const output = await providers.runAll({ media: mediaInfo, events: eventListeners });
      if (cancelled) return;

      if (output) {
        const { stream } = output;
        if (stream.type === 'file') {
          const qualityEntries = Object.keys(stream.qualities);
          const streamQualities: Partial<Record<Qualities, StreamFile>> = stream.qualities;
          const firstQuality = qualityEntries[2] ? qualityEntries[2] : qualityEntries[1] ? qualityEntries[1] : qualityEntries[0];
          const firstStream = streamQualities[firstQuality as Qualities];

          if (firstStream && firstStream.url) {
            setProviderId(output.sourceId);
            setStreamType(stream.type as "hls" | "file");
            setStreamLink(firstStream.url);
            setStreamQuality(streamQualities as Record<Qualities, StreamFile>);
            setSourceStatuses(prev => ({
              ...prev,
              [output.sourceId]: { status: 'success', per: 100 },
            }));
            setSourceInfo(prev => ({
              ...prev,
              ID: output.sourceId,
              status: 'success',
              per: 100,
              found: true,
              ...(output.embedId
                ? { discovered: true, embedID: output.embedId, embedSource: output.sourceId }
                : {}),
            }));
            setFoundStream(true);
          }
        } else {
          setProviderId(output.sourceId);
          setStreamType('hls');
          setStreamLink(stream.playlist);
          setSourceStatuses(prev => ({
            ...prev,
            [output.sourceId]: { status: 'success', per: 100 },
          }));
          setSourceInfo(prev => ({
            ...prev,
            ID: output.sourceId,
            status: 'success',
            per: 100,
            found: true,
            ...(output.embedId
              ? { discovered: true, embedID: output.embedId, embedSource: output.sourceId }
              : {}),
          }));
          setFoundStream(true);
        }
      }
      setDoneFetching(true);
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [mediaInfo]);

  useEffect(() => {
    if (!FoundStream) return;
    const timer = setTimeout(() => setStartPlay(true), 250);
    return () => clearTimeout(timer);
  }, [FoundStream]);

  return (
    <div className="relative bg-black select-none w-full h-screen h-[100dvh] overflow-hidden">
      {startPlay ? (
        <VideoPlayer
          media={mediaInfo}
          videoSrc={StreamLink}
          provider_ID={provider_id}
          providersList={sourceIds}
          Name={mediaInfo.title}
          Stream_Type={StreamType}
          Quality={StreamQuality}
          mediaID={mediaID ?? ''}
          mediaType={MediaType}
          sessionIndex={sessionIndex ?? '1'}
          episodeIndex={epIndex ?? '1'}
        />
      ) : null}
      {!FoundStream && DoneFetching ? (
        <StreamNotFound Name={mediaInfo.title} Season={sessionIndex ?? null} Episode={epIndex ?? null} />
      ) : null}
      {!startPlay && (!DoneFetching || FoundStream) ? (
        <>
          <PlaceholderVideoPlayer
            Name={mediaInfo.title}
            mediaType={MediaType}
            sessionIndex={sessionIndex ?? '1'}
            episodeIndex={epIndex ?? '1'}
          />
          <div className="absolute inset-0 w-full h-full overflow-hidden z-10 pointer-events-none">
            <LoadingSources
              sourceInfo={sourceInfo}
              sourceIds={sourceIds}
              sourceStatuses={sourceStatuses}
              gotLink={FoundStream}
            />
          </div>
        </>
      ) : null}
    </div>
  );
};

export default Watch;