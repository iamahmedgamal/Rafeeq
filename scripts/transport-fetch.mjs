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

import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripRetailerId } from '../src/utils/sourceQuery.js'
import { expectedBusOperators } from './busOperators.mjs'
import { defaultTravelDay, syncDayCopies, syncBusOpeningHeader } from './dayRecords.mjs'
import { createGate, knownGoBusPairs, planGoBusPairs, GOBUS_PER_MINUTE } from './gobusPlan.mjs'
import { COMPLETE_SHARE as DAY_COMPLETE_SHARE, BUS_ASSETS_FLOOR, markDaysComplete, baselineOf, setBaseline, markBaselineSeed } from './dayBaseline.mjs';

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
    // The route endpoint is what names a trip's stops: each route lists its route_stop_ids with their names and their
    // order, and the trips answer only sends those ids (boarding_stop_name is null on every trip - 20 Dec 2026).
    routes: "https://www.new.highjet-eg.com/api/routes.php",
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
    /**
     * The codes are identifiers, not names: writing EGCAI into originAr put a distributor's code where the screen
     * prints a station. The Arabic names are the app's own words for those three cities.
     */
    citiesAr: { EGCAI: "القاهرة", EGALE: "الإسكندرية", EGHRG: "الغردقة" },
    /**
     * The link a person can open and check. The query that produced the price is recorded beside it in `dataSource`:
     * Distribusion is a distributor, not the operator, so its API is the read and the timetable page is the source.
     */
    timetable: "https://booking.bluebus.com.eg/guides/blue-bus-timetable",
    tokenEnv: null,
  },
  enr: {
    name: "ENR",
    operator: "enr",
    // Two different lists, for two different jobs, and confusing them is what makes the read impossible:
    //  - `origins` (?type=0) is the 39 main stations the pair loop walks: 39 x 38 = 1,482 pairs.
    //  - `catalogue` (no filter) is every station, 4,058 of them, and its only job is NAMING the stops of a journey.
    // Walking every pair of the catalogue is 4,058 x 4,057 = 16.5 million requests - 48 days at the pace this script
    // keeps. "Full coverage" for the trains means the 39 origins, never every station (Ahmed, 20 Dec 2026).
    origins: "https://obs.enr.gov.eg/api/v1/serviceTripPoints/obsStations?type=0",
    catalogue: "https://obs.enr.gov.eg/api/v1/serviceTripPoints/obsStations",
    // skip_places_information=false: the answer carries the journey's own stops, in order, as station ids. With it
    // true the route collapses to from/to and the search screen loses every intermediate station.
    trips: (from, to, date) =>
      `https://obs.enr.gov.eg/api/v1/tickets/search?from=${from}&to=${to}&departureDate=${date}` +
      `&transfers=false&with_reservations=true&without_reservations=false&skip_places_information=false&project=enr`,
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
// True only when this file is the program being run. A test imports the pure helpers above, and importing must not
// start a network read or exit on a missing --date.
const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]);
if (RUNNING && (!args.date || !/^\d{4}-\d{2}-\d{2}$/.test(args.date))) {
  console.error("--date YYYY-MM-DD is required (the travel date the fares are for)");
  process.exit(2);
}
// The index carries today and tomorrow. A past day is refused here rather than read and thrown away, so a wrong
// --date cannot publish a thin day that no screen marks as thin (Ahmed, 20 Dec 2026).
//
// Except a gap repair: a published day can be short (2026-12-27 went out with 67 of 90 origins and nobody noticed), and
// the only way to make it whole is to ask the origins it is missing. A gap read of a past day writes the day it repairs
// and nothing else, and the publish step still decides whether it may go out (main, 29 Dec 2026).
const PAST_DAY_GAP_REPAIR = String(args.readKind || "").trim() === "gap" && Boolean(String(args.origins || "").trim());
if (RUNNING && !PAST_DAY_GAP_REPAIR && args.date < new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())) {
  console.error(`--date ${args.date} has passed: the index carries today and tomorrow only, and a past day cannot be read whole`);
  process.exit(2);
}
const OUT = args.out ? args.out : join(REPO, "app/src/main/assets/data");
// Read per request, not once: the workflow passes --pace 400 and a test sets TRANSPORT_PACE_MS=0, so neither has to
// win at module-load time.
const paceMs = () => Number(args.pace ?? process.env.TRANSPORT_PACE_MS ?? 250);
const LIMIT = Number(args.limit ?? 0);
// Go Bus's breaker: after this many pairs, a refusal rate above the second number stops the pass instead of grinding
// through the rest of the network at a backoff per pair.
// 20, not 100 (main, 28 Dec 2026): at ~7.5 s per refused pair a 100-pair sample is twelve minutes spent before the
// breaker is even allowed to decide, and the whole point of it is to stop early.
const GOBUS_BREAKER_SAMPLE = 20;
// The probe before the network. Go Bus answers 200 with an empty list for a date it has not published yet, so a run
// that walks all 3,192 pairs learns nothing for twenty-eight minutes. Twenty pairs spread over twenty origins decide it
// in about ten seconds: no trips anywhere means nothing to read yet, and the day is marked as missing the operator
// instead of spending the night on it (main, 28 Dec 2026: «النبضة تقرر بسرعة»).
const GOBUS_PROBE_PAIRS = 20;
// Only a network worth walking gets a probe. Below this many origins the whole pass is cheaper than deciding whether
// to do it, and a two-station stub in a test should see exactly the requests it always saw.
const GOBUS_PROBE_MIN_ORIGINS = 10;
// 0.8, not 0.5 (main, 29 Dec 2026): the breaker opened on 12 refusals out of the first 20 pairs, and every one of
// those twelve answered on the deferred round - the source was under load for a minute, not closed. The pass had already
// stopped, so 40 of Go Bus's 57 origins were never asked and the day came back with 458 rows instead of ~996. A breaker
// is for a shut door, and a shut door refuses nearly everything: 1,205 of 1,512 pairs on 27 Dec 2026. Three in five is
// a bad minute.
const GOBUS_BREAKER_RATE = 0.8;
// A refusal is a window, not a verdict (main, 28 Dec 2026: «الرفض يتعاد مش يوقف … رن بيموت على شباك بيضيّع اليوم كله»).
// Measured the same evening: the pair Go Bus had just refused answered HTTP 200 in 0.82 s ten minutes later. So the
// breaker stops ASKING for the moment instead of ending the read: the rest of the operator's pass is deferred, and the
// deferred pairs come back after 5, 15 and 30 minutes inside the same run.
// Read when the pass runs, not when the module loads: the waits are a knob a test can set to zero, and a module-level
// constant would make that test sleep for fifty minutes.
// 2s, 8s, 30s on a 500 (main, 29 Dec 2026): the ladder that was measured the same day against go-bus.com's own 500s was
// 2/6/15, and a pair that came back 200 on the next ask after 500 twice proves the source is only under load - the third
// wait is what carries a pair past a bad minute. A test sets it to 0/0/0, so it is read per request like the pace.
const gobusBackoff = () => String(process.env.GOBUS_BACKOFF_MS || "2000,8000,30000")
  .split(",").map((m) => Number(m)).filter((m) => Number.isFinite(m) && m >= 0);
const gobusRetryWaits = () => String(process.env.GOBUS_RETRY_WAITS_MIN || "5,15,30")
  .split(",").map((m) => Number(m)).filter((m) => Number.isFinite(m) && m >= 0);
// The retries must not outlive the day: past this much of the run the remaining pairs stay refused and the day is
// recorded short, instead of the run sleeping through the 23:30 Cairo ceiling.
const gobusRetryBudgetMs = () => Number(process.env.GOBUS_RETRY_BUDGET_MS || 100 * 60 * 1000);
// The pass stops itself before the step does (main, 29 Dec 2026: «أى step بيعدّى ٩٠ دقيقة لازم يتقسّم — مش تستنى السقف
// ١٥٠ ويقتله»). On that day the core pass ran for 150 minutes, the step was killed mid-write, and the gate that followed
// found the day's own chunk files half-written (`bus-1229-*.json does not parse`, 500 problems). A killed process leaves
// a tree nobody can read; a pass that stops at its own clock leaves a day that is short and says so. 75 minutes, because
// the deferred rounds still need room inside the same step.
const gobusPassBudgetMs = () => Number(process.env.GOBUS_PASS_BUDGET_MS || 75 * 60 * 1000);
// Exploring pairs that have never carried a trip stops earlier: it is worth minutes that are spare, not the day's.
const gobusExploreBudgetMs = () => Math.min(gobusPassBudgetMs(), Number(process.env.GOBUS_EXPLORE_BUDGET_MS || 60 * 60 * 1000));
// The gate is on for the program and off for an import: a test that stubs the network must not wait real minutes.
const gobusPerMinute = () => Number(process.env.GOBUS_PER_MINUTE ?? (RUNNING ? GOBUS_PER_MINUTE : 0)) || 0;
// A targeted pass: read only these origins (Arabic name, English name or station id) instead of the whole network.
// The full Go Bus network is 3,192 pairs and about an hour at 400ms; a day that came back 25 origins short needs
// those 25 origins and their lines, not another hour of everything. Empty means the whole network, as before.
const ORIGINS_WANTED = String(args.origins || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
// core | tail: what a limited Go Bus pass means. `core` (the default) is the day's own yardstick; `tail` is the
// weekly read of the stations beyond it, which never decides `complete` (main, 27 Dec 2026).
// parseArgs camelCases the flags (`--read-kind` becomes `readKind`), and for a year this line read
// the hyphenated key - always undefined - so the kind was always "core" and the weekly tail pass was reading as a
// core pass. Found on 29 Dec 2026 while wiring the gap pass, which is how the guard below it also never fired.
const READ_KIND_RAW = String(args.readKind || "core").trim();
// `core` is the stations the day is judged on, `tail` the ones beyond them, and `gap` is a repair pass over exactly the
// origins the day is missing. They are three different claims about a read, so they are three different kinds rather
// than one kind with a flag: a gap pass must not overwrite the operator's core count with the number it happened to
// ask (main, 29 Dec 2026: «اسأل الفجوة بس»).
const READ_KIND = READ_KIND_RAW === "tail" ? "tail" : READ_KIND_RAW === "gap" ? "gap" : "core";
// The moment of the read, with its time and offset - not a date and not the travel date. `priceFetchedAt` answers
// "which day did we see this", `priceTravelDate` answers "which day is it for", and a single field cannot do both: the
// 21 December rows carried 2026-12-21 as their fetch time, which is a day that had not happened yet.
const READ_AT = args.readAt || new Date().toISOString();
// The DAY of that moment, in the reader's zone. A row's `priceFetchedAt` is a bare date because the price label prints
// "read on <day>" and routePriceValid refuses anything longer, while the moment itself rides in `priceFetchedAtIso`.
// The 20 December run wrote the moment into the date field, so every row it wrote showed no price line at all.
const CAIRO_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });
const asReadDay = (value) => {
  const text = String(value || "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const when = new Date(text);
  if (!Number.isNaN(when.getTime())) return CAIRO_DAY.format(when);
  return text.slice(0, 10) || READ_AT.slice(0, 10);
};
const asReadMoment = (value) => (/T/.test(String(value || "")) ? String(value) : null);

// The index carries today and tomorrow, never a day that has passed (Ahmed, 20 Dec 2026). A past day cannot be read
// whole - Blue Bus refuses past dates and High Jet answers 422 - so publishing one would put a thin day on the screen
// with no mark saying it is thin. Today is marked as running where it is shown; yesterday carries no such mark.
const todayCairo = () => CAIRO_DAY.format(new Date());

/**
 * Rewrite the index's own prose and scalar dates from the sets it actually carries.
 *
 * These fields used to be written once by hand and left: meta.dateScope said "the only bus day held, 2026-12-19",
 * meta.travelDateBuses said the same, and the buses and trains were 20 and 21 December. A claim about the file, kept
 * beside a file that has moved, is the same defect as a sha256 taken from another copy - so it is generated from the
 * sets on every write instead of being remembered (Ahmed, 20 Dec 2026).
 */
export function refreshIndexNotes(index, today = todayCairo()) {
  const busDays = [...(index?.buses?.dates || [])].sort();
  const trainDays = Object.keys(index?.meta?.sets?.trainsByDate || {}).sort();
  const busText = busDays.length ? busDays.join(", ") : "none";
  const trainText = trainDays.length ? trainDays.join(", ") : "none";
  const newestTrain = trainDays.length ? index.meta.sets.trainsByDate[trainDays[trainDays.length - 1]] : null;
  const meta = (index.meta = index.meta || {});
  syncBusOpeningHeader(index, today);
  // 22 Dec 2026, the same rule for trains: the scalar is the day the section opens on, so it is today when the index
  // holds today and the newest day otherwise. It used to be the newest train day unconditionally, which made the two
  // scalars name different days in the same file - 22 for buses, 23 for trains - and every reader that trusts the
  // scalar opened the trains section on tomorrow (Ahmed's ruling: the default is today for both).
  const trainDefault = defaultTravelDay(trainDays, today) || newestTrain?.travelDate || "";
  meta.travelDateTrains = trainDefault;
  meta.fetchedAtTrains = (index?.meta?.sets?.trainsByDate?.[trainDefault] || newestTrain || {}).fetchedAt || "";
  meta.dateScope =
    `This file holds one bus set per travel date (${busText}) and one train set per travel date (${trainText}). ` +
    "A day that has passed is removed with its chunk files: a past day cannot be read whole, so it is not published. " +
    "The picker selects the day and the default is today when the index holds today.";
  meta.dateNote =
    `مجموعة أتوبيسات لكل يوم سفر (${busText}) ومجموعة قطارات لكل يوم سفر (${trainText}). ` +
    "أي يوم بيعدّي بيتشال مع ملفاته: اليوم اللي فات مش بيتقري كامل، فمش بيتنشر. القائمة بتختار اليوم، والافتراضي النهاردة لما يكون في الملف.";
  // 21 Dec 2026: a note written for one travel day described that day long after the file stopped holding it - the
  // index claimed «one set, and not a replacement for the other days» about a day that is not there at all. A note
  // belongs to a day; when the day leaves the file, the note leaves with it.
  const heldDays = new Set([...busDays, ...trainDays]);
  const DAY_SCOPED_NOTES = { bus1212Note: "2026-12-12", busCoverage1212Note: "2026-12-12" };
  for (const [key, day] of Object.entries(DAY_SCOPED_NOTES)) if (!heldDays.has(day)) delete meta[key];
  // 26 Dec 2026: this sentence said «والهيدر بيوصف أحدث يوم محمول» and then named meta.travelDateTrains, which is the
  // day the section OPENS on - the 26th while the 27th was held, so it promised the newest day and named the older
  // one. The day is right (the section opens on today when today is held, and openingHeaders re-points the header at
  // it); the words were wrong. They describe the rule now instead of claiming a day they do not name.
  meta.trainsNote =
    `قطارات: ${trainText}. كل سِت بيسمّي ملفاته وصفوفه، والهيدر بيشير لليوم اللي القسم بيفتح عليه (${meta.travelDateTrains}): النهاردة لو محمول، وإلا أحدث يوم محمول.`;
  // 23 Dec 2026: the refresh can stop without an error - a missed dispatch, a dead scheduler - and until now the only
  // sign was a day that stayed the same. This is the sign in the product: the moment the last read finished, taken from
  // the sets themselves (never typed), so a screen can say "these numbers are 27 hours old" instead of showing an old
  // day as if it were today's.
  const readStamps = [
    ...busDays.map(day => index?.buses?.sets?.[day]?.readFinishedAt),
    ...trainDays.map(day => index?.meta?.sets?.trainsByDate?.[day]?.readFinishedAt),
  ].map(value => Date.parse(String(value || ''))).filter(Number.isFinite)
  // The sets carry their stamps in two formats (one with a Z, one with +00:00), so the newest is the largest instant,
  // written back as one ISO string rather than whichever string sorts last.
  meta.readFinishedAt = readStamps.length ? new Date(Math.max(...readStamps)).toISOString() : '';
  if (index.buses && index.buses.note) {
    index.buses.note =
      `one bus set per travel date (${busText}), each carrying its own origins and files; a row never appears under a ` +
      "date it was not read for. The scalar pair names the opening day: today if held, otherwise the newest held day. " +
      "A same-day read before 10:00 is partial (measured on 2026-12-16: a 07:15 read returned no trips, a 09:43 re-read " +
      "of the same 75 origin-destination pairs returned trips on 38 of them).";
  }
  // One meaning for `total` in both kinds: every row the file carries, summed over its days. `trains.total` used to be
  // the header day alone while `buses.total` was the sum, so the same field meant two things in one document and any
  // screen printing it as "all the rows" was 9,919 short (Ahmed, 20 Dec 2026). A day's own count is sets[day].total.
  const trainSum = trainDays.reduce((n, day) => n + (Number(index.meta.sets.trainsByDate[day]?.rows) || 0), 0);
  if (index.trains) {
    index.trains.total = trainSum;
    if (index.trains.note) {
      index.trains.note =
        // 26 Dec 2026: the day in this sentence and the three numbers after it came from two different days. The
        // label used meta.travelDateTrains (the day the section OPENS, which is today whenever today is held) while
        // the rows, the origin count and the read date came from newestTrain (the NEWEST day). When the two days
        // differ the sentence read «أحدث يوم 26: 19913 صفًّا» about the 27th's 19,913 rows and the 26th's 19,879. One
        // day owns the whole clause now: the newest day, because that is what «أحدث يوم» says.
        `قطارات: ${trainText} — ${trainSum} صفًّا في الملف. أحدث يوم ${newestTrain?.travelDate || ""}: ` +
        `${Number(newestTrain?.rows) || 0} صفًّا على ${Array.isArray(newestTrain?.files) && newestTrain.files.length ? newestTrain.files.length : (index.trains.origins || []).length} نقطة قيام، قراءة ${newestTrain?.fetchedAt || ""}.`;
    }
  }
  // Notes that described the content of the file as it was on the day someone wrote them. Each is now derived from the
  // sets, so it cannot describe a day, a count or a set that has left (Ahmed, 20 Dec 2026: one number lives, the rest
  // are generated from it).
  meta.busSetsNote =
    `الأتوبيسات: مجموعة لكل يوم سفر (${busText}). كل مجموعة بنقاط قيامها وملفاتها وصفوفها، وtotal في الفهرس مجموع الأيام. ` +
    "بنقرا يوم بكرة مش النهاردة بس: قراية تاريخ اليوم نفسه الصبح بتمسك الجدول قبل ما المشغّل يكمّل نشره.";
  meta.goBusNote =
    "Go Bus: الأجرة بالجنيه كما تُعرض للراكب، وأسماء المحطات من قائمة المشغّل نفسه. الأعداد في المجموعة نفسها مش في السطر ده.";
  meta.collapseNote =
    "صف واحد لكل زوج ودرجة: الانطلاقات محفوظة في departureCount، وأول انطلاق في earliestDeparture، وأقل سعر في startFrom. الأعداد بتتقرا من المجموعة.";
  meta.destinationsNote =
    "قوائم الوجهات مش في الفهرس: بتتقرا من صفوف الملف نفسه بعد ما يتحمل، فمفيش نسختين ممكن يختلفوا. الفهرس فيه المشغل ونقاط القيام وملفاتها بس.";
  // Super Jet's note opened with a row count for one travel date, and that date is no longer in the file. The method
  // behind it is worth keeping; the numbers belong to the set, not to a sentence that nobody regenerates.
  meta.superjetNote =
    "Super Jet: صف واحد لكل زوج محطات × درجة، من محرّك الحجز بتاع المشغّل نفسه (superjet-eg.com/api/booking/search-trips، من غير مفتاح). " +
    "الانطلاقات محفوظة في departureCount، والدرجات زي ما المصدر بيسميها، وVIP مش مستبعد لأن المصدر بينشر سعره. " +
    "مفيش أسماء محطات إنجليزي عند المصدر، فالصفوف فيها originAr/destinationAr/stopsAr بس ومفيش اسم مخترع. " +
    "الأعداد في المجموعة نفسها، مش في السطر ده.";
  return index;
}

/**
 * Drop every day older than today from an index, and keep the header pointing at a day the index still carries.
 *
 * A day that was never published is never dropped. On 29 Dec 2026 a run reading 2026-12-30 pruned 2026-12-29 - a day
 * that had never reached the site - and took its forty-five files with it, so the day users were looking at had no rows
 * anywhere but the git history (main, 29 Dec 2026: «الـcheckpoint ممنوع يمسح ملفات أى يوم لسه ماتنشرش … يتفرض فى
 * الكود مش فى نيّتك»). `publishedDays` is what main serves; when it is not given, nothing is pruned at all, because
 * not knowing what is published is a reason to keep, not a reason to delete.
 */
/** The days main serves, named by the run (PUBLISHED_DAYS). Null means unknown, and unknown keeps everything. */
export function publishedDaySet(value = process.env.PUBLISHED_DAYS) {
  const names = String(value || "").split(",").map((d) => d.trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  return names.length ? new Set(names) : null;
}

export function prunePastDays(index, today = todayCairo(), { publishedDays = null } = {}) {
  if (!index || typeof index !== "object") return index;
  // A caller that does not name the published days gets the old behaviour - its own index is taken as published. The
  // fetcher never relies on that: both of its write paths pass the list the run read from main, and a test holds them
  // to it, because the index a checkpoint writes is exactly the one whose days are NOT necessarily published.
  const published = publishedDays || new Set(Object.keys(index.buses?.sets || {}));
  const keep = days => (Array.isArray(days) ? days : []).filter(day => String(day) >= today || !published.has(String(day)));
  const buses = index.buses;
  if (buses && buses.sets && typeof buses.sets === "object") {
    const dates = keep(buses.dates && buses.dates.length ? buses.dates : Object.keys(buses.sets));
    const sets = {};
    for (const day of dates) if (buses.sets[day]) sets[day] = buses.sets[day];
    buses.dates = dates.filter(day => sets[day]);
    buses.sets = sets;
    buses.total = Object.values(sets).reduce((n, set) => n + (Number(set?.total) || 0), 0);
  }
  const meta = index.meta || {};
  if (meta.sets?.busesByDate) {
    const kept = {};
    for (const [day, entry] of Object.entries(meta.sets.busesByDate)) if (day >= today || !published.has(day)) kept[day] = entry;
    meta.sets.busesByDate = kept;
  }
  if (meta.sources) {
    const kept = {};
    for (const [day, marks] of Object.entries(meta.sources)) if (day >= today || !published.has(day)) kept[day] = marks;
    meta.sources = kept;
  }
  if (meta.sets?.trainsByDate) {
    const kept = {};
    for (const [day, entry] of Object.entries(meta.sets.trainsByDate)) if (day >= today || !published.has(day)) kept[day] = entry;
    meta.sets.trainsByDate = kept;
  }
  // The train header for one day, in one place: the buses header and this one have to name the same day (Ahmed,
  // 25 Dec 2026 - the index carried trains for 26 Dec and buses for 25 Dec), so both the first pass and the
  // reconciliation below go through here.
  // Built from the dated set's own files, never from trains.sets[day].origins: those entries carry the sha256 of the
  // read that first wrote them, and the header must describe the bytes the index ships now (checked against the file
  // by check-transport-snapshot).
  const setTrainHeader = (day) => {
    const set = meta.sets?.trainsByDate?.[day] || {};
    const header = (set.files || []).map(f => ({ origin: f.originAr || f.origin, file: f.name, rows: f.rows, sha256: f.sha256 }));
    index.trains.origins = header.filter(o => o && o.file);
    // trains.total means every row the file carries, summed over its dated sets - the same meaning buses.total has
    // (check-transport-snapshot enforces it). The header names one day's files; the total is not that day's count.
    const dated = Object.values(meta.sets?.trainsByDate || {});
    index.trains.total = dated.length
      ? dated.reduce((n, d) => n + (Number(d?.rows) || 0), 0)
      : (Number(set.rows) || index.trains.origins.reduce((n, o) => n + (Number(o.rows) || 0), 0));
    if (meta.sets?.trains) {
      meta.sets.trains = { travelDate: day, fetchedAt: set.fetchedAt || "", fetchedFrom: set.fetchedFrom || "", fetchedTo: set.fetchedTo || "", ...(set.fetchedAtIso ? { fetchedAtIso: set.fetchedAtIso } : {}) };
    }
    if (index.trains.note) index.trains.note = `قطارات ${day}: ${index.trains.total} صفًّا على ${index.trains.origins.length} نقطة قيام، قراءة ${set.fetchedAt || ''} من obs.enr.gov.eg.`;
  };
  if (index.trains && typeof index.trains === "object") {
    const dates = keep(index.trains.dates || []);
    if (Array.isArray(index.trains.dates)) index.trains.dates = dates;
    if (index.trains.sets && typeof index.trains.sets === "object") {
      // The same rule as every other day map: a passed day goes only when it reached the site. This one ignored the list
      // and dropped every past day it held (29 Dec 2026).
      const kept = {};
      for (const [day, entry] of Object.entries(index.trains.sets)) if (String(day) >= today || !published.has(String(day))) kept[day] = entry;
      index.trains.sets = kept;
    }
    // The header names one day's files, so it has to name a day the index still carries. Left pointing at a pruned day
    // it would name files that are no longer published, which is the defect the bundle sync exists for.
    const kept = Object.keys(meta.sets?.trainsByDate || {}).sort();
    if (!kept.length) {
      index.trains.origins = [];
      index.trains.total = 0;
      if (meta.sets?.trains) meta.sets.trains = { travelDate: "", fetchedAt: "", fetchedFrom: "", fetchedTo: "" };
    } else {
      setTrainHeader(kept[kept.length - 1]);
    }
  }
  syncBusOpeningHeader(index, today);
  // One day in the file, not two: when the trains carry the day the buses header names, the train header moves to it,
  // so a reader that compares the two headers never sees 26 and 25 in the same index (Ahmed, 25 Dec 2026). The
  // assertion that they are equal lives in scripts/check-transport-live.mjs.
  if (index.trains && typeof index.trains === "object" && meta.sets?.buses?.travelDate && meta.sets?.trainsByDate?.[meta.sets.buses.travelDate]) {
    if (meta.sets?.trains?.travelDate !== meta.sets.buses.travelDate) setTrainHeader(meta.sets.buses.travelDate);
  }
  refreshIndexNotes(index, today);
  return index;
}
// When this run started reading. A set carries both ends of its read, because "when did we see this" is a moment and
// a date cannot answer it: the 21 December rows shipped with the travel date as their fetch time, which was a day
// that had not happened yet (Ahmed, 20 Dec 2026).
// The same instant as READ_AT, not a second look at the clock: every source mark carries READ_AT, and on 31 Dec 2026 the
// two were one millisecond apart, so the gate refused 1,389 good rows for «starting» after their own oldest source.
const READ_STARTED_AT = READ_AT;
const wantTrains = args.trains === true || String(args.operators || "").split(",").includes("enr");
const wanted = String(args.operators || "superjet,gobus,highjet,bluebus")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .filter((s) => s !== "enr");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// How often a long source hands what it has to the writer. A single operator can be 2,700 pairs (Super Jet), so a
// checkpoint that only fires when it finishes is a checkpoint that never fires for the operator that needs it most.
const FLUSH_EVERY = 300;
// A set holding less than this share of the widest day is a partial read, and nothing opens on it by default.
const COMPLETE_SHARE = DAY_COMPLETE_SHARE;

// A network failure is asked again; a refusal is not. 27 Dec 2026: one network blip on the Go Bus network call (one
// attempt, 25s timeout, no retry) took the whole operator out of the day - `gobus network: no usable answer (HTTP 0)` -
// and the day was published without it, because a day with no earlier snapshot has no floor to fall under.
const NETWORK_ATTEMPTS = 3;
const NETWORK_BACKOFF_MS = 1_000;

/**
 * One HTTP GET. Returns {ok, status, json}. A refusal is reported, never retried; a network failure (fetch threw,
 * timed out, or the body was not JSON) is asked up to NETWORK_ATTEMPTS times with a doubling wait between them.
 * A dead network therefore costs at most three attempts per URL, and the source-level calls fail before any pair loop
 * starts, so a run cannot crawl through thousands of pairs on a network that is gone.
 */
export async function getJson(url, tokenEnv, options = {}) {
  const attempts = Number(options.attempts) > 0 ? Number(options.attempts) : NETWORK_ATTEMPTS;
  // A single number doubles from there; a list is the ladder itself. The list exists because 2/4/8 is the right shape
  // for a dead network and the wrong one for a source that answers 500 while it is under load: 2/6/15 measured on
  // 29 Dec 2026, where two of six pairs that answered HTTP 500 came back with rows on the next ask.
  const backoffList = Array.isArray(options.backoffMs) && options.backoffMs.length
    ? options.backoffMs.map((n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : 0))
    : null;
  const backoffMs = Number.isFinite(Number(options.backoffMs)) ? Number(options.backoffMs) : NETWORK_BACKOFF_MS;
  const waitFor = (attempt) => (backoffList ? (backoffList[attempt - 1] ?? backoffList[backoffList.length - 1] ?? 0) : backoffMs * 2 ** (attempt - 1));
  const headers = { Accept: "application/json", "User-Agent": "RafeeqSnapshot/1.0 (+transport prices)" };
  if (tokenEnv && process.env[tokenEnv]) headers.Authorization = `Bearer ${process.env[tokenEnv]}`;
  let last = { ok: false, status: 0, json: null };
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let res;
    if (options.gate) await options.gate.take();
    try {
      res = await fetch(url, { headers, signal: AbortSignal.timeout(25_000) });
      if (options.gate) options.gate.answered(res.ok);
    } catch (err) {
      last = { ok: false, status: 0, json: null, error: String(err && err.message ? err.message : err) };
      if (attempt < attempts && waitFor(attempt) > 0) await sleep(waitFor(attempt));
      continue;
    }
    if (!res.ok) {
      // A 5xx is the operator saying "not now", not "never": it is retried with the same backoff as a network failure.
      // 27 Dec 2026: a targeted Go Bus pass answered HTTP 500 to 1,205 of its 1,512 pairs, and a refusal retried zero
      // times is a day lost to a rate limit rather than to a real gap. 401/403/429 still stop the source at once
      // (getJsonOrStop), because those are the operator shutting the door, not a moment of load.
      // The first 200 characters of a refusal, because the status alone does not say what happened: 429 is pace, 403 is
      // headers, an HTML captcha page is a block, and a 200 with an empty timetable is the origin, not the door
      // (main, 29 Dec 2026: «سجّل سبب كل رفض، بالسنت … ممنوع تخمين السبب»).
      let refusalText = "";
      try { refusalText = (await res.text()).slice(0, 200); } catch { refusalText = ""; }
      last = { ok: false, status: res.status, json: null, text: refusalText };
      if (res.status >= 500 && attempt < attempts && waitFor(attempt) > 0) {
        await sleep(waitFor(attempt));
        continue;
      }
      return last;
    }
    try {
      return { ok: true, status: res.status, json: await res.json() };
    } catch (err) {
      last = { ok: false, status: 0, json: null, error: String(err && err.message ? err.message : err) };
      if (attempt < attempts && waitFor(attempt) > 0) await sleep(waitFor(attempt));
    }
  }
  return last;
}

class Refused extends Error {}

/**
 * A source that answered, but not for every station pair it asked about. Distinct from Refused: the operator did not
 * shut us out, so the rest of the day is still worth reading and the other operators still run - but the day is not
 * complete and the run must not report success for it. The message names the pairs, because "26 pairs did not answer"
 * with no names is a number nobody can act on (25 Dec 2026: 26 Go Bus origins came back empty and the step exited 0).
 */
class Unanswered extends Error {
  constructor(message, pairs = []) {
    super(message)
    this.pairs = pairs
  }
}

/**
 * A seat count from an answer, or null when the answer did not send one. `Number(null)` is 0 and `Number("")` is 0,
 * so a plain `Number.isFinite(Number(x))` turns "no number" into "zero seats left" - a zero read as fact.
 * A real 0 from the source stays 0: it means the operator reports no chair left on that departure, which is a fact
 * about the seat and not a missing number. Do not "fix" this the other way round.
 */
function seatsOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}


async function getJsonOrStop(url, tokenEnv, label, options = {}) {
  const r = await getJson(url, tokenEnv, options);
  // 401 and 403 are a shut door: the token is wrong or we are blocked, and asking again changes nothing. 429 and 503
  // are a window, so an operator that reads them pair by pair (Go Bus) can hand them back instead of stopping the
  // whole pass on the first one (main, 28 Dec 2026: «الرفض يتعاد مش يوقف»).
  const deferred = Array.isArray(options.deferStatuses) && options.deferStatuses.includes(r.status);
  if (!r.ok && !deferred && (r.status === 401 || r.status === 403 || r.status === 429)) {
    throw new Refused(`${label}: HTTP ${r.status} — stopping this source, no retry`);
  }
  return r;
}

// ---------------------------------------------------------------- Super Jet (the company's own API)

export async function fetchSuperJet(date, budget, onProgress = null) {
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
    await sleep(paceMs());
    if (onProgress && done % FLUSH_EVERY === 0) await onProgress(rows);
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
      const seats = ts.map((t) => seatsOrNull(t.available_seats)).filter((n) => n != null);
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
  // The operator's own sellable stations, counted from the list it publishes: 56 on 26 Dec 2026. Until this, Super
  // Jet's network was only ever a number someone had written once (meta.busesNetwork carried it, no read produced it),
  // so the day was judged against a station count nothing in the pipeline could confirm or update.
  return { rows, coverage: { cities: network, operator: src.operator }, network: { [src.name]: stationOf.size },
    networkNames: { [src.name]: [...new Set([...stationOf.keys()].map((key) => String(key).split('|').pop()))] } };
}

function canonicalClass(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "five stars" || v === "5 stars") return "5 stars";
  if (v === "royal" || v === "royal stars") return "Royal Stars";
  if (v === "vip") return "VIP";
  return String(raw || "").trim();
}

// ---------------------------------------------------------------- GoBus

/**
 * The regions endpoint's stations, as {id, nameAr, nameEn, from, to}. Pure, so a test can pin the field names:
 * the endpoint answers Code/NameA/NameE plus IsShowFromWeb_Cust_From/To, and reading the older Station_Id/
 * Station_Name names found zero stations and then zero trips - a silent zero that looked like "no trips that day".
 */
export function gobusStations(net) {
  const stations = [];
  const walk = (node) => {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node === "object") {
      // The regions endpoint answers {TripRegion_Code, Stations:[{Code, NameA, NameE, IsShowFromWeb_Cust_From/To}]}:
      // the old Station_Id/Station_Name names are gone, and walking for them found zero stations and then zero trips.
      // The Arabic and English names are different fields - putting the same string in both made every English name
      // an Arabic one - and the two sellable flags decide which stations a trip can start at and end at.
      const id = node.Code ?? node.Station_Id ?? node.station_id ?? node.id;
      const nameAr = node.NameA ?? node.Station_Name ?? node.station_name ?? node.name;
      const nameEn = node.NameE ?? node.Station_NameE ?? node.nameEn ?? nameAr;
      if (id != null && nameAr) {
        stations.push({
          id: String(id),
          nameAr: String(nameAr).trim(),
          nameEn: String(nameEn || nameAr).trim(),
          from: node.IsShowFromWeb_Cust_From !== false,
          to: node.IsShowFromWeb_Cust_To !== false,
        });
      }
      for (const v of Object.values(node)) if (v && typeof v === "object") walk(v);
    }
  };
  walk(net);
  return [...new Map(stations.map((s) => [s.id, s])).values()];
}

/**
 * The stations a targeted read is limited to. Pure, so a test can pin it: an origin is named by its Arabic name, its
 * English name or its id, and a name that matches nothing leaves an empty list rather than falling back to the whole
 * network - a targeted pass that silently read everything would look like it worked and take the hour anyway.
 */
export function filterGoBusOrigins(stations, origins) {
  const wanted = (origins || []).map((s) => String(s).trim()).filter(Boolean);
  if (!wanted.length) return stations;
  const set = new Set(wanted);
  return stations.filter((s) => set.has(s.nameAr) || set.has(s.nameEn) || set.has(String(s.id)));
}

// `readKind` says what a limited pass MEANS (main, 27 Dec 2026): a `core` pass is the stations the day is judged on,
// a `tail` pass is the stations beyond them, read weekly as an improvement. Both are subsets of the same network, so
// without this the tail would silently become the yardstick and a day could look whole with its core unread.
/**
 * What a probe of the network says about the day.
 *
 * Go Bus answers 200 with an empty list for a date it has not published yet, and a run that walks all 3,192 pairs for
 * that answer spends twenty-eight minutes learning nothing (28 Dec 2026: 142 rows over 2 of 57 origins). The probe asks
 * one pair per origin; if not one of them carries a trip, there is nothing to read yet, and the day is marked as
 * missing the operator rather than read again. A probe that finds even one trip says nothing and the read goes on, so a
 * thin-but-real day is never thrown away.
 */
export function gobusProbeVerdict({ probePairs = 0, answered = 0, refused = 0, trips = 0 } = {}) {
  if (!probePairs) return { stop: false };
  if (Number(trips) > 0) return { stop: false };
  // Every pair refused is the operator shutting the door, and that has to reach the caller as a refusal - it is not a
  // day the operator has nothing for, and it must not be recorded as one.
  if (Number(answered) === 0) return { stop: false };
  return {
    stop: true,
    absent: {
      why: "Go Bus published no trips for this day yet",
      evidence: { probePairs, answered, refused, trips: 0 },
    },
  };
}

export async function fetchGoBus(date, budget, onProgress = null, origins = [], readKind = "core", options = {}) {
  const src = SOURCES.gobus;
  const net = await getJsonOrStop(src.network, src.tokenEnv, "gobus network");
  if (!net.ok || !net.json) throw new Error(`gobus network: no usable answer (HTTP ${net.status})`);
  const uniq = gobusStations(net.json);

  // Only the stations the operator sells from and to: the rest are listed in its network and answer nothing.
  const fromStations = filterGoBusOrigins(uniq.filter((s) => s.from), origins);
  const toStations = uniq.filter((s) => s.to);
  const rows = [];
  const unanswered = [];
  // The pass's own clock. It used to be counted from the start of the whole run, so the 45 minutes Super Jet takes came
  // out of Go Bus's 75 and the pass stopped after 627 of its pairs (run 52785479131, 30 Dec 2026).
  const passStartedAt = Date.now();
  const passSpent = () => Date.now() - passStartedAt;
  const gate = options.gate || (gobusPerMinute() > 0 ? createGate({ perWindow: gobusPerMinute() }) : null);
  const known = gate ? (options.known || knownGoBusPairs({ busDir: args.webOut ? join(String(args.webOut), "transportPrices", "bus") : null })) : new Set();
  // The probe: one pair per origin, across the first GOBUS_PROBE_PAIRS origins. It asks at the same pace as the read, so
  // it cannot be the thing that gets the run blocked, and it answers one question - has this operator published
  // anything for this date at all?
  if (fromStations.length >= GOBUS_PROBE_MIN_ORIGINS) {
    const probe = [];
    for (const a of fromStations) {
      const b = toStations.find((x) => known.has(`${a.id}-${x.id}`)) || toStations.find((x) => x.id !== a.id);
      if (b) probe.push([a, b]);
      if (probe.length >= GOBUS_PROBE_PAIRS) break;
    }
    let trips = 0, answered = 0, refused = 0;
    for (const [a, b] of probe) {
      // getJson, not getJsonOrStop: a 429 here is one answer to the probe, not the end of the read - the pass below
      // decides what a refusal means, and it is the thing that has to report it.
      const r = await getJson(src.trips(a.id, b.id, date), src.tokenEnv, { attempts: 1, gate });
      await sleep(paceMs());
      if (!r.ok) { refused += 1; continue; }
      answered += 1;
      trips += extractGoBusTrips(r.json).length;
    }
    const verdict = gobusProbeVerdict({ probePairs: probe.length, answered, refused, trips });
    if (verdict.stop) {
      // Nothing published for this date yet. Not a refusal we caused and not an empty day: the operator has no
      // inventory to give, which is a fact about the source that the day is judged against.
      return { rows: [], coverage: null, answeredOrigins: [],
        pairs: { asked: probe.length, refused, breaker: false, probe: true },
        absent: verdict.absent };
    }
  }
  // The stations that answered at all, even with no trips: a station that answered "nothing" is a fact, and a station
  // whose pairs all failed is a gap. The writer keeps the previous rows of the second kind and replaces the first
  // (main, 25 Dec 2026: a failed read must not cost a day the rows it already had).
  const answeredOrigins = new Set();
  let done = 0;
  // Pairs asked once each. `done` counts requests, and the retry pass asks the failed ones again: reporting "2662 of
  // 6104" for a 3,192-pair network (25 Dec 2026) counted the retries as if they were new pairs.
  let pairsAsked = 0;
  const takeRows = (a, b, json) => {
    const trips = extractGoBusTrips(json);
    if (!trips.length) return 0;
    for (const t of trips) {
      rows.push({
          id: `gobus-${a.id}-${b.id}-${date}-${t.className || "class"}`.replace(/\s+/g, ""),
          operator: src.name,
          origin: a.nameEn,
          originAr: a.nameAr,
          destination: b.nameEn,
          destinationAr: b.nameAr,
          serviceClass: t.className,
          seatsAvailable: t.seats ?? null,
          startFrom: t.fare,
          departureCount: t.count,
          earliestDeparture: t.earliest ? `${date}T${t.earliest}` : null,
          priceTravelDate: date,
          priceFetchedAt: READ_AT,
          sourceUrl: src.trips(a.id, b.id, date),
        });
    }
    return trips.length;
  };
  let refusedSoFar = 0;
  // Refusals by status, and the first few in full: a run that says "12 refused" tells nobody whether to slow down,
  // change a header, or stop.
  const byStatus = {};
  const refusalSamples = [];
  let lastRequestAt = 0;
  // Behind the gate a pass knows which pairs carry the operator's trips, so an origin is answered when all of those
  // answered - not when any one pair did. Without the gate every pair is asked and the older rule stands.
  const owed = new Map();
  const answeredNow = () => [...answeredOrigins].filter((name) => !owed.get(name));
  const settle = (a) => {
    answeredOrigins.add(a.nameAr);
    if (owed.get(a.nameAr)) owed.set(a.nameAr, owed.get(a.nameAr) - 1);
  };
  // Set when the breaker stops the pass: the pairs still to ask are not asked, and the ones already refused are retried
  // on a clock instead of being written off.
  let breakerTripped = false;
  const ask = async (a, b) => {
    const gapMs = lastRequestAt ? Date.now() - lastRequestAt : null;
    lastRequestAt = Date.now();
    // 2s, 4s, 8s between attempts on the same pair: the source's own rate limit, answered at its own pace.
    // 2s, 6s, 15s: the ladder measured on 29 Dec 2026 against go-bus.com's own 500s, where a pair that answered 500
    // twice answered 200 with nineteen rows on the next ask, and a pair that answered 500 three times was still 500
    // an hour later. Three attempts is where a pair stops being "not yet" and becomes an answer we have to name.
    const r = await getJsonOrStop(src.trips(a.id, b.id, date), src.tokenEnv, "gobus trips", { attempts: 3, backoffMs: gobusBackoff(), deferStatuses: [429, 503], gate });
    done += 1;
    await sleep(paceMs());
    if (onProgress && done % FLUSH_EVERY === 0) await onProgress(rows, answeredNow());
    // Behind the gate 300 requests are 25 minutes, which is long to lose and long to look silent: hand over every 100.
    else if (onProgress && gate && done % 100 === 0) await onProgress(rows, answeredNow());
    // The gap travels with the answer so a refusal can be reported with the interval that preceded it.
    return { ...r, gapMs };
  };
  // Two pairs at a time by default (main, 28 Dec 2026: "وازي جوه حدود كل مشغّل ... ابدأ بـ٢ وراقب ٤٢٩"). The pace
  // between requests is unchanged - `ask` still sleeps PACE_MS after each one - so this halves the wall clock without
  // raising the request rate a single source sees per second by more than the width of the window. The first refusal
  // that looks like rate limiting drops it back to one for the rest of the run: a faster read is never worth a longer
  // block, and the operator's own answer is what decides.
  let width = Math.max(1, Math.min(4, Number(process.env.GOBUS_CONCURRENCY || 2) || 2));
  // Behind the gate the rate is the gate's, and a second pair in flight is only a second pair to lose when it closes.
  if (gate) width = 1;
  const rateLimited = (r) => r && !r.ok && (r.status === 429 || r.status === 403 || r.status === 503);
  // Set when the pass ran out of its own clock: the origins left are `unasked`, not refused, and the next run picks
  // them up from the checkpoint.
  let stoppedByClock = false;
  // Every pair in network order, or - behind the gate, where the night cannot hold them all - the known ones first and
  // then a slice of the rest. A repair of a few named origins asks all of theirs.
  const queue = gate
    ? planGoBusPairs({ fromStations, toStations, known, date, everything: readKind !== "core" || fromStations.length < GOBUS_PROBE_MIN_ORIGINS })
    : fromStations.flatMap((a) => toStations.filter((b) => b.id !== a.id).map((b) => ({ a, b, explore: false })));
  if (gate) for (const p of queue) if (!p.explore) owed.set(p.a.nameAr, (owed.get(p.a.nameAr) || 0) + 1);
  let explored = 0;
  let exploreMisses = 0;
  pass: for (let at = 0; at < queue.length; at += width) {
      if (budget && done >= budget) break;
      const slice = queue.slice(at, at + width);
      if (slice[0].explore) {
        // Spare minutes only: the clock or three misses in a row end the exploring, and neither makes the day short.
        if (passSpent() >= gobusExploreBudgetMs() || exploreMisses >= 3) break pass;
      } else if (passSpent() >= gobusPassBudgetMs()) { stoppedByClock = true; break pass; }
      const answers = await Promise.all(slice.map(async (p) => ({ ...p, r: await ask(p.a, p.b) })));
      for (const { a, b, explore, r } of answers) {
      if (explore) {
        explored += 1;
        exploreMisses = r.ok ? 0 : exploreMisses + 1;
        if (r.ok) { answeredOrigins.add(a.nameAr); takeRows(a, b, r.json); }
        continue;
      }
      pairsAsked += 1;
      if (r.ok) settle(a); else {
        refusedSoFar += 1;
        const key = r.status ? String(r.status) : (r.error ? "network" : "other");
        byStatus[key] = (byStatus[key] || 0) + 1;
        if (refusalSamples.length < 5) refusalSamples.push({ from: a.nameAr, to: b.nameAr, status: r.status || 0, body: r.text || r.error || "", gapMs: r.gapMs });
        if (rateLimited(r) && width > 1) width = 1;
      }
      // A circuit breaker on the source's own answer (main, 27 Dec 2026): past a sample of pairs, when more than half
      // are refused, this is the operator limiting us, not a gap in the data - and grinding through 1,500 pairs at a
      // backoff of 2/4/8 seconds each is four hours of knocking on a door that is closed. Stop, and say the rate.
      // The breaker stops this pass, and only this pass. It used to throw here, which ended the whole read on a window:
      // on 28 Dec 2026 that is exactly what turned a fifteen-minute rate limit into a lost day, twice.
      // A gap pass is a deliberate repair over a handful of origins, not a sweep of the network, so it is not what the
      // breaker is for: it keeps asking even when most of what it asks is refused, because the alternative is a day
      // that stays short for a reason nobody wrote down.
      if (process.env.GOBUS_BREAKER !== "off" && pairsAsked >= GOBUS_BREAKER_SAMPLE && refusedSoFar / pairsAsked > GOBUS_BREAKER_RATE) {
        breakerTripped = true;
        break pass;
      }
      // A pair that did not answer is not a pair with no trips. It is counted here and retried once below; what is
      // still missing after that ends the run with a failure that names it.
      if (!r.ok) { unanswered.push({ a, b, status: r.status, error: r.error || "" }); continue; }
      takeRows(a, b, r.json);
      }
  }
  if (unanswered.length) {
    const retry = [];
    for (const miss of unanswered) {
      // The second ask has its own end too: a site that is down must not hold the step past its clock.
      if (gate && passSpent() >= gobusPassBudgetMs() + 10 * 60 * 1000) { retry.push(miss); continue; }
      const r = await ask(miss.a, miss.b);
      if (r.ok) { settle(miss.a); takeRows(miss.a, miss.b, r.json); }
      else retry.push({ ...miss, status: r.status, error: r.error || "" });
    }
    unanswered.length = 0;
    unanswered.push(...retry);
  }
  // The deferred pairs, asked again on a clock. Each round is judged on its own answers: a round still refused at the
  // breaker's rate ends the retries, because knocking on a closed door for another half hour is the four-hour read the
  // breaker exists to stop. Everything that answers is taken, so a window that opens mid-run still saves the day.
  if (breakerTripped && unanswered.length) {
    for (const waitMin of gobusRetryWaits()) {
      if (Date.now() - Date.parse(READ_STARTED_AT) > gobusRetryBudgetMs()) break;
      if (waitMin > 0) await sleep(waitMin * 60 * 1000);
      const still = [];
      let asked = 0, refusedNow = 0;
      for (const miss of unanswered) {
        const r = await ask(miss.a, miss.b);
        asked += 1;
        if (r.ok) { settle(miss.a); takeRows(miss.a, miss.b, r.json); }
        else { refusedNow += 1; still.push({ ...miss, status: r.status, error: r.error || "" }); }
      }
      unanswered.length = 0;
      unanswered.push(...still);
      if (!unanswered.length) break;
      if (asked >= GOBUS_BREAKER_SAMPLE && refusedNow / asked > GOBUS_BREAKER_RATE) break;
    }
  }
  // The error carries which origins did answer, so the writer keeps the earlier rows of the ones that did not.
  const withAnswered = (err) => Object.assign(err, { answeredOrigins: answeredNow() });
  if (unanswered.length && breakerTripped) {
    // Still the source's answer, not our failure, so it stays `Refused`: that is what the caller records as a refusal
    // and what the attempt counter refuses to charge (main, 28 Dec 2026: «الرفض من المصدر مايستهلكش محاولة»).
    throw withAnswered(new Refused(`gobus: ${unanswered.length} من ${pairsAsked} زوج مرفوض بعد إعادة المحاولة (${gobusRetryWaits().join("/")} دقيقة) — المصدر بيحدّنا، فوقفنا بدل ما نكمّل`));
  }
  if (unanswered.length) {
    const named = unanswered.slice(0, 20).map((m) => `${m.a.nameAr}→${m.b.nameAr} (HTTP ${m.status}${m.error ? `, ${m.error}` : ""})`);
    const more = unanswered.length > named.length ? ` و${unanswered.length - named.length} غيرها` : "";
    throw withAnswered(new Unanswered(`gobus: ${unanswered.length} من ${pairsAsked} زوج محطات ماردش — ${named.join(" · ")}${more}`, unanswered));
  }
  // The station NAMES, not only the count: the day is judged per operator against the list that operator publishes,
  // and a station no operator serves is `not_served` rather than missing (main, 27 Dec 2026).
  // A pass limited to a subset of origins is the CORE read (main, 27 Dec 2026): the stations the day is judged on.
  // Its count is reported as `networkCore`, never as `network`, so a core read cannot overwrite the operator's real
  // network - and the completeness rule judges the day against the core it asked for, not against the tail it did
  // not. Without the filter the whole network is the core, exactly as before.
  const limited = Array.isArray(origins) && origins.length > 0;
  const counts = { [src.name]: fromStations.length };
  const names = { [src.name]: fromStations.map((station) => station.nameAr) };
  const tail = limited && readKind === "tail";
  const gapPass = limited && readKind === "gap";
  // A tail row is real data and stays in the day, but it is marked so the completeness rule can ignore it: coverage
  // counts the core, and a tail station standing in for an unread core station would hide a real gap.
  if (tail) for (const row of rows) row.tail = true;
  return { rows, coverage: null, answeredOrigins: answeredNow(),
    // Known pairs the clock left unasked: the rows are real, and the source is not finished for this day.
    partial: stoppedByClock && Boolean(gate),
    // What the pass actually did, in the run's own summary: pairs asked, pairs refused, and whether the breaker ended
    // it. Without this a closed source and an empty one print the same line - `refused: false` - which is what sent
    // 28 Dec 2026 looking for a slowdown in our own code (main, 28 Dec 2026).
    pairs: { asked: pairsAsked, refused: refusedSoFar, breaker: breakerTripped, probe: false, byStatus, refusals: refusalSamples, stoppedByClock },
    // How often the site closed on us, and how many never-seen pairs the spare minutes asked.
    ...(gate ? { gate: { explored, sitePauses: gate.pauses } } : {}),
    ...(limited
      ? (tail ? { networkTail: counts, networkTailNames: names }
        : gapPass ? { networkGap: counts, networkGapNames: names }
          : { networkCore: counts, networkCoreNames: names })
      : { network: counts, networkNames: names }) };
}

/** GoBus answers a list of trips; class + fare + departure are read from the fields the app's normalizer reads. */
export function extractGoBusTrips(json) {
  const out = [];
  const list = Array.isArray(json) ? json : json && (json.Trips || json.trips || json.Data || json.data);
  if (!Array.isArray(list)) return out;
  const byClass = new Map();
  for (const t of list) {
    if (!t || typeof t !== "object") continue;
    // The answer's own names: TripServKind_NameE for the class, TripPrice for the fare, TripDateTime for the
    // departure, RemainChairs for the seats. The older names answer null on every row.
    const cls = String(t.TripServKind_NameE ?? t.Trip_Class_Name ?? t.Class_Name ?? t.className ?? "").trim();
    const fare = Number(t.TripPrice ?? t.Price ?? t.Ticket_Price ?? t.price ?? 0);
    const time = String(t.TripDateTime ?? t.Departure_Time ?? t.Trip_Time ?? t.departure ?? "");
    const seats = seatsOrNull(t.RemainChairs);
    const hhmm = /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : (/T\d{2}:\d{2}/.test(time) ? time.slice(11, 16) : "");
    const key = `${cls}|${fare}`;
    if (!byClass.has(key)) byClass.set(key, { className: cls || null, fare: fare > 0 ? fare : null, count: 0, earliest: "", seats: null });
    if (seats != null) {
      const aggSeats = byClass.get(key)
      aggSeats.seats = aggSeats.seats == null ? seats : Math.min(aggSeats.seats, seats)
    }
    const agg = byClass.get(key);
    agg.count += 1;
    if (hhmm && (!agg.earliest || hhmm < agg.earliest)) agg.earliest = hhmm;
  }
  for (const agg of byClass.values()) if (agg.fare != null) out.push(agg);
  return out;
}

// ---------------------------------------------------------------- High Jet

// A fare band's price is a fare only if it is a real share of the trip's own base price. Route 3 published 3, 2 and 1
// EGP for Cairo-Hurghada while its base_price said 425 (measured 20 Dec 2026): those are band ordinals, not money, and
// writing them would put a 3 EGP fare on the screen. A band below this share is counted and left out, never guessed at.
const HIGHJET_FARE_SHARE = 0.1;

const highjetSlug = name => String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The seats a High Jet trip publishes, or null when the answer carries none.
 *
 * 28 Dec 2026: trips.php answers `available_seats` (a live probe that day returned 45 on a scheduled Cairo-Hurghada
 * trip), and the reader wrote `seatsAvailable: null` on every High Jet row because the field it looked for was never
 * there. The row said "unknown" about a number the operator had just published.
 */
export function highJetSeats(trip) {
  const raw = trip?.available_seats
  // Number(null) is 0 and Number('') is 0, so a missing field would read as a sold-out bus. Absence is checked first.
  if (raw === null || raw === undefined || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export async function fetchHighJet(date) {
  const src = SOURCES.highjet;
  const routes = await getJsonOrStop(src.routes, src.tokenEnv, "highjet routes");
  // The operator's own station list. `stops` sat in this config since the reader was written and nothing read it; the
  // network count came from the stop names that happened to appear on routes instead. A station the operator sells
  // that no route lists would have been invisible to that count (26 Dec 2026: both answers give 7 today, and the list
  // is the one that says so on purpose). The routes answer still names the stops a trip points at - stops.php uses a
  // different id space and cannot do that - so this read is for the count alone, and a stops answer that does not
  // arrive falls back to the route names rather than failing the day over a yardstick.
  const stops = await getJsonOrStop(src.stops, src.tokenEnv, "highjet stops");
  const trips = await getJsonOrStop(src.trips(null, null, date), src.tokenEnv, "highjet trips");
  if (!trips.ok || !trips.json) return { rows: [], coverage: null };
  // route_stop_id -> its name and place on the route, and each route's stops in order.
  const stopOf = new Map();
  const routeStops = new Map();
  for (const route of (routes.ok && Array.isArray(routes.json?.data) ? routes.json.data : [])) {
    const list = (route.stops || []).filter(s => s && s.route_stop_id != null && s.stop_name);
    const ordered = list.slice().sort((a, b) => (Number(a.sequence_order) || 0) - (Number(b.sequence_order) || 0));
    routeStops.set(String(route.id), ordered);
    for (const s of list) stopOf.set(String(s.route_stop_id), String(s.stop_name));
  }
  const stopList = stops.ok && stops.json
    ? (Array.isArray(stops.json) ? stops.json : stops.json.data || stops.json.stops || [])
    : [];
  const listedStops = new Set(stopList.map(s => s && s.stop_id).filter(v => v != null).map(String));
  const networkSize = listedStops.size || new Set([...stopOf.values()]).size;
  const list = Array.isArray(trips.json) ? trips.json : trips.json.data || trips.json.trips || [];
  // An answer with no trips for the day is the operator saying it runs nothing that day. That is a fact to record, not a
  // read failure to hide behind the rows of an older day (Ahmed, 20 Dec 2026).
  if (!list.length) {
    return { rows: [], coverage: null, network: { [src.name]: networkSize }, absent: { why: "the operator published no trips for this day", evidence: src.trips(null, null, date) } };
  }
  const byPair = new Map();
  let bandsWithoutFare = 0;
  let tripsWithNoBand = 0;
  const add = (from, to, fare, time, seats = null) => {
    if (!from || !to || from === to || !(fare > 0)) return;
    const key = `${from}|${to}`;
    const agg = byPair.get(key) || { fare: Infinity, count: 0, earliest: "", seats: 0, seatTrips: 0 };
    agg.fare = Math.min(agg.fare, fare);
    agg.count += 1;
    // A row covers every departure on that pair, so its seat figure is the sum over those departures - the number of
    // seats actually on sale for the pair. A pair with one departure carries that departure's own number.
    if (Number.isFinite(seats)) { agg.seats += seats; agg.seatTrips += 1; }
    if (/^\d{2}:\d{2}/.test(time) && (!agg.earliest || time.slice(0, 5) < agg.earliest)) agg.earliest = time.slice(0, 5);
    byPair.set(key, agg);
  };
  for (const t of list) {
    if (!t || typeof t !== "object") continue;
    const time = String(t.departure_time ?? "");
    // One trip publishes several fare bands for the same pair; its seats belong to the pair once, not once per band.
    const tripSeats = highJetSeats(t);
    const pairsThisTrip = new Set();
    const addTrip = (from, to, fare, when) => {
      if (!from || !to || from === to || !(fare > 0)) return;
      const key = `${from}|${to}`;
      const first = !pairsThisTrip.has(key);
      pairsThisTrip.add(key);
      add(from, to, fare, when, first ? tripSeats : null);
    };
    const base = Number(t.base_price ?? 0);
    const floor = base > 0 ? base * HIGHJET_FARE_SHARE : 0;
    let used = 0;
    for (const band of Array.isArray(t.fare_bands) ? t.fare_bands : []) {
      const price = Number(band?.price);
      if (!(price > 0) || (floor > 0 && price < floor)) {
        if (price > 0) bandsWithoutFare += 1;
        continue;
      }
      const boards = (band.boarding_route_stop_ids || []).map(id => stopOf.get(String(id))).filter(Boolean);
      const alights = (band.alighting_route_stop_ids || []).map(id => stopOf.get(String(id))).filter(Boolean);
      if (!boards.length || !alights.length) continue;
      for (const b of boards) for (const a of alights) addTrip(b, a, price, time);
      used += 1;
    }
    // A trip whose bands carry no usable fare still has a published base_price for its whole route: first stop to last.
    if (!used && base > 0) {
      const ordered = routeStops.get(String(t.route_id)) || [];
      if (ordered.length >= 2) {
        addTrip(String(ordered[0].stop_name), String(ordered[ordered.length - 1].stop_name), base, time);
        tripsWithNoBand += 1;
      }
    }
  }
  const rows = [];
  for (const [key, agg] of byPair) {
    const [from, to] = key.split("|");
    rows.push({
      id: `highjet-${highjetSlug(from)}-${highjetSlug(to)}-${date}`,
      operator: src.name,
      // High Jet publishes its stop names in Latin only (its API answers the same names with lang=ar). The row carries
      // the operator's own name in both fields rather than an Arabic spelling nobody published.
      origin: from,
      originAr: from,
      destination: to,
      destinationAr: to,
      stopsAr: [from, to],
      seatsAvailable: agg.seatTrips > 0 ? agg.seats : null,
      serviceClass: null,
      startFrom: agg.fare,
      departureCount: agg.count,
      earliestDeparture: agg.earliest ? `${date}T${agg.earliest}` : null,
      priceTravelDate: date,
      priceFetchedAt: READ_AT,
      sourceUrl: src.trips(null, null, date),
    });
  }
  // The operator's own station count, from the routes it publishes: the completeness rule judges it against this, and
  // without it High Jet was in nobody's arithmetic - a day could lose the whole company and still read complete
  // (main, 25 Dec 2026). Distinct names, because one stop can carry several route_stop_ids.
  return { rows, coverage: null, bandsWithoutFare, tripsWithNoBand, network: { [src.name]: networkSize } };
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
      await sleep(paceMs());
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
          originAr: src.citiesAr[a] || a,
          destination: b,
          destinationAr: src.citiesAr[b] || b,
          serviceClass: cls,
          startFrom: agg.fare,
          departureCount: agg.count,
          earliestDeparture: `${date}T${agg.earliest}`,
          priceTravelDate: date,
          priceFetchedAt: READ_AT,
          sourceUrl: src.timetable,
          dataSource: stripRetailerId(src.trips(a, b, date)),
        });
      }
    }
  }
  // Blue Bus sells from a fixed list of cities in this file; that list IS its network, so the rule can judge it.
  return { rows, coverage: null, network: { [src.name]: codes.length } };
}

// ---------------------------------------------------------------- ENR trains

async function fetchEnr(date, budget, onProgress = null) {
  const src = SOURCES.enr;
  const origins = await getJsonOrStop(src.origins, src.tokenEnv, "enr origins");
  if (!origins.ok || !Array.isArray(origins.json)) throw new Error("enr origins: no usable answer");
  const active = origins.json
    .filter((s) => s && s.active !== false && s.id)
    .map((s) => ({ id: String(s.id), name: arabicName(s) || String(s.id) }));

  // The catalogue names every station a journey passes through. It is read once and never walked: its size (4,058)
  // is why it cannot be the pair list.
  const catalogue = await getJsonOrStop(src.catalogue, src.tokenEnv, "enr catalogue");
  const nameOf = new Map();
  if (catalogue.ok && Array.isArray(catalogue.json)) {
    for (const s of catalogue.json) if (s && s.id) nameOf.set(String(s.id), arabicName(s) || s.name || String(s.id));
  }

  // Directed pairs, capped: ENR answers availability, and only pairs with seats on sale produce a row.
  const rows = [];
  let done = 0;
  let withPath = 0;
  let pathStops = 0;
  // Route ids the catalogue cannot name. Reported, never hidden and never replaced with an invented spelling.
  const unnamedIds = new Set();
  for (const a of active) {
    for (const b of active) {
      if (a.id === b.id) continue;
      if (budget && done >= budget) break;
      const r = await getJsonOrStop(src.trips(a.id, b.id, date), src.tokenEnv, "enr trips");
      done += 1;
      await sleep(paceMs());
      if (onProgress && done % FLUSH_EVERY === 0) await onProgress(rows);
      if (!r.ok || !r.json) continue;
      const trips = Array.isArray(r.json) ? r.json : r.json.data || r.json.trips || [];
      if (!trips.length) continue;
      const fares = trips.map((t) => Number(t.price ?? t.fare ?? 0)).filter((n) => n > 0);
      const times = trips
        .map((t) => String(t.departureTime ?? t.departure_time ?? "").slice(11, 16))
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
        .sort();
      const stops = journeyStops(trips[0], nameOf, unnamedIds);
      if (stops.length > 2) { withPath += 1; pathStops += stops.length; }
      rows.push({
        id: `enr-${a.id}-${b.id}-${date}`,
        operator: src.name,
        origin: a.name,
        originAr: a.name,
        destination: b.name,
        destinationAr: b.name,
        stopsAr: stops.length ? stops : [a.name, b.name],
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
  return {
    rows,
    coverage: { pairs: done, rows: rows.length, withPath, pathStops, catalogue: nameOf.size, unnamedStations: unnamedIds.size, unnamedIds: [...unnamedIds] },
  };
}

/** The Arabic name a station carries, whichever field this endpoint put it in. */
export function arabicName(station) {
  const map = station?.localizationMap || station?.localization || {};
  return map.ar || "";
}

/**
 * A journey's stops, in order, in Arabic.
 *
 * The answer carries the route as station ids under steps[].route[]; the names come from the catalogue. A station the
 * catalogue does not know keeps its id rather than disappearing: a gap you can see is better than a path that looks
 * complete and is not. The first trip is used because every trip on a pair shares the route.
 *
 * An unnamed id is counted, not swallowed: pass a Set as `unnamed` and every id the catalogue cannot name is added to
 * it, so a run reports how many stops it could not name instead of leaving the reader to spot an id inside a list.
 */
export function journeyStops(trip, nameOf, unnamed = null) {
  const steps = Array.isArray(trip?.steps) ? [...trip.steps] : [];
  if (!steps.length) return [];
  steps.sort((x, y) => (Number(x.sequenceNumber) || 0) - (Number(y.sequenceNumber) || 0));
  const out = [];
  for (const step of steps) {
    for (const point of Array.isArray(step.route) ? step.route : []) {
      const id = String(point?.id || "");
      if (!id) continue;
      const known = nameOf.get(id);
      if (!known && unnamed) unnamed.add(id);
      const name = known || id;
      if (out[out.length - 1] !== name) out.push(name);
    }
  }
  return out;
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
/**
 * The name of one web chunk file. The operator is in the name because a day is written one operator at a time: two
 * operators both numbering their first origin 01 would otherwise write the same file and the second would erase the
 * first, which the snapshot check reads as a day that shrank.
 */
/**
 * A file name the app's batch gate accepts: Latin letters, digits and hyphens only.
 *
 * The operator's own name used to go in as it is, so 21 December shipped
 * `bus-1221-Super Jet (Arab Union for Land Transport)-01.json` - spaces and parentheses - and the gate refused the
 * name, which meant the whole day never reached the app (Ahmed, 20 Dec 2026). The operator's display name stays in the
 * index; only the file name is slugged.
 */
export function fileSlug(text) {
  return String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "operator";
}

export function webChunkName(mode, date, operator, index) {
  const stamp = date.slice(5).replace("-", "");
  return `${mode}-${stamp}-${fileSlug(operator)}-${String(index).padStart(2, "0")}.json`;
}

/**
 * One day of the web index, with one more operator's origins in it.
 *
 * A checkpoint after every operator means the set is written several times a day, so it is MERGED, never replaced:
 * the origins already in the index stay, the incoming ones are added under operator|origin, and the day's total is
 * the sum of what the merged set holds. Replacing it would drop every operator this pass did not read - and on the
 * last operator of the day that is every operator but one.
 *
 * The header (meta.sets.buses) names the widest day, newest first on a tie: the screen opens on it, and a newer but
 * narrower day is the failure the 20 Dec native index showed - twelve-day-old rows under a fresh date.
 */
/**
 * Every operator that appears on any day the index carries.
 *
 * This is the window the completeness rule is measured against. Blue Bus reports three origins; on a day it is absent
 * the day still clears a 90% row-share test against the widest day, so the flag said "complete" for a day that was
 * missing a company (19 December 2026: Go Bus and Super Jet only). Ahmed, 20 Dec 2026: a day is complete only when
 * every operator that appears anywhere in the window appears on it too, and a day where a company genuinely did not
 * run is allowed to read incomplete - the honest answer is worth more than a tidy flag.
 */
export function busOperatorsInWindow(sets) {
  const seen = new Set();
  for (const set of Object.values(sets || {})) {
    for (const origin of set?.origins || []) if (origin?.operator) seen.add(origin.operator);
  }
  return [...seen].sort();
}

/**
 * The completeness flag for every bus day: 90% of the widest day AND every known operator present.
 *
 * The expected list comes from OUTSIDE the days being judged (scripts/busOperators.mjs), never from those days: a list
 * taken from the window cannot see a company that is missing from all of it, and would call the window complete without
 * it (Ahmed, 20 Dec 2026).
 */
// Once per day: a warning that repeats every time the rule runs on the same day is noise, and noise is what makes a
// real one invisible.
const warnedNoNetwork = new Set()
function warnNoNetwork(set) {
  const day = String(set?.travelDate || set?.fetchedFrom || '');
  if (warnedNoNetwork.has(day)) return
  warnedNoNetwork.add(day)
  console.error(`::warning::the bus day ${day || '(unknown)'} has no operator network (meta.busesNetwork.operators), so it is written complete:false: without the network the flag would fall back to the row share alone`)
}

export function markBusDayComplete(sets, expected = expectedBusOperators(), baseline = null, { minAssets = null, network = null, networkCore = null, networkRequired = false } = {}) {
  // The floor a day is measured against is the operators' own network, summed from meta.busesNetwork - which every
  // reader now fills from the operator's own station list (Go Bus 57, Super Jet 56, High Jet 7, Blue Bus 3 = 123 on
  // 26 Dec 2026). BUS_ASSETS_FLOOR stays as the last resort for an index that has never read a network at all, and an
  // explicit minAssets still wins, because a caller that pins the floor is testing the rule, not the network.
  // The core, when one is recorded, is the yardstick for BOTH tests: the row floor and the per-operator coverage.
  // Judging the floor on the whole network while judging coverage on the core would leave every core-only day short of
  // a floor built from stations that day never meant to read (main, 27 Dec 2026: the day is complete when the core is).
  const coreRecorded = !!(networkCore && typeof networkCore === "object" && Object.keys(networkCore).length);
  const judgedNetwork = coreRecorded ? networkCore : network;
  const networkTotal = judgedNetwork && typeof judgedNetwork === "object"
    ? Object.values(judgedNetwork).reduce((n, value) => n + (Number(value) || 0), 0)
    : 0;
  const floor = minAssets != null ? Number(minAssets) : (networkTotal || BUS_ASSETS_FLOOR);
  const wanted = [...new Set([...expected, ...busOperatorsInWindow(sets)])];
  const { baseline: advanced } = markDaysComplete({
    days: sets,
    baseline,
    rowsKey: "total",
    // No stored baseline yet: the floor keeps the fallback from measuring a day against a window that no longer holds
    // the full one (scripts/dayBaseline.mjs).
    minAssets: floor,
    // The floor is the reference's own asset count, minus the origins of an operator whose own answer says it runs
    // nothing that day. It is NOT `min(assets, wanted.length)`: that collapsed to the number of operators (four) and
    // left the 90% row share as the only protection in production (25 Dec 2026).
    //
    // While the reference is provisional it carries the station-network floor in `assets` and a single day's detail in
    // `operators`, so the larger of the two is the floor: the network (123 sellable stations) is bigger than any day
    // read so far (89 origins), and taking the day's own count would quietly restore the dead floor. Once a complete
    // day confirms the reference, that day's own per-operator detail is the floor.
    assetsFloor: (reference) => {
      const perOperator = reference.operators
      const counted = perOperator
        ? Object.entries(perOperator)
            .filter(([operator]) => wanted.includes(operator))
            .reduce((n, [, count]) => n + (Number(count) || 0), 0)
        : 0
      if (!counted) return Number(reference.assets) || 0
      // A provisional reference carries the station-network floor in `assets`; under a core read that number belongs to
      // stations the day does not read, so the reference's own per-operator count is the floor.
      if (coreRecorded) return counted
      return reference.provisional ? Math.max(counted, Number(reference.assets) || 0) : counted
    },
    covered: (set) => {
      const have = new Set((set?.origins || []).map((origin) => origin?.operator).filter(Boolean));
      if (!(wanted.length > 0 && wanted.every((operator) => have.has(operator)))) return false;
      // Without the network the only test left is the row share, and that is what flagged 25 Dec 2026 complete for
      // seven and a half hours while Go Bus sat at 41 origins of 57 (Ahmed, 25 Dec 2026: publish the day, never claim
      // completeness without the network). The writer requires it, so a missing network writes `false` and says why
      // instead of falling back to the share; the rule itself stays tolerant for callers that only test the share.
      if (!network) {
        if (networkRequired) warnNoNetwork(set);
        return !networkRequired;
      }
      // Per operator, against the operator's OWN network: a day is whole only when every operator reached its own
      // sellable-station count. 25 Dec 2026 was published complete with Go Bus at 41 origins against 52 the day before,
      // because the yardstick was "the widest day in the window" and that day had left the window (main, 25 Dec 2026).
      // Rows carried over from a previous read are not an answer for today, so they do not count (see `carried`).
      const carried = new Set(set?.carried || []);
      const counts = {};
      for (const origin of set?.origins || []) {
        const operator = origin?.operator;
        // A tail row is an improvement, not coverage: counting it would let a station outside the core stand in for a
        // core station the day never read.
        if (!operator || origin?.tail === true || carried.has(origin?.origin)) continue;
        counts[operator] = (counts[operator] || 0) + 1;
      }
      // The core is what the day is judged on (main, 27 Dec 2026): the 100 baseline origins, not the operator's whole
      // published network. The tail beyond them is read weekly and is an improvement, never a gap - so a station the
      // core does not carry cannot hold the flag false for ever, and a missing core station still does.
      // The numbers travel with the day whether or not they decide the flag: main, 29 Dec 2026 - «عايز الرقمين مع بعض فى
      // التقرير دايمًا: الـcore كام من كام، وفيه كام وجهة لسه unasked».
      set.operatorCoverage = counts;
      // A day is complete when every core origin answered, by whichever operator runs it. main, 29 Dec 2026: «complete =
      // كل وجهات الـcore اتردّت ... وأى إصلاح بيخلّى ٢٧ تطلع true وهو فيه ٢٣ ناقصة مرفوض».
      //
      // The per-operator test below is not the flag any more: it compares a day against each operator's WHOLE published
      // network (Super Jet 56) while a core day reads only the stations the baseline carries (41 of Super Jet's), a bar
      // no core read can reach - which is why no bus day had ever been complete. It stays as evidence in
      // `operatorCoverage`, and it still decides for an index that has no published baseline.
      const coreOrigins = Array.isArray(baseline?.origins) ? baseline.origins.map((name) => String(name).trim()).filter(Boolean) : [];
      // A baseline seeded from the day being judged is that day's own list: "every origin in it came back" would be true
      // by construction, and on 29 Dec 2026 that turned a fixture with 50 of 57 Go Bus origins into complete:true.
      const seededHere = baseline?.seededFrom && set?.travelDate && String(baseline.seededFrom) === String(set.travelDate);
      if (coreOrigins.length && !seededHere) {
        const presentOrigins = new Set((set?.origins || []).map((origin) => String(origin?.origin || '').trim()).filter(Boolean));
        const missingCore = coreOrigins.filter((name) => !presentOrigins.has(name));
        set.coreOrigins = coreOrigins.length;
        set.corePresent = coreOrigins.length - missingCore.length;
        set.missingCore = missingCore.length;
        set.missingCoreNames = missingCore.slice(0, 60);
        return missingCore.length === 0;
      }
      return Object.entries(judgedNetwork).every(([operator, n]) => !wanted.includes(operator) || (counts[operator] || 0) >= (Number(n) || 0));
    },
  });
  return { sets, baseline: advanced };
}

export function mergeWebSet(index, mode, date, origins, readAt, { replaceOperator = "", readStartedAt = "", readFinishedAt = "" } = {}) {
  index.meta = index.meta || {};
  index.meta.sets = index.meta.sets || {};
  const side = mode === "train" ? "trains" : "buses";
  const block = index[side] || (index[side] = { dates: [], total: 0, origins: [] });
  if (mode === "train") {
    // The trains moved to a per-date shape (meta.sets.trainsByDate) with a richer row per TRAIN, and that shape is the
    // transport agent's design, not this script's. Writing this script's per-pair row into it would put two different
    // row shapes in one file, so the trains are left untouched until the fetcher produces that shape.
    if (index.meta.sets.trainsByDate && typeof index.meta.sets.trainsByDate === "object") return index;
    block.origins = origins;
    block.total = origins.reduce((n, o) => n + (o.rows || 0), 0);
    block.dates = [date];
    index.meta.sets.trains = { travelDate: date, fetchedAt: readAt, fetchedFrom: readAt, fetchedTo: readAt, readStartedAt: readStartedAt || undefined, readFinishedAt: readFinishedAt || undefined };
    return index;
  }
  block.sets = block.sets || {};
  const previous = block.sets[date];
  const merged = new Map();
  // The operator being written is replaced whole, not merged: its old files are deleted before the new ones are
  // written, so an origin it no longer reports must leave the index with them - otherwise the index names rows that
  // are not on disk, and the check adds up files against a total that still counts them.
  for (const o of previous ? previous.origins || [] : []) {
    if (replaceOperator && o.operator === replaceOperator) continue;
    merged.set(`${o.operator || ""}|${o.origin}`, o);
  }
  for (const o of origins) merged.set(`${o.operator || ""}|${o.origin}`, o);
  const kept = [...merged.values()];
  const previousStart = previous && previous.readStartedAt ? previous.readStartedAt : ""
  // `fetchedAtIso` is "when this day was read", and the day is read when the read finishes. Day 22 carried the finish;
  // day 23 carried the start (readAt is READ_AT, the moment the process started), so the same field meant two things
  // on two days. The finish when there is one - at a checkpoint there is not, and the start is the best that is known.
  const readMoment = asReadMoment(readFinishedAt || readAt)
  // `assembledAt` is the field that got lost on 28 Dec 2026: a Horus publish rebuilt the set without it, so the day
  // lost the moment it was put together even though it had one. It is carried from the previous set explicitly rather
  // than by spreading the whole object - the rest of the set is decided by this write, and copying it wholesale let a
  // stale row count through (found by tests/transportCheckpointResume20261220.test.mjs: total stayed 2 while the day
  // held 3). One field that a reader uses, carried on purpose.
  block.sets[date] = {
    ...(previous?.assembledAt ? { assembledAt: previous.assembledAt } : {}),
    // Which stations are carried over from an earlier read stays true when another company's rows are written after
    // them: without this the next operator's write erased the mark, and a carried station counted as an answer.
    ...(previous?.carried?.length ? { carried: previous.carried } : {}),
    travelDate: date,
    // The DAY of the read, with the moment beside it: every date field in the index is a date, because the screen
    // prints it and readRange refuses a read stamped on or after the day it is for (which is what an instant in this
    // field looks like once it is sliced). The 20 December run wrote moments here and the section lost its read date.
    fetchedAt: asReadDay(readAt),
    fetchedFrom: asReadDay(readAt),
    fetchedTo: asReadDay(readAt),
    ...(readMoment ? { fetchedAtIso: readMoment } : {}),
    // The earliest start this day was read at, and the finish only once the run has actually finished writing it.
    readStartedAt: previousStart || readStartedAt,
    ...(readFinishedAt ? { readFinishedAt } : (previous && previous.readFinishedAt ? { readFinishedAt: previous.readFinishedAt } : {})),
    total: kept.reduce((n, o) => n + (o.rows || 0), 0),
    origins: kept,
  };
  block.dates = [...new Set([...(block.dates || []), date])].sort();
  block.total = Object.values(block.sets).reduce((sum, set) => sum + (set.total || 0), 0);
  // A day is complete when it holds at least 90% of the widest day the index carries, for the buses exactly as for
  // the trains: 420 rows against 1,272 is a sample, not a day, and the screen must not open on it.
  // A company the operator's own answer says runs nothing that day is not "missing" from it: it is recorded absent for
  // that day, with its evidence, and the day is judged against the rest of the list. Any other absence - a refusal, a
  // read that came back empty without the operator saying why - keeps the day incomplete and is reported as a failure.
  const absentHere = new Set(Object.entries(index.meta?.sources?.[date] || {})
    .filter(([, mark]) => mark && mark.absent)
    .map(([key]) => (SOURCES[key] || {}).name)
    .filter(Boolean));
  // The floor the writer judges with is the same one applyBusCompleteness uses: a flag computed here without the
  // operator's own network said "complete" for a day missing part of a company, and only the later recompute caught it
  // (25 Dec 2026: Go Bus at 42 of 57 origins, the index written complete:true). One rule, applied where it is written.
  setBaseline(index, 'buses', markBusDayComplete(block.sets, expectedBusOperators().filter(operator => !absentHere.has(operator)),
    baselineOf(index, 'buses'), { network: index?.meta?.busesNetwork?.operators || null, networkCore: index?.meta?.busesNetwork?.core || null, networkRequired: true }).baseline);
  // Which day seeded the baseline, so the day that seeded it is never judged against its own list (scripts/dayBaseline.mjs).
  markBaselineSeed(index, 'buses', date);
  index.meta.sets.busesByDate = index.meta.sets.busesByDate || {};
  // The per-date record keeps what it already carried. It used to be replaced wholesale, so a writer that ran after
  // another one dropped `origins`, `total` and `assembledAt` from it - on 28 Dec 2026 a Horus publish turned the day's
  // meta record from 99 origins into none, and while the app reads buses.sets and kept working, every reader of this
  // map lost the day's stations. Nothing is removed here; the fields are restated from the set below.
  index.meta.sets.busesByDate[date] = { ...(index.meta.sets.busesByDate[date] || {}), travelDate: date, fetchedAt: asReadDay(readAt), fetchedFrom: asReadDay(readAt), fetchedTo: asReadDay(readAt), ...(readMoment ? { fetchedAtIso: readMoment } : {}) };
  // The per-date block carries the same two facts the set carries: how many rows the day holds and whether it is the
  // whole day or a sample. A reader of meta.sets.busesByDate (the native parser reads this map, not buses.sets) could
  // otherwise not tell a partial day from a thin one, and the default landed on the newest date whatever it held.
  // Complete is recomputed for every day here, not only the one being written: a new wider day can make an older day
  // a sample, and a flag that only moves when its own day is re-read would keep lying.
  for (const [day, set] of Object.entries(block.sets)) {
    const entry = (index.meta.sets.busesByDate[day] = index.meta.sets.busesByDate[day] || { travelDate: day });
    entry.rows = Number(set?.total) || 0;
    entry.complete = set?.complete === true;
    // The same three facts the set carries and a reader of this map needs: which stations the day holds, how many rows,
    // and when it was assembled. Restated from the set, so they can never drift from it.
    if (Array.isArray(set?.origins)) entry.origins = set.origins;
    if (Number.isFinite(Number(set?.total))) entry.total = Number(set.total);
    if (set?.assembledAt) entry.assembledAt = set.assembledAt;
    if (set?.readStartedAt) entry.readStartedAt = set.readStartedAt;
    if (set?.readFinishedAt) entry.readFinishedAt = set.readFinishedAt;
  }
  // A day the dated map names but the sets do not carry has no origins to judge: it says false, explicitly, rather
  // than keeping the label it was written with. applyBusCompleteness has cleared these since 25 Dec 2026, but the write
  // path did not, so a stale complete:true survived the write until the run ended (26 Dec 2026, found by
  // tests/transportCompleteRefusedBelowFloor20261225.test.mjs: the refusal became a correction, and the correction has
  // to cover the days the write does not touch).
  for (const [day, entry] of Object.entries(index.meta.sets.busesByDate)) {
    if (entry && typeof entry === 'object' && !block.sets[day]) entry.complete = false;
  }
  syncBusOpeningHeader(index);
  return index;
}

/**
 * Are the files a finished mark claims actually on disk?
 *
 * A mark in the index is not a file. On 29 Dec 2026 the index said Go Bus had answered for 2026-12-29 (142 rows) and
 * Blue Bus too (15), while none of their five files existed in the tree: every later run read the marks, skipped both
 * operators as "already read for this date", rebuilt the day from the 45 files that were there, and the snapshot gate
 * refused the day again (571 rows claimed, 414 on disk). The read was not short - it never asked.
 *
 * So a source is only already read when every file the set lists for it can be parsed. Anything else means the read
 * asks again, which is what a resume is for.
 */
export function sourceFilesOnDisk(webIndex, date, key, dir) {
  const name = SOURCES[key]?.name;
  const origins = webIndex?.buses?.sets?.[date]?.origins;
  if (!name || !Array.isArray(origins)) return false;
  const files = origins.filter((o) => o && o.operator === name && o.file).map((o) => String(o.file));
  if (!files.length) return false;
  return files.every((file) => {
    try {
      JSON.parse(readFileSync(join(dir, "transportPrices", "bus", file), "utf8"));
      return true;
    } catch {
      return false;
    }
  });
}

/** Which sources this day already has in the index: a run that was cut off continues instead of starting over. */
/**
 * Each operator's own origin list, taken from the newest day before `date` that holds it in full. A source is only
 * "already read" for a day when its own origins are all in that day's set: on 29 Dec 2026 Go Bus held 1 of its 51
 * origins and the run skipped it as "already read for this date", so the day could never be repaired except by the
 * twenty-origin gap pass - and the clock kept the queue moving over a day that was never going to fill (main,
 * 29 Dec 2026: «الشرط يبقى على المصدر نفسه … Go Bus ناقص → يتسأل تانى، هو بس»).
 */
export function operatorBaseline(webIndex, date) {
  const sets = webIndex?.buses?.sets || {};
  const earlier = Object.keys(sets).filter((day) => String(day) < String(date)).sort().reverse();
  const out = {};
  for (const day of earlier) {
    const set = sets[day];
    const byOperator = {};
    for (const origin of Array.isArray(set?.origins) ? set.origins : []) {
      const name = origin?.operator;
      const key = String(origin?.origin ?? origin?.originAr ?? "").trim();
      if (!name || !key) continue;
      (byOperator[name] = byOperator[name] || new Set()).add(key);
    }
    for (const [name, origins] of Object.entries(byOperator)) {
      if (!out[name] || origins.size > out[name].size) out[name] = origins;
    }
  }
  return out;
}

export function sourcesAlreadyRead(webIndex, date, today = new Date().toISOString().slice(0, 10)) {
  const marks = webIndex?.meta?.sources?.[date];
  if (!marks || typeof marks !== "object") return {};
  // Only an operator that finished is skipped. A mark without `done` is a checkpoint from the middle of a read, and
  // skipping it would keep a sample and report the day as read.
  //
  // And only an operator that finished TODAY: a day built from one read on the 28th and another on the 29th holds two
  // read dates in one set, and the snapshot gate refuses it for exactly that ("dates its read 2026-12-29 but its
  // oldest source answered on 2026-12-28"). A row read yesterday is not a row for today's read (main, 29 Dec 2026:
  // «الصفوف اللي مصدرها اتقرا فى يوم تانى تتشال وتتسأل من جديد»).
  const set = webIndex?.buses?.sets?.[date];
  const have = {};
  for (const origin of Array.isArray(set?.origins) ? set.origins : []) {
    const name = origin?.operator;
    const key = String(origin?.origin ?? origin?.originAr ?? '').trim();
    if (!name || !key) continue;
    (have[name] = have[name] || new Set()).add(key);
  }
  const baseline = operatorBaseline(webIndex, date);
  return Object.fromEntries(Object.entries(marks).filter(([key, mark]) => {
    if (!(mark && mark.done === true && String(mark.at || '').slice(0, 10) === today)) return false;
    // The source's own origins, not the day's: a source that is short today is asked again, and the ones that are
    // whole are left alone so the run spends its time on the gap.
    const name = (SOURCES[key] || {}).name;
    const want = name ? baseline[name] : null;
    if (!want || !want.size) return true;
    const got = have[name] || new Set();
    return [...want].every((origin) => got.has(origin));
  }));
}

/**
 * Drop the day's rows that came from an earlier day's read, files and index together, so the read that follows asks
 * those operators again instead of carrying yesterday's rows into today's set.
 *
 * Called on the checkpoint the resume just restored. Returns the operators it dropped and how many files went with
 * them, so the run's log names what it is re-asking rather than silently starting from a smaller number.
 */
export function dropOtherDaySources(webOut, date, today = new Date().toISOString().slice(0, 10)) {
  const indexPath = join(webOut, "transport-prices.index.json");
  let index;
  try {
    index = JSON.parse(readFileSync(indexPath, "utf8"));
  } catch {
    return { dropped: [], files: 0, reason: "no index" };
  }
  const marks = index?.meta?.sources?.[date];
  const set = index?.buses?.sets?.[date];
  if (!marks || typeof marks !== "object" || !set || !Array.isArray(set.origins)) return { dropped: [], files: 0, reason: "nothing to drop" };
  const dropped = Object.entries(marks)
    .filter(([, mark]) => mark && String(mark.at || "").slice(0, 10) !== today)
    .map(([key]) => key);
  if (!dropped.length) return { dropped: [], files: 0 };
  const names = new Set(dropped.map((key) => (SOURCES[key] || {}).name).filter(Boolean));
  const dir = join(webOut, "transportPrices", "bus");
  const kept = [];
  let files = 0;
  for (const origin of set.origins) {
    if (names.has(origin.operator)) {
      try {
        unlinkSync(join(dir, String(origin.file)));
        files += 1;
      } catch {}
      continue;
    }
    kept.push(origin);
  }
  set.origins = kept;
  set.rows = kept.reduce((n, o) => n + (Number(o.rows) || 0), 0);
  set.total = set.rows;
  for (const key of dropped) delete marks[key];
  try {
    writeFileSync(indexPath, JSON.stringify(index, null, 1) + "\n", "utf8");
  } catch {
    return { dropped, files, reason: "could not write the index" };
  }
  return { dropped, files };
}

/** Recompute every bus day's completeness in an index, honouring the absences recorded for that day. */
/**
 * What a day's coverage actually is, in numbers and in names.
 *
 * 29 Dec 2026: 2026-12-30 was written with 458 rows over 48 origins while 42 origins never answered, and the index said
 * nothing about it - the day looked like a day, and only the gate's refusal line knew the difference (main, 29 Dec 2026:
 * «الفهرس يسجّل التغطية بالسنت مش بالكلام … الغياب مايبقاش صامت»). Every day now carries the count it was read to and
 * the names it is missing, so a short day is short in writing.
 */
export function coverageFor(index, day) {
  const baseline = (index?.meta?.busesBaseline?.origins || []).map((name) => String(name).trim()).filter(Boolean);
  const set = index?.buses?.sets?.[day] || null;
  const names = new Set((set?.origins || []).map((o) => String(o.origin || o.originAr || '').trim()).filter(Boolean));
  const missing = baseline.filter((name) => !names.has(name));
  return {
    rows: Number(set?.total ?? set?.rows ?? 0),
    originsRead: names.size,
    originsExpected: baseline.length,
    originsMissing: missing,
  };
}

export function applyBusCompleteness(index, date, completenessOptions = {}) {
  const sets = index?.buses?.sets;
  if (!sets) return index;
  const absentHere = new Set(Object.entries(index.meta?.sources?.[date] || {})
    .filter(([, mark]) => mark && mark.absent)
    .map(([key]) => (SOURCES[key] || {}).name)
    .filter(Boolean));
  const network = completenessOptions.network || index?.meta?.busesNetwork?.operators || null;
  const networkCore = completenessOptions.networkCore || index?.meta?.busesNetwork?.core || null;
  setBaseline(index, 'buses', markBusDayComplete(sets,
    expectedBusOperators().filter(operator => !absentHere.has(operator)), baselineOf(index, 'buses'), { ...completenessOptions, network, networkCore }).baseline);
  // Every day the index carries is re-judged on every write, not only the day being read: a day written under an older
  // rule would otherwise keep a label nothing recomputes, and the next read writes tomorrow, never that day again
  // (25 Dec 2026: 25 December holds 89 origins and says complete:true, and no future run would ever touch it).
  for (const [day, set] of Object.entries(sets)) {
    const entry = index.meta?.sets?.busesByDate?.[day];
    if (entry) entry.complete = set?.complete === true;
  }
  // A day the map names but the sets do not carry has no origins to judge: it says false, explicitly, rather than
  // keeping whatever label it was written with.
  for (const [day, entry] of Object.entries(index.meta?.sets?.busesByDate || {})) {
    if (entry && typeof entry === 'object' && !sets[day]) entry.complete = false;
  }
  return index;
}

/**
 * Refused at the write, never corrected silently: a day claiming to be complete below the operator's own network.
 *
 * The flag is judged in two places - here, as the day is written, and again by applyBusCompleteness when the run
 * finishes - and a writer that reaches the index without either leaves a false "complete" on the site (25 Dec 2026:
 * Go Bus held 42 of its 57 origins and the index said the day was whole; the recompute caught it only because someone
 * remembered to run it). A protection that depends on the next step happening is not a protection, so the writer
 * refuses: it names the day, the operator and the count, and writes nothing.
 */
export class BusDayCompleteBelowFloor extends Error {
  constructor(claims) {
    const list = claims.map(c => `${c.day}: ${c.operator} ${c.have}/${c.need} origins`).join('; ');
    super(`refusing to publish complete:true below the operator's own network - ${list}`);
    this.name = 'BusDayCompleteBelowFloor';
    this.claims = claims;
  }
}

/**
 * Every claim of "this day is complete" that the per-operator network in the index says is false.
 *
 * Checked on both shapes a reader uses (`buses.sets` and `meta.sets.busesByDate`), because a flag written into one of
 * them is a claim someone reads. Rows carried over from an earlier read are not an answer for this date and do not
 * count, the same as in the rule itself.
 */
export function completeClaimsBelowFloor(index) {
  const network = index?.meta?.busesNetwork?.operators || null;
  if (!network || !Object.keys(network).length) return [];
  const counts = (set) => {
    const carried = new Set(set?.carried || []);
    const have = {};
    for (const origin of set?.origins || []) {
      const operator = origin?.operator;
      if (!operator || carried.has(origin?.origin)) continue;
      have[operator] = (have[operator] || 0) + 1;
    }
    return have;
  };
  const claims = [];
  const judge = (day, set) => {
    const have = counts(set);
    for (const [operator, need] of Object.entries(network)) {
      const n = Number(need) || 0;
      if ((have[operator] || 0) < n) claims.push({ day, operator, have: have[operator] || 0, need: n });
    }
  };
  for (const [day, set] of Object.entries(index?.buses?.sets || {})) {
    if (set?.complete === true) judge(day, set);
  }
  for (const [day, entry] of Object.entries(index?.meta?.sets?.busesByDate || {})) {
    // A day the map names without a set has no origins to count: it is a claim with nothing behind it.
    if (entry?.complete === true && !(index?.buses?.sets || {})[day]) judge(day, null);
  }
  return claims;
}

/**
 * Record that an operator runs nothing on a date, without writing any rows.
 *
 * A source that answers "no trips today" used to be silent: nothing was written, the older rows stayed, and the day was
 * judged as if the company had simply not been looked at. The mark says which company, on which day, on whose word.
 */
export async function recordSourceMark(webOut, date, key, mark) {
  const indexPath = join(webOut, "transport-prices.index.json");
  let index;
  try {
    index = JSON.parse(await readFile(indexPath, "utf8"));
  } catch {
    return { written: false, reason: "no index to mark" };
  }
  index.meta = index.meta || {};
  index.meta.sets = index.meta.sets || {};
  index.meta.sets.busesByDate = index.meta.sets.busesByDate || {};
  index.meta.sources = index.meta.sources || {};
  index.meta.sources[date] = index.meta.sources[date] || {};
  // A refusal is recorded as itself, and it is NOT done: the operator answered by closing the door, so a resumed run
  // must ask it again. Before 28 Dec 2026 a refusal left no trace in the index at all, so the next run could not tell
  // "Go Bus said no" from "nobody asked", and the attempt counter charged the day for the source's answer.
  index.meta.sources[date][key] = mark.refused
    ? { rows: 0, at: mark.at || READ_AT, done: false, refused: mark.refused }
    : { rows: 0, at: mark.at || READ_AT, done: true, ...(mark.absent ? { absent: mark.absent } : {}) };
  applyBusCompleteness(index, date);
  // The coverage of every day the index carries, rewritten on every write: a day that was read to 48 of 90 origins
  // says so, by number and by name, instead of looking like a day.
  index.meta.coverage = index.meta.coverage && typeof index.meta.coverage === 'object' ? index.meta.coverage : {};
  for (const day of Object.keys(index.buses?.sets || {})) {
    const coverage = coverageFor(index, day);
    index.meta.coverage[day] = coverage;
    // A day with a named missing origin is not complete, whatever the baseline arithmetic said. The flag is what the
    // app and the clock read, and "complete" over a list of names nobody read is the "9 of 69" main refuses.
    if (coverage.originsMissing.length) {
      if (index.buses.sets[day]) index.buses.sets[day].complete = false;
      if (index.meta.sets?.busesByDate?.[day]) index.meta.sets.busesByDate[day].complete = false;
    }
  }
  prunePastDays(index, todayCairo(), { publishedDays: publishedDaySet() });
  // One day, one record: the dated copy and the set are written from the same builder, never independently.
  syncDayCopies(index);
  // Before the bytes, not after: the index is what the site and the app read, and a false "complete" in it is the lie
  // this guard exists to stop. The correction belongs to applyBusCompleteness; here the only honest answer is refusal.
  const belowFloor = completeClaimsBelowFloor(index);
  if (belowFloor.length) throw new BusDayCompleteBelowFloor(belowFloor);
  await writeFile(indexPath, JSON.stringify(index, null, 1) + "\n", "utf8");
  return { written: true };
}

/**
 * Delete the chunk files of a day the index no longer carries.
 *
 * prunePastDays drops a passed day from the index and its files stayed behind: the 22 December read of the 23rd left
 * 139 files (`bus-1221-*`, `train-1221-*`) that no set pointed at, and the snapshot check refused the whole day for
 * them - «so its rows can never be picked». The files belong to the index, so they are removed with it, by the script
 * and not by a person, or the next run trips on the same 139.
 *
 * It refuses to prune against an index that carries no day at all: that index is the fallback object written when the
 * file could not be read, and pruning against it would delete every chunk in the repository.
 */
export async function pruneChunkFiles(base, index) {
  const days = new Set();
  for (const day of Object.keys(index?.buses?.sets || {})) days.add(String(day));
  for (const day of Object.keys(index?.meta?.sets?.busesByDate || {})) days.add(String(day));
  for (const day of Object.keys(index?.meta?.sets?.trainsByDate || {})) days.add(String(day));
  for (const day of Object.keys(index?.trains?.sets || {})) days.add(String(day));
  if (!days.size) return { removed: 0, skipped: "the index carries no day; nothing to prune against" };
  const stamps = new Set([...days].map(day => day.slice(5).replace("-", "")));
  let removed = 0;
  for (const mode of ["bus", "train"]) {
    const dir = join(base, "transportPrices", mode);
    let names = [];
    try {
      names = await readdir(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      const m = /^(bus|train)-(\d{4})-/.exec(name);
      if (!m || m[1] !== mode || stamps.has(m[2])) continue;
      await unlink(join(dir, name)).catch(() => {});
      removed += 1;
    }
  }
  return { removed };
}

export async function writeWebShape(webOut, mode, date, rows, readAt, mark = null) {
  const base = webOut;
  const dir = join(base, "transportPrices", mode);
  await mkdir(dir, { recursive: true });
  // Read the index first: whether the trains may be written at all depends on the shape it already carries, and
  // writing chunk files for a set that will not be recorded leaves files no reader can find.
  const indexPath = join(base, "transport-prices.index.json");
  let index;
  try {
    index = JSON.parse(await readFile(indexPath, "utf8"));
  } catch {
    index = { meta: {}, trains: { total: 0, origins: [] }, buses: { dates: [], total: 0, sets: {} } };
  }
  if (mode === "train" && index?.meta?.sets?.trainsByDate && typeof index.meta.sets.trainsByDate === "object") {
    return { chunks: 0, skipped: "trains use the per-date shape and a per-train row this script does not build" };
  }
  const operator = String(rows[0]?.operator || "unknown");
  const webRows = rows.map((r) => ({
    id: r.id,
    operator: r.operator,
    origin: r.originAr || r.origin,
    destination: r.destinationAr || r.destination,
    originAr: r.originAr || r.origin,
    destinationAr: r.destinationAr || r.destination,
    // The journey's own stops when the row has them, from/to only as the fallback: a route collapsed to two stops is
    // what broke the search screen, not a missing field.
    stopsAr: Array.isArray(r.stopsAr) && r.stopsAr.length ? r.stopsAr : [r.originAr || r.origin, r.destinationAr || r.destination].filter(Boolean),
    serviceClass: (r.serviceClass || "").replace(/\s+/g, "").toLowerCase() || null,
    earliestDeparture: r.earliestDeparture ? String(r.earliestDeparture).slice(-5) : null,
    priceTravelDate: r.priceTravelDate || date,
    priceFetchedAt: asReadDay(r.priceFetchedAt || readAt),
    // The moment is kept beside the day, never instead of it, and only when the run actually recorded one.
    ...(asReadMoment(r.priceFetchedAtIso || r.priceFetchedAt) ? { priceFetchedAtIso: asReadMoment(r.priceFetchedAtIso || r.priceFetchedAt) } : {}),
    // The carrier's own booking partner number must not enter the tree: sourceQuery owns that rule and the import
    // has to apply it before the row is written, not after a test finds it. Blue Bus rows were written with it on
    // 20 and 21 December 2026 because this line passed the URL through untouched.
    sourceUrl: r.sourceUrl ? stripRetailerId(r.sourceUrl) : null,
    // The exact query behind the row, when the source link a person sees is not that query (Blue Bus is read through a
    // distributor, so its API is the read and the operator's timetable page is the link).
    ...(r.dataSource ? { dataSource: stripRetailerId(r.dataSource) } : {}),
    startFrom: r.startFrom ?? null,
    departureCount: r.departureCount ?? null,
    seatsAvailable: r.seatsAvailable ?? null,
  }));
  // A station that did not answer this time keeps the rows it already had. The operator's set is rewritten whole, so
  // without this a partial read deletes what it could not re-read: on 25 Dec 2026 a read that answered 217 of the 538
  // rows would have replaced the day with a worse one, and a failure at the operator's end would cost the person data
  // they had yesterday. Only stations that answered are replaced; the rest are carried over from the files already on
  // disk, and the day's total is the sum of both.
  const answered = Array.isArray(mark?.answered) ? new Set(mark.answered) : null;
  const kept = [];
  const carriedOrigins = [];
  if (answered) {
    const previous = (index?.buses?.sets?.[date]?.origins || []).filter(o => o.operator === operator && !answered.has(o.origin));
    for (const entry of previous) {
      try {
        const rows = JSON.parse(await readFile(join(dir, entry.file), 'utf8'));
        // A pair this read did answer replaces its older row even when the station as a whole is still owed some.
        const fresh = new Set(webRows.map((row) => `${row.originAr}|${row.destinationAr}`));
        if (Array.isArray(rows)) { kept.push(...rows.filter((row) => !fresh.has(`${row.originAr || row.origin}|${row.destinationAr || row.destination}`))); carriedOrigins.push(entry.origin); }
      } catch {}
    }
    // A gap pass asks a few origins by name and leaves the rest alone on purpose, so the ones it left are still this
    // day's own answer. Only a station that was already carried stays marked as carried.
    if (mark?.gap) {
      const before = new Set(index?.buses?.sets?.[date]?.carried || []);
      carriedOrigins.splice(0, carriedOrigins.length, ...carriedOrigins.filter((name) => before.has(name)));
    }
    // Counted, not just excluded: "how much of this day is carried over" has to be a number someone can read.
    if (carriedOrigins.length) console.error(`carried ${carriedOrigins.length} origin(s) that did not answer: ${carriedOrigins.join(', ')}`);
  }
  for (const row of kept) webRows.push(row);
  const byOrigin = new Map();
  for (const row of webRows) {
    const key = row.originAr;
    if (!byOrigin.has(key)) byOrigin.set(key, []);
    byOrigin.get(key).push(row);
  }
  const stamp = date.slice(5).replace("-", "");
  // This operator's own files for this day are rewritten, not added to: a re-read that finds one origin fewer must
  // not leave yesterday's extra file behind, because the check adds up every file in the directory.
  try {
    const existing = await readdir(dir);
    for (const name of existing) {
      if (name.startsWith(`${mode}-${stamp}-${fileSlug(operator)}-`) && name.endsWith(".json")) {
        await unlink(join(dir, name)).catch(() => {});
      }
    }
  } catch {}
  const origins = [];
  let n = 0;
  for (const [origin, list] of byOrigin) {
    n += 1;
    const file = webChunkName(mode, date, operator, n);
    const body = JSON.stringify(list, null, 1) + "\n";
    await writeFile(join(dir, file), body, "utf8");
    // The digest of the bytes just written, on the row that names the file. A published file with no digest is a file
    // nothing can check: on 22 December the day reached the site with {origin, file, rows, operator} and no sha256 on
    // any of its 100 entries, and the native sync gate reads an empty digest as "no digest" and falls back to a row
    // count - which is how 96 of 200 files went out with the wrong bytes on 21 December. Stamped here, from the bytes
    // in hand, so it describes what was written rather than what someone recomputed later.
    origins.push({ origin, file, rows: list.length, operator, sha256: createHash("sha256").update(body).digest("hex") });
  }

  // readAt is the moment this process STARTED (READ_AT), so using it as the finish wrote a window that begins and
  // ends at the same instant - the 22 December run published a set stamped 05:08:54.572 at both ends while it was
  // still reading at 06:30. The finish comes from the flush that actually finished.
  mergeWebSet(index, mode, date, origins, readAt, { replaceOperator: operator, readStartedAt: READ_STARTED_AT, readFinishedAt: mark && mark.finished ? (mark.finishedAt || new Date().toISOString()) : "" });
  // The origins carried over from a previous read are named on the day, in both shapes the readers use: they are rows
  // that exist, but they are not an answer for this date, so the completeness rule must not count them as one.
  if (mode === "bus" && answered) {
    const set = index?.buses?.sets?.[date];
    const entry = index?.meta?.sets?.busesByDate?.[date];
    for (const holder of [set, entry]) {
      if (!holder) continue;
      // Restated by the write that knows, so a station that has answered since stops being called carried.
      if (carriedOrigins.length) holder.carried = carriedOrigins.slice(); else delete holder.carried;
    }
    if (entry) { if (carriedOrigins.length) entry.carriedCount = carriedOrigins.length; else delete entry.carriedCount; }
  }
  // The operator's own network size, from the source it was read from - not a number in the code. A fixed 123 goes
  // stale the first time an operator adds a station, and nobody would know why the day stopped reading complete.
  if (mode === "bus" && mark?.network && typeof mark.network === "object") {
    index.meta.busesNetwork = index.meta.busesNetwork || { operators: {} };
    index.meta.busesNetwork.operators = { ...(index.meta.busesNetwork.operators || {}), ...mark.network };
    // The names behind those counts, so a day can be judged against the list each operator publishes and a station
    // nobody serves can be marked not_served instead of counted as missing.
    if (mark.networkNames && typeof mark.networkNames === "object") {
      index.meta.busesNetwork.names = { ...(index.meta.busesNetwork.names || {}), ...mark.networkNames };
    }
    // The core a day is judged on, when this pass read a subset. Kept apart from `operators`, which stays the
    // operator's own published network: a core read must never make the network look smaller than it is.
    if (mark.networkCore && typeof mark.networkCore === "object") {
      index.meta.busesNetwork.core = { ...(index.meta.busesNetwork.core || {}), ...mark.networkCore };
    }
    // The tail read weekly: recorded so the next tail pass knows what it covered, and deliberately NOT `core` or
    // `operators` - it is the stations beyond the core, and the day is not judged on it.
    if (mark.networkTail && typeof mark.networkTail === "object") {
      index.meta.busesNetwork.tail = { ...(index.meta.busesNetwork.tail || {}), ...mark.networkTail };
    }
    index.meta.busesNetwork.readAt = readAt;
    index.meta.busesNetwork.total = Object.values(index.meta.busesNetwork.operators).reduce((n, v) => n + (Number(v) || 0), 0);
  }
  if (mark && mark.key) {
    index.meta.sources = index.meta.sources || {};
    index.meta.sources[date] = index.meta.sources[date] || {};
    // `done` is what a resumed run is allowed to trust: the operator returned normally. A checkpoint taken while it
    // was still reading has rows but no mark, so the next run reads that operator again instead of keeping half of it
    // and calling the day complete.
    // Rows kept from an earlier read keep that read's age on the source: a repair of twenty stations does not make the
    // other thirty as new as itself.
    const earlier = index.meta.sources[date][mark.key]?.at;
    index.meta.sources[date][mark.key] = {
      rows: Number(mark.rows) || 0,
      at: kept.length && Date.parse(earlier) < Date.parse(readAt) ? earlier : readAt,
      done: mark.done === true,
      // The operator's own answer said it runs nothing that day: recorded with its evidence, and the day is judged
      // without it. Any other zero-row answer is a failure and leaves the day incomplete.
      ...(mark.absent ? { absent: mark.absent } : {}),
    };
  }
  prunePastDays(index, todayCairo(), { publishedDays: publishedDaySet() });
  // One day, one record: the dated copy and the set are written from the same builder, never independently.
  syncDayCopies(index);
  // Before the bytes, not after: the index is what the site and the app read, and a false "complete" in it is the lie
  // this guard exists to stop. The correction belongs to applyBusCompleteness; here the only honest answer is refusal.
  const belowFloor = completeClaimsBelowFloor(index);
  if (belowFloor.length) throw new BusDayCompleteBelowFloor(belowFloor);
  await writeFile(indexPath, JSON.stringify(index, null, 1) + "\n", "utf8");
  // After the index, never before: the day list the pruning trusts is the one just written.
  await pruneChunkFiles(base, index);
  return { chunks: origins.length, skipped: "" };
}

async function main() {
  const index = await readIndex(OUT);
  index.meta = index.meta || {};
  index.buses = index.buses || { dates: [], sets: {}, total: 0 };
  index.trains = index.trains || { origins: [] };

  // A run that was cut off yesterday - or an hour ago - continues instead of starting over. The web index is the only
  // place that survives between runs (the app shape is written to a temp directory by the job), so the marks live
  // there: one entry per operator per travel date, written with that operator's rows.
  let webIndex = null;
  if (args.webOut) {
    try { webIndex = JSON.parse(await readFile(join(args.webOut, "transport-prices.index.json"), "utf8")); } catch { webIndex = null; }
  }
  const already = args.force ? {} : sourcesAlreadyRead(webIndex, args.date);

  const report = { date: args.date, readAt: READ_AT, dryRun: args.dryRun === true, resumed: Object.keys(already), sources: {}, checkpoints: [] };
  // The first refusal ends the whole run: no retry, no next operator, no trains. Losing one source is bad; getting the
  // reader blocked for the rest of the day is worse, and a day read as a sample is still a day we can read again.
  let stopped = null;
  // Sources that answered only part of their pairs; the run ends failed if this is not empty.
  const unanswered = [];
  const collected = [];

  /** Write everything read so far, in both shapes. Called after every operator: a run killed at the sixth hour keeps
   *  the operators it finished instead of losing the whole day. A failed checkpoint is reported, never fatal. */
  const flush = async (label, { finished = false } = {}) => {
    if (report.dryRun) return;
    // Measured here, once per flush: the moment the run reached this point. The finish written into the set is this,
    // never READ_AT, which is the moment the process started.
    const finishedAt = new Date().toISOString();
    try {
      const busOrigins = [];
      const trainOrigins = [];
      for (const c of collected) {
        if (c.rows.length === 0) {
          if (c.absent && args.webOut) {
            try {
              const marked = await recordSourceMark(args.webOut, args.date, c.key, { absent: c.absent });
              report.web[c.key] = marked.written ? { rows: 0, absent: true } : { rows: 0, absent: true, skipped: marked.reason };
            } catch (err) {
              report.checkpoints.push({ after: label, shape: "web", source: c.key, error: String(err?.message || err) });
            }
          }
          continue;
        }
        const origins = await writeChunks(OUT, c.train ? "train" : "bus", c.operator, args.date, c.rows);
        (c.train ? trainOrigins : busOrigins).push(...origins);
      }
      if (busOrigins.length) {
        index.buses.dates = [...new Set([...(index.buses.dates || []), args.date])];
        index.buses.sets = index.buses.sets || {};
        const previous = index.buses.sets[args.date];
        const merged = new Map();
        const rewritten = new Set(busOrigins.map((o) => o.operator));
        for (const o of previous ? previous.origins || [] : []) {
          if (o.operator && rewritten.has(o.operator)) continue;
          merged.set(`${o.operator || ""}|${o.origin}`, o);
        }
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
        index.meta.sets = index.meta.sets || {};
        index.meta.sets.trains = { travelDate: args.date, fetchedAt: READ_AT };
      }
      await mkdir(OUT, { recursive: true });
      syncDayCopies(index);
      await writeFile(join(OUT, "transportPrices.index.json"), JSON.stringify(index, null, 1) + "\n", "utf8");
    } catch (err) {
      // The rows are still in memory and the next checkpoint tries again; losing a checkpoint is not losing the read.
      report.checkpoints.push({ after: label, shape: "app", error: String(err?.message || err) });
    }
    // Both shapes from one pass, each on its own: the app reads the assets above, the site reads the web repo, and a
    // failure in one is not a reason to skip the other.
    if (args.webOut) {
      report.web = report.web || {};
      for (const c of collected) {
        if (c.rows.length === 0) continue;
        try {
          const written = await writeWebShape(args.webOut, c.train ? "train" : "bus", args.date, c.rows, READ_AT, { key: c.key, rows: c.rows.length, finished, done: c.done === true, ...(finished ? { finishedAt } : {}), ...(c.absent ? { absent: c.absent } : {}), ...(c.answered ? { answered: c.answered } : {}), ...(c.gap ? { gap: true } : {}), ...(c.network ? { network: c.network } : {}), ...(c.networkCore ? { networkCore: c.networkCore } : {}), ...(c.networkTail ? { networkTail: c.networkTail } : {}), ...(c.networkNames ? { networkNames: c.networkNames } : {}) });
          report.web[c.key] = written.skipped ? { skipped: written.skipped, rows: c.rows.length } : { chunks: written.chunks, rows: c.rows.length };
        } catch (err) {
          report.checkpoints.push({ after: label, shape: "web", source: c.key, error: String(err?.message || err) });
        }
      }
    }
    // A file the wrapper watches: the moment it changes, what finished so far is committed to the branch. A checkpoint
    // that only lives in the working tree is lost with the job, which is what the first version of this got wrong.
    if (process.env.RAFEEQ_CHECKPOINT_FILE) {
      await writeFile(process.env.RAFEEQ_CHECKPOINT_FILE, JSON.stringify({ after: label, at: new Date().toISOString(), sources: Object.keys(report.web || {}) }) + "\n", "utf8").catch(() => {});
    }
    report.checkpoints.push({ after: label, at: new Date().toISOString(), rows: collected.reduce((n, c) => n + c.rows.length, 0) });
  };

  for (const key of wanted) {
    const src = SOURCES[key];
    if (!src) {
      report.sources[key] = { error: "unknown operator" };
      continue;
    }
    if (already[key] && sourceFilesOnDisk(webIndex, args.date, key, args.webOut)) {
      report.sources[key] = { skipped: "already read for this date", rows: Number(already[key].rows) || 0 };
      continue;
    }
    if (already[key]) {
      // The index said this operator was done for the day and its files are not there. Read it again.
      report.reasked = [...(report.reasked || []), key];
    }
    try {
      // The entry exists before the first request, so a source that reports progress can be written while it is still
      // reading: Super Jet alone is 2,712 pairs, and a checkpoint that waits for it to finish is no checkpoint at all.
      const entry = { key, operator: src.operator, rows: [], done: false };
      collected.push(entry);
      if (READ_KIND === "gap") entry.gap = true;
      const onProgress = async (rows, answered) => {
        entry.rows = Array.isArray(rows) ? rows.slice() : [];
        if (Array.isArray(answered)) entry.answered = answered;
        report.sources[key] = { rows: entry.rows.length, refused: false, partial: true };
        await flush(key);
      };
      let out;
      if (key === "superjet") out = await fetchSuperJet(args.date, LIMIT, onProgress);
      else if (key === "gobus") out = await fetchGoBus(args.date, LIMIT, onProgress, ORIGINS_WANTED, READ_KIND);
      else if (key === "highjet") out = await fetchHighJet(args.date, onProgress);
      else if (key === "bluebus") out = await fetchBlueBus(args.date, onProgress);
      else out = { rows: [], coverage: null };
      entry.rows = out.rows;
      // Only a source that returned normally is "done": a checkpoint written mid-read carries its rows but not the
      // mark, because a resumed run must read that source again instead of trusting half of it.
      entry.done = out.partial !== true;
      // A gap pass of Go Bus asks a few stations, so it cannot finish the source: it leaves the mark as it found it.
      if (entry.gap && key === "gobus") entry.done = webIndex?.meta?.sources?.[args.date]?.gobus?.done === true;
      // A source that answers with nothing writes nothing: the rows the index already holds for it stay, and the
      // report says so. Zero written into the data is worse than zero left out - someone reads the zero and builds on
      // it (Ahmed, 20 Dec 2026).
      // An absence the operator itself stated is a fact for that day, recorded and used when the day is judged. A zero
      // answer with no such statement is a failure: it is reported loudly and the day stays incomplete.
      if (out.absent) entry.absent = out.absent;
      // Which stations answered at all: the writer keeps the previous rows of the ones that did not.
      if (Array.isArray(out.answeredOrigins)) entry.answered = out.answeredOrigins;
      // What this pass was asked for, carried to the writer: a core read reports `networkCore`, a tail read
      // `networkTail`, and a full read `network`. Without this line the writer's own `mark.networkCore` branch could
      // never fire - the fetcher computes the core counts and drops them on the floor, so the index kept no core and
      // every day was judged against the operator's WHOLE published network (measured 29 Dec 2026: Super Jet carries 41
      // origins in the baseline and was required to reach 56, so no bus day could ever be complete).
      if (out.networkCore && typeof out.networkCore === 'object') entry.networkCore = out.networkCore;
      if (out.networkCoreNames && typeof out.networkCoreNames === 'object') entry.networkNames = out.networkCoreNames;
      if (out.networkTail && typeof out.networkTail === 'object') entry.networkTail = out.networkTail;
      if (out.networkTailNames && typeof out.networkTailNames === 'object') entry.networkNames = { ...(entry.networkNames || {}), ...out.networkTailNames };
      if (out.network && typeof out.network === 'object') entry.network = out.network;
      if (out.networkNames && typeof out.networkNames === 'object') entry.networkNames = { ...(entry.networkNames || {}), ...out.networkNames };
      const pairs = out.pairs ? { pairs: out.pairs } : {};
      report.sources[key] = out.rows.length
        ? { rows: out.rows.length, refused: false, ...pairs, ...(out.bandsWithoutFare ? { bandsWithoutFare: out.bandsWithoutFare } : {}), ...(out.tripsWithNoBand ? { tripsWithNoBand: out.tripsWithNoBand } : {}) }
        : out.absent
          ? { rows: 0, refused: false, absent: true, ...pairs, why: out.absent.why, evidence: out.absent.evidence, note: `${src.name} published no trips for this day; the day is marked as missing it` }
          : { rows: 0, refused: false, ...pairs, keptPrevious: true, note: `${src.name}: the source answered with no rows; the rows already in the index are left as they are` };
      if (out.gate) report.sources[key].gate = out.gate;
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
      await flush(key);
    } catch (err) {
      // What this source read before it stopped is kept: those rows really were read, and the day's row count shows
      // the shortfall rather than pretending the source had nothing.
      const read = collected.find((c) => c.key === key)
      report.sources[key] = { rows: read ? read.rows.length : 0, refused: err instanceof Refused, error: String(err.message || err) };
      if (err instanceof Unanswered) report.sources[key].unanswered = err.pairs.length;
      if (read && Array.isArray(err?.answeredOrigins)) read.answered = err.answeredOrigins;
      if (read && read.rows.length) await flush(key);
      // An unanswered pair does not stop the other operators - the day is still worth as much as it can get - but it
      // is remembered here so the job ends failed instead of reporting a short day as a finished one.
      if (err instanceof Unanswered) unanswered.push({ source: key, error: String(err.message || err) });
      if (err instanceof Refused) {
        // A refusal is one operator's answer, not the run's (main, 28 Dec 2026: "٤٢٩ على مشغّل مايوقفش باقي
        // المشغّلين"). The rows already read stay, the remaining operators are still asked, and the run ends red so
        // the refusal is visible - but a rate limit at one company must not cost the day every other company.
        // The index carries the refusal, so the attempt counter can tell the source's answer from our own failure.
        if (!report.dryRun) {
          try {
            await recordSourceMark(args.webOut, args.date, key, { refused: { why: String(err.message || err), at: new Date().toISOString() } });
          } catch (markErr) {
            report.sources[key].markError = String(markErr.message || markErr);
          }
        }
        stopped = { source: key, error: String(err.message || err) };
        continue;
      }
    }
  }

  if (wantTrains && !already.enr) {
    try {
      const trainEntry = { key: "enr", operator: SOURCES.enr.operator, rows: [], train: true, done: false };
      collected.push(trainEntry);
      const out = await fetchEnr(args.date, LIMIT, async (rows) => {
        trainEntry.rows = Array.isArray(rows) ? rows.slice() : [];
        report.sources.enr = { rows: trainEntry.rows.length, refused: false, partial: true };
        await flush("enr");
      });
      trainEntry.rows = out.rows;
      trainEntry.done = true;
      report.sources.enr = out.rows.length
        ? { rows: out.rows.length, refused: false }
        : { rows: 0, refused: false, keptPrevious: true, note: "ENR: the source answered with no rows; the train rows already in the index are left as they are" };
      await flush("enr");
    } catch (err) {
      report.sources.enr = { rows: 0, refused: err instanceof Refused, error: String(err.message || err) };
    }
  } else if (wantTrains && already.enr) {
    report.sources.enr = { skipped: "already read for this date", rows: Number(already.enr.rows) || 0 };
  }

  if (report.dryRun) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  await flush("end", { finished: true });
  if (stopped) {
    report.stopped = stopped;
    console.error(`::error::stopped on a refusal from ${stopped.source}: ${stopped.error}`);
    console.error("What was read before it is written and committed as a partial set; nothing is retried in this run.");
  }
  console.log(JSON.stringify(report, null, 2));
  // A stopped run is a failed run: the job must not report success for a day it read half of.
  if (stopped) process.exitCode = 1
  // Same rule for a source that answered only part of its pairs: the rows that did come back are published, and the
  // run still ends red with the names in the log.
  if (unanswered.length) {
    for (const u of unanswered) console.error(`::error::${u.source} answered only part of its station pairs: ${u.error}`)
    process.exitCode = 1
  };
}

// Run only when executed, so a test can import the pure parts above without starting a network read.
if (RUNNING) await main();
