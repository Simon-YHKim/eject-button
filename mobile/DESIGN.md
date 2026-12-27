# Eject Button: design rules

One sentence: **open the app, press the red button, the phone rings.** Anything that does not help with that is not on the first screen.

## Principles

1. **On home, red means "call me now".** `accent` fills the main button and nothing else that can be tapped. A selected choice is ink (`text` on `bg`, inverted). Destructive text may use `accentText`.
2. **The main button never moves and never changes meaning.** Cancel is a separate neutral control below it.
3. **Say what will happen.** One live sentence under the button is built from the current choices.
4. **No emoji as icons, no decoration, no gradients, no idle animation.** Icons are 24 px line icons drawn as SVG, 1.75 px stroke, round caps.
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
| `text`       | `#1A1C1E` | `#E8E8EB` | primary text, selected fill            |
| `muted`      | `#55575B` | `#B4B5BA` | secondary text                         |
| `accent`     | `#BA1A20` | `#BA1A20` | main button                            |
| `accentText` | `#BA1A20` | `#FF7A7C` | red text only (4.5:1 on every surface) |
| `onAccent`   | `#FFFFFF` | `#FFFFFF` | pictogram, text on red                 |

Spacing 4 8 12 16 24 32. Radius: chip and button 999, card 20, sheet 28.
Type (size/line/weight): title 28/34/700, sentence 20/28/700, body 16/24/500, label 14/20/600, note 13/18/400. Nothing below 13. Numbers use `tabular-nums`. Korean text never breaks inside a word.

## Layout

- Button diameter: `clamp(132, min(width * 0.56, height * 0.32), 260)`. On home it gets smaller, down to 132, before the choices have to scroll.
- Read size from `useWindowDimensions` and safe areas. Never hard-code a bottom offset; measure the ad.
- `height < 480`: two panes, button left, choices right. `width >= 840` and wider than high: two panes. Otherwise one column, with content max 560, centred.
- Font scale: use min heights, let text wrap. At 1.3 and above the time choices go to two columns. Body of every sheet and screen scrolls; its action row stays visible.
- Touch targets at least 48 x 48.
- Must look right at 320x568, 360x640, 412x915, 915x412, 673x841, 1032x1376, 1280x800 dp, font scale 1.0, 1.3, 2.0, light and dark, 7 languages.

## Screens

**Home** `/`: app name and settings icon; button; live sentence; "Who" chips (presets, custom, add); "When" (now, 10 s, 1 min, custom); one row "Without opening the app" that opens a sheet; banner ad for free users.
While a countdown runs or a trigger is armed, the choices are replaced by the cancel control, because they could not change the running call anyway.

**Dark wait** on iOS. A note below Cancel explains what happens. After five seconds without a touch, fade to `cover` in 200 ms. Hide the bars and remove the banner. Touch anywhere to see the countdown again. With VoiceOver on, keep the countdown visible and let the phone sleep as usual.

**Call** `/call` on iOS. With the app open, fade in over the dark screen. Large name, first label, “Incoming call”. Two 72 pt circles with white handsets and labels below, red on the left to decline, green on the right to answer. The name gives way before the buttons. Answering swaps in the clock and call controls on the same screen. A locked phone or another app gets CallKit.

**Settings** `/settings`: call screen; ringtone and vibration; without opening the app; disguise icon (Android); look and language; premium; history; help and permissions; about. Grouped rows.

**Call screen style** `/call-style`: large live preview of the native screen and a list of styles. "Automatic" is first and is the default. For the screens we draw, a photo can become the background. "Send message" opens the default replies of the phone; choosing one only declines the call and sends nothing. No app can read the background that is set in the phone app; only the phone's own call screen can show it.

**Intro** `/intro`: one page. Headline, the real button as a demo, skip.

**Sheets**: add caller, custom delay, without opening the app, overlay permission guide, premium.

## Motion (`src/ui/motion.ts`, Reanimated, UI thread)

| Moment                                                                                                                           | Motion                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App start                                                                                                                        | the app begins as a copy of the splash screen; then the button moves from the middle to its place in 240 ms and the rest fades in                        |
| Press                                                                                                                            | scale 0.96 in 100 ms, release 180 ms; the door leaf opens a little further                                                                               |
| Call now                                                                                                                         | the button grows into a dark cover (`#0B0C0E`) in 240 ms, so the phone looks idle; only then does the call start, because its screen opens in an instant |
| Countdown                                                                                                                        | a ring around the button empties over the full delay; the number crossfades each second; the runner sits in the door                                     |
| Choices to cancel                                                                                                                | fade and 8 px shift, 200 ms, button fixed                                                                                                                |
| Sentence                                                                                                                         | changed text crossfades, 160 ms                                                                                                                          |
| Switch                                                                                                                           | the thumb slides in 140 ms; a chosen chip changes at once                                                                                                |
| Sheet                                                                                                                            | slides up in 240 ms while the screen behind it darkens                                                                                                   |
| Intro                                                                                                                            | the runner leaves through the door and comes in again, once, 700 ms                                                                                      |
| Easing `cubic-bezier(0.2, 0, 0, 1)`; no bounce. With "reduce motion" on: opacity only, no cover, the ring steps once per second. |
| Haptic: one medium impact when a call or countdown starts. Nothing else.                                                         |

## Accessibility

Every control has a role, a label and a selected or disabled state. The live sentence is a polite live region. Text contrast at least 4.5:1, icons 3:1.

## Words

Korean app voice: short, friendly, a little cheeky ("삐뽀삐뽀"), never military jargon on controls. Buttons say the action. Never use "prank".

## Motion reference

"Photo print app launch film" by @twoclipping, https://prompt-motion.com/twoclipping-221cab (a shape floods the frame, then becomes the next screen). Idea only.
