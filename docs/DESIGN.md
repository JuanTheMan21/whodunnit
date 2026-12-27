---
name: Whodunit
description: A daily cartoon murder mystery, with an iPhone-style app around the drawn game
colors:
  coat: "#ffb01f"
  coat-hover: "#ffbb3d"
  coat-down: "#f29d00"
  coat-pale: "#ffd077"
  scarf: "#d3240f"
  lie-red: "#b01d10"
  proof-teal: "#0a5f56"
  switch-green: "#1f8a4c"
  focus-blue: "#1d6fd1"
  ink: "#24122b"
  ink-hover: "#3a2343"
  soft-ink: "#655a6b"
  page: "#e9eef2"
  white: "#ffffff"
  rule: "#d8dfe5"
  field-line: "#8d99a3"
  cream: "#fbe6b8"
  paper: "#fff3d4"
  brown-ink: "#6d2417"
  night: "#223c88"
  cork: "#b9793f"
typography:
  display:
    fontFamily: "Modak, 'Baloo 2', system-ui"
    fontSize: "clamp(46px, 14.5vw, 68px)"
    fontWeight: 400
    lineHeight: 0.86
    letterSpacing: "0"
  headline:
    fontFamily: "Modak, 'Baloo 2', system-ui"
    fontSize: "48px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0"
  headline-sheet:
    fontFamily: "Modak, 'Baloo 2', system-ui"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  game-body:
    fontFamily: "'Baloo 2', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
  game-label:
    fontFamily: "'Baloo 2', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
    lineHeight: 1.3
rounded:
  game-control: "12px"
  field: "13px"
  game-panel: "14px"
  button: "15px"
  group: "18px"
  badge: "22px"
  sheet: "26px"
spacing:
  tight: "6px"
  button-gap: "9px"
  text-gap: "14px"
  group: "18px"
  column: "20px"
  panel: "22px"
components:
  button-main:
    backgroundColor: "{colors.coat}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "54px"
    width: "100%"
  button-main-hover:
    backgroundColor: "{colors.coat-hover}"
  button-main-active:
    backgroundColor: "{colors.coat-down}"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "54px"
  button-dark-hover:
    backgroundColor: "{colors.ink-hover}"
  button-text:
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    height: "44px"
  field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "0 14px"
    height: "50px"
  group:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.group}"
    padding: "16px 18px"
  badge:
    backgroundColor: "{colors.coat}"
    textColor: "{colors.ink}"
    rounded: "{rounded.badge}"
  tab-bar:
    backgroundColor: "{colors.white}"
    textColor: "{colors.soft-ink}"
  stamp:
    backgroundColor: "{colors.white}"
    width: "108px"
    height: "132px"
  game-button:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    typography: "{typography.game-label}"
    rounded: "{rounded.game-control}"
    padding: "8px 16px 6px"
  game-button-strong:
    backgroundColor: "{colors.coat}"
    textColor: "{colors.ink}"
  game-card:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.group}"
    padding: "18px 20px 22px"
---

# Design System: Whodunit

## Overview

**Creative North Star: "The Crime Scene Is the Front Door"**

The day's crime scene, drawn, is the home screen, and pressing Play walks into that same picture. Everything a player collects belongs to the detective's world: candles count days, stamps hold cases, a red postmark records a win. Monty, the detective, stands on the edge of the panel and talks.

There are two registers in one world. **The app** (today, cases, you, sheets, result) behaves like an iPhone app: system text, large titles, sheets, three tabs, quiet cool pages. **The game** (controls, cards, case board, film) is drawn like the cartoon itself: cream and paper panels, thick ink outlines, Baloo 2. Both share ink, coat yellow, paper and Modak.

**Key Characteristics:**
- Pictures rendered from the game's own models
- One yellow main action on a calm page
- Flat colour, with ink doing the drawing
- Objects as status: candles, moustache, stamp, postmark
- Quick, springy motion with one big moment, the result

## Colors

Cartoon-saturated accents taken from Monty's clothes, over cool pages in the app and warm paper in the game.

### Primary
- **Coat Yellow** (`coat`): Monty's coat. The main action, the active tab's icon fill, candle flames, the rank badge, and the whole result screen. `coat-pale` is its quiet partner on yellow ground.

### Secondary
- **Scarf Red** (`scarf`): Monty's scarf. Postmarks and the text caret.
- **Lie Red** (`lie-red`): in the game only. Strikes through a broken statement and strings the case board.

### Tertiary
- **Proof Teal** (`proof-teal`): in the game only. Something proven or done.
- **Switch Green** and **Focus Blue** (`switch-green`, `focus-blue`): system behaviour in the app only, never decoration.

### Neutral
- **Ink** (`ink`): all main text, outlines, the dark button and the ground behind pictures. `soft-ink` is for secondary text on white or page.
- **Page, White, Rule** (`page`, `white`, `rule`): app ground, app surface, hairline.
- **Cream, Paper, Brown Ink** (`cream`, `paper`, `brown-ink`): game panel, the slip inside it, and its secondary text. Paper is also the lettering colour over pictures.
- **Night and Cork** (`night`, `cork`): grounds for loading and accusing, and for the case board.

### Named Rules
**The One Coat Rule.** On an app screen, coat yellow marks one main action. When the whole screen turns yellow, the main action turns ink.

**The Two Grounds Rule.** Cool page and white surfaces belong to the app; cream and paper surfaces belong to the game. Inside the app, paper appears only as lettering, candle wax, or an inset on yellow.

## Typography

**Display Font:** Modak (with Baloo 2, system-ui)
**Body Font:** the device's own system face in the app; Baloo 2 in the game

**Character:** Fat, inked cartoon lettering for names and verdicts, against text that feels native to the phone.

### Hierarchy
- **Display** (400, 46 to 68px, 0.86; 92px on desktop): the case title over its picture.
- **Headline** (400, 48px, 1): tab titles. Sheets use 34px; the final score is 66px.
- **Title** (650, 18px): row and group headings, button labels.
- **Body** (400, 17px, 1.4): reading text. The case's one-sentence hook is 19px.
- **Label** (400, 15px): hints and secondary lines. Tab labels are the smallest text, at 12px.
- **Game text** (600 body, 800 buttons, 17px): Baloo 2, with a little less padding below than above so it sits centred.

### Named Rules
**The Inked Letter Rule.** In the app, lettering over a picture is paper-coloured with an ink stroke painted behind it (9px on titles, 4px on the line below). On a flat ground, Modak has no stroke.

**The Modak Is a Name Rule.** Modak sets titles, ranks, verdicts, scores and shouts. It never sets paragraphs or buttons.

## Layout

Phone first. Today is a picture filling the top 47% of the screen, with a white panel overlapping its lower edge by 26px and Monty standing on that edge. Panels and sheets have 22px side padding, columns 20px. The main button spans the panel. Text columns stop at 620px, the album at 850px.

- **Desktop (900px and up):** the picture fills the window, the panel becomes a 400px card at the lower right, sheets become centred 480px dialogs, and the tab bar floats at the top centre.
- **Phone on its side (height up to 520px):** picture left, panel right.
- **Short phones (height up to 720px):** the picture and Monty shrink and helper lines drop out, so the main button stays on screen.
- **Game (760px and under):** the side card becomes a bottom card and the case board becomes one column.

App screens respect the top and bottom safe areas. Main buttons are 54px high; text buttons and the close button are 44px.

## Elevation & Depth

The app is mostly flat: white on cool grey, separated by tone and hairlines. Soft shadows appear on things that float over a picture or a page. The game gets depth from ink outlines and overlap. Pictures carry their own cel shading.

### Shadow Vocabulary
- **Panel lip** (`box-shadow: 0 -6px 24px rgb(24 12 30 / 0.16)`): the Today panel over its picture.
- **Floating card** (`box-shadow: 0 14px 44px rgb(24 12 30 / 0.35)`): the desktop Today panel.
- **Floating tabs** (`box-shadow: 0 6px 22px rgb(24 12 30 / 0.22)`): the desktop tab bar.
- **Stamp paper** (`filter: drop-shadow(0 2px 4px rgb(36 18 43 / 0.28))`): follows the perforated edge.

## Shapes

App corners grow with the surface: field 13px, button 15px, group 18px, badge 22px, sheet 26px. Sheets on a phone round only their top corners.

In the game, a solid ink outline draws the objects: 3px on controls and panels, 4px on cards, 5px on stickers, 2px on slips. In the app only Monty's speech bubble (2px) and the drawn icons and candles carry ink outlines. On the case board, a dashed outline means claimed or missing, never proven.

Recurring silhouettes are the perforated stamp, the double-ring postmark with four waves, the candle and the moustache. App icons are 24px line drawings with a 1.9px rounded stroke.

## Components

### Buttons
- **Main:** coat yellow, ink label, full width, 54px high, 15px corners.
- **Dark:** ink with white label. The main action on yellow, and a secondary action in a group.
- **White, pale and text:** white with an inset hairline for outside sign-in; pale yellow for the second choice on yellow; bare text for the way out.
- **States:** a slight colour shift on hover, a spring to 0.97 scale on press, a 3px focus-blue outline offset 2px, 0.55 opacity while busy.
- **In the game:** cream with a 3px ink outline, coat yellow for the strong choice; it sinks 2px when pressed. The block-shadow lip these controls carry today is not a pattern for new surfaces.

### Cards / Containers
- **Group:** white, 18px corners, no border or shadow. Rows are at least 52px with inset hairlines and a chevron.
- **Badge:** a coat-yellow panel with the rank, an ink progress bar on paper, and Monty cropped by its lower edge.
- **Game card:** cream with a 4px ink outline and a square portrait beside the name. A broken lie turns the card yellow.

### Inputs / Fields
- White, 1px field line, 13px corners, 50px high, scarf-red caret, the label above. Focus uses the same blue outline as buttons.

### Navigation
- A white bar with three drawn tabs. The current tab has ink text and its icon is filled with coat yellow; the others are soft ink.
- Sheets rise from the bottom with a grab bar and a round close button, over a dark scrim at 50%.

### Stamp and Postmark
Every case is a perforated white stamp around its own picture. Unsolved stamps are desaturated. A solved stamp regains full colour and takes a scarf-red postmark, tilted 14 degrees, with the score inside. On the result screen it carries the date and lands with one hard thump.

### Week of Candles
Seven days: lit is solved, faded and unlit is missed, a moustache is a day Monty covered, and a tinted tile marks today.

### Monty
Six transparent poses rendered from the game's model: hello, think, write, read, cheer, sleep. He stands on an edge or is cropped by one. On Today he says one or two short lines in a white bubble.

### Motion
Surfaces ease out over 0.4 to 0.6 seconds; small objects spring. Play grows the case picture to fill the screen before the rooms open. Reduced motion removes the animations and makes app transitions immediate.

## Do's and Don'ts

### Do:
- **Do** render new pictures from the game's own models, with its ink lines and flat shading.
- **Do** keep the main action on screen on short phones, by dropping helper lines first.
- **Do** pair every status colour with a shape or words: a strike, a postmark, a flame.
- **Do** use tabular figures for countdowns and scores.
- **Do** let each case bring its own colours inside its picture, while the frame around it stays the same.

### Don't:
- **Don't** put decorative gradients or glass on app surfaces.
- **Don't** turn Today into a grid of cards; it is one picture, one sentence and one action.
- **Don't** carry the game's cream panels and thick outlines into app pages, or system text into the game.
- **Don't** use scarf red for a main button.
- **Don't** show who did it, or any answer, in a poster, stamp or share picture.
