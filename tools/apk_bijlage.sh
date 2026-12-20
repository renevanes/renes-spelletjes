#!/usr/bin/env bash
# Put the new APK in the GitHub release "app" (before the push to main), where the kern Updater downloads it (apkUrl in
# update/update.json). Then download it through the public address and compare the checksum from the signed list.
# The release is only a download place, not a source of trust: phones check apkSha256 from the signed update.json.
#   tools/apk_bijlage.sh <update.json> <apk>      (GH_TOKEN with contents: write, as in .github/workflows/release.yml)
set -euo pipefail
REPO=${BIJLAGE_REPO:-renevanes/renes-spelletjes}
TAG=app
BEWAAR=${BIJLAGE_BEWAAR:-5}
lijst=$1; apk=$2
veld(){ python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2], ""))' "$lijst" "$1"; }
sha=$(sha256sum "$apk" | cut -c1-64)
[ "$sha" = "$(veld apkSha256)" ] || { echo "APK hoort niet bij de updatelijst" >&2; exit 1; }
url=$(veld apkUrl); prefix="https://github.com/$REPO/releases/download/$TAG/"; naam=${url#"$prefix"}
[[ $url == "$prefix"* && $naam == "Renes-spelletjes-$(veld versionCode)-${sha:0:12}.apk" ]] || { echo "apkUrl heeft niet de vaste vorm" >&2; exit 1; }

rid=$(gh api "repos/$REPO/releases/tags/$TAG" --jq .id 2>/dev/null || true)
if ! [[ $rid =~ ^[0-9]+$ ]]; then
  rid=$(gh api -X POST "repos/$REPO/releases" -f tag_name="$TAG" -f target_commitish=main -f name="App (APK)" \
    -f body="Downloadplek van de app. Telefoons controleren elke download met het controlegetal uit de ondertekende update/update.json." \
    -F make_latest=false --jq .id)
fi
bijlagen(){ gh api "repos/$REPO/releases/$rid/assets?per_page=100" --jq '.[] | [.id, .name, .state] | @tsv'; }
# a half or different upload with the same name: away first
bijlagen | awk -F'\t' -v n="$naam" '$2 == n && $3 != "uploaded" {print $1}' | while read -r id; do gh api -X DELETE "repos/$REPO/releases/assets/$id" >/dev/null; done
if ! bijlagen | awk -F'\t' -v n="$naam" '$2 == n' | grep -q .; then
  gh api -X POST "https://uploads.github.com/repos/$REPO/releases/$rid/assets?name=$naam" \
    -H "Content-Type: application/vnd.android.package-archive" --input "$apk" --jq .id >/dev/null
fi
tmp=$(mktemp); trap 'rm -f "$tmp"' EXIT
for i in 1 2 3 4 5 6; do
  if curl -fsSL --retry 2 -o "$tmp" "$url" && [ "$(sha256sum "$tmp" | cut -c1-64)" = "$sha" ]; then
    echo "Bijlage $naam staat klaar en klopt"
    # keep the newest $BEWAAR attachments
    bijlagen | awk -F'\t' '$2 ~ /^Renes-spelletjes-[0-9]+-[0-9a-f]{12}\.apk$/ {split($2, a, "-"); print a[3] "\t" $1}' | sort -rn | tail -n +$((BEWAAR + 1)) |
      cut -f2 | while read -r id; do gh api -X DELETE "repos/$REPO/releases/assets/$id" >/dev/null || true; done
    exit 0
  fi
  sleep 5
done
echo "Bijlage $naam niet te downloaden of controlegetal klopt niet" >&2; exit 1
