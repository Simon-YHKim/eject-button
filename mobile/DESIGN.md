# Eject Button: design rules

One sentence: **open the app, press the red button, the phone rings.** Anything that does not help with that is not on the first screen.

## Principles

1. **Red marks the brand and the active choice.** Use `accent` for the main button and the home tile. A chosen chip and a switch that is on use `selected` with `onAccent` for the label or thumb. In the dark theme the red is lighter so it stands out on cards and still carries white text. Use `accentText` for the app name and destructive text.
2. **The main button never moves and never changes meaning.** Cancel is a separate neutral control below it.
3. **Say what will happen.** One live sentence under the button is built from the current choices.
4. **No gradients, blur or idle animation.** Use the brand pictogram on the main button and the home tile. Other icons are 24 px line icons drawn as SVG, 1.75 px stroke, round caps. Only the two preset caller chips show emoji, 👩 before Mom and 👨 before Dad. Keep them out of screen reader labels, the live sentence, calls and saved names.
5. **Three colours:** accent, text, background, plus greys derived from them.
6. **System font.** It covers all 7 languages and matches the phone.
7. Plain words. Do not use jargon such as sequence, command, trigger.

## Tokens (`src/ui/theme.ts`)

| Token        | Light     | Dark      | Use                                    |
| ------------ | --------- | --------- | -------------------------------------- |
| `bg`         | `#F4F5F7` | `#121416` | screen                                 |
| `card`       | `#FFFFFF` | `#1E2022` | cards, chips, sheets                   |
| `fill`       | `#E6E7EB` | `#2A2C2F` | pressed, segmented track               |
| `line`       | `#D5D7DC` | `#3A3C40` | hairlines                              |
| `text`       | `#1A1C1E` | `#E8E8EB` | primary text                           |
| `muted`      | `#55575B` | `#B4B5BA` | secondary text                         |
| `accent`     | `#BA1A20` | `#BA1A20` | main button and home tile              |
| `selected`   | `#BA1A20` | `#DB343A` | selected chip and switch track when on |
| `accentText` | `#BA1A20` | `#FF7A7C` | red text only (4.5:1 on every surface) |
| `onAccent`   | `#FFFFFF` | `#FFFFFF` | pictogram, text on red                 |

Spacing 4 8 12 16 24 32. Use a radius of 999 for chips and ordinary buttons, 20 for cards and 28 for sheets.
Type (size/line/weight): title 28/34/700, sentence 20/28/700, body 16/24/500, label 14/20/600, note 13/18/400. Nothing below 13. Numbers use `tabular-nums`. Korean text never breaks inside a word.

## Layout

- The main button is a square with a corner radius of 21% of its side. The halo extends 12 px on every side, with the same corner centres. Use `accent` at 12% opacity in light and 20% in dark.
- In one column the side is `clamp(132, min(width * 0.56, height * 0.32), 260)`. On home it gets smaller, down to 132, before the choices have to scroll.
- Read size from `useWindowDimensions` and safe areas. Never hard-code a bottom offset; measure the ad.
- `height < 480`: two panes, button left, choices right. `width >= 840` and wider than high: two panes. Otherwise one column, with content max 560, centred.
- Font scale: use min heights, let text wrap. At 1.3 and above the time choices go to two columns. Body of every sheet and screen scrolls; its action row stays visible.
- Touch targets at least 48 x 48.
- Must look right at 320x568, 360x640, 412x915, 915x412, 673x841, 1032x1376, 1280x800 dp, font scale 1.0, 1.3, 2.0, light and dark, 7 languages.

## Screens

**Home** `/` opens with a 56 px header. Put a decorative 28 px copy of the app icon before the app name. Keep the name on one line and leave room for settings even at double text size.

Below the button and live sentence, ask "Who's calling?" (presets, custom, add) and "How long?" (now, 10 s, 1 min, custom). The "Without opening the app" row opens a sheet. Free users see a banner ad.
While a countdown runs or a trigger is armed, the choices are replaced by the cancel control, because they could not change the running call anyway.

**Dark wait** on iOS. A note below Cancel explains what happens. After five seconds without a touch, fade to `cover` in 200 ms. Hide the bars and remove the banner. Touch anywhere to see the countdown again. With VoiceOver on, keep the countdown visible and let the phone sleep as usual.

**Call** `/call` on iOS. With the app open, fade in over the dark screen. The arrangement follows photos of the call screen of iOS 26.3.1: a small line above a large name, and 74 pt circles in columns of three with labels below. Ringing: the relation of the caller or, instead of a number, “Mobile”, as the iPhone does for someone in the contacts; red on the left to decline, green on the right to answer. In the call: the clock, then speaker, video call and mute, then more, end and keypad. Video call, more and keypad are only drawn. A phone in landscape shows one row. The words are those of iOS 26. The icons are ours, not Apple’s. The background is a blue to brown gradient or the photo that the user chose in the settings, dimmed for white text. The name gives way before the buttons. `CallFace` draws both the call and the preview in the settings. A locked phone or another app gets CallKit.

**Settings** `/settings`: call screen; ringtone and vibration; without opening the app; disguise icon (Android); look and language; premium; history; help and permissions; about. Grouped rows.

**Ringtone** sheet, the same on both phones and like the one of an alarm app. First where to take a sound from: the ringtones of the phone (Android), the Music app (iOS) or a file. Then the list: the sound that the user brought, the default (Android: the ringtone of the phone), twelve sounds of the app, none. A tap plays the sound, and the sheet stays open to compare.

**Call screen style** `/call-style`: large live preview of the native screen and a list of styles. "Automatic" is first and is the default. For the screens we draw, a photo can become the background. "Send message" opens the default replies of the phone; choosing one only declines the call and sends nothing. No app can read the background that is set in the phone app; only the phone's own call screen can show it.

**Intro** `/intro`: one page. Headline, the real button as a demo, skip.

**Sheets**: add caller, custom delay, without opening the app, overlay permission guide, premium.

## Motion (`src/ui/motion.ts`, Reanimated, UI thread)

| Moment                                                                                                                           | Motion                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App start                                                                                                                        | the 150 px square starts in the centre without a halo and moves into place in 240 ms as the halo and the rest of the screen fade in                      |
| Press                                                                                                                            | scale 0.96 in 100 ms, release 180 ms; the door leaf opens a little further                                                                               |
| Call now                                                                                                                         | the button grows into a dark cover (`#0B0C0E`) in 240 ms, so the phone looks idle; only then does the call start, because its screen opens in an instant |
| Countdown                                                                                                                        | the ring follows the rounded square and empties clockwise from the top centre at a steady speed. Seconds crossfade. The runner sits in the door          |
| Choices to cancel                                                                                                                | fade and 8 px shift, 200 ms, button fixed                                                                                                                |
| Sentence                                                                                                                         | changed text crossfades, 160 ms                                                                                                                          |
| Switch                                                                                                                           | the thumb slides in 140 ms; a chosen chip changes at once                                                                                                |
| Sheet                                                                                                                            | slides up in 240 ms while the screen behind it darkens                                                                                                   |
| Intro                                                                                                                            | the runner leaves through the door and comes in again, once, 700 ms                                                                                      |
| Easing `cubic-bezier(0.2, 0, 0, 1)`; no bounce. With "reduce motion" on: opacity only, no cover, the ring steps once per second. |
| Haptic: one medium impact when a call or countdown starts. Nothing else.                                                         |

## Accessibility

Every control has a role, a label and a selected or disabled state. The live sentence is a polite live region. Text contrast at least 4.5:1, icons and controls at least 3:1 against their surroundings.

## Words

Korean app voice: short, friendly, a little cheeky ("삐뽀삐뽀"), never military jargon on controls. Buttons say the action. Never use "prank".

## Motion reference

"Photo print app launch film" by @twoclipping, https://prompt-motion.com/twoclipping-221cab (a shape floods the frame, then becomes the next screen). Idea only.
