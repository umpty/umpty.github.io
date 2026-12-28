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

jq -s --argjson left "$left" --rawfile own "$here/logo.svg" --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" '
  [ .[].data.organization.repositories.nodes[] ]
  | map(. + {
      released: (.latestRelease != null and (.latestRelease.isPrerelease | not)),
      out: (.isTemplate or (.name | IN($left[])))
    })
  | {
      at: $at,
      shelf: (map(select(.released and (.out | not) and .mark.text != null and .mark.text != $own))
        | sort_by(.latestRelease.publishedAt) | reverse),
      waiting: map(select((.released or .out) | not)),
      left: map(select(.out or (.released and (.mark.text == null or .mark.text == $own))) | .name)
    }
' "$work/answers" > "$work/found"

if [ "$(jq '.shelf | length' "$work/found")" = 0 ]; then
  fail "no repository of $owner has a release and a mark, so the shelf stays as it is"
fi
if ! jq -e 'all(.shelf[]; (.name | test("^[a-z][a-z0-9-]*$")) and (.description // "") != "" and (.mark.text | test("^\\s*<svg[\\s>]") and length < 20000))' "$work/found" > /dev/null; then
  fail "a repository has a name, a description or a mark that the shelf cannot show"
fi

mkdir "$work/shelf"
jq 'def entry: {name, description: (.description // "")}; .shelf |= map(entry) | .waiting |= map(entry)' "$work/found" > "$work/shelf/shelf.json"
while IFS= read -r name; do
  jq -r --arg name "$name" '.shelf[] | select(.name == $name) | .mark.text' "$work/found" > "$work/shelf/$name.svg"
done < <(jq -r '.shelf[].name' "$work/found")
rm -rf "$shelf"
mv "$work/shelf" "$shelf"
echo "$(jq '.shelf | length' "$shelf/shelf.json") on the shelf"
