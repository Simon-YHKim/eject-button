# iOS side of the call

## How it works

- `CallEngine` owns one call from the countdown to the history entry. It checks for a real call and chooses the screen **when the phone rings**, including a call from the alarm. Only `finish` ends the call.
- **App active.** The app opens `/call` without reporting a call to CallKit. There is no app name above the caller. The screen follows the arrangement of the iPhone, and the user can put a photo behind it. No app can read the wallpaper, so the user chooses the same photo once (`CallPhoto.swift`, system picker, no permission). Answering changes the controls on the same screen. Leaving the app or locking the phone declines a ringing call or hangs up an answered one. After 45 seconds without an answer it is missed.
- **Locked, inactive or in another app.** CallKit shows the system screen, including the app name. iOS can show a contact poster, uses the user's ringtone (or `silence.wav` with sound off) and decides about vibration. Opening the app after answering shows the running call on `/call`. A Focus may refuse a system call. In that case the app shows an error and keeps the backup alerts.
- **Sound in the app.** Media volume controls the sound that the user chose: one of ours (`Ringer.sounds`), a file or a song (`OwnRingtone.swift`, which keeps a copy of the first minute). Songs with copy protection, which includes all from an Apple Music subscription, are not offered: only the player of the Music app can play them, and as far as we know Silent mode does not mute it. The list of songs belongs to the Music app, so a phone without that app and the simulator do not offer it. The ringer volume and the user's ringtone have no effect here: iOS plays that ringtone only for CallKit and for a call notification that a server pushed (`UNNotificationSound.defaultRingtone` in Apple's header). Silent mode mutes it. Sound and vibration have separate switches. Rebuild the sounds with `node scripts/make-ringtone.mjs` from `mobile/`. The pod copies the WAV files into the main bundle, and the Android app has those in `sounds/` too.
- **Waiting in the app.** Keep the phone awake. After five seconds without a touch, the screen goes dark and the banner goes away. Touch anywhere to see the countdown. VoiceOver keeps the countdown visible with normal Auto-Lock. During an in-app call the phone stays awake, with proximity monitoring after answering.
- **Waiting in the background.** A background task covers delays up to 25 seconds. For a longer wait iOS may suspend the app. An alarm (AlarmKit, iOS 26.1 or later) has a button to start the call. Opening the backup notification also starts it. If neither is allowed, the delay is cut to 25 seconds.
- **Without opening the app**: the App Intent "Call me" for Siri, the Action button and Back Tap. iOS cannot listen for a shake or the volume buttons in the background, so `backgroundTriggers` is empty and `arm` answers `unsupported`.
- `AppTarget/` is not part of the pod. iOS finds App Intents only in the app itself, so `plugins/with-eject-ios.js` copies the Swift file, the texts and the disguise icons into the app.
- `logEvent` does nothing until there is an iOS app in Firebase.

## App Review risks

- **2.5.4, background modes.** `voip` and `audio` are meant for real calls and sound. This app has neither a server nor sound during the call. This is the most likely reason for a rejection.
- **1.1.6, false information and trick calls.** Describe the app as what it is: a simulated call to the user's own phone, as a way out of an uncomfortable situation. Do not hide from the reviewer that the call is not real, and do not advertise tricks on other people.
- **5.2.5, looking like Apple.** The call in the app has the arrangement of the iPhone, which raises this risk. The drawing and icons are our own, and nothing is called FaceTime. If Apple objects, change `src/call/CallFace.tsx`. The disguise icons must not look like Apple's Calculator, Notes, Weather or Clock.
- CallKit shows the app's name above the caller. `localizedName` of `CXProviderConfiguration` has no effect (tried on iOS 26.3.1 with build 13). Keep the app name unchanged.
- Apps with CallKit are not allowed in the App Store of China.

A paid developer account is needed for TestFlight, the App Store and time-sensitive notifications.

## Test on a real iPhone

The simulator can show an in-app call. Check the system and hardware on iOS 16.4 to 18 and on iOS 26.1 or later.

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
14. Call now and after a countdown with the app open. Check for one screen without the app name, no flash of home, no second alarm or notification, and a missed call after 45 seconds.
15. Try all four combinations of ringtone and vibration, the Silent switch, low media volume and high ringer volume. Does music resume on answer, decline, timeout and interruption? In the settings, does each ringtone play once, stop when the sheet closes and give way to a call?
16. Press the side button or switch apps while ringing and after answering. Check history for Declined and Answered respectively. At the ear the call should keep running. A real call should end either phase as `realCall`.
17. Set Auto-Lock to 30 seconds and wait a minute in the app. Check the dark screen, hidden bars, tap to wake and another five seconds to dark. Toggle VoiceOver during the wait. Check the announcement, normal Auto-Lock while waiting with VoiceOver and after each exit.
18. Try a long caller name, largest text, landscape and Reduce Motion. Check both buttons and the return to home. Repeat on iPad. Open the alarm and notification with the app active and with the phone locked.
19. Choose a photo for the background, also one from iCloud, a screenshot with transparency and a panorama. Is it behind the call, upright and dark enough? Does it survive an update of the app? Let a call come while the picker is open.
20. Choose a ringtone from the files, also one from iCloud Drive, and from the Music app. Does it play in the settings and in a call, and does Silent mode mute it? Does it survive an update of the app? Refuse the access to the songs once. Let a call come while a picker is open.

Results on iOS 26.3.1 (26.12.28, build 27): the chosen photo is behind the call, the screen goes dark while waiting, and the ringtone is heard. The line above the name showed a number, which the iPhone does not do for a contact.

Results on iOS 26.3.1 (26.12.27, build 20): the call in the app shows no app name and vibrates, the test banner loads, and a full-screen test ad follows an answered call.

Results on iOS 26.3.1 (26.12.26, build 5): the call rings now and after 10 seconds with the phone locked, and a caller from the contacts works. The app's name is above the caller. The speaker was on after answering on the lock screen, and the screen stayed on at the ear.

Results on iOS 26.3.1 (26.12.27, build 13): the speaker is off, the screen goes dark at the ear, and iOS asks nothing about the microphone. The app's name is still above the caller.
