#!/bin/bash
# Boot an ephemeral simulator, run the live home page and verify the rendered edges.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
device="$(xcrun simctl list devices available -j | python3 -c '
import json,sys
rows=[(tuple(map(int,k.split(".iOS-")[-1].split("-"))),d["name"],d["udid"]) for k,ds in json.load(sys.stdin)["devices"].items() if ".iOS-" in k for d in ds if d["name"].startswith("iPhone") and d["state"]=="Shutdown"]
if not rows: raise SystemExit("No available iPhone simulator")
v,n,udid=max(rows)
print(n,"iOS",v,file=sys.stderr)
print(udid)')"
xcrun simctl bootstatus "$device" -b
trap 'xcrun simctl shutdown "$device" || true; rm -rf "$tmp"' EXIT
unzip -q artifacts/Relay.ipa -d "$tmp"
app="$tmp/Payload/Relay.app"
sdk="$(xcrun --sdk iphonesimulator --show-sdk-path)"
xcrun --sdk iphonesimulator clang -isysroot "$sdk" -target "$(uname -m)-apple-ios16.0-simulator" \
  -fobjc-arc -fblocks -Os -framework UIKit -framework Foundation -framework WebKit \
  ios/main.m -o "$app/Relay"
plutil -replace CFBundleSupportedPlatforms.0 -string iPhoneSimulator "$app/Info.plist"
codesign --force --sign - "$app"
xcrun simctl install "$device" "$app"
xcrun simctl launch "$device" com.danielpolonsky.relay.garden
xcrun swiftc ios/CheckFrame.swift -o "$tmp/check"
for i in {1..10}; do
  sleep 4
  xcrun simctl io "$device" screenshot artifacts/Relay-Home.png
  if "$tmp/check" artifacts/Relay-Home.png; then exit 0; fi
done
echo "The expected Relay artwork did not appear." >&2
exit 1
