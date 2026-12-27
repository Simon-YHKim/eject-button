# iOS side of the call

## How it works

- `CallEngine` owns the one call: countdown, ringing, in call, end. `finish` is the only way it ends. It shows the real system call screen through CallKit, without a server.
- **Up to 25 seconds**: a background task keeps the app awake, so the phone can be locked. **Longer**: iOS suspends the app. An alarm (AlarmKit, iOS 26.1 or later) rings at that time, and its button starts the call. A notification is the second net; opening it starts the call. If neither is allowed, the delay is cut to 25 seconds.
- **iOS refuses the call**, for example because of a Focus: the app says so on its screen. Outside the app, only the alarm or the notification can tell the user.
- **Without opening the app**: the App Intent "Call me" for Siri, the Action button and Back Tap. iOS cannot listen for a shake or the volume buttons in the background, so `backgroundTriggers` is empty and `arm` answers `unsupported`.
- `AppTarget/` is not part of the pod. iOS finds App Intents only in the app itself, so `plugins/with-eject-ios.js` copies the Swift file, the texts and the disguise icons into the app.
- iOS decides about vibration. With the ringtone off, the call plays `silence.wav`.
- `logEvent` does nothing until there is an iOS app in Firebase.

## App Review risks

- **2.5.4, background modes.** `voip` and `audio` are meant for real calls and sound. This app has neither a server nor sound during the call. This is the most likely reason for a rejection.
- **1.1.6, false information and trick calls.** Describe the app as what it is: a simulated call to the user's own phone, as a way out of an uncomfortable situation. Do not hide from the reviewer that the call is not real, and do not advertise tricks on other people.
- **5.2.5, looking like Apple.** The preview is our own drawing. The disguise icons must not look like Apple's Calculator, Notes, Weather or Clock.
- iOS shows the app's name on the call screen, so the name can give the call away. Only another name under the icon (`CFBundleDisplayName`) would change that. `localizedName` of `CXProviderConfiguration` has no effect (tried on iOS 26.3.1 with build 13).
- Apps with CallKit are not allowed in the App Store of China.

A paid developer account is needed for TestFlight, the App Store and time-sensitive notifications.

## Test on a real iPhone

The simulator cannot answer these. Test on iOS 16.4 to 18 and on iOS 26.1 or later.

1. Now, 10 and 25 seconds: does it ring with the phone locked, with another app open and in silent mode?
2. Does ringing stop after 45 seconds while the phone is locked? iOS may suspend the app earlier. Also answer between 45 and 60 seconds: the call must not start after it stopped.
3. A Focus such as Do Not Disturb: does iOS refuse the call, and does the app say so?
4. 60 seconds, phone locked: does the alarm ring, and does its button start the call without unlocking?
5. The same with alarms denied: does the notification arrive, and does opening it start the call?
6. Swipe the app away during a countdown: does the notification still arrive?
7. A real call during the countdown, while ringing and during the call.
8. "Call me" from Siri, the Action button and Back Tap, locked and right after a restart. Try Siri in every language.
9. Answer while locked, then unlock and open the app. End the call from both places.
10. Ringtone off: is it silent, and does it still vibrate? Neither a microphone sign nor a question about the microphone may appear.
11. The call must not appear in the Recents of the Phone app.
12. Each disguise icon, and back to the normal one.
13. Answer on the lock screen and in the app: is the speaker off, and does the screen go dark at the ear?

Results on iOS 26.3.1 (26.12.26, build 5): the call rings now and after 10 seconds with the phone locked, and a caller from the contacts works. The app's name is above the caller. The speaker was on after answering on the lock screen, and the screen stayed on at the ear.

Results on iOS 26.3.1 (26.12.27, build 13): the speaker is off, the screen goes dark at the ear, and iOS asks nothing about the microphone. The app's name is still above the caller.
