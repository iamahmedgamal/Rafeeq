# r276 member Timestamp compatibility

Local only, production0b86bda unchanged. Member list used string.slice on firstSeen/createdAt, crashing the section for Firestore Timestamp records. Shared recorded-date helper accepts string, Date, Timestamp.toDate and seconds; malformed values fall back to the profile date or unknown. No Auth-creation claim or invented date.

Two pure tests and actual member-list/editor fixture with Firestore Timestamp pass, followed by review cancel/save regression.976regular tests/lint/emulatorbuild pass. No new layout, field or data writes outside fixtures. Prior exact dialog pixel check applies unchanged. No tiny deployment.
