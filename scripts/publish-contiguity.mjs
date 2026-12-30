// The published index has to be one unbroken run of days.
//
// 29 Dec 2026: 2026-12-29 had never been published, a run was reading 2026-12-30, and publishing it would have left the
// site serving 27, 28, 30 - a hole where the day users were living in should be. That is the same defect as a mixed
// day wearing different clothes: the index stops describing a continuous stretch of travel (main, 29 Dec 2026:
// «ممنوع ينشر يوم لو فيه يوم قبله مش منشور … الفهرس لازم يفضل متصل»).
//
// The rule: publishing `day` is refused while any date between the oldest day the index carries and `day` is missing
// from what the index would serve. The missing day is named, because a refusal without the name is a refusal nobody
// can act on.
//
// A day that is already behind us in Cairo is not a gap to wait for (30 Dec 2026): nobody can read it any more, so a
// missed day would have held back every day after it for good. It stays named in `meta.missedDays`. Today still counts.
import { readFileSync } from "node:fs";
import { cairoTomorrow } from "./transport-date.mjs";

export const dayAfter = (day) => {
  const [y, m, d] = String(day).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

const cairoToday = () => cairoTomorrow(new Date(Date.now() - 24 * 60 * 60 * 1000));

/** The first date in [oldest .. day), from `today` on when it is given, missing from `days`; null when unbroken. */
export function firstGap({ day, days, today = "" }) {
  const present = new Set([...days].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
  if (!present.size) return null;
  const oldest = [...present].sort()[0];
  if (oldest > day) return null;
  // Up to the day before the one being published: `day` is what this publish is adding.
  for (let at = today > oldest ? today : oldest; at < day; at = dayAfter(at)) if (!present.has(at)) return at;
  return null;
}

const busDays = (index) => Object.keys(index?.buses?.sets || {});

if (process.argv[1] && process.argv[1].endsWith("publish-contiguity.mjs")) {
  const arg = (name) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > -1 ? process.argv[i + 1] : "";
  };
  const day = arg("day");
  const read = (path) => {
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch {
      return null;
    }
  };
  const published = busDays(read(arg("index")));
  const snapshot = busDays(read(arg("snapshot")));
  const gap = firstGap({ day, days: [...published, ...snapshot], today: arg("today") || cairoToday() });
  if (gap) {
    console.error(`::error::${day} is not published: ${gap} is missing from the index, and a day does not go out ahead of one it follows`);
    process.exit(1);
  }
  console.log(`publish order ok: ${day} follows an unbroken run from ${[...new Set([...published, ...snapshot])].sort()[0]}`);
}
