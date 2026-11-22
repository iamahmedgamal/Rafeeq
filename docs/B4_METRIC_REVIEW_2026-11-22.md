# B4 analytics checkpoint, r35

Date: 2026-11-22. Local source preparation only. No production reads, deployment, push or publication.

Accepted score stays 11/21 = 52.38%. B4 remains PARTIAL. This checkpoint closes specific local truthfulness faults, not every analytics surface or live-data validation.

## Sources and definitions

| Surface | Meaning and boundary |
| --- | --- |
| Google account card | Every loaded Auth account with a Google linked-provider entry, once per account. Linked membership order is irrelevant. A multi-provider account contributes to more than one provider category. Percentages use loaded account count, not sum of memberships. |
| Auth fallback | The one provider value saved in each loaded application user record. This is not a complete set of linked methods or proof of original registration method. Missing metadata is unknown. |
| Guests | Explicit anonymous provider values in application records, at most 1000 loaded records. A bare Auth record, email or phone number does not prove anonymous or password sign-in. |
| Auth scan | At most 20000 records, paged at 500. Repeated UID rows are deduplicated. A full-cap scan is marked limited. Malformed rows fail the source instead of becoming zero. |
| Auth activity | Most recent valid past login or token-mint timestamp. One bad/future timestamp cannot conceal another valid one. Creation windows exclude future dates. |
| Recorded deletions | Count of application accountDeletions records, not proof of every deletion in Firebase history. Failed/forbidden/malformed aggregation is null with a source state. Zero requires a successful valid count response. |
| Application activity | Loaded users with valid lastSeen, or firstSeen when absent, within rolling windows. A local clock ages the figures every 30 seconds without another database request. This is not guaranteed live connectivity. |
| Daily charts | Cairo calendar days, with future timestamps excluded. Calendar buckets stay distinct through daylight-saving changes. |
| Overview samples | Users: newest 1000 with lastSeen. Community profiles: at most 1000, not activity ordered. Event chart: latest 5000 in the 90-day source window. Versions use the whole loaded user sample as their percentage denominator. |
| Pro | isPro flags in loaded community profiles, not a new entitlement check or subscription grant. |
| Payments | Positive, non-test EGP/USD activated or code_sent amounts within the newest 200 payment requests. Separate currencies remain separate. |
| Push | Number of fcmTokens documents. No invented device count, delivery guarantee or percentage from different collections. |
| Overview AI | Latest 100 records. Mean latency excludes missing, nonnumeric, negative and nonfinite values. A genuine zero remains valid. Measurement count is shown. |
| Mixed usage summary | Independent numbers, without meaningless percentage bars across unlike units. Missing sources remain visible as dashes. |
| Referrals | Successful registered, complete, non-self records in the newest 1000-row ledger. Legacy profile counters remain separate. Zero bonuses stay zero. Missing historical bonuses remain unknown, with a labelled known subtotal; today's reward rate is never projected backward. |
| Referral source failure | Server-confirmed reads only. Failure is an explicit unavailable state, not an empty success. Manual reconnect/retry retrieves current server data. Inviter IDs outside the profile sample remain included. |

The dashboard exposes ten readable metric-definition sections and source bounds. No reward settings, grants, points balances, notification actions or role permissions were changed by this checkpoint. Existing referral-settings controls were not used during QA.

## Official schema verification

- https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/UserInfo
  - createdAt and lastLoginAt are epoch milliseconds; lastRefreshAt is RFC 3339.
  - customAuth records custom-token authentication. It is not anonymous evidence.
- https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/ProviderUserInfo
  - Provider records identify individual identity providers.
- https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/SetAccountInfoResponse
  - providerUserInfo contains the linked identity providers, not an ordered original-registration claim.

All three official pages were fetched on this checkpoint. No account data was fetched from production.

## Deliberately still open

- B4 is not complete. The detailed AdminAI usage surface still needs its own source/window/failure audit. Its older code currently treats missing latency as zero, assumes non-fallback logs are Gemini success, has a numeric success-count/ok-response-name collision, and can use an unbounded-time fallback sample under a seven-day label. Conversation summary labels also need to distinguish loaded IDs/messages from unique people or full history.
- Other dashboard analytics sections have not all been re-audited under B1's roughly forty-tab criterion.
- No live analytics or actual Android proof is claimed. Existing production-read and release gates remain.

## Replay and evidence

- New regular tests cover linked membership order, missing metadata, invalid dates, honest deletion failures, bounded pagination, UID deduplication, Cairo boundaries, latency sample quality, and historical referral awards.
- harness-local/analytics-server.mjs runs the actual account handler against synthetic local services. All external network access is refused or replaced.
- harness-local/analytics-proof.cjs verifies authorization, source failures, privacy of summaries, actual overview/referral UI, local activity aging, and explicit failed-read recovery. It never saves reward settings.
- Screenshots named analytics-* were made from synthetic fixtures, not production counts or reward rates.
