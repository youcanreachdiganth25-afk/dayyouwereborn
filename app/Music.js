'use client';
import { useEffect, useState } from 'react';
import { Music2, Play } from 'lucide-react';

// Fetch JSON and forget answers that belong to an older request
function useApi(url) {
  const [result, setResult] = useState({ url: null, data: null });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    fetch(url)
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(data => !cancelled && setResult({ url, data }))
      .catch(() => !cancelled && setResult({ url, data: null }));
    return () => { cancelled = true; };
  }, [url]);
  const done = url !== null && result.url === url;
  return { loading: url !== null && !done, data: done ? result.data : null };
}

// Number one song of every country, ready to be placed on the globe
export function useWorldSongs(date) {
  const { loading, data } = useApi(date ? `/api/music?date=${date}` : null);
  const pins = (data?.countries ?? []).map(c => ({
    ...c,
    kind: 'music',
    lat: c.lat + 1.5,
    text: `${c.name}: ${c.song}${c.artist ? ` by ${c.artist}` : ''}`,
    color: '#4ade80',
    size: 0.8
  }));
  return { loading, failed: !loading && Boolean(date) && !data, pins };
}

export function MusicList({ date, songs, onSelect }) {
  return (
    <>
      <ul>
        {!date && <li>Pick a date first.</li>}
        {songs.loading && <li>Loading songs…</li>}
        {songs.failed && <li>Could not load music.</li>}
        {date && !songs.loading && !songs.failed && songs.pins.length === 0 && <li>No charts found for this date.</li>}
        {songs.pins.map(pin => (
          <li key={pin.code} className="pin" onClick={() => onSelect(pin)}><Music2 size={14} />{pin.text}</li>
        ))}
      </ul>
    </>
  );
}

function listenUrl(s) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.song} ${s.artist}`)}`;
}

// Shown in the popup after clicking a green pin
export function SongDetails({ date, country }) {
  const { loading, data } = useApi(`/api/music?date=${date}&country=${country.code}`);

  return (
    <>
      <h2><Music2 size={16} /> {country.name}</h2>
      <div>{country.song}{country.artist && ` by ${country.artist}`}</div>
      <div>Number one since {country.chartDate}</div>
      <a href={listenUrl(country)} target="_blank" rel="noopener noreferrer"><Play size={14} />Listen on YouTube</a>
      {loading && <div>Loading more songs…</div>}
      {!loading && !data && <div>Could not load more songs.</div>}
      {data?.charts.map(chart => (
        <div key={chart.genre}>
          <h2>{chart.genre}</h2>
          {chart.songs.length === 0 ? 'No chart found.' : (
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {chart.songs.map(s => (
                <li key={`${s.chartDate}${s.song}`}>
                  <a href={listenUrl(s)} target="_blank" rel="noopener noreferrer" className="inline">{s.song}</a>
                  {s.artist && ` by ${s.artist}`} <small>({s.chartDate})</small>
                </li>
              ))}
            </ol>
          )}
        </div>
      ))}
    </>
  );
}