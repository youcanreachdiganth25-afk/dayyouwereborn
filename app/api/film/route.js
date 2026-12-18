// Backend: GET /api/film?date=2005-03-14&country=uk
import * as cheerio from 'cheerio';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Names used in Wikipedia's "box office number-one films" lists (Canada shares the US chart)
const PLACES = {
  us: 'the United States', canada: 'the United States', uk: 'the United Kingdom', australia: 'Australia',
  germany: 'Germany', japan: 'Japan', france: 'France', italy: 'Italy', spain: 'Spain', india: 'India'
};

async function loadPage(title) {
  const url = `https://en.wikipedia.org/w/api.php?format=json&formatversion=2&action=parse&prop=text&redirects=1&page=${encodeURIComponent(title)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TheDayYouWereBorn/1.0 (https://github.com/your-name/your-repo)' },
    next: { revalidate: 86400 }
  });
  if (!res.ok) throw new Error(res.status);
  const d = await res.json();
  return d.parse ? cheerio.load(d.parse.text) : null;
}

// Turn each table into a grid, copying merged cells into every row they cover
function tables($) {
  return $('table.wikitable').get().map(table => {
    const grid = [];
    $(table).find('tr').each((r, tr) => {
      grid[r] ||= [];
      let c = 0;
      $(tr).children('th, td').each((_, cell) => {
        while (grid[r][c] !== undefined) c++;
        const copy = $(cell).clone();
        copy.find('sup, style').remove();
        const text = copy.text().replace(/[†‡*]/g, '').replace(/\s+/g, ' ').trim();
        const rows = Number($(cell).attr('rowspan')) || 1;
        const cols = Number($(cell).attr('colspan')) || 1;
        for (let i = 0; i < rows; i++) {
          grid[r + i] ||= [];
          for (let j = 0; j < cols; j++) grid[r + i][c + j] = text;
        }
        c += cols;
      });
    });
    return grid;
  });
}

function parseDate(text, year) {
  const names = MONTHS.join('|');
  let m = text.match(new RegExp(`(${names})\\s+(\\d{1,2})(?!\\d)`));
  if (m) return Date.UTC(year, MONTHS.indexOf(m[1]), Number(m[2]));
  m = text.match(new RegExp(`(?<!\\d)(\\d{1,2})\\s+(${names})`));
  return m ? Date.UTC(year, MONTHS.indexOf(m[2]), Number(m[1])) : null;
}

// The film that topped the last weekend before the chosen day
async function weekly(place, time, year) {
  const $ = await loadPage(`List of ${year} box office number-one films in ${place}`);
  if (!$) return null;
  const rows = [];
  for (const grid of tables($)) {
    const h = grid.findIndex(row => row.some(x => /date|week/i.test(x)) && row.some(x => /film|title|movie/i.test(x)));
    if (h < 0) continue;
    const dateCol = grid[h].findIndex(x => /date|week ?end/i.test(x));
    const filmCol = grid[h].findIndex((x, i) => i !== dateCol && /film|title|movie/i.test(x));
    if (dateCol < 0 || filmCol < 0) continue;
    for (const row of grid.slice(h + 1)) {
      const date = parseDate(row[dateCol] || '', year);
      if (date !== null && row[filmCol]) rows.push({ date, title: row[filmCol] });
    }
  }
  const hit = rows.filter(r => r.date <= time).sort((a, b) => a.date - b.date).pop();
  return hit && time - hit.date <= 14 * 864e5
    ? { title: hit.title, date: new Date(hit.date).toISOString().slice(0, 10) }
    : null;
}

// Fallback: the biggest films of that year
async function topOfYear(page) {
  const $ = await loadPage(page);
  if (!$) return [];
  for (const grid of tables($)) {
    const head = grid[0] || [];
    const titleCol = head.findIndex(x => /title|film/i.test(x));
    if (titleCol < 0 || !head.some(x => /rank|gross|collection/i.test(x))) continue;
    return [...new Set(grid.slice(1).map(row => row[titleCol]).filter(Boolean))].slice(0, 5);
  }
  return [];
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const date = params.get('date') || '';
  const country = params.get('country') || '';
  const time = Date.parse(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(time) || !Object.hasOwn(PLACES, country)) {
    return Response.json({ error: 'Bad date or country' }, { status: 400 });
  }
  const year = Number(date.slice(0, 4));

  const result = { weekly: null, yearly: [], label: '' };
  try {
    result.weekly = await weekly(PLACES[country], time, year);
  } catch {
    // carry on to the yearly list
  }
  if (!result.weekly) {
    const india = country === 'india';
    result.label = india ? `Top Hindi films of ${year}` : `Biggest films of ${year} worldwide`;
    try {
      result.yearly = await topOfYear(india ? `List of Hindi films of ${year}` : `${year} in film`);
    } catch {
      result.yearly = [];
    }
  }
  return Response.json(result);
}