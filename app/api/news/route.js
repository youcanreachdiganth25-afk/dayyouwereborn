// Backend: GET /api/news?date=2005-03-14
// Every Guardian article published on that date (online archive starts in 1999)
// The key is free: put GUARDIAN_API_KEY in .env.local
import { categorize } from '../../categories';

const cache = new Map();
const sleep = ms => new Promise(done => setTimeout(done, ms));
const strip = html => (html || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function getJSON(url) {
  // no-store: these replies are too big for Next's own cache
  const res = await fetch(url, { cache: 'no-store' });
  if (res.status === 401 || res.status === 403) throw new Error('the API key was rejected');
  if (res.status === 429) throw new Error('daily or per-minute limit reached, try later');
  if (!res.ok) throw new Error(`error ${res.status}`);
  return res.json();
}

async function guardian(date, key) {
  const out = [];
  let pages = 1;
  for (let page = 1; page <= pages && page <= 15; page++) {
    if (page > 1) await sleep(1100); // free keys allow about one request a second
    const { response } = await getJSON(
      'https://content.guardianapis.com/search?' + new URLSearchParams({
        'from-date': date, 'to-date': date, 'page-size': '200', page: String(page),
        'show-fields': 'trailText', 'show-tags': 'keyword', 'api-key': key
      })
    );
    pages = response.pages;
    for (const a of response.results) {
      const tags = (a.tags || []).map(t => t.id).join(' ');
      let category;
      if (a.pillarName === 'Sport') category = 'sports';
      else if (a.pillarName === 'Arts') category = 'entertainment';
      else category = categorize(`${a.sectionName} ${tags.includes('politics') || tags.includes('election') ? 'politics' : ''}`);
      out.push({ text: a.webTitle, summary: strip(a.fields?.trailText), link: a.webUrl, category, source: 'The Guardian' });
    }
  }
  return out;
}

export async function GET(request) {
  const date = new URL(request.url).searchParams.get('date') || '';
  const time = Date.parse(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(time) || time > Date.now() + 864e5) {
    return Response.json({ error: 'Use a date like 2005-03-14' }, { status: 400 });
  }

  const key = process.env.GUARDIAN_API_KEY;
  if (!key) return Response.json({ articles: [], notes: ['The Guardian: add GUARDIAN_API_KEY to .env.local'] });
  if (date < '1999-01-01') {
    return Response.json({ articles: [], notes: ['Newspaper articles are only available from 1999. Wikipedia events are shown below.'] });
  }

  if (cache.has(date)) return Response.json({ articles: cache.get(date), notes: [] });
  try {
    const articles = await guardian(date, key);
    // Today's news is still being written, so only keep finished days
    if (date < new Date().toISOString().slice(0, 10)) cache.set(date, articles);
    return Response.json({ articles, notes: [] });
  } catch (err) {
    return Response.json({ articles: [], notes: [`The Guardian: ${err.message}`] });
  }
}