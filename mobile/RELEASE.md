# Switch the live app to the Expo build

Google Play has the native app from `../app`, package `com.simonykim.ejectbutton`. Its last release build is version 1.7.5, code 1092. Starting a release, uploading and publishing are decisions of the owner.

## 1. Build with `.github/workflows/release-aab.yml`

Start it by hand with the version from `app.json`, or push the tag `v` + version. It stops if the two differ. The settings screen shows the version from `app.json`.

**Do not rename the file or replace it with a new one.** The version code is `1000 + GITHUB_RUN_NUMBER`, and GitHub counts the runs of each workflow file separately. A new file starts at 1, which gives code 1001, and Google Play refuses codes that are not higher than the last one. The next run gives 1093.

The workflow builds this app, no longer the one in `../app`. An urgent fix for the old app needs the workflow from before this change: run it from a branch that has the old file.

It runs all tests, signs with the upload key, uploads the R8 mapping to Crashlytics and publishes the AAB and APK as a GitHub release. Before publishing it checks the version, the billing library, the share of renamed classes, the signing certificate and the 16 KB pages, which Google Play [demands for updates](https://developer.android.com/guide/practices/page-sizes) from 2027-02-01.

## 2. Check the result

- [ ] `aapt2 dump permissions app-release.apk` lists no permission without a known reason. Compare it with release 92. `modules/eject-call/android/src/main/AndroidManifest.xml` explains the new ones.
- [ ] Copy `store/ko-KR` to `../fastlane/metadata/android/ko-KR`. The texts describe the new app, so they must not go live before it. The listings in other languages still describe the old one.
- [ ] `../docs/privacy-policy.html` names Crashlytics and describes version 2.0: [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29). Cloudflare publishes the page as soon as it is merged. It says nothing about the iPhone app yet.
- [ ] Firebase receives data from this build: one event in DebugView, and one test crash in Crashlytics. Nobody has checked that the committed `google-services.json` belongs to a real project.
- [ ] The Play Console answers for data safety, full-screen intent and foreground services match the new app. Clarity is gone.

## 3. Test the upgrade from 1092

1. Install the APK of release `release-build-92`. Set a caller, a theme and a language, make one call, and choose a disguise icon.
2. `adb install -r app-release.apk`. An uninstall would hide the errors that this test looks for.
3. Check:
   - [ ] caller, theme, language, history and purchases are still there
   - [ ] the home screen has one icon, still the disguise, and it opens the app
   - [ ] switching the disguise off brings back the normal icon
   - [ ] a call rings with the screen locked
4. Repeat with the internal testing track, because Google Play signs the app with another key. Test a purchase there.
5. Publish as a staged rollout. A published code cannot be used again, so going back means building the old app with a higher code.

Afterwards `../app` can go. Move `google-services.json` out of it first and change `googleServicesFile` in `app.json`. Delete `.github/workflows/build-debug.yml` with it.

## 4. Later: target API 37

Test first with `adb shell cmd audio set-enable-hardening enable`: Android 17 [silences sound from the background](https://developer.android.com/about/versions/17/changes/bg-audio) more strictly for apps that target it, and a call after a delay rings from there.

From 2027-01-27 apps that target API 37 need the system contact picker or an approved declaration for `READ_CONTACTS` ([policy](https://support.google.com/googleplay/android-developer/answer/16935362)). `expo-contacts` needs the permission on Android today.

## 5. App Store: steps for the owner

- [x] Join the Apple Developer Program and accept its license agreement (2026-12-25).
- [x] Accept the agreement for paid apps (2026-12-26).
- [ ] Add a bank account and fill in the Korean and the US tax form under [Business](https://appstoreconnect.apple.com/business) in App Store Connect. The agreement becomes active after that. Selling the subscription needs it.
- [x] Decide the name under the icon. It is the same as on Android. iOS is expected to show it on the call screen, so look at it in the test on a real iPhone.
- [x] Register the app ID `com.simonykim.ejectbutton` with the Time Sensitive Notifications capability (2026-12-26).
- [x] Create the app "비상탈출" in App Store Connect (2026-12-26). It is available in 174 countries: all but mainland China, where Apple does not accept CallKit.
- [ ] Set the price of the app to free.
- [ ] Create the subscription `eject_premium_monthly`.
- [ ] AdMob: add an iOS app. Replace the test id `iosAppId` in `app.json`, set `EXPO_PUBLIC_ADMOB_BANNER_IOS` and `EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS`, create the consent and IDFA messages, and add [Google's `SKAdNetworkItems`](https://developers.google.com/admob/ios/privacy/strategies) as `skAdNetworkItems`.
- [x] Put the App Store address into `ios.appStoreUrl` in `app.json`.
- [ ] Raise `ios.buildNumber` in `app.json` for every upload.
- [ ] Test on a real iPhone with TestFlight. CallKit does not ring on a simulator, so nobody has seen the call screen yet. Try a caller from the contacts who has a photo or poster, one without, and a typed name.
- [ ] Book an App Review appointment before the first submission. The review notes say that the app calls only the user's own phone, that no number is dialled, and how to start a call in 10 seconds, with a video from a real iPhone.
