'use client';
import { useEffect, useState } from 'react';

const COUNTRIES = {
  us: 'United States', india: 'India', uk: 'United Kingdom', australia: 'Australia', canada: 'Canada',
  germany: 'Germany', japan: 'Japan', france: 'France', italy: 'Italy', spain: 'Spain'
};

export function FilmInfo({ date, country }) {
  const key = `${date}|${country}`;
  const [result, setResult] = useState({ key: '', data: null });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/film?date=${date}&country=${country}`)
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(data => !cancelled && setResult({ key: `${date}|${country}`, data }))
      .catch(() => !cancelled && setResult({ key: `${date}|${country}`, data: null }));
    return () => { cancelled = true; };
  }, [date, country]);

  if (result.key !== key) return <div>Loading films…</div>;
  const data = result.data;
  if (!data) return <div>Could not load films.</div>;

  const link = title => (
    <a href={`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(`${title} film`)}`}
      target="_blank" rel="noopener noreferrer" className="inline">{title}</a>
  );

  return (
    <div>
      {data.weekly && (
        <div>Number one at the box office: {link(data.weekly.title)} <small>(weekend ending {data.weekly.date})</small></div>
      )}
      {!data.weekly && data.yearly.length === 0 && <div>No film list found.</div>}
      {data.yearly.length > 0 && (
        <>
          <div>{data.label}:</div>
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            {data.yearly.map(title => <li key={title}>{link(title)}</li>)}
          </ol>
        </>
      )}
    </div>
  );
}

export default function FilmPanel({ date }) {
  const [country, setCountry] = useState('us');
  return (
    <>
      <select value={country} onChange={e => setCountry(e.target.value)}>
        {Object.entries(COUNTRIES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      {date ? <FilmInfo date={date} country={country} /> : <div>Pick a date first.</div>}
    </>
  );
}