import { useEffect, useState } from "react";

export interface SpotifyEpisode {
  description: string;
  duration_ms: number;
  external_urls: { spotify: string };
  html_description: string;
  id: string;
  images: { url: string }[];
  name: string;
  release_date: string;
  uri: string;
}

interface EpisodeListProps {
  selectEpisode: (episode: SpotifyEpisode) => void;
};

function formatDuration(durationMs: number) {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds].map((value) => value.toString().padStart(2, "0")).join(":");
}

export function EpisodeList({ selectEpisode }: EpisodeListProps) {
  const [episodes, setEpisodes] = useState<SpotifyEpisode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/episodes")
      .then((r) => r.json())
      .then((data) => {
        setEpisodes(data.items ?? []);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading episodes...</p>;

  return (
    <div className='episode-list'>
      {episodes.map((episode) => (
        <article className='episode-tile' key={episode.id} onClick={() => selectEpisode(episode)}>
          <div className='episode-tile__body'>
            <div className='episode-tile__header'>
              <div>
                <p className='episode-label'>Episode:</p>
                <h3>{episode.name}</h3>
              </div>
              <div className='episode-stats'>
                <span>{episode.release_date}</span>
                <span>{formatDuration(episode.duration_ms)}</span>
              </div>
            </div>

            <p className='episode-summary'>{episode.description}</p>

            <div className='tag-row'>
              <span className='tag'>Audio Only</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
