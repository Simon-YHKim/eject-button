#!/usr/bin/env bash
# Checks what Google Play requires for phones with 16 KB memory pages. Usage: check-16kb-pages.sh app.apk
set -euo pipefail
"$ANDROID_HOME/build-tools/37.0.0/zipalign" -c -P 16 4 "$1"
libraries=$(mktemp -d)
trap 'rm -rf "$libraries"' EXIT
# Only 64-bit libraries have to follow the rule.
unzip -q "$1" 'lib/arm64-v8a/*' 'lib/x86_64/*' -d "$libraries"
segments=$(readelf -lW "$libraries"/lib/*/*.so | grep ' LOAD ')
if grep -vE ' 0x(4|8|10)000$' <<< "$segments"; then
  echo "These segments are not aligned to 16 KB." >&2
  exit 1
fi
echo "All $(wc -l <<< "$segments") segments are aligned to 16 KB."
