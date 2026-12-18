'use client';
import { useEffect, useRef, useState } from 'react';
import { Radio as RadioIcon, SkipForward, Play, X } from 'lucide-react';

const ISO = {
  india: 'IN', us: 'US', uk: 'GB', australia: 'AU', canada: 'CA', germany: 'DE', ireland: 'IE', japan: 'JP',
  france: 'FR', netherlands: 'NL', belgium: 'BE', newzealand: 'NZ', austria: 'AT', switzerland: 'CH',
  italy: 'IT', spain: 'ES', sweden: 'SE', norway: 'NO', denmark: 'DK', finland: 'FI'
};
// Radio Browser is a free, community-run directory with several servers
const SERVERS = ['de1', 'de2', 'at1', 'fi1', 'nl1'];

async function getStations(iso) {
  const query = `countrycode=${iso}&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=60`;
  for (const server of SERVERS) {
    try {
      const res = await fetch(`https://${server}.api.radio-browser.info/json/stations/search?${query}`);
      if (!res.ok) continue;
      const list = (await res.json()).filter(s => s.url_resolved?.startsWith('https') && !s.hls);
      return list.sort(() => Math.random() - 0.5);
    } catch {
      // try the next server
    }
  }
  return [];
}

export default function Radio({ request, onClose }) {
  const audio = useRef(null);
  const [stations, setStations] = useState({ id: null, list: [] });
  const [index, setIndex] = useState(0);
  const [state, setState] = useState('loading');   // loading, playing, blocked

  // A new click on a pin loads a fresh, shuffled list
  useEffect(() => {
    let cancelled = false;
    getStations(ISO[request.code]).then(list => {
      if (cancelled) return;
      setIndex(0);
      setStations({ id: request.id, list });
    });
    return () => { cancelled = true; };
  }, [request]);

  const ready = stations.id === request.id;
  const station = ready ? stations.list[index] : undefined;

  useEffect(() => {
    if (!station) return;
    const player = new Audio(station.url_resolved);
    audio.current = player;
    let cancelled = false;
    const skip = () => !cancelled && setIndex(i => i + 1);      // broken station: try another
    player.onerror = skip;
    player.onplaying = () => !cancelled && setState('playing');
    setState('loading');
    player.play().catch(err => !cancelled && err.name === 'NotAllowedError' && setState('blocked'));
    const timeout = setTimeout(() => player.readyState < 3 && skip(), 10000);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      player.onerror = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
    };
  }, [station]);

  const text = !ready ? 'Finding a station…'
    : !station ? 'No playable station found.'
    : state === 'loading' ? `Tuning in to ${station.name}…`
    : station.name;

  return (
    <div className="radio">
      <RadioIcon size={16} />
      <span><b>{request.name}</b>: {text}</span>
      {state === 'blocked' && station && (
        <button type="button" aria-label="Play" onClick={() => audio.current?.play()}><Play size={14} /></button>
      )}
      <button type="button" aria-label="Next station" onClick={() => setIndex(i => i + 1)}><SkipForward size={14} /></button>
      <button type="button" aria-label="Stop radio" onClick={onClose}><X size={14} /></button>
    </div>
  );
}