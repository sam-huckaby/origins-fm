import { useEffect, useRef, useState } from 'react';
import './App.css'
import { EpisodeList, type SpotifyEpisode } from './components/EpisodeList'

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (SpotifyIframeApi: any) => void;
  }
}

function App() {
  const embedRef = useRef<HTMLDivElement | null>(null);
  const spotifyEmbedControllerRef = useRef<any>(null);
  const [iFrameAPI, setIFrameAPI] = useState<any>(undefined);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [episodeLoading, setEpisodeLoading] = useState(true);
  const [uri, setUri] = useState("spotify:episode:1lxYLnKeU62MiZyke9ysPC");
  const [selectedDesc, setSelectedDesc] = useState("");
  const [selectedTitle, setSelectedTitle] = useState("Origins of Origins.fm");

  // Spotify links in descriptions do not open in a new tab or some reason, so this captures the clicks and makes that happen
  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target;

      if (!(target instanceof HTMLAnchorElement)) {
        return;
      }

      target.setAttribute('target', '_blank');
      target.setAttribute('rel', 'noopener noreferrer');
    };

    document.addEventListener('click', handleDocumentClick);

    return () => {
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  useEffect(() => {
    if (iFrameAPI) {
      return;
    }

    window.onSpotifyIframeApiReady = (SpotifyIframeApi: any) => {
      setIFrameAPI(SpotifyIframeApi);
    };
  }, [iFrameAPI]);

  useEffect(() => {
    if (playerLoaded || iFrameAPI === undefined) {
      return;
    }

    const handleReady = () => {
      setPlayerLoaded(true);
      setEpisodeLoading(false);
    };

    iFrameAPI.createController(
      embedRef.current,
      {
        width: "100%",
        height: "160px",
        uri: uri,
      },
      (spotifyEmbedController: any) => {
        spotifyEmbedController.addListener("ready", handleReady);

        spotifyEmbedControllerRef.current = spotifyEmbedController;
      }
    );

    return () => {
      if (spotifyEmbedControllerRef.current) {
        spotifyEmbedControllerRef.current.removeListener("ready", handleReady);
      }
    };
  }, [playerLoaded, iFrameAPI, uri]);

  const selectEpisode = (episode: SpotifyEpisode) => {
    setEpisodeLoading(true);
    setUri(episode.uri);
    setSelectedDesc(episode.html_description);
    setSelectedTitle(episode.name);

    if (spotifyEmbedControllerRef.current) {
      spotifyEmbedControllerRef.current.loadUri(episode.uri);

      setTimeout(() => {
        setEpisodeLoading(false);
      }, 1000);
    }
  };

  return (
    <div className='app-shell'>
      <script src="https://open.spotify.com/embed/iframe-api/v1" async></script>
      <header className='player-panel'>
        <div className='player-copy'>
          <p className='eyebrow'>What's Your Story?</p>
          <h1>Origins.fm</h1>
          <p className='lede'>
            Long-form interviews with developers about the experiments, dead ends,
            mentors, and breakthrough moments that shaped how they build.
          </p>
        </div>

        <div className='player-card'>
          {episodeLoading && (
            <div className='player-card__veil' aria-live='polite' aria-busy='true'>
              <div className='player-card__spinner' aria-hidden='true' />
            </div>
          )}
          <div className='player-card__meta'>
            <span>Now queued</span>
          </div>
          <h2>{selectedTitle}</h2>
          <p className='player-card__description' dangerouslySetInnerHTML={{ __html: selectedDesc }} />
          <div ref={embedRef} />
        </div>
      </header>

      <main className='episode-scroll'>
        <section className='episode-section'>
          <div className='section-heading'>
            <p className='eyebrow'>Episodes</p>
          </div>

          <EpisodeList selectEpisode={selectEpisode} />
        </section>
      </main>
    </div>
  )
}

export default App
