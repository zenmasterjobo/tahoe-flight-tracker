# TVL Split Flap Board

A mid-century split-flap **departures / arrivals** board for **South Lake Tahoe Airport (KTVL)**.

A tiny Express server keeps your FlightAware AeroAPI key in `.env`, proxies the
API calls (which avoids browser CORS issues and keeps the key off the client),
and serves a single self-contained `public/index.html` that contains all of the
board's HTML, CSS, and JavaScript.

It is meant to look like a piece of furniture — something pretty to leave on a
screen in the background of a gathering.

## Features

- Split-flap arrivals (left) and departures (right), up to 6 rows per side.
- Real character-cycling flap animation; the whole board flutters on refresh.
- Colored status tags (SCHEDULED / ON TIME / EN ROUTE / DEPARTED / LANDED /
  DELAYED / CANCELLED).
- Click any row for an inline detail panel with the full AeroAPI detail,
  including a plain-English aircraft-type description and live altitude /
  groundspeed / heading when a flight is airborne.
- Manual refresh: one pull on load, then a **Refresh** button (or press `r`)
  whenever you want fresh data — friendly to the free AeroAPI quota.
- A count-up "updated Ns ago" indicator that goes amber once data is stale.
- A clean footer holds the airport selector and refresh controls, blended into
  the board; the only thing up top is the live clock.
- On phones, a centered segmented toggle switches between the Arrivals and
  Departures lists (a pure view change — it never re-hits the API).

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Add your AeroAPI key
cp .env.example .env
#   then edit .env and set AEROAPI_KEY=your_key_here

# 3. Start the server
npm start

# 4. Open the board
open http://localhost:3000
```

The board renders even without a key — you'll just see a friendly message
prompting you to add one. Once a valid key is in `.env`, restart the server and
it fetches once on load.

## Configuration

| Setting      | Where           | Default |
| ------------ | --------------- | ------- |
| AeroAPI key  | `.env`          | (none)  |
| Server port  | `.env` (`PORT`) | `3000`  |
| Airport ICAO | Settings bar    | `KTVL`  |

The selected airport is saved to your browser's `localStorage`.

## Refreshing data

The board pulls once when the page loads. After that, fetch fresh data on
demand with the **Refresh** button in the board footer (or press `r`). Change
the airport in the same footer (type an ICAO code and press Enter or **Set**).
This keeps API usage fully under your control — handy on the free / hobby plan,
which is rate-limited.

## Notes on the AeroAPI

- Endpoint: `https://aeroapi.flightaware.com/aeroapi/`
- The board uses `GET /airports/{id}/flights` (returns arrivals + departures).
- The detail panel makes a single on-demand `GET /flights/{fa_flight_id}` call
  only when you open it, plus a cached `GET /airports/{id}` per airport for the
  state/country line — all to stay conservative with rate limits.
