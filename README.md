# 🌍 The Day You Were Born

Type any date and watch Earth rewind. A cel-shaded 3D globe shows what the world was doing on that day: the news, the number-one songs in each country, the top films, and live radio from the country you click.

**Live site:** dayyouwereborn1.vercel.app

![Screenshot](docs/screenshot.png)

## Features

- **3D time-travel globe.** A cartoon-style Earth (custom cel-shading shader) that rotates, flies to each event and carries clickable pins.
- **News of the day.** Events from Wikipedia plus every Guardian article published on that date (1999 onwards). Filter by Politics, Sports, Entertainment or Other with a drop-down menu.
- **Music charts.** The number-one song in 20 countries, with genre charts for the US, UK, Australia, Canada and India. Click a pink pin to see the details and listen on YouTube.
- **Films.** The weekend box-office number one for a chosen country, or the year's biggest films when no weekly list exists.
- **Live radio.** Clicking a country's pin tunes in a random radio station from that country.
- **Facts about your day.** The weekday, the moon phase, how many days have passed and your 10,000th day.
- **Born on this day and the same date in other years.**
- **Save poster.** Export the globe as a PNG.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js (App Router), React |
| 3D | three.js, react-globe.gl, custom GLSL shader |
| Parsing | cheerio |
| Icons | lucide-react |
| Hosting | Vercel |

## Data sources

| Data | Source |
|---|---|
| Events, births, charts, box office | [Wikipedia API](https://www.mediawiki.org/wiki/API:Main_page) |
| Newspaper articles | [The Guardian Open Platform](https://open-platform.theguardian.com/) |
| Radio stations | [Radio Browser](https://www.radio-browser.info/) |

Pins on the globe use the coordinates of the Wikipedia articles each event links to.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) 20 or newer
- A free [Guardian API key](https://open-platform.theguardian.com/access/)

### Installation

```bash
git clone https://github.com/youcanreachdiganth25-afk/dayyouwereborn.git
cd dayyouwereborn
npm install
```

Create a file named `.env.local` in the project root:

```
GUARDIAN_API_KEY=your_key_here
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000, pick a date and press **Travel**.

> On Windows PowerShell, use `npm.cmd` instead of `npm` if scripts are blocked.

## Project structure

```
app/
├─ page.js            main page: header, side panels, popup
├─ GlobeView.js       3D globe and cel-shading shader
├─ Music.js           song list and song details
├─ Films.js           film panel
├─ News.js            news panel and category filter
├─ Radio.js           radio player
├─ Section.js         collapsible panel
├─ Stars.js           starry background
├─ categories.js      news categories and keyword matching
├─ globals.css
└─ api/
   ├─ day/route.js    events, births, same date in other years
   ├─ music/route.js  chart parsing for 20 countries
   ├─ film/route.js   box-office lists
   └─ news/route.js   Guardian articles
```

## Deployment

The app needs a server for its `/api` routes, so it cannot run on GitHub Pages. It is deployed on [Vercel](https://vercel.com):

1. Import the repository in Vercel.
2. Add the environment variable `GUARDIAN_API_KEY`.
3. Deploy. Every push to `main` redeploys automatically.

## Known limitations

- Charts, box-office lists and events come from Wikipedia pages, so some countries and dates have no data (the app shows "No chart found").
- Guardian articles exist from 1999 onwards. Earlier dates show Wikipedia events only.
- India's Billboard chart only covers recent years.
- The free Guardian key has daily and per-second limits, so very busy days load slowly.
- Radio streams depend on community-maintained stations and some may not play.

## Contributing

Ideas and pull requests are welcome. Open an issue first for larger changes.

1. Fork the repository
2. Create a branch: `git checkout -b my-feature`
3. Commit your changes and push the branch
4. Open a pull request

## License

Released under the MIT License. See the `LICENSE` file for details.

## Acknowledgements

Wikipedia and its contributors, The Guardian Open Platform, Radio Browser, and the three-globe and react-globe.gl projects.

Built by Diganth Harish Kavitha.
