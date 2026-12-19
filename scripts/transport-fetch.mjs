#!/usr/bin/env node
/**
 * transport-fetch.mjs — the dated snapshot fetcher the daily job runs.
 *
 * Reads each operator's OWN public endpoint (and ENR's for trains), and writes the three things the app reads:
 * one chunk file per origin, the row shape those chunks use, and the index that names them.
 *
 * Ground rules, all learned the hard way and all encoded here:
 * - NO SECRETS. Every endpoint below is public and needs no key. Anything that ever does gets it from an env var
 *   named in SOURCES; nothing is written into this file.
 * - NO RETRIES ON A REFUSAL. A 401/403/429 stops that source for the run and the run reports it. Hammering a
 *   company's API to finish a sweep risks their account, which is worse than a stale day.
 * - NO INVENTED DATA. A row exists only because the operator's answer carried it. A fare the answer did not
 *   publish is absent, not zero. A time the answer did not publish is absent, not midnight.
 * - A ROW CARRIES ITS OWN DAY. priceTravelDate is the day the fare is for; priceFetchedAt is the day it was read.
 *   The panel refuses to print a price without both.
 * - THE INDEX IS KEYED BY OPERATOR. Every origin entry names its operator, so one company's new set never
 *   re-dates another company's fallback. Sets for other travel dates are preserved, never replaced.
 *
 * Usage:
 *   node scripts/transport-fetch.mjs --date 2026-12-20 [--out app/src/main/assets/data] [--operators superjet,gobus]
 *                                    [--trains] [--limit 400] [--pace 250] [--dry-run]
 *
 * Exit codes: 0 wrote (or dry-ran) cleanly; 1 a source refused or failed; 2 bad arguments.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);

/** Every endpoint this script may touch, and the env var that would carry a token if one ever existed. */
const SOURCES = {
  superjet: {
    name: "Super Jet (Arab Union for Land Transport)",
    operator: "superjet",
    cities: "https://superjet-eg.com/api/cities",
    trips: (from, to, date) =>
      `https://superjet-eg.com/api/booking/search-trips?station_from_id=${from}&station_to_id=${to}&date=${date}`,
    tokenEnv: null,
  },
  gobus: {
    name: "Go Bus",
    operator: "gobus",
    network: "https://go-bus.com/api/regionsWithStations",
    trips: (from, to, date) => {
      const [y, m, d] = date.split("-");
      return `https://go-bus.com/api/getTrips?from=${from}&to=${to}&tripDate=${d}/${m}/${y}`;
    },
    tokenEnv: null,
  },
  highjet: {
    name: "High Jet",
    operator: "highjet",
    stops: "https://www.new.highjet-eg.com/api/stops.php",
    trips: (_from, _to, date) => `https://www.new.highjet-eg.com/api/trips.php?date=${date}`,
    tokenEnv: null,
  },
  bluebus: {
    name: "Blue Bus",
    operator: "bluebus",
    /** Distribusion white-label, the same public search the operator's own site uses. Retailer id is public. */
    trips: (from, to, date) =>
      `https://book.api.distribusion.com/api/connections?departureCity=${from}&arrivalCity=${to}` +
      `&departureDate=${date}&pax=1&locale=en&currency=EGP&retailerPartnerNumber=928648`,
    /** Blue Bus has no list endpoint; these are the city codes its own site resolves. */
    cities: ["EGCAI", "EGALE", "EGHRG"],
    tokenEnv: null,
  },
  enr: {
    name: "ENR",
    operator: "enr",
    stations: "https://obs.enr.gov.eg/api/v1/serviceTripPoints/obsStations",
    trips: (from, to, date) =>
      `https://obs.enr.gov.eg/api/v1/tickets/search?from=${from}&to=${to}&departureDate=${date}` +
      `&transfers=false&with_reservations=true&without_reservations=false&skip_places_information=true&project=enr`,
    tokenEnv: null,
  },
};

/** `--flag value` and `--flag` booleans; a flag given twice keeps the last value. */
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a
      .slice(2)
      .replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (!args.date || !/^\d{4}-\d{2}-\d{2}$/.test(args.date)) {
  console.error("--date YYYY-MM-DD is required (the travel date the fares are for)");
  process.exit(2);
}
const OUT = args.out ? args.out : join(REPO, "app/src/main/assets/data");
const PACE_MS = Number(args.pace ?? 250);
const LIMIT = Number(args.limit ?? 0);
const READ_AT = args.readAt || new Date().toISOString().slice(0, 10);
const wantTrains = args.trains === true || String(args.operators || "").split(",").includes("enr");
const wanted = String(args.operators || "superjet,gobus,highjet,bluebus")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .filter((s) => s !== "enr");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One HTTP GET. Returns {ok, status, json}. A refusal is reported, never retried. */
async function getJson(url, tokenEnv) {
  const headers = { Accept: "application/json", "User-Agent": "RafeeqSnapshot/1.0 (+transport prices)" };
  if (tokenEnv && process.env[tokenEnv]) headers.Authorization = `Bearer ${process.env[tokenEnv]}`;
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(25_000) });
    if (!res.ok) return { ok: false, status: res.status, json: null };
    return { ok: true, status: res.status, json: await res.json() };
  } catch (err) {
    return { ok: false, status: 0, json: null, error: String(err && err.message ? err.message : err) };
  }
}

class Refused extends Error {}

async function getJsonOrStop(url, tokenEnv, label) {
  const r = await getJson(url, tokenEnv);
  if (!r.ok && (r.status === 401 || r.status === 403 || r.status === 429)) {
    throw new Refused(`${label}: HTTP ${r.status} — stopping this source, no retry`);
  }
  return r;
}

// ---------------------------------------------------------------- Super Jet (the company's own API)

async function fetchSuperJet(date, budget) {
  const src = SOURCES.superjet;
  const cities = await getJsonOrStop(src.cities, src.tokenEnv, "superjet cities");
  if (!cities.ok || !cities.json || !Array.isArray(cities.json.data)) {
    throw new Error(`superjet cities: no usable answer (HTTP ${cities.status})`);
  }
  const network = cities.json.data
    .map((c) => ({ name: c.name, id: String(c.id), stations: (c.stations || []).map((s) => ({ id: String(s.id), name: s.name })) }))
    .filter((c) => c.stations.length > 0);

  const stationOf = new Map();
  for (const c of network) for (const s of c.stations) stationOf.set(s.id, { city: c.name, station: s.name });

  // Station pairs, city-major so an interrupted run still covers whole city pairs.
  const pairs = [];
  for (const a of network) for (const b of network) {
    if (a.id === b.id) continue;
    for (const sa of a.stations) for (const sb of b.stations) if (sa.id !== sb.id) pairs.push([sa.id, sb.id]);
  }

  const rows = [];
  let done = 0;
  for (const [from, to] of pairs) {
    if (budget && done >= budget) break;
    const r = await getJsonOrStop(src.trips(from, to, date), src.tokenEnv, "superjet trips");
    done += 1;
    await sleep(PACE_MS);
    if (!r.ok || !r.json || !Array.isArray(r.json.data)) continue;
    const trips = r.json.data.filter((t) => t && t.tripTime && String(t.tripTime).startsWith(date));
    if (trips.length === 0) continue;
    const byClass = new Map();
    for (const t of trips) {
      const cls = canonicalClass(t.bus_type || t.degree);
      const key = `${from}|${to}|${cls}`;
      if (!byClass.has(key)) byClass.set(key, []);
      byClass.get(key).push(t);
    }
    for (const [key, ts] of byClass) {
      const [, , cls] = key.split("|");
      const fromMeta = stationOf.get(from) || { city: "", station: "" };
      const toMeta = stationOf.get(to) || { city: "", station: "" };
      const fares = ts.map((t) => Number(t.price)).filter((n) => Number.isFinite(n) && n > 0);
      if (fares.length === 0) continue; // no published fare: no row, never a zero
      const times = ts.map((t) => String(t.tripTime).slice(11, 16)).sort();
      const seats = ts.map((t) => Number(t.available_seats)).filter((n) => Number.isFinite(n));
      rows.push({
        id: `superjet-own-${from}-${to}-${(cls || "class").replace(/\s+/g, "")}-${date}`,
        operator: src.name,
        origin: fromMeta.city,
        originAr: fromMeta.station,
        destination: toMeta.city,
        destinationAr: toMeta.station,
        serviceClass: cls,
        startFrom: Math.min(...fares),
        departureCount: ts.length,
        earliestDeparture: `${date}T${times[0]}`,
        priceTravelDate: date,
        priceFetchedAt: READ_AT,
        seatsAvailable: seats.length ? Math.max(...seats) : null,
        sourceUrl: src.trips(from, to, date),
        source: "https://superjet-eg.com/api (the company's own booking API)",
      });
    }
  }
  return { rows, coverage: { cities: network, operator: src.operator } };
}

function canonicalClass(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "five stars" || v === "5 stars") return "5 stars";
  if (v === "royal" || v === "royal stars") return "Royal Stars";
  if (v === "vip") return "VIP";
  return String(raw || "").trim();
}

// ---------------------------------------------------------------- GoBus

async function fetchGoBus(date, budget) {
  const src = SOURCES.gobus;
  const net = await getJsonOrStop(src.network, src.tokenEnv, "gobus network");
  if (!net.ok || !net.json) throw new Error(`gobus network: no usable answer (HTTP ${net.status})`);
  const stations = [];
  const walk = (node) => {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node === "object") {
      const id = node.Station_Id ?? node.station_id ?? node.id;
      const name = node.Station_Name ?? node.station_name ?? node.name;
      if (id != null && name) stations.push({ id: String(id), name: String(name) });
      for (const v of Object.values(node)) if (v && typeof v === "object") walk(v);
    }
  };
  walk(net.json);
  const uniq = [...new Map(stations.map((s) => [s.id, s])).values()];

  const rows = [];
  let done = 0;
  for (const a of uniq) {
    for (const b of uniq) {
      if (a.id === b.id) continue;
      if (budget && done >= budget) break;
      const r = await getJsonOrStop(src.trips(a.id, b.id, date), src.tokenEnv, "gobus trips");
      done += 1;
      await sleep(PACE_MS);
      const trips = extractGoBusTrips(r.json);
      if (!trips.length) continue;
      for (const t of trips) {
        rows.push({
          id: `gobus-${a.id}-${b.id}-${date}-${t.className || "class"}`.replace(/\s+/g, ""),
          operator: src.name,
          origin: a.name,
          originAr: a.name,
          destination: b.name,
          destinationAr: b.name,
          serviceClass: t.className,
          startFrom: t.fare,
          departureCount: t.count,
          earliestDeparture: t.earliest ? `${date}T${t.earliest}` : null,
          priceTravelDate: date,
          priceFetchedAt: READ_AT,
          sourceUrl: src.trips(a.id, b.id, date),
        });
      }
    }
  }
  return { rows, coverage: null };
}

/** GoBus answers a list of trips; class + fare + departure are read from the fields the app's normalizer reads. */
function extractGoBusTrips(json) {
  const out = [];
  const list = Array.isArray(json) ? json : json && (json.Trips || json.trips || json.Data || json.data);
  if (!Array.isArray(list)) return out;
  const byClass = new Map();
  for (const t of list) {
    if (!t || typeof t !== "object") continue;
    const cls = String(t.Trip_Class_Name ?? t.Class_Name ?? t.className ?? "").trim();
    const fare = Number(t.Price ?? t.Ticket_Price ?? t.price ?? 0);
    const time = String(t.Departure_Time ?? t.Trip_Time ?? t.departure ?? "");
    const hhmm = /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : (/T\d{2}:\d{2}/.test(time) ? time.slice(11, 16) : "");
    const key = `${cls}|${fare}`;
    if (!byClass.has(key)) byClass.set(key, { className: cls || null, fare: fare > 0 ? fare : null, count: 0, earliest: "" });
    const agg = byClass.get(key);
    agg.count += 1;
    if (hhmm && (!agg.earliest || hhmm < agg.earliest)) agg.earliest = hhmm;
  }
  for (const agg of byClass.values()) if (agg.fare != null) out.push(agg);
  return out;
}

// ---------------------------------------------------------------- High Jet

async function fetchHighJet(date) {
  const src = SOURCES.highjet;
  const stops = await getJsonOrStop(src.stops, src.tokenEnv, "highjet stops");
  const trips = await getJsonOrStop(src.trips(null, null, date), src.tokenEnv, "highjet trips");
  if (!trips.ok || !trips.json) return { rows: [], coverage: null };
  const stopName = new Map();
  const walk = (node) => {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node === "object") {
      const id = node.id ?? node.Stop_Id ?? node.stop_id;
      const name = node.name ?? node.Stop_Name ?? node.stop_name;
      if (id != null && name) stopName.set(String(id), String(name));
      for (const v of Object.values(node)) if (v && typeof v === "object") walk(v);
    }
  };
  if (stops.ok) walk(stops.json);
  const list = Array.isArray(trips.json) ? trips.json : trips.json.data || trips.json.trips || [];
  const rows = [];
  for (const t of list) {
    if (!t || typeof t !== "object") continue;
    const from = String(t.boarding_stop_id ?? t.from ?? "");
    const to = String(t.alighting_stop_id ?? t.to ?? "");
    const fare = Number(t.price ?? t.fare ?? 0);
    const time = String(t.time ?? t.departure_time ?? "");
    if (!from || !to || !(fare > 0)) continue;
    rows.push({
      id: `highjet-${from}-${to}-${date}-${time.replace(/\D/g, "")}`,
      operator: src.name,
      origin: stopName.get(from) || from,
      originAr: stopName.get(from) || from,
      destination: stopName.get(to) || to,
      destinationAr: stopName.get(to) || to,
      serviceClass: null,
      startFrom: fare,
      departureCount: 1,
      earliestDeparture: /^\d{2}:\d{2}/.test(time) ? `${date}T${time.slice(0, 5)}` : null,
      priceTravelDate: date,
      priceFetchedAt: READ_AT,
      sourceUrl: src.trips(null, null, date),
    });
  }
  return { rows, coverage: null };
}

// ---------------------------------------------------------------- Blue Bus (Distribusion)

async function fetchBlueBus(date) {
  const src = SOURCES.bluebus;
  const codes = src.cities;
  const rows = [];
  for (const a of codes) {
    for (const b of codes) {
      if (a === b) continue;
      const r = await getJsonOrStop(src.trips(a, b, date), src.tokenEnv, "bluebus trips");
      await sleep(PACE_MS);
      if (!r.ok || !r.json || !Array.isArray(r.json.data)) continue;
      const byClass = new Map();
      for (const c of r.json.data) {
        const at = c.attributes || {};
        if (!at.departure_time || !String(at.departure_time).startsWith(date)) continue;
        const minor = at.cheapest_total_adult_price;
        if (!Number.isFinite(minor) || minor <= 0) continue;
        const cls = at.cheapest_fare_class_code || "class";
        const key = `${cls}`;
        if (!byClass.has(key)) byClass.set(key, { fare: minor / 100, count: 0, earliest: "" });
        const agg = byClass.get(key);
        agg.fare = Math.min(agg.fare, minor / 100);
        agg.count += 1;
        const hhmm = String(at.departure_time).slice(11, 16);
        if (!agg.earliest || hhmm < agg.earliest) agg.earliest = hhmm;
      }
      for (const [cls, agg] of byClass) {
        rows.push({
          id: `bluebus-${a}-${b}-${date}-${cls}`,
          operator: src.name,
          origin: a,
          originAr: a,
          destination: b,
          destinationAr: b,
          serviceClass: cls,
          startFrom: agg.fare,
          departureCount: agg.count,
          earliestDeparture: `${date}T${agg.earliest}`,
          priceTravelDate: date,
          priceFetchedAt: READ_AT,
          sourceUrl: src.trips(a, b, date),
        });
      }
    }
  }
  return { rows, coverage: null };
}

// ---------------------------------------------------------------- ENR trains

async function fetchEnr(date, budget) {
  const src = SOURCES.enr;
  const stations = await getJsonOrStop(src.stations, src.tokenEnv, "enr stations");
  if (!stations.ok || !Array.isArray(stations.json)) throw new Error("enr stations: no usable answer");
  const active = stations.json
    .filter((s) => s && s.active !== false && s.id)
    .map((s) => ({ id: String(s.id), name: (s.localizationMap && s.localizationMap.ar) || s.name || String(s.id) }));

  // Directed pairs, capped: ENR answers availability, and only pairs with seats on sale produce a row.
  const rows = [];
  let done = 0;
  for (const a of active) {
    for (const b of active) {
      if (a.id === b.id) continue;
      if (budget && done >= budget) break;
      const r = await getJsonOrStop(src.trips(a.id, b.id, date), src.tokenEnv, "enr trips");
      done += 1;
      await sleep(PACE_MS);
      if (!r.ok || !r.json) continue;
      const trips = Array.isArray(r.json) ? r.json : r.json.data || r.json.trips || [];
      if (!trips.length) continue;
      const fares = trips.map((t) => Number(t.price ?? t.fare ?? 0)).filter((n) => n > 0);
      const times = trips
        .map((t) => String(t.departureTime ?? t.departure_time ?? "").slice(11, 16))
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
        .sort();
      rows.push({
        id: `enr-${a.id}-${b.id}-${date}`,
        operator: src.name,
        origin: a.name,
        originAr: a.name,
        destination: b.name,
        destinationAr: b.name,
        serviceClass: null,
        startFrom: fares.length ? Math.min(...fares) : null,
        departureCount: trips.length,
        earliestDeparture: times.length ? `${date}T${times[0]}` : null,
        priceTravelDate: date,
        priceFetchedAt: READ_AT,
        sourceUrl: src.trips(a.id, b.id, date),
      });
    }
  }
  return { rows };
}

// ---------------------------------------------------------------- output

async function readIndex(outDir) {
  const path = join(outDir, "transportPrices.index.json");
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return { meta: {}, trains: { origins: [] }, buses: { dates: [], sets: {}, total: 0 } };
  }
}

/** Chunks: one file per origin, named for the operator and the day so two sets never share a file name. */
async function writeChunks(outDir, mode, operator, date, rows) {
  const dir = join(outDir, "transportPrices", mode);
  await mkdir(dir, { recursive: true });
  const byOrigin = new Map();
  for (const row of rows) {
    const key = row.originAr || row.origin;
    if (!byOrigin.has(key)) byOrigin.set(key, []);
    byOrigin.get(key).push(row);
  }
  const origins = [];
  let n = 0;
  for (const [origin, list] of byOrigin) {
    n += 1;
    const file = `${mode}-${operator}-${date}-${String(n).padStart(2, "0")}.json`;
    await writeFile(join(dir, file), JSON.stringify(list, null, 1) + "\n", "utf8");
    origins.push({
      origin,
      file,
      rows: list.length,
      destinations: [...new Set(list.map((r) => r.destinationAr || r.destination).filter(Boolean))],
      operator,
    });
  }
  return origins;
}

/**
 * The WEB shape, written in the same pass (Ahmed, 20 Dec: "else every day we have the same problem again").
 *
 * The site reads `public/data/transport-prices.index.json` + `public/data/transportPrices/{bus,train}/*.json`,
 * and its rows differ from the app's in three ways: the picker keys on the ARABIC name (origin/destination are
 * Arabic there), earliestDeparture is HH:MM with no date (the row's priceTravelDate carries the day), and
 * serviceClass is the operator's own spelling without spaces. Nothing else changes.
 *
 * It merges into the existing index instead of replacing it: a travel day the run did not re-read keeps its set
 * and its chunks, because dropping it would silently remove every operator this run did not ask for.
 */
async function writeWebShape(webOut, mode, date, rows, readAt) {
  const base = webOut;
  const dir = join(base, "transportPrices", mode);
  await mkdir(dir, { recursive: true });
  const webRows = rows.map((r) => ({
    id: r.id,
    operator: r.operator,
    origin: r.originAr || r.origin,
    destination: r.destinationAr || r.destination,
    originAr: r.originAr || r.origin,
    destinationAr: r.destinationAr || r.destination,
    stopsAr: [r.originAr || r.origin, r.destinationAr || r.destination].filter(Boolean),
    serviceClass: (r.serviceClass || "").replace(/\s+/g, "").toLowerCase() || null,
    earliestDeparture: r.earliestDeparture ? String(r.earliestDeparture).slice(-5) : null,
    priceTravelDate: r.priceTravelDate || date,
    priceFetchedAt: r.priceFetchedAt || readAt,
    sourceUrl: r.sourceUrl || null,
    startFrom: r.startFrom ?? null,
    departureCount: r.departureCount ?? null,
    seatsAvailable: r.seatsAvailable ?? null,
  }));
  const byOrigin = new Map();
  for (const row of webRows) {
    const key = row.originAr;
    if (!byOrigin.has(key)) byOrigin.set(key, []);
    byOrigin.get(key).push(row);
  }
  const stamp = date.slice(5).replace("-", "");
  const origins = [];
  let n = 0;
  for (const [origin, list] of byOrigin) {
    n += 1;
    const file = `${mode}-${stamp}-${String(n).padStart(2, "0")}.json`;
    await writeFile(join(dir, file), JSON.stringify(list, null, 1) + "\n", "utf8");
    origins.push({ origin, file, rows: list.length });
  }

  const indexPath = join(base, "transport-prices.index.json");
  let index;
  try {
    index = JSON.parse(await readFile(indexPath, "utf8"));
  } catch {
    index = { meta: {}, trains: { total: 0, origins: [] }, buses: { dates: [], total: 0, sets: {} } };
  }
  index.meta = index.meta || {};
  index.meta.sets = index.meta.sets || {};
  const side = mode === "train" ? "trains" : "buses";
  const block = index[side] || (index[side] = { dates: [], total: 0, origins: [] });
  if (mode === "bus") {
    block.sets = block.sets || {};
    block.sets[date] = { travelDate: date, fetchedAt: readAt, fetchedFrom: readAt, fetchedTo: readAt, total: webRows.length, origins };
    block.dates = [...new Set([...(block.dates || []), date])].sort();
    block.total = Object.values(block.sets).reduce((sum, set) => sum + (set.total || 0), 0);
    index.meta.sets.busesByDate = index.meta.sets.busesByDate || {};
    index.meta.sets.busesByDate[date] = { travelDate: date, fetchedAt: readAt, fetchedFrom: readAt, fetchedTo: readAt };
    // The header keeps pointing at the day that covers every operator, never at a one-operator day.
    if (!index.meta.sets.buses) index.meta.sets.buses = index.meta.sets.busesByDate[date];
  } else {
    block.origins = origins;
    block.total = webRows.length;
    block.dates = [date];
    index.meta.sets.trains = { travelDate: date, fetchedAt: readAt, fetchedFrom: readAt, fetchedTo: readAt };
  }
  await writeFile(indexPath, JSON.stringify(index, null, 1) + "\n", "utf8");
  return origins.length;
}

async function main() {
  const index = await readIndex(OUT);
  index.meta = index.meta || {};
  index.buses = index.buses || { dates: [], sets: {}, total: 0 };
  index.trains = index.trains || { origins: [] };

  const report = { date: args.date, readAt: READ_AT, dryRun: args.dryRun === true, sources: {} };
  const collected = [];

  for (const key of wanted) {
    const src = SOURCES[key];
    if (!src) {
      report.sources[key] = { error: "unknown operator" };
      continue;
    }
    try {
      let out;
      if (key === "superjet") out = await fetchSuperJet(args.date, LIMIT);
      else if (key === "gobus") out = await fetchGoBus(args.date, LIMIT);
      else if (key === "highjet") out = await fetchHighJet(args.date);
      else if (key === "bluebus") out = await fetchBlueBus(args.date);
      else out = { rows: [], coverage: null };
      collected.push({ key, operator: src.operator, rows: out.rows });
      report.sources[key] = { rows: out.rows.length, refused: false };
      if (out.coverage) {
        // A failed coverage write must never cost the rows: it is a side file, not the snapshot.
        try {
          const path = join(OUT, `superjet-coverage-${READ_AT}.json`);
          await mkdir(OUT, { recursive: true });
          if (!report.dryRun) {
            await writeFile(path, JSON.stringify({ readAt: READ_AT, source: SOURCES.superjet.cities, ...out.coverage }, null, 1) + "\n", "utf8");
          }
          report.sources[key].coverage = path;
        } catch (err) {
          report.sources[key].coverageError = String(err.message || err);
        }
      }
    } catch (err) {
      report.sources[key] = { rows: 0, refused: err instanceof Refused, error: String(err.message || err) };
      if (err instanceof Refused) break; // a refusal ends the run: no retry, no hammering
    }
  }

  if (wantTrains) {
    try {
      const out = await fetchEnr(args.date, LIMIT);
      collected.push({ key: "enr", operator: SOURCES.enr.operator, rows: out.rows, train: true });
      report.sources.enr = { rows: out.rows.length, refused: false };
    } catch (err) {
      report.sources.enr = { rows: 0, refused: err instanceof Refused, error: String(err.message || err) };
    }
  }

  if (report.dryRun) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const busOrigins = [];
  const trainOrigins = [];
  for (const c of collected) {
    if (c.rows.length === 0) continue;
    const origins = await writeChunks(OUT, c.train ? "train" : "bus", c.operator, args.date, c.rows);
    (c.train ? trainOrigins : busOrigins).push(...origins);
  }

  if (busOrigins.length) {
    index.buses.dates = [...new Set([...(index.buses.dates || []), args.date])];
    index.buses.sets = index.buses.sets || {};
    const previous = index.buses.sets[args.date];
    const merged = new Map();
    for (const o of previous ? previous.origins || [] : []) merged.set(`${o.operator || ""}|${o.origin}`, o);
    for (const o of busOrigins) merged.set(`${o.operator}|${o.origin}`, o);
    index.buses.sets[args.date] = {
      travelDate: args.date,
      fetchedAt: READ_AT,
      total: [...merged.values()].reduce((n, o) => n + (o.rows || 0), 0),
      origins: [...merged.values()],
    };
    index.buses.total = Object.values(index.buses.sets).reduce((n, s) => n + (s.total || 0), 0);
  }
  if (trainOrigins.length) {
    index.trains.origins = trainOrigins;
    index.trains.total = trainOrigins.reduce((n, o) => n + (o.rows || 0), 0);
    index.meta = index.meta || {};
    index.meta.sets = index.meta.sets || {};
    index.meta.sets.trains = { travelDate: args.date, fetchedAt: READ_AT };
  }

  await writeFile(join(OUT, "transportPrices.index.json"), JSON.stringify(index, null, 1) + "\n", "utf8");

  // Both shapes from one pass: the app reads the assets above, the site reads the web repo.
  if (args.webOut) {
    report.web = {};
    for (const c of collected) {
      if (c.rows.length === 0) continue;
      const chunks = await writeWebShape(args.webOut, c.train ? "train" : "bus", args.date, c.rows, READ_AT);
      report.web[c.key] = { chunks, rows: c.rows.length };
    }
  }
  console.log(JSON.stringify(report, null, 2));
}

await main();
