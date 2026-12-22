#!/bin/bash
# Build a physical iPhone package for local signing. Requires Xcode 26+ on macOS.
set -euo pipefail
cd "$(dirname "$0")/.."
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
app="$out/Payload/Relay.app"
mkdir -p "$app" artifacts
sdk="$(xcrun --sdk iphoneos --show-sdk-path)"
xcrun --sdk iphoneos clang -isysroot "$sdk" -target arm64-apple-ios16.0 \
  -fobjc-arc -fblocks -Os -Wall -Wextra -Wno-unused-parameter \
  -framework UIKit -framework Foundation -framework WebKit \
  -Wl,-no_adhoc_codesign -Wl,-headerpad,0x1000 ios/main.m -o "$app/Relay"
plutil -convert binary1 -o "$app/Info.plist" ios/Info.plist
for scale in 2 3; do
  sips -Z "$((scale * 60))" dist/icons/icon-512.png --out "$app/Icon60@${scale}x.png" >/dev/null
done
(cd "$out" && COPYFILE_DISABLE=1 /usr/bin/zip -q -r Relay.ipa Payload)
python3 ios/verify.py "$out/Relay.ipa"
cp "$out/Relay.ipa" artifacts/Relay.ipa
