# Gemini model evidence (fetched 21 Nov 2026, no API key, no live calls)

Sources: https://ai.google.dev/gemini-api/docs/pricing (saved as pricing.txt, 42,966 bytes) and https://aistudio.google.com/docs/deprecations (saved as deprecations.txt). Line numbers refer to those saved extracts.

## gemini-3.6-flash
pricing:
  [pricing.txt near line 151] `gemini-3.6-flash`
  [pricing.txt near line 151] | Input price | Free of charge | $0.75 through December 31, 2026. $1.50 starting January 1, 2027. |
  [pricing.txt near line 151] | Output price (including thinking tokens) | Free of charge | $3.75 through December 31, 2026. $7.50 starting January 1, 2027. |
deprecations:
  [deprecations.txt line] 35:| `gemini-3.6-flash` | July 21, 2026 | No shutdown date announced | |
  [deprecations.txt line] 37:| `gemini-3.5-flash` | May 19, 2026 | N/A | `gemini-3.6-flash` (`gemini-3.5-flash` is no longer available in Google AI Studio; the endpoint is not shutting down and automatically routes API requests to `gemini-3.6-flash`) |
  [deprecations.txt line] 46:| `gemini-3-flash-preview` | December 17, 2025 | No shutdown date announced | `gemini-3.6-flash` |
  [deprecations.txt line] 86:| `gemini-2.5-flash-preview-05-20` | May 20, 2025 | November 18, 2025 | `gemini-3.6-flash` |
  [deprecations.txt line] 87:| `gemini-2.5-flash-preview-09-2025` | September 25, 2025 | February 17, 2026 | `gemini-3.6-flash` |
  [deprecations.txt line] 95:| `gemini-2.0-flash` | February 5, 2025 | June 1, 2026 | `gemini-3.6-flash` |
  [deprecations.txt line] 96:| `gemini-2.0-flash-001` | February 5, 2025 | June 1, 2026 | `gemini-3.6-flash` |
## gemini-3.5-flash-lite
pricing:
  [pricing.txt near line 200] `gemini-3.5-flash-lite`
  [pricing.txt near line 200] | Input price | Free of charge | $0.30 (text / image / video / audio) |
  [pricing.txt near line 200] | Output price (including thinking tokens) | Free of charge | $2.50 |
  [pricing.txt near line 200] | Used to improve our products | Yes | No |
deprecations:
  [deprecations.txt line] 36:| `gemini-3.5-flash-lite` | July 21, 2026 | No shutdown date announced | |
  [deprecations.txt line] 38:| `gemini-3.1-flash-lite` | May 7, 2026 | May 7, 2027 | `gemini-3.5-flash-lite` |
  [deprecations.txt line] 74:`gemini-2.5-flash` is deprecated and is no longer available to select in Google AI Studio. Effective December 1, 2026, all API requests to `gemini-2.5-flash` will automatically route to `gemini-3.5-flash-lite` and be billed at Gemi
  [deprecations.txt line] 78:| `gemini-2.5-flash` | June 17, 2025 | December 1, 2026 | `gemini-3.5-flash-lite` (`gemini-2.5-flash` is no longer available in Google AI Studio; effective December 1, 2026, API requests to `gemini-2.5-flash` will automatically rou
## gemini-3.1-flash-lite
pricing:
  [pricing.txt near line 289] `gemini-3.1-flash-lite`
  [pricing.txt near line 289] | Input price | Free of charge | $0.25 (text / image / video) $0.50 (audio) |
  [pricing.txt near line 289] | Output price (including thinking tokens) | Free of charge | $1.50 |
  [pricing.txt near line 289] | Used to improve our products | Yes | No |
deprecations:
  [deprecations.txt line] 38:| `gemini-3.1-flash-lite` | May 7, 2026 | May 7, 2027 | `gemini-3.5-flash-lite` |
  [deprecations.txt line] 53:| `gemini-3.1-flash-lite-preview` | March 3, 2026 | May 25, 2026 | `gemini-3.1-flash-lite` |
  [deprecations.txt line] 85:| `gemini-2.5-flash-lite-preview-09-2025` | September 25, 2025 | March 31, 2026 | `gemini-3.1-flash-lite` |
  [deprecations.txt line] 97:| `gemini-2.0-flash-lite` | February 25, 2025 | June 1, 2026 | `gemini-3.1-flash-lite` |
  [deprecations.txt line] 98:| `gemini-2.0-flash-lite-001` | February 25, 2025 | June 1, 2026 | `gemini-3.1-flash-lite` |
  [deprecations.txt line] 99:| `gemini-2.0-flash-lite-preview` | February 5, 2025 | December 9, 2025 | `gemini-3.1-flash-lite` |
  [deprecations.txt line] 100:| `gemini-2.0-flash-lite-preview-02-05` | February 5, 2025 | December 9, 2025 | `gemini-3.1-flash-lite` |
## gemini-2.5-flash-lite
pricing:
  [pricing.txt near line 497] `gemini-2.5-flash-lite`
  [pricing.txt near line 497] | Input price (text, image, video) | Free of charge | $0.10 (text / image / video) $0.30 (audio) |
  [pricing.txt near line 497] | Output price (including thinking tokens) | Free of charge | $0.40 |
deprecations:
  [deprecations.txt line] 74:`gemini-2.5-flash` is deprecated and is no longer available to select in Google AI Studio. Effective December 1, 2026, all API requests to `gemini-2.5-flash` will automatically route to `gemini-3.5-flash-lite` and be billed at Gemi
  [deprecations.txt line] 79:| `gemini-2.5-flash-lite` | July 22, 2025 | No shutdown date announced | |

## Notes
- Pricing page line 8: 'Start building free of charge with generous limits'. No numeric free-tier rate limits appear in the extract; none are claimed.
- 'Used to improve our products: Yes' on Free Tier for 3.6-flash, 3.5-flash-lite, 3.1-flash-lite, 2.5-flash-lite (pricing.txt lines 164, 211, 300, 510). Paid Tier: No.
- 3.6-flash and 3.8 flash rows state the paid price changes on 1 Jan 2027 (pricing.txt lines 157-161); the free tier row stays 'Free of charge' in the extract. Terms can change; recheck before relying long-term.
- Retired / deprecated, so excluded: gemini-2.0-flash (shut down 1 Jun 2026, deprecations.txt line 95), gemini-2.5-flash (deprecated; API requests route to gemini-3.5-flash-lite on 1 Dec 2026, lines 74 and 78).
- gemini-3.1-flash-lite retires 7 May 2027 (deprecations.txt line 38); replacement gemini-3.5-flash-lite. Plan to review before then.
- Privacy page: Ahmed approved the conditional free-tier disclosure on 21 Nov 2026 (WhatsApp 2:48 PM); added to public/privacy.html in this copy only, not published.
