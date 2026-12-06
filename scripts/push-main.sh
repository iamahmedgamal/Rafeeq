#!/bin/sh
# Push HEAD to main on GitHub, but only when HEAD is the commit the caller expects.
#
# Usage: scripts/push-main.sh /path/to/token-file <expected-sha>
#
# The sha argument is the guard. This script pushes whatever the caller's HEAD
# happens to be, which is right for the lane that holds the reviewed tree and
# wrong for anyone else who picks it up as a general push tool: without the
# guard, a stale or half-finished checkout pushes itself. Short or full shas are
# accepted; anything that is not a hex sha is refused.
#
# The token is read and exported inside this script. That is the point of it: the
# credential helper reads the token from the environment, so a caller that set it
# without exporting it sends an empty password and git reports it as "Invalid
# username or token", which reads like a dead token. The value is never echoed.
# The ref is read back from the API, not from the local tracking ref, because
# local origin points at a bundle file.
set -eu
token_file="${1:?usage: push-main.sh /path/to/token-file <expected-sha>}"
expected="${2:?usage: push-main.sh /path/to/token-file <expected-sha>}"
case "$expected" in
  ''|*[!0-9a-f]*) echo "expected sha must be lowercase hex: $expected" >&2; exit 1 ;;
esac
[ "${#expected}" -ge 7 ] || { echo "expected sha is too short to identify a commit: $expected" >&2; exit 1; }
head_sha="$(git rev-parse HEAD)"
case "$head_sha" in
  "$expected"*) ;;
  *) echo "refusing to push: HEAD is $head_sha, expected $expected" >&2; exit 1 ;;
esac
[ -r "$token_file" ] || { echo "token file is not readable: $token_file" >&2; exit 1; }
TOK="$(tr -d '\n\r' < "$token_file")"
[ -n "$TOK" ] || { echo "token file is empty: $token_file" >&2; exit 1; }
export TOK
remote=https://github.com/iamahmedgamal/Rafeeq.git
repo=iamahmedgamal/Rafeeq
git -c credential.helper='!f() { echo username=x-access-token; echo "password=$TOK"; }; f' push "$remote" HEAD:main
echo "GitHub main now:"
curl -sS -H "Authorization: Bearer $TOK" "https://api.github.com/repos/$repo/git/ref/heads/main" | sed -n 's/^ *"sha": "\([0-9a-f]\{40\}\)",$/\1/p'
