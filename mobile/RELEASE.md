# Switch the live app to the Expo build

Google Play has the native app from `../app`, package `com.simonykim.ejectbutton`. Its last release build is version 1.7.5, code 1092. Starting a release, uploading and publishing are decisions of the owner.

## 1. Change `.github/workflows/release-aab.yml`

**Edit this file. Do not rename it or replace it with a new one.** The version code is `1000 + GITHUB_RUN_NUMBER`, and GitHub counts the runs of each workflow file separately. A new file starts at 1, which gives code 1001, and Google Play refuses codes that are not higher than the last one. The next run gives 1093.

- [ ] Replace `platforms;android-36 build-tools;36.0.0` with `platforms;android-37.0 build-tools;37.0.0 cmake;3.31.6`.
- [ ] Add Node 24, then in `mobile/`: `npm ci`, `npm run check`, `npx expo prebuild --platform android --clean --no-install`.
- [ ] Remove the steps that write `keystore.properties` and `secrets.properties`. Decode the keystore to `$RUNNER_TEMP/release.jks` and set these variables for the Gradle steps:

  | Variable                                                                 | Value                             |
  | ------------------------------------------------------------------------ | --------------------------------- |
  | `RELEASE_KEYSTORE_FILE`                                                  | full path of the decoded keystore |
  | `RELEASE_KEYSTORE_PASSWORD`, `RELEASE_KEY_ALIAS`, `RELEASE_KEY_PASSWORD` | the secrets with the same names   |
  | `EXPO_PUBLIC_ADMOB_BANNER_ANDROID`                                       | secret `ADMOB_BANNER_ID`          |
  | `EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID`                                 | secret `ADMOB_INTERSTITIAL_ID`    |

  `EXPO_PUBLIC_` values are compiled into the app, where anyone can read them. Never give a password such a name. `CLARITY_PROJECT_ID` is no longer used.

- [ ] Stop the run if one of these variables is empty or an ad id starts with `ca-app-pub-3940256099942544`, which is Google's test account. Without `RELEASE_KEYSTORE_FILE`, Gradle signs with the debug key and does not fail.
- [ ] Run Gradle in `mobile/android`: `./gradlew :eject-call:testDebugUnitTest :app:bundleRelease :app:assembleRelease` with the same `-PversionCodeOverride` and `-PversionNameOverride` as today. This also uploads the R8 mapping to Crashlytics.
- [ ] Change `app/build/outputs/` to `mobile/android/app/build/outputs/` in the verify and rename steps. The last step deletes `$RUNNER_TEMP/release.jks`.
- [ ] Raise `timeout-minutes` from 35 to 90.

Set `version` in `app.json` to the same version name. The settings screen shows that value.

## 2. Check the result

- [ ] `java scripts/CheckAndroidBillingVersion.java`, as today. The expected billing version is still 9.1.0.
- [ ] `java scripts/MeasureObfuscation.java --minimum-class-ratio 25 app-release.aab`. Google Play warned at 23%.
- [ ] `apksigner verify --print-certs app-release.apk` shows the same certificate as the APK of release `release-build-92`.
- [ ] 16 KB pages: from 2027-02-01 Google Play [refuses updates](https://developer.android.com/guide/practices/page-sizes) without them. `bundletool dump config --bundle=app-release.aab` contains `PAGE_ALIGNMENT_16K`, and the alignment step of `mobile.yml` passes for `app-release.apk`.
- [ ] `aapt2 dump permissions app-release.apk` lists no permission without a known reason. Compare it with release 92. `modules/eject-call/android/src/main/AndroidManifest.xml` explains the new ones.
- [ ] Copy `store/ko-KR` to `../fastlane/metadata/android/ko-KR`. The texts describe the new app, so they must not go live before it. The listings in other languages still describe the old one.
- [ ] `../docs/privacy-policy.html` describes the new app in both languages: Firebase Crashlytics is missing, although the old app has used it since 1.0.10 (name it for both versions; this need not wait for the release), a banner replaces the native ads, a contact gives its name and number, and a photo chosen for the call background is copied into the app and is never sent anywhere. Clarity, the camera flash and contact photos end with version 1.7.5, which people keep using for a while, so say so instead of deleting them.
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
- [ ] Accept the new agreement for paid apps under [Business](https://appstoreconnect.apple.com/business) in App Store Connect. Until then Apple lets nobody create an app. The same page asks for a bank account and for a Korean and a US tax form, which selling the subscription needs.
- [x] Decide the name under the icon. It is the same as on Android. iOS is expected to show it on the call screen, so look at it in the test on a real iPhone.
- [x] Register the app ID `com.simonykim.ejectbutton` with the Time Sensitive Notifications capability (2026-12-26).
- [ ] Create the app "비상탈출" in App Store Connect. Leave out mainland China, where Apple does not accept CallKit.
- [ ] Create the subscription `eject_premium_monthly`.
- [ ] AdMob: add an iOS app. Replace the test id `iosAppId` in `app.json`, set `EXPO_PUBLIC_ADMOB_BANNER_IOS` and `EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS`, create the consent and IDFA messages, and add [Google's `SKAdNetworkItems`](https://developers.google.com/admob/ios/privacy/strategies) as `skAdNetworkItems`.
- [ ] Put the App Store address into `ios.appStoreUrl` in `app.json`.
- [ ] Raise `ios.buildNumber` in `app.json` for every upload.
- [ ] Test on a real iPhone with TestFlight. CallKit does not ring on a simulator, so nobody has seen the call screen yet. Try a caller from the contacts who has a photo or poster, one without, and a typed name.
- [ ] Book an App Review appointment before the first submission. The review notes say that the app calls only the user's own phone, that no number is dialled, and how to start a call in 10 seconds, with a video from a real iPhone.
