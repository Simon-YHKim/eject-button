# Eject Button (mobile)

The Expo version of Eject Button (비상탈출) for Android and iOS. A tap makes the phone ring with a realistic fake call, so that you can leave an awkward situation. The Google Play app is still the native one in `../app`. [RELEASE.md](RELEASE.md) says how to replace it.

Expo SDK 58, React Native 0.88, TypeScript. The call itself is native code: `modules/eject-call`.

## Set up

- Node 22.18 or later. Run `npm ci`.
- Android: JDK 17 and the Android SDK with accepted licences (`sdkmanager --licenses`). `ANDROID_HOME` points to it. Install CMake with `sdkmanager "cmake;3.31.6"`. Gradle downloads the other packages.
- iOS: a Mac with Xcode 26.4 or later and CocoaPods.

`android/` and `ios/` are generated and not in git. Change `app.json`, `app.config.js` or `plugins/` instead, then run `npx expo prebuild --clean`.

**Windows.** `app.json` selects CMake 3.31.6 because the default, 3.22.1, contains a Ninja that fails on paths longer than 260 characters. If a build still reports such a path, turn on long paths in Windows. `CMAKE_VERSION` has no effect here: only a build of React Native from source reads it.

## Run

| Command           | Result                                                                      |
| ----------------- | --------------------------------------------------------------------------- |
| `npm run android` | builds, installs and starts the development app on a device or emulator     |
| `npm run ios`     | the same on a simulator                                                     |
| `npm start`       | only the JavaScript server, for a development app that is already installed |

The app does not run in Expo Go because it contains native code. Development builds show Google's test ads. A release build needs the variables listed in [RELEASE.md](RELEASE.md).

## Test

| Command                                                    | Result                                           |
| ---------------------------------------------------------- | ------------------------------------------------ |
| `npm run check`                                            | types, lint and unit tests                       |
| `npx expo-doctor`                                          | configuration and package versions               |
| `cd android` and `./gradlew :eject-call:testDebugUnitTest` | tests of the Android call code, after a prebuild |

`.github/workflows/mobile.yml` runs all of these for every pull request that changes `mobile/`. It also builds a debug APK and an app for the iOS simulator, which you can download from the run. `testflight.yml` builds the app for a real iPhone when the native parts change.

## Structure

| Path                       | Content                                                                 |
| -------------------------- | ----------------------------------------------------------------------- |
| `src/app`                  | screens, one file per route                                             |
| `src/home`, `src/settings` | parts of these two screens                                              |
| `src/state`                | settings, callers and other saved data                                  |
| `src/services`             | ads, consent, purchases, analytics                                      |
| `src/ui`                   | shared components and the theme. Read [DESIGN.md](DESIGN.md) first.     |
| `src/i18n`                 | all texts in 7 languages, including the app name                        |
| `modules/eject-call`       | native call engine, Kotlin and Swift                                    |
| `plugins`                  | changes to the generated native projects                                |
| `assets`                   | icons, made by `node scripts/make-icons.mjs` from `src/ui/pictogram.ts` |
