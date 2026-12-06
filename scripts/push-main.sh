#!/bin/sh
# Push the current HEAD to main on GitHub, then print what GitHub now holds.
#
# Usage: scripts/push-main.sh /path/to/token-file
#
# The token is read and exported inside this script. That is the point of the
# script: the credential helper reads the token from the environment, so a
# caller that set it without exporting it sends an empty password and git
# reports it as "Invalid username or token", which reads like a dead token.
# The value is never echoed. The ref is read back from the API, not from the
# local tracking ref, because local origin points at a bundle file.
set -eu
token_file="${1:?usage: push-main.sh /path/to/token-file}"
[ -r "$token_file" ] || { echo "token file is not readable: $token_file" >&2; exit 1; }
TOK="$(tr -d '\n\r' < "$token_file")"
[ -n "$TOK" ] || { echo "token file is empty: $token_file" >&2; exit 1; }
export TOK
remote=https://github.com/iamahmedgamal/Rafeeq.git
repo=iamahmedgamal/Rafeeq
git -c credential.helper='!f() { echo username=x-access-token; echo "password=$TOK"; }; f' push "$remote" HEAD:main
echo "GitHub main now:"
curl -sS -H "Authorization: Bearer $TOK" "https://api.github.com/repos/$repo/git/ref/heads/main" | sed -n 's/^ *"sha": "\([0-9a-f]\{40\}\)",$/\1/p'
