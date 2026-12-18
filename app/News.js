'use client';
import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { CATEGORIES } from './categories';

const STEP = 40; // how many headlines to show at a time

export default function News({ date, events, onSelect }) {
  const [result, setResult] = useState({ date: '', articles: [], notes: [] });
  const [tab, setTab] = useState('all');
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setShown(STEP);
    fetch(`/api/news?date=${date}`)
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(data => !cancelled && setResult({ date, ...data }))
      .catch(() => !cancelled && setResult({ date, articles: [], notes: ['Could not load newspaper articles.'] }));
    return () => { cancelled = true; };
  }, [date]);

  const loading = date && result.date !== date;
  const ready = date && !loading;
  const all = [...events, ...(ready ? result.articles : [])];
  const list = tab === 'all' ? all : all.filter(x => x.category === tab);
  const count = key => (key === 'all' ? all.length : all.filter(x => x.category === key).length);
  const tabs = [['all', 'All'], ...Object.entries(CATEGORIES).map(([key, c]) => [key, c.label])];

  return (
    <>
      <select value={tab} onChange={e => { setTab(e.target.value); setShown(STEP); }}>
        {tabs.map(([key, label]) => <option key={key} value={key}>{label} ({count(key)})</option>)}
      </select>
      {!date && <div>Pick a date first.</div>}
      {loading && <div>Collecting every article… this can take a little while.</div>}
      {ready && result.notes.map(note => <small key={note} style={{ display: 'block' }}>{note}</small>)}
      {ready && list.length === 0 && <div>Nothing found.</div>}
      <ul className="news">
        {list.slice(0, shown).map((item, i) => (
          <li key={i}>
            {item.lat != null && (
              <button type="button" aria-label="Show on globe" onClick={() => onSelect(item)}><MapPin size={12} /></button>
            )}
            {item.link ? <a href={item.link} target="_blank" rel="noopener noreferrer">{item.text}</a> : item.text}
            {item.summary && <p>{item.summary}</p>}
            <small>{item.source} · {CATEGORIES[item.category].label}</small>
          </li>
        ))}
      </ul>
      {list.length > shown && (
        <button type="button" onClick={() => setShown(n => n + STEP)}>Show more ({list.length - shown} left)</button>
      )}
    </>
  );
}