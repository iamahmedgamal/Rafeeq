# Community account hydration fences

Existing member profile/admin-status bootstrap reads had no account/unmount fence. Account reset also retained previous account's vote display and hydrated profile cache.

Profile/admin results now require the same active effect, scope object and current authenticated UID. Effect cleanup excludes prior reads. Account reset clears profile/admin shortcuts, vote selections and hydrated cache immediately. Author hydration also captures scope before applying results. Existing server-side grants remain unchanged.

1084 regular tests, lint, production and emulator builds pass. Actual normal-account saved-view regression switches reporter to outsider, verifies new account identity and no previous saved rows. Source regression verifies late-result guards/cleanup, but this test does not simulate a delayed old profile/admin response. No claim of full account-race coverage. No API/rules/production/package action.
