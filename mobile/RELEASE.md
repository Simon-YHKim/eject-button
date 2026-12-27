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
- [ ] `../docs/privacy-policy.html` names Crashlytics and describes version 2.0: [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29). Cloudflare publishes the page as soon as it is merged. It also covers the iPhone app.
- [ ] Firebase receives data from this build: one event in DebugView, and one test crash in Crashlytics. Nobody has checked that the committed `google-services.json` belongs to a real project.
- [ ] The Play Console answers for data safety, full-screen intent and foreground services match the new app. `../docs/play-policy-declarations.md` has the texts. Clarity is gone.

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
- [x] AdMob: create the iOS app with a banner and an interstitial, put its app id into `app.json`, and store the two ad ids as the variables `ADMOB_BANNER_IOS` and `ADMOB_INTERSTITIAL_IOS` of the repository (2026-12-27).
- [ ] AdMob, just before the release: create the consent and IDFA messages for the iOS app, and compare `skAdNetworkItems` with [Google's list](https://developers.google.com/admob/ios/privacy/strategies) (last copied on 2026-12-27).
- [ ] AdMob: link the Android app to its Google Play listing. Until then AdMob limits its ads (seen on 2026-12-27).
- [x] Put the App Store address into `ios.appStoreUrl` in `app.json`.
- [x] Set up the upload, see [section 6](#6-upload-to-testflight). Build 2.0.0 (5) is in TestFlight for internal testers (2026-12-26).
- [ ] Test on a real iPhone with TestFlight. CallKit does not ring on a simulator, so nobody has seen the call screen yet. Try a caller from the contacts who has a photo or poster, one without, and a typed name.
- [ ] Copy the texts of `store/app-store` into App Store Connect. Compare them with the real iPhone first, because nobody has seen the call there. Keywords may have 100 bytes, and a Korean letter takes 3.
- [ ] Add the screenshots of `store/app-store/ko/screenshots` (2026-12-26, from the simulator: iPhone 17, iPhone 17 Pro Max, iPad Pro 13-inch). They do not show the call, so add one from a real iPhone. Apple does not let an app give up the iPad after its first release.
- [ ] Publish the privacy policy with its section about the iPhone and the iPad, see [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29). Apple rejects an app whose policy does not cover it.
- [ ] Fill in the support URL and the copyright, which are [both required](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information). The support page has to show how to reach the developer.
- [ ] Declare whether the owner is a [trader under EU law](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements). Apple shows the address, phone number and email address of a trader on the product page in the EU.
- [ ] Answer the App Privacy questions: Google's ads collect data, and tracking needs a yes.
- [ ] Decide whether the app may appear on Macs with Apple silicon and on Apple Vision Pro. Both are on in App Store Connect, and nobody has tested a call there.
- [ ] Book an App Review appointment before the first submission. Add a video from a real iPhone to `store/app-store/review_notes.txt`.

## 6. Upload to TestFlight

`.github/workflows/testflight.yml` builds the app for a real iPhone. On a pull request it stops there. Started by hand on `main`, it also signs the app with a certificate that Apple keeps, and uploads it. No Mac and no certificate file are needed.

**Do not rename the file.** The build number is the number of its runs.

Once, in this order (all done on 2026-12-26):

1. Create the environment `testflight` in the settings of the repository, only for the branch `main` and with the owner as reviewer. If the workflow runs first, GitHub creates it without this protection.
2. Request access to the App Store Connect API under [Users and Access, Integrations](https://appstoreconnect.apple.com/access/integrations/api). Apple approves it.
3. Create a **team** key with the role **Admin**. Apple only lets this role sign with a certificate that it keeps. The key opens the whole account and downloads once, so keep the file in a password manager and nowhere else. If it leaks, revoke it on the same page.
4. Store `ASC_KEY_P8` (the whole file), `ASC_KEY_ID`, `ASC_ISSUER_ID` and `APPLE_TEAM_ID` as secrets of the environment, not of the repository.
5. Create a group for internal testers in TestFlight, with automatic distribution, and add yourself to it.

For every upload:

1. Start the workflow on `main`. Leave `ads` on `test`, unless the build is for the App Store. After about 25 minutes GitHub asks for the approval. Give it within three days, because the archive is deleted then. Reject a run that you do not want to upload: one that still waits for approval can hold up the next.
2. Read the mail from Apple. A build that fails its checks may never appear in TestFlight, and only the mail says why. Reported as harmless: ITMS-90078 (push notifications), ITMS-90863 (Macs with Apple silicon) and missing symbols of React, Hermes and Expo.
3. To upload again, start a new run. Repeating an old one keeps the build number, which Apple accepts only once, and the old code.
4. After a release in the App Store, raise `version` in `app.json` before the next upload. Android uses the same number.

From April 2027 Apple only takes builds made with Xcode 27 or later (warning 90725 on the first upload, which used the iOS 26.5 SDK). Move `testflight.yml` and the iOS job of `mobile.yml` to it before then.

A build with `test` shows Google's test ads, goes to internal testers only and can never be submitted to the App Store. Choose `real` for the release, and do not tap the ads in that build.

The first upload was build 2.0.0 (5) on 2026-12-26. Signing and uploading took 3 minutes, and Apple had processed the build within 10. If the upload hangs or fails because GitHub lost its Mac, look in TestFlight first: the build may be there already. If it is not, run only the failed job again (`gh run rerun <id> --failed`) and approve it once more.
