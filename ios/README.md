# Relay for iPhone

This portrait UIKit app loads [the live game](https://relay-core-tactics.daniel-polonsky22.workers.dev/) in a persistent WKWebView. The full screen belongs to the game. The controller hides the system status bar and disables scroll edge effects on devices that support them. The page still uses safe area values to position controls. There is no native JavaScript message bridge and top-level navigation is restricted to the HTTPS game host.

An internet connection is required at launch. Close and reopen the app to pick up published game updates. Only changes to the native shell require a new IPA. Storage is separate from Safari and the Home Screen web app. Keep the original icon and sign in to your Relay account to access synced decks. Local-only matches and settings stay in the original app.

## First install from Windows

1. On the PC, use the Windows option at [Sideloadly](https://sideloadly.io/). Follow its prerequisite prompt for Apple's desktop iTunes and iCloud installers. If replacing Microsoft Store versions, check that sync and backups are current first.
2. Connect the unlocked iPhone with a USB data cable. Accept the Trust prompt on the phone. Check that iTunes sees the device.
3. Drag the intact Relay.ipa into Sideloadly. Select the iPhone, use Apple ID sideload mode and enable automatic refresh. Choose Start and complete the Apple sign-in and verification locally. No developer program subscription, paid option, tweaks or jailbreak are needed.
4. If prompted, trust your own developer entry in Settings → General → VPN & Device Management. Enable Developer Mode in Settings → Privacy & Security, restart and confirm on the device. If the toggle was missing, check after the first install attempt.
5. Launch the newly installed Relay icon. Verify the garden reaches the top edge around the physical camera, the gear and Decks work and a match opens. Check that a saved deck persists after a relaunch.

Free signing expires after seven days. Leave Sideloadly's refresh helper running. To refresh wirelessly, connect over USB first, select the iPhone in iTunes, enable Wi-Fi sync on Summary and apply. Keep the devices on the same network periodically. Otherwise reconnect with USB and refresh before expiry. For a manual reinstall, use the same Apple Account and bundle ID without deleting the app.

[Windows setup and refresh help](https://sideloadly.io/faq) · [Apple Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)

## Rebuilding

Run `bash ios/build.sh` from a checkout on macOS with Xcode 26 or newer, or run the supplied GitHub Actions workflow on a macOS runner. Extract the outer artifact ZIP once. The resulting `Relay.ipa` is for personal signing on the PC. No credentials or signing keys are needed on a build machine.

Run `python3 ios/verify.py artifacts/Relay.ipa` for archive checks. Run `node ios/phone-test.cjs` after installing the repository's optional Playwright dependency and its WebKit browser to test the wrapper's URL, startup script, menu layout and battle entry against local game assets. These checks cannot establish whether the native app launches on a particular iOS version.
