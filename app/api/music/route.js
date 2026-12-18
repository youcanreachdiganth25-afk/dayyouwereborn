// Backend: GET /api/music?date=2005-03-14&country=us
import * as cheerio from 'cheerio';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// YEAR becomes 1985 and DECADE becomes 1980s
const one = (...titles) => y => titles.map(t => t.replace('YEAR', y).replace('DECADE', `${Math.floor(y / 10) * 10}s`));

// Each country: map position, then genre -> Wikipedia page titles to try. The first genre is the main chart.
const COUNTRIES = {
  // India's charts are recent: international songs from June 2021, Indian songs from February 2022
  india: { name: 'India', lat: 22, lng: 79, charts: {
    'Indian songs (Billboard)': one('Billboard India Songs', 'India Songs'),
    'International songs (IMI)': one('IMI International Top 20 Singles')
  } },
  us: { name: 'United States', lat: 39, lng: -98, charts: {
    'All genres': one('List of Billboard Hot 100 number ones of YEAR', 'List of Billboard Hot 100 number-one singles of YEAR'),
    'Country': one('List of Hot Country Songs number ones of YEAR', 'List of Hot Country Singles number ones of YEAR', 'List of number-one country singles of YEAR (U.S.)'),
    'Adult Contemporary': one('List of Hot Adult Contemporary number ones of YEAR'),
    'R&B / Hip-hop': one('List of number-one R&B singles of YEAR (U.S.)', 'List of Billboard Hot R&B/Hip-Hop Songs number ones of YEAR'),
    'Dance': one('List of number-one dance singles of YEAR (U.S.)', 'Number-one dance hits of YEAR (USA)', 'List of Billboard number-one dance singles of YEAR'),
    'Rock': one('List of Billboard Mainstream Rock number-one songs of YEAR', 'List of Billboard number-one alternative singles of YEAR')
  } },
  uk: { name: 'United Kingdom', lat: 53, lng: -2, charts: {
    'All genres': one('List of UK Singles Chart number ones of YEAR', 'List of number-one singles of YEAR (UK)', 'List of UK singles chart number ones of the DECADE'),
    'R&B': one('List of UK R&B Chart number-one singles of YEAR'),
    'Rock': one('List of UK Rock & Metal Singles Chart number ones of YEAR', 'List of UK Rock Chart number-one singles of YEAR'),
    'Dance': one('List of UK Dance Singles Chart number ones of YEAR'),
    'Indie': one('List of UK Independent Singles Chart number ones of YEAR', 'List of UK Indie Chart number-one singles of YEAR', 'List of UK Independent Singles Chart number ones of the DECADE')
  } },
  australia: { name: 'Australia', lat: -25, lng: 134, charts: {
    'All genres': one('List of number-one singles of YEAR (Australia)', 'List of number-one singles in Australia during the DECADE'),
    'Dance': one('List of number-one dance singles of YEAR (Australia)'),
    'Urban': one('List of number-one urban singles of YEAR (Australia)')
  } },
  canada: { name: 'Canada', lat: 57, lng: -105, charts: {
    'All genres': one('List of number-one singles of YEAR (Canada)'),
    'Country': one('List of RPM number-one country singles of YEAR')
  } },
  germany: { name: 'Germany', lat: 51, lng: 10, charts: { 'All genres': one('List of number-one hits of YEAR (Germany)') } },
  ireland: { name: 'Ireland', lat: 53.5, lng: -8, charts: { 'All genres': one('List of number-one singles of YEAR (Ireland)') } },
  japan: { name: 'Japan', lat: 36, lng: 138, charts: { 'All genres': one('List of Oricon number-one singles of YEAR') } },
  france: { name: 'France', lat: 46.5, lng: 2.5, charts: { 'All genres': one('List of number-one singles of YEAR (France)') } },
  netherlands: { name: 'Netherlands', lat: 52.5, lng: 5.5, charts: { 'All genres': one('List of Dutch Top 40 number-one singles of YEAR') } },
  belgium: { name: 'Belgium', lat: 50.5, lng: 4.5, charts: { 'All genres': one('List of Ultratop 50 number-one singles of YEAR') } },
  newzealand: { name: 'New Zealand', lat: -41, lng: 174, charts: { 'All genres': one('List of number-one singles of YEAR (New Zealand)', 'List of number-one singles from the DECADE (New Zealand)') } },
  austria: { name: 'Austria', lat: 47.5, lng: 14.5, charts: { 'All genres': one('List of number-one hits of YEAR (Austria)') } },
  switzerland: { name: 'Switzerland', lat: 46.8, lng: 8.2, charts: { 'All genres': one('List of number-one hits of YEAR (Switzerland)') } },
  italy: { name: 'Italy', lat: 42.5, lng: 12.5, charts: { 'All genres': one('List of number-one hits of YEAR (Italy)') } },
  spain: { name: 'Spain', lat: 40, lng: -3.5, charts: { 'All genres': one('List of number-one singles of YEAR (Spain)') } },
  sweden: { name: 'Sweden', lat: 62, lng: 16, charts: { 'All genres': one('List of number-one singles of YEAR (Sweden)') } },
  norway: { name: 'Norway', lat: 61, lng: 8.5, charts: { 'All genres': one('List of number-one songs in YEAR (Norway)', 'List of number-one songs of YEAR (Norway)') } },
  denmark: { name: 'Denmark', lat: 56, lng: 9.5, charts: { 'All genres': one('List of number-one singles of YEAR (Denmark)', 'List of number-one hits of YEAR (Denmark)') } },
  finland: { name: 'Finland', lat: 64, lng: 26, charts: { 'All genres': one('List of number-one singles of YEAR (Finland)') } }
};

async function loadPage(title) {
  const url = `https://en.wikipedia.org/w/api.php?format=json&formatversion=2&action=parse&prop=text&redirects=1&page=${encodeURIComponent(title)}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TheDayYouWereBorn/1.0 (https://github.com/your-name/your-repo)' },
    next: { revalidate: 86400 }
  });
  if (!res.ok) throw new Error(res.status);
  const d = await res.json();
  return d.parse ? { $: cheerio.load(d.parse.text), title: d.parse.title } : null;
}

// Turn an HTML table into a grid, copying merged cells into every row they cover
function toGrid($, table) {
  const grid = [];
  $(table).find('tr').each((r, tr) => {
    grid[r] ||= [];
    let c = 0;
    $(tr).children('th, td').each((_, cell) => {
      while (grid[r][c] !== undefined) c++;
      const copy = $(cell).clone();
      copy.find('sup, style').remove();
      const text = copy.text().replace(/[†‡*♪]/g, '').replace(/\s+/g, ' ').trim();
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
}

// needYear: on pages covering many years, only trust dates that name their year
function parseDate(text, year, needYear) {
  const names = MONTHS.join('|');
  const written = text.match(/\b(19|20)\d\d\b/);
  if (needYear && !written) return null;
  if (written) year = Number(written[0]);
  let m = text.match(new RegExp(`(${names})\\s+(\\d{1,2})(?!\\d)`));   // not the start of a year
  if (m) return Date.UTC(year, MONTHS.indexOf(m[1]), Number(m[2]));
  m = text.match(new RegExp(`(?<!\\d)(\\d{1,2})\\s+(${names})`));
  return m ? Date.UTC(year, MONTHS.indexOf(m[2]), Number(m[1])) : null;
}

const SONG = /song|single|title|club play/i;
const yearIn = text => Number(text.match(/\b(19|20)\d\d\b(?!s)/)?.[0]) || null;

// All [date, song, artist] rows from a chart page
function chartRows($, year, allYears) {
  const out = [];
  let section = null;                      // the year of the heading we are under
  $('h2, h3, h4, table.wikitable').each((_, el) => {
    if (el.tagName !== 'table') {
      section = yearIn($(el).text());
      return;
    }
    const grid = toGrid($, el);
    const h = grid.findIndex(row => row.some(x => /date|week|reached/i.test(x)) && row.some(x => SONG.test(x)));
    if (h < 0) return;
    let dateCol = grid[h].findIndex(x => /date|reached/i.test(x));
    if (dateCol < 0) dateCol = grid[h].findIndex(x => /week/i.test(x));
    const songCol = grid[h].findIndex((x, i) => i !== dateCol && SONG.test(x));
    const artistCol = grid[h].findIndex(x => /artist/i.test(x));
    const weeksCol = grid[h].findIndex((x, i) => i !== dateCol && /wks|weeks|duration/i.test(x));
    if (songCol < 0) return;
    let tableYear = allYears ? section : year;
    for (const row of grid.slice(h + 1)) {
      // A divider row such as "1985" across the whole table
      if (row.every(x => x === row[0]) && /^(19|20)\d\d$/.test(row[0])) {
        tableYear = Number(row[0]);
        continue;
      }
      const date = parseDate(row[dateCol] || '', tableYear, !tableYear);
      const song = (row[songCol] || '').replace(/["“”]/g, '');
      if (date === null || !song) continue;
      // Some long lists give only the first week of a run, plus how many weeks it lasted
      const weeks = allYears ? parseInt(row[weeksCol], 10) || 1 : 1;
      out.push({ date, until: date + (weeks - 1) * 7 * 864e5, song, artist: row[artistCol] || '' });
    }
  });
  return out.sort((a, b) => a.date - b.date);
}

async function rowsFor(titles, year) {
  for (const title of titles(year)) {
    const page = await loadPage(title);
    if (!page) continue;
    // Does this page cover only this year? "1980s" does not count
    const allYears = !new RegExp(`${year}(?!s)`).test(page.title);
    const rows = chartRows(page.$, year, allYears);
    if (rows.length) return { rows, title: page.title };
  }
  return { rows: [], title: null };
}

// The number one on the chosen day, followed by the ones before it
async function numberOnes(titles, time, year, limit) {
  const recent = rows => {
    const list = [];
    for (const r of rows.filter(r => r.date <= time).reverse()) {
      const last = list[list.length - 1];
      if (last && last.song === r.song && last.artist === r.artist) last.date = r.date;   // same run: remember its start
      else if (list.length < limit) list.push({ ...r, latest: r.until });
      else break;
    }
    return list;
  };
  const current = await rowsFor(titles, year);
  let list = recent(current.rows);
  if (list.length < limit) {                 // early in the year: look at last year too
    const previous = await rowsFor(titles, year - 1);
    if (previous.title !== current.title) list = recent([...previous.rows, ...current.rows]);
  }
  // Give up if the newest match is too old to describe this day
  if (!list.length || time - list[0].latest > 14 * 864e5) return [];
  return list.map(x => ({ song: x.song, artist: x.artist, chartDate: new Date(x.date).toISOString().slice(0, 10) }));
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const date = params.get('date') || '';
  const code = params.get('country');
  const time = Date.parse(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(time) || (code && !Object.hasOwn(COUNTRIES, code))) {
    return Response.json({ error: 'Bad date or country' }, { status: 400 });
  }
  const year = Number(date.slice(0, 4));

  // One country: every genre, with the last five number ones
  if (code) {
    const charts = [];
    for (const [genre, titles] of Object.entries(COUNTRIES[code].charts)) {
      try {
        charts.push({ genre, songs: await numberOnes(titles, time, year, 5) });
      } catch {
        charts.push({ genre, songs: [] });
      }
    }
    return Response.json({ charts });
  }

  // The whole world: the main chart of each country, four countries at a time
  const all = Object.entries(COUNTRIES);
  const countries = [];
  for (let i = 0; i < all.length; i += 4) {
    const batch = await Promise.allSettled(all.slice(i, i + 4).map(async ([id, c]) => {
      // Use the first chart that has a song for this day
      for (const titles of Object.values(c.charts).slice(0, id === 'india' ? 2 : 1)) {
        const [top] = await numberOnes(titles, time, year, 1);
        if (top) return { code: id, name: c.name, lat: c.lat, lng: c.lng, ...top };
      }
      return null;
    }));
    for (const r of batch) if (r.status === 'fulfilled' && r.value) countries.push(r.value);
  }
  return Response.json({ countries, total: all.length });
}