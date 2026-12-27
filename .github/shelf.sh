#!/usr/bin/env bash
# Fills the shelf with every public repository that has a release and a mark of its own, the newest release first.
set -euo pipefail

shelf=$1
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
owner=umpty
# canary only proves that installing and updating works.
left='["canary"]'

fail() {
  echo "shelf: $1" >&2
  exit 1
}

after=
while :; do
  if ! gh api graphql -F query=@"$here/shelf.graphql" -f owner="$owner" ${after:+-f after="$after"} > "$work/answer"; then
    fail "GitHub did not list the repositories of $owner"
  fi
  cat "$work/answer" >> "$work/answers"
  after=$(jq -r '.data.organization.repositories.pageInfo | if .hasNextPage then .endCursor else empty end' "$work/answer")
  if [ -z "$after" ]; then
    break
  fi
done

jq -s --argjson left "$left" --rawfile own "$here/logo.svg" '
  [ .[].data.organization.repositories.nodes[]
    | select(.isTemplate | not)
    | select(.latestRelease != null and (.latestRelease.isPrerelease | not))
    | select(.mark.text != null and .mark.text != $own)
    | select(.name | IN($left[]) | not) ]
  | sort_by(.latestRelease.publishedAt) | reverse
' "$work/answers" > "$work/found"

if [ "$(jq length "$work/found")" = 0 ]; then
  fail "no repository of $owner has a release and a mark, so the shelf stays as it is"
fi
if ! jq -e 'all(.[]; (.name | test("^[a-z][a-z0-9-]*$")) and (.description // "") != "" and (.mark.text | test("^\\s*<svg[\\s>]") and length < 20000))' "$work/found" > /dev/null; then
  fail "a repository has a name, a description or a mark that the shelf cannot show"
fi

mkdir "$work/shelf"
jq 'map({name, description})' "$work/found" > "$work/shelf/shelf.json"
while IFS= read -r name; do
  jq -r --arg name "$name" '.[] | select(.name == $name) | .mark.text' "$work/found" > "$work/shelf/$name.svg"
done < <(jq -r '.[].name' "$work/found")
rm -rf "$shelf"
mv "$work/shelf" "$shelf"
echo "$(jq length "$shelf/shelf.json") on the shelf"
