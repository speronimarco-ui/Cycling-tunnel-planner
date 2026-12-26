# Cycling tunnel planner

Checks a bike route for road tunnels that are long, dark or closed to bikes, before you ride it.

![Cycling tunnel planner showing a numbered list of tunnels next to the route map](docs/screenshot.png)

- Rates each tunnel **Avoid**, **Caution** or **Low risk**, and says why
- Shows its length and how long you will be inside
- Marks the tunnels on a map and on the elevation profile
- Tells tunnels you ride through from tunnels your route goes around
- Opens Street View at the entrance
- Works in English, Italian, French, Spanish and German

> **Don't rely on it alone.** It knows only what OpenStreetMap records. A missing tunnel or bicycle ban will not show, and traffic, closures and roadworks are not considered.

## Use

Open **https://speronimarco-ui.github.io/Cycling-tunnel-planner/** and choose or drop a GPX file. Most route planners and bike computers can export one.

It works on a computer or a phone. There is nothing to install and no account to create.

## How tunnels are rated

The rules are in `assess()` in `public/core.js`. They are judgement calls, not a safety standard.

- **Avoid**: bikes banned, longer than your limit (500 m by default), or over 200 m with a score of 7 or more.
- **Caution**: score of 4 or more, or a long or dark car-free tunnel.
- Score: length (1 to 6), unlit (2) or lighting unknown (1), trunk / primary / secondary road (3 / 2 / 1), limit of 70+ (1) or 90+ km/h (2). Bike lanes and a 30 km/h limit lower it.

## Privacy

Your browser reads the GPX file itself; the file is never uploaded. The app has no accounts, cookies or tracking, and remembers only your language, in your browser. To work, it sends:

- your route's area and nearby tunnel IDs to a public [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) server
- the map area you look at to OpenStreetMap's tile server
- the tunnel's position to Google, only when you open Street View

The page is hosted on GitHub Pages. GitHub and the services above see your IP address, as any website does.

## Known limits

- The free Overpass servers are often overloaded. The app retries, and says so if a route could not be checked. Heavy use would need its own Overpass and tile servers.
- Street View uses an embed address Google doesn't document. The supported alternative needs an API key.

## Develop

    node server.js    # runs the app at http://localhost:8080
    node --test       # tests

Both need Node 18 or newer and nothing else. Every push to `main` that passes the tests is published to the site.

`public/core.js` holds the route parsing, tunnel matching and rating. It uses no browser or network features. `public/i18n.js` holds the translations: to add a language, add it to `LANGS` and `ORDER` and one text to every row. `public/app.js` is the interface and `server.js` serves it on your computer.

## Credits and licence

Code: [MIT](LICENSE). Map and tunnel data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Map library: [Leaflet](https://leafletjs.com), BSD 2-Clause.

This is an independent project, not affiliated with or endorsed by Google or OpenStreetMap.
