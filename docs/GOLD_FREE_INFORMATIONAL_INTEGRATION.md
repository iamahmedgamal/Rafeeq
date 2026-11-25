# Free indicative gold integration, November25,2026

Ahmed clarified that Rafeeq is free and Pro is unrelated to gold/pound prices, then requested one indicative price per instrument rather than dealer tables. Fresh Arabic/English API documentation permits free feed use, own presentation, browser/server requests and caching. Terms direct automation to API and rate limits. The future commercial-license FAQ is not treated as automatically forbidding this free informational feature. This judgment does not cover resale, investment advice, or paid access to data.

Sources checked: https://getdaleelak.com/ar/api , https://getdaleelak.com/en/api , https://getdaleelak.com/ar/terms . No provider outreach or paid account.

Four fixed iSagha sell-to-customer quotes via Daleelak:18/21/24 gram and goldpound. No averages, silent dealer fallback, global conversion, silver, recommendation or ranking. Material basis/unit, source observation time (Cairo), attribution and workmanship/stamp exclusions remain visible. Profile sources sheet explains basis and links existing currency/gold providers. It is not a claim to list every provider in the app.

Existing api/ip route local_gold_v1, authenticated including anonymous Firebase users, no Pro gate. Shared Firestore internalFx/daleelakGold uses server credentials and CAS reservation before fetch; one attempt per hour across instances, failures consume slot,429honors longer Retry-After. No new serverless function, credential, cron or operational setting. No raw upstream fields beyond validated quotes returned. Invalid/stale24h/future/inverted/unsupported data withheld; retained fallback clearly marked on refresh failure. Fixed source missing does not silently switch.

Tests:1093regular pass, lint and production/emulator builds. Actual normal-account320dark UI proves four compact prices/no extra dealers, tabs, stale/error states, sources entry/detail. UI prices are synthetic fixtures, not market evidence. One current public feed research read validated all four against adapter, but no production app/storage writes. Real handler/auth/shared CAS read/write tested only in local emulators, repeated request retains same snapshot/hour slot and unauthenticated request401. No deployed integration or device delivery claim.

Next: notification preferences/daily fresh-price workflow, separately bounded. Current gold package is not deployed; no final transfer until home signal. Previous preparation-only doc is historical and superseded for this free informational scope.
