import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const AEROAPI_KEY = process.env.AEROAPI_KEY || "";
const AEROAPI_BASE = "https://aeroapi.flightaware.com/aeroapi";

const app = express();
app.use(express.static(path.join(__dirname, "public")));

/**
 * Calls the AeroAPI with the server-side key and normalizes failures into
 * friendly JSON the browser can render without leaking internals.
 */
async function callAeroAPI(endpoint) {
  if (!AEROAPI_KEY) {
    return {
      ok: false,
      status: 503,
      body: {
        error: "missing_key",
        message:
          "No AeroAPI key configured. Add AEROAPI_KEY to your .env file and restart the server.",
      },
    };
  }

  let res;
  try {
    res = await fetch(`${AEROAPI_BASE}${endpoint}`, {
      headers: { "x-apikey": AEROAPI_KEY, Accept: "application/json" },
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      body: {
        error: "upstream_unreachable",
        message: "Could not reach FlightAware AeroAPI.",
        detail: String(err?.message || err),
      },
    };
  }

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const friendly = {
      401: "AeroAPI rejected the key (401). Check AEROAPI_KEY in your .env.",
      403: "AeroAPI forbidden (403). Your key may lack access to this resource.",
      404: "Not found (404). Check the airport or flight identifier.",
      429: "Rate limited by AeroAPI (429). Increase the poll interval.",
    };
    return {
      ok: false,
      status: res.status,
      body: {
        error: "upstream_error",
        message:
          friendly[res.status] || `AeroAPI returned status ${res.status}.`,
        detail: data,
      },
    };
  }

  return { ok: true, status: 200, body: data };
}

// Tells the client whether a key is present, without ever exposing the key.
app.get("/api/config", (_req, res) => {
  res.json({ hasKey: Boolean(AEROAPI_KEY) });
});

// Arrivals + departures for an airport.
app.get("/api/flights", async (req, res) => {
  const airport = String(req.query.airport || "KTVL")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const result = await callAeroAPI(
    `/airports/${encodeURIComponent(airport)}/flights`
  );
  res.status(result.status).json(result.body);
});

// Full detail for a single flight (used by the drawer, on demand only).
app.get("/api/flight/:id", async (req, res) => {
  const id = String(req.params.id).trim();
  const result = await callAeroAPI(`/flights/${encodeURIComponent(id)}`);
  res.status(result.status).json(result.body);
});

// Static airport info (name, city, state, country). Used by the drawer to
// show where an airport is; the client caches these so each code is fetched
// at most once per session.
app.get("/api/airport/:id", async (req, res) => {
  const id = String(req.params.id)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const result = await callAeroAPI(`/airports/${encodeURIComponent(id)}`);
  res.status(result.status).json(result.body);
});

app.listen(PORT, () => {
  console.log(`TVL Split Flap Board running at http://localhost:${PORT}`);
  if (!AEROAPI_KEY) {
    console.warn(
      "  No AEROAPI_KEY set — copy .env.example to .env and add your key."
    );
  }
});
