# Display name plus username, r162

Private local implementation, 23 November 2026. Owner requested both a display name and username in the original voice message ending NzYwMzZFOQA=, received around 23:37 Cairo. The five-letter/two-name suggestion was a question, not a decided restriction.

## Behavior

- Profile completion now explicitly asks for both fields. A short single display name such as مي or علي is enough. Display names are labels, not legal identity. Trimmed NFC text must contain a letter, be 1 to 40 Unicode code points and avoid invisible control/format characters, except joining characters used in legitimate names. Uniqueness remains the username's job.
- Existing accounts stay signed in. They can postpone completion and keep browsing/using the app. No automatic rename, bulk migration or account lockout. On next sign-in/app opening an incomplete profile is prompted again; obsolete completion/skip flags no longer incorrectly declare it complete.
- Existing short or long administrative usernames are retained unchanged when adding a name. Changing the username uses the existing ordinary rules and uniqueness/reserved-name protection.
- Public display name is never silently filled from username or email prefix. An existing Google display name may be offered for explicit confirmation.
- Profile save and explicit administrative identity edits reject blank fields. Unrelated administrative changes can preserve a legacy incomplete identity without inventing a name. Ordinary post/comment creation asks for completion of both fields; existing staff bypass remains unchanged.
- Completion preserves the selected stored avatar and omitted gender/name color. Existing frames, background, records, permissions and username claims remain under their prior protection.
- Comment and reply identities place the display name beside the avatar, with a full-width secondary username underneath. Actions no longer squeeze the name and handle into many tiny columns. A maximum-length 64-character handle necessarily wraps but stays inside its card, in light and dark mode at 320px.

## Verification

- 872 regular tests pass, lint passes, production build passes. Existing bundle-size warning remains.
- 87 Firestore rule tests pass. No rules changed.
- Actual current API with isolated Auth/Firestore emulators: blank name and username rejected; short Arabic names accepted; one-character and 64-character existing usernames retained; arbitrary metadata/gender/color retained; administrative explicit erasure rejected; unrelated point adjustment preserves legacy blank name; incomplete ordinary profile cannot create a post.
- Actual built UI with synthetic authenticated account: missing-name prompt preserves existing x username; postpone leaves app access; prompt returns after reload; entering مي saves both through actual API; profile editing rejects whitespace-only name. An editor role is used only to access the existing private web preview gate, not as a substitute for the separate ordinary-user API checks.
- Inspected actual 320px prompt, comment and dark comment screenshots. The long handle uses the full card width and does not overflow horizontally. Existing outer app width/padding is unchanged.

## Boundaries

No APK, public deployment, production data migration, live rule change, spending or account creation. Private Android 309/public 305 are unchanged. This does not prove physical Android notification-tray behavior or the radio/background issue. The r161 offline-hiding and next-app-check notification cleanup caveats remain. Frozen 21-row score remains 66.67%, with no status promotions. Parked r160 school-selector work is not included in this commit.
