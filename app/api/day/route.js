// Backend: GET /api/day?date=2005-03-14
import * as cheerio from 'cheerio';
import { CATEGORIES, categorize } from '../../categories';

const WIKI = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

async function getJSON(url) {
  const res = await fetch(url, {
    // Wikipedia asks apps to identify themselves: put your own GitHub link here
    headers: { 'User-Agent': 'TheDayYouWereBorn/1.0 (https://github.com/your-name/your-repo)' },
    next: { revalidate: 86400 } // reuse answers for a day
  });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

async function wikiPage(page) {
  const d = await getJSON(`${WIKI}&action=parse&prop=text&redirects=1&page=${encodeURIComponent(page)}`);
  return d.parse ? cheerio.load(d.parse.text) : null;
}

function toEvent($, li) {
  const linksIn = el => $(el).find('> a[href^="/wiki/"], > i > a[href^="/wiki/"], > b > a[href^="/wiki/"]')
    .map((_, a) => $(a).attr('title')).get().filter(t => t && !t.includes(':'));
  const copy = $(li).clone();
  copy.find('ul, sup, style, a.external').remove();
  return {
    text: copy.text().replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim(),
    titles: [li, ...$(li).parents('li').get()].flatMap(linksIn)
  };
}

// Wikipedia's daily news pages (newer dates). They group news under headings such as "Sports".
async function portalEvents(y, m, d) {
  const $ = await wikiPage(`Portal:Current events/${y} ${MONTHS[m - 1]} ${d}`);
  if (!$) return [];
  const out = [];
  let heading = '';
  $('.current-events-content').find('p, dt, .current-events-content-heading, li').each((_, el) => {
    if (el.tagName !== 'li') {
      heading = $(el).text().trim() || heading;
      return;
    }
    if ($(el).find('ul').length) return;
    const e = toEvent($, el);
    if (e.text.length > 30) out.push({ ...e, category: categorize(heading) });
  });
  return out;
}

// Wikipedia's article for the year (older dates)
async function yearEvents(y, m, d) {
  const $ = await wikiPage(String(y));
  if (!$) return [];
  const day = `${MONTHS[m - 1]} ${d}`;
  const starts = new RegExp(`^${day}(?!\\d)\\s*([–—-]\\s*|$)`);
  const out = [];
  for (const li of $('li').get()) {
    if (!starts.test($(li).text().trim())) continue;
    const subs = $(li).find('> ul > li').get();
    for (const item of subs.length ? subs : [li]) {
      const e = toEvent($, item);
      e.text = e.text.replace(starts, '');
      e.titles = e.titles.filter(t => t !== day);
      if (e.text.length > 30 && !/^(b\.|d\.)/.test(e.text)) out.push({ ...e, category: categorize(e.text) });
    }
  }
  return out;
}

// Find where each event happened, using coordinates on the linked articles
async function locate(events) {
  const titles = [...new Set(events.flatMap(e => e.titles))].slice(0, 200);
  const found = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const d = await getJSON(`${WIKI}&action=query&prop=coordinates&colimit=max&redirects=1&titles=${encodeURIComponent(batch.join('|'))}`);
    const q = d.query || {};
    const alias = {};
    for (const r of [...(q.normalized || []), ...(q.redirects || [])]) alias[r.from] = r.to;
    const pages = Object.fromEntries((q.pages || []).map(p => [p.title, p]));
    for (const t of batch) {
      let name = alias[t] || t;
      name = alias[name] || name;
      const c = pages[name]?.coordinates?.[0];
      if (c) found[t] = { lat: c.lat, lng: c.lon, title: name };
    }
  }
  return events.map(({ titles, text, category }) => {
    const hit = titles.find(t => found[t]);
    const event = { text, category, source: 'Wikipedia' };
    return hit ? { ...event, ...found[hit], color: CATEGORIES[category].color, size: 0.6 } : event;
  });
}

async function getEvents(y, m, d) {
  let events = await portalEvents(y, m, d);
  if (!events.length) events = await yearEvents(y, m, d);
  return locate(events);
}

export async function GET(request) {
  const date = new URL(request.url).searchParams.get('date') || '';
  const time = Date.parse(date);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(time) &&
    new Date(time).toISOString().startsWith(date) && date >= '1900-01-01' && time <= Date.now() + 864e5;
  if (!valid) return Response.json({ error: 'Use a date like 2005-03-14' }, { status: 400 });

  const [y, m, d] = date.split('-').map(Number);
  const md = date.slice(5).replace('-', '/');
  const feed = kind => getJSON(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/${kind}/${md}`).then(r => r[kind]);

  const results = await Promise.allSettled([getEvents(y, m, d), feed('births'), feed('events')]);
  const names = ['events', 'births', 'other years'];
  const [events, births, past] = results.map(r => (r.status === 'fulfilled' ? r.value : []));
  const line = x => `${x.year}: ${x.text}`;

  return Response.json({
    events,
    births: births.filter(x => x.year === y).map(line),
    others: past.filter(x => x.year !== y).slice(0, 8).map(line),
    failed: names.filter((_, i) => results[i].status === 'rejected')
  });
}