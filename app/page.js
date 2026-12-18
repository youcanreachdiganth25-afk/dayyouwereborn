'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Clapperboard, Download, Globe2, History, MapPin, Music2, Newspaper, Sparkles, Users, X } from 'lucide-react';
import { MusicList, SongDetails, useWorldSongs } from './Music';
import Stars, { STARS } from './Stars';
import Radio from './Radio';
import FilmPanel, { FilmInfo } from './Films';
import News from './News';
import Section from './Section';
import { CATEGORIES } from './categories';

// The globe needs the browser, so it is not rendered on the server
const GlobeView = dynamic(() => import('./GlobeView'), { ssr: false });

function getFacts(date) {
  const t = Date.parse(date);
  const now = new Date();
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - t) / 864e5);
  const weekday = new Date(t).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
  const age = ((((t + 432e5 - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588) + 29.530588) % 29.530588;
  const moons = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  const out = [`It was a ${weekday}.`, `The moon: ${moons[Math.round((age / 29.530588) * 8) % 8]} (approximate).`];
  if (days > 0) out.push(
    `${days.toLocaleString()} days have passed since then.`,
    `Earth has carried you about ${(days * 2.57).toFixed(0)} million km around the Sun.`,
    `Your 10,000th day ${days >= 10000 ? 'was' : 'will be'} ${new Date(t + 1e4 * 864e5).toISOString().slice(0, 10)}.`
  );
  return out;
}

function List({ icon: Icon, title, items, empty, onSelect }) {
  return (
    <Section icon={Icon} title={title}>
      <ul>
        {items.length === 0 && <li>{empty}</li>}
        {items.map((item, i) =>
          item.lat != null ? (
            <li key={i} className="pin" onClick={() => onSelect(item)}><MapPin size={14} />{item.text}</li>
          ) : (
            <li key={i}>{item.text ?? item}</li>
          )
        )}
      </ul>
    </Section>
  );
}

export default function Home() {
  const globeRef = useRef(null);
  const tour = useRef(null);
  const run = useRef(0);
  const [date, setDate] = useState('');
  const [searched, setSearched] = useState('');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('Pick a date and press Travel. Purple = politics, orange = sports, blue = entertainment, pink = songs.');
  const [selected, setSelected] = useState(null);
  const songs = useWorldSongs(searched);
  const [radio, setRadio] = useState(null);

  const select = useCallback(event => {
    const globe = globeRef.current;
    if (globe) {
      globe.controls().autoRotate = false;
      globe.pointOfView({ lat: event.lat, lng: event.lng, altitude: 1.6 }, 1200);
    }
    setSelected(event);
    // A pink (music) pin also tunes the radio to that country
    if (event.kind === 'music') setRadio({ code: event.code, name: event.name, id: Date.now() });
  }, []);

  // Stop the automatic tour as soon as the visitor clicks
  useEffect(() => {
    const stop = () => clearInterval(tour.current);
    window.addEventListener('pointerdown', stop);
    return () => {
      stop();
      window.removeEventListener('pointerdown', stop);
    };
  }, []);

  async function travel(e) {
    e.preventDefault();
    if (!date) return;
    const me = ++run.current;
    clearInterval(tour.current);
    setSearched(date);
    setSelected(null);
    setData(null);
    setStatus('Travelling back…');
    try {
      const res = await fetch(`/api/day?date=${date}`);
      if (!res.ok) throw new Error(res.status);
      const day = await res.json();
      if (me !== run.current) return;
      setData(day);
      const pins = day.events.filter(x => x.lat != null);
      setStatus(
        `${day.events.length} Wikipedia events, ${pins.length} on the globe.` +
        (day.failed.length ? ` Could not load: ${day.failed.join(', ')}.` : '')
      );
      if (pins.length) {
        let i = 0;
        select(pins[0]);
        tour.current = setInterval(() => select(pins[++i % pins.length]), 5000);
      }
    } catch {
      if (me === run.current) setStatus('Something went wrong. Please try again.');
    }
  }

  function savePoster() {
    const globe = globeRef.current;
    if (!globe) return;
    const src = globe.renderer().domElement;
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    const scale = c.width / window.innerWidth;
    for (const s of STARS) {
      g.globalAlpha = s.opacity;
      g.beginPath();
      g.arc((s.x / 100) * c.width, (s.y / 100) * c.height, s.r * scale, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.drawImage(src, 0, 0);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = `bold ${Math.round(c.width / 22)}px system-ui`;
    g.fillText('Earth on the day I was born', c.width / 2, c.height * 0.09);
    g.fillText(searched, c.width / 2, c.height * 0.95);
    const a = document.createElement('a');
    a.download = 'the-day-i-was-born.png';
    a.href = c.toDataURL('image/png');
    a.click();
  }

  const events = data?.events ?? [];
  const waiting = status === 'Travelling back…' ? 'Loading…' : 'Nothing to show yet.';

  return (
    <main>
      <Stars />
      <GlobeView
        globeRef={globeRef}
        points={[...events.filter(x => x.lat != null), ...songs.pins]}
        onSelect={select}
      />

      <header>
        <h1><Globe2 size={22} /> The Day You Were Born</h1>
        <form onSubmit={travel}>
          <input type="date" min="1900-01-01" value={date} onChange={e => setDate(e.target.value)} />
          <button type="submit"><CalendarDays size={16} />Travel</button>
          <button type="button" onClick={savePoster}><Download size={16} />Save poster</button>
        </form>
        <div className="status">{status}</div>
      </header>

      <aside>
        <List icon={Sparkles} title="Facts about your day" items={searched ? getFacts(searched) : []} empty="Pick a date first." />
        <Section icon={Music2} title="Number one songs around the world">
          <MusicList date={searched} songs={songs} onSelect={pin => { clearInterval(tour.current); select(pin); }} />
        </Section>
        <Section icon={Clapperboard} title="Films">
          <FilmPanel date={searched} />
        </Section>
        <Section icon={Newspaper} title="News of the day">
          <News date={searched} events={events} onSelect={pin => { clearInterval(tour.current); select(pin); }} />
        </Section>
        <List icon={Users} title="Born on this exact day" items={data?.births ?? []} empty={data ? 'Nobody listed.' : waiting} />
        <List icon={History} title="Same date, other years" items={data?.others ?? []} empty={data ? 'Nothing listed.' : waiting} />
      </aside>

      {radio && <Radio request={radio} onClose={() => setRadio(null)} />}

      {selected && (
        <div className="popup">
          <button type="button" className="close" aria-label="Close" onClick={() => setSelected(null)}><X size={16} /></button>
          {selected.kind === 'music' ? (
            <>
              <SongDetails date={searched} country={selected} />
              {!['ireland', 'netherlands', 'belgium', 'newzealand', 'austria', 'switzerland', 'sweden', 'norway', 'denmark', 'finland'].includes(selected.code) && (
                <>
                  <h2><Clapperboard size={16} /> Films</h2>
                  <FilmInfo date={searched} country={selected.code} />
                </>
              )}
            </>
          ) : (
            <>
              {selected.category && <b>{CATEGORIES[selected.category].label}: </b>}
              {selected.text}
              {selected.title && (
                <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(selected.title)}`} target="_blank" rel="noopener noreferrer">
                  Read about {selected.title}
                </a>
              )}
            </>
          )}
        </div>
      )}
    </main>
  );
}