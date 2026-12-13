# Prayer card backgrounds

Every file here ships inside the app. One record per file: what it is, where it came from, and the licence that lets it
ship in a commercial app.

## al-azhar-night.webp

- What: the Al-Azhar mosque minarets at night, 1170x450 (390x150 at 3x, the card's own size), WebP, 31,116 bytes.
- Source: https://www.pexels.com/photo/night-view-of-historic-al-azhar-mosque-minarets-36692956/
- Photographer: Muhamad Guruh Budi Hartono
- Licence: Pexels License, https://www.pexels.com/license/ — free for commercial use, no attribution required,
  modification allowed.
- Recorded: 13 December 2026, from the photograph lane's handoff.

Nothing generated, borrowed or unlicensed goes in this folder. A file without a record here is not shipped: the slot in
`src/utils/prayerCardBackground.js` stays `ready: false` until its picture and its licence arrive together.
