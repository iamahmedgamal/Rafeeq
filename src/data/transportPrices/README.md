# transportPrices snapshots

A snapshot is the chunk files **and** `../transportPrices.index.json`. The index is not a
derived artifact that can be rebuilt later: the app builds its origin and destination
pickers from the index, and loads a chunk only for the file the index names.

## Rules when refreshing a snapshot

1. Write the chunks and the index in the same pass, with the same per-set dates in `meta.sets`
   (`travelDate`, `fetchedAt`, and `fetchedFrom`/`fetchedTo` when a set was read across more than one day). An index from an older snapshot points at rows that are no longer
   there, and the component will show the old date over new prices.
2. After writing the index, check origin coverage: every `originAr` that appears in the
   chunks must be listed under `buses.origins` (or `trains.origins`), and every
   destination under that origin. A row whose origin is missing from the index exists in
   the data but can never be selected, which looks like coverage and is not.
3. Do not change the localStorage version key. The component keys its cache on the section's own
   set (`travelDate|fetchedFrom|fetchedTo` from `meta.sets`) and evicts other versions, so a new
   snapshot cannot serve old prices under a new date line, and the two sections never share a key.
   Reusing the old version string breaks that.

## The example to keep in mind

The 2026-12-06 Super Jet refresh contained 10 rows whose origin is الأقصر. الأقصر was not
an origin in the 2026-12-02 index, so those 10 rows were unreachable in the picker until
the index was regenerated: 388 of 398 rows were selectable, 10 were not. Nothing in the
chunk files looked wrong.

## Map provenance

The metro map image the app displays (`<img src="/cairo-metro-map-2024.jpg">` in
`src/components/Transit.jsx`) is a file the user supplied, not the Cairo Metro company's drawing: the authority publishes only one network map,
`https://www.cairometro.gov.eg/images/2020-9.jpg` (linked from `https://www.cairometro.gov.eg/ar/Maps`),
dated 2020-09 by its own filename and therefore behind the network we hold, so it is a reference
only and nothing in the app should claim it as the official map.

## Reviewer note: compare the two levels, not each level against itself

The 2026-12-06 defect: every row carried its own correct dates, and `routePriceLabel` printed them per row, so the
row label was honest. The section header above it printed the top-level scalar dates, which were the bus values, so
the same screen said 2026-12-07 over rows dated 2026-12-02. A review that checked either level alone passed it.
When a screen prints a date, check the row level and the section header against each other.

Where the dates sit now (28 Dec, decision from Ahmed): the row prints its amount only — «أرخص سعر ظاهر: من X ج» — and
the dates are stated once per day and operator, in the amber line above the prices table and the «day is incomplete»
banner. `routePriceDatesNote` still returns the dates, and a surface with no day-level line of its own (the intercity
card) prints that note under the amount, because a number with no day and no read time reads as a fixed fare. The gate
is unchanged: a row missing either date prints no amount at all.

## Seats are a snapshot, never "available now"

`seatsAvailable` on a train row is what the operator's own answer said at `priceFetchedAt`, not a live count: 72% of
the 2026-12-21 rows carry 0 simply because the read happened before those seats went on sale. A screen that shows it
must print it with the day it was read ("آخر قراءة" + the date). Never «متاح الآن», never a bare number.

`trainTypeAr` is the operator's own class label and is absent on some rows, never null. A reader must tolerate the key
being missing rather than checking for null: `journey.trainTypeAr && …` and `.filter(Boolean)` are the pattern in
`src/components/RailJourneyFinder.jsx`.

The trains are dated sets under `meta.sets.trainsByDate`, one per travel day. `trains.total` is every row the file
carries, summed over those sets - the same meaning `buses.total` has; a single day's count is `sets[day].rows`. The
header `trains.origins` describes the newest day the file actually carries - its files, its read stamps, built from that
day's own `files[]`. It used to describe one fixed day while the sets moved on, which meant the header named
files that were not there (fixed 20 December 2026). The index carries today and tomorrow only: a past day is removed
with its chunk files, because a past day cannot be read whole.

Every dated train set names its own files: `meta.sets.trainsByDate["YYYY-MM-DD"].files` is a list of
`{name, rows, sha256}`, the same facts the header carries in `trains.origins[]`. A reader takes the file names from
that list; it never derives `train-MMDD-NN.json` from the date, because a day that came back with one station fewer
would then ask for a file that is not there.
