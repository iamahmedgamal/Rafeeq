# Company cards and alias search, local r38 checkpoint

This is an unpublished part of the accumulated final batch, not a new hosted or Android release. The accepted scope score remains 11/21.

## Implemented

- A company grid with real local logo artwork where available, brand names and clear source-attributed status.
- Opening a company expands its reason/source details to full width. The source and review date are reachable from the card.
- Separate consumer, supported grassroots and pressure descriptions. Microsoft retains its source's reasonable-alternatives condition.
- Older press mentions and missing evidence remain unconfirmed. Neither is a no-boycott verdict.
- Arabic/English spelling aliases work in both directions, with punctuation, accents and Arabic diacritics normalized. Partial Arabic search also works.
- Distinct brands and corporate relatives are not spelling aliases: Disney+ is not Disney; Caltex/Texaco are not Chevron spelling variants. Company-source text can still make related brands discoverable without merging their identities.
- The old technical listing-record phrase has been removed from company group summaries. The same source-status treatment is used above product groups.

## Sources and limits

The BDS guide was fetched and read on 2026-11-22:
https://bdsmovement.net/Guide-to-BDS-Boycott

Reasons are attributed to BDS, not presented as independent adjudications of all allegations or of every product.

Logo coverage is 23 of the 56 reference brands. The rest have name-only fallbacks and remain an open gap. Artwork comes from Simple Icons 16.38.1 with original source/guideline/license metadata preserved in `src/data/brandLogos.js`. Package and artwork rights are not treated as interchangeable; the package disclaimer and license are included under `public/brand-logos/`. This does not claim every individual logo is CC0 or that rights review is complete. No external logo service is called at runtime.

## Executed proof

543/543 combined tests, clean lint and a production build passed after these changes and the conversation retry changes. A browser rendered the real ProductsDirectory component locally with the app's font files, external requests blocked, and no production writes. Mobile and desktop layouts were visually inspected. Actual interactions proved Arabic and English McDonald's search, opening reason/source details, Disney+ search, old press remaining unconfirmed, no-source search remaining unconfirmed, and loaded real logo images. An initial narrow detail layout was corrected to span the full grid width and rechecked.

No new push/deploy and no physical-phone proof occurred at this checkpoint.
