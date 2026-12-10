---
name: Prompt Pictures
description: A drive-in theater at dusk — the room is a lot, every phone parks there, and each round is a feature on the big screen.
colors:
  amber: "#f5a83c"
  amber-deep: "#b26f10"
  violet: "#8f74e8"
  violet-deep: "#5d3fb8"
  taillight: "#e0492f"
  ink: "#241b3a"
  ink-2: "#5a4a75"
  ink-3: "#6d5d8a"
  cream: "#fdf3dc"
  panel-2: "#f7e7c4"
  night: "#14102a"
  night-panel: "#2a2150"
  night-panel-2: "#352a63"
  ground-top: "#b893dd"
  ground-mid: "#f0a35c"
  ground-low: "#f6d9a0"
  t1-night: "#ffc465"
  t2-night: "#b9a5ff"
typography:
  display:
    fontFamily: "Bungee, Trebuchet MS, sans-serif"
    fontSize: "clamp(1.7rem, 6.5vw, 2.7rem)"
    fontWeight: 400
    lineHeight: 1.14
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Bungee, Trebuchet MS, sans-serif"
    fontSize: "clamp(1.25rem, 3.4vw, 1.55rem)"
    fontWeight: 400
    lineHeight: 1.14
    letterSpacing: "0.01em"
  title:
    fontFamily: "Bungee, Trebuchet MS, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "Karla, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.55
  label:
    fontFamily: "Karla, Segoe UI, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.14em"
rounded:
  sm: "12px"
  md: "18px"
  pill: "999px"
  btn: "14px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "18px"
  shell: "clamp(16px, 4vw, 32px)"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.btn}"
    padding: "12px 20px"
  button-violet:
    backgroundColor: "{colors.violet}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.btn}"
    padding: "12px 20px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.btn}"
    padding: "8px 14px"
  panel:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "22px"
  input:
    backgroundColor: "{colors.panel-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "12px 14px"
  night-panel:
    backgroundColor: "{colors.night-panel}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    padding: "22px"
---

# Design System: Prompt Pictures

## Overview

**Creative North Star: "One night at the drive-in"**

The whole product is a single evening at a drive-in theater. Walk-up screens (home, forms, lobby) sit in the golden-hour lot: a dusk sky falling from violet through amber to warm sand, a sun sinking behind the marquee, and cream panels lit like ticket booths. The moment a round begins, night falls — the ground drops to deep indigo, stars come out, and the generated image plays on a glowing screen that spills light onto the dark. One visual arc, day into night, carries the entire game.

The world is carried by drawn artifacts, never stickers: a tilted marquee sign ringed with chase bulbs, letter-board tags, a punched lot-pass ticket for the room code, dashed parking spaces that fill with drawn cars as players join, and a countdown leader while the projector runs. Depth is soft and ambient; the only hard-edged light is the screen itself. Icons are drawn SVG at a consistent 2px stroke — the UI ships zero emojis (an explicit user requirement).

**Key Characteristics:**
- Day-to-night arc keyed to game phase (`night` class on the app root whenever a room is live and not in lobby)
- Bungee signage type over Karla body
- Screen-light cream panels on dusk/indigo grounds
- Cars, marquee bulbs, and the lot pass as the recurring motifs
- One lit thing per night stage: the screen, or the task panel, never a field of glowing cards

## Colors

A warm dusk palette: one amber carries primary actions and Team Popcorn, one violet carries Team Reel, taillight red marks warnings, and the neutrals are plum inks on cream (day) or cream on indigo (night).

### Primary
- **Marquee Amber** (#f5a83c): the sun, the bulbs, Team Popcorn, primary CTAs, chase lights, and the big countdown timer. At night it brightens to #ffc465 for contrast on indigo.
- **Amber Deep** (#b26f10): amber's text-grade form on light panels and input focus borders.

### Secondary
- **Dusk Violet** (#8f74e8): Team Reel, the join CTA, and violet-tinted zones. At night it brightens to #b9a5ff.
- **Violet Deep** (#5d3fb8): violet's text-grade form on light panels.

### Tertiary
- **Taillight Red** (#e0492f): warnings, wrong answers, the timer's danger state, hover on destructive controls. Accent-only — it never owns a full region in the shipped build.

### Neutral
- **Plum Ink** (#241b3a): all day-mode text and button borders.
- **Ink 2 / Ink 3** (#5a4a75 / #6d5d8a): secondary text and small labels/placeholders (both clear 4.5:1 on cream).
- **Screen-Light Cream** (#fdf3dc): panels, night text, the lot-pass ticket, and the light the screen spills.
- **Panel Sand** (#f7e7c4): input and step-frame fills inside day panels.
- **Night Indigo** (#14102a → #2a1f4e gradient): the night ground; panels sit at #2a2150 / #352a63.
- **Ground Dusk** (#b893dd → #f0a35c → #f6d9a0): the day sky gradient, top to bottom.

### Named Rules
**The One Lit Thing Rule.** In night stages exactly one element is bright: the film screen while a picture plays, otherwise the single task panel. Everything else recedes into indigo.
**The No-Emoji Rule.** Every icon is a drawn SVG from components/Icons.tsx at the shared 2px stroke. Emojis are banned outright by the user.

## Typography

**Display Font:** Bungee (self-hosted via next/font, fallback Trebuchet MS)
**Body Font:** Karla (self-hosted via next/font, fallback Segoe UI)

**Character:** A signage-and-program pairing — Bungee speaks in marquee letters and ticket numbers, Karla carries the program copy. Note: the direction contract originally asked for a condensed mid-century display face; the shipped build uses Bungee for its marquee-sign character, and that deviation is the recorded system.

### Hierarchy
- **Display** (400, clamp(1.7rem, 6.5vw, 2.7rem), 1.05–1.14): the marquee title only.
- **Headline** (400, clamp(1.25rem, 3.4vw, 1.55rem), 1.14): screen and panel headings.
- **Title** (400, 1.05–1.3rem, 1.2): zone names, action-card headings, the movie title reveal (which adds an amber glow).
- **Body** (500, 1rem, 1.55): paragraphs, roster names, helper copy.
- **Label** (700, 0.72rem, 0.14em tracking, uppercase): micro-labels ("LOT PASS", "THE PROMPT"); buttons use Bungee 0.95rem with 0.05em tracking instead.
- **Numerals**: timers and scores use `font-variant-numeric: tabular-nums` in Bungee.

### Named Rules
**The Signage Rule.** Bungee is for things a sign or ticket would say — titles, buttons, codes, scores, timers. Sentences stay in Karla.

## Layout

A single centered column, max-width 880px, side padding clamp(16px, 4vw, 32px), vertically centered in the viewport. Form screens narrow to 460px; solo task panels (secret, prompt) cap at 620px inside the game. Home action panels sit in a 2-column grid that stacks below 720px; the guess stage is a 1.35fr/1fr grid (screen beside the guess panel) that stacks below 720px; the lobby's parking lot is a 2-column grid that stacks below 720px. The scoreboard wraps to its own full-width centered row below 720px (`flex: 1 1 100%`). Spacing rhythm: 8/12/16/18px gaps, more space above headings than below. Below 400px the how-to filmstrip drops to one column.

## Elevation & Depth

Soft ambient shadows do the lifting; light does the drama. Day panels float on `0 18px 40px -18px rgba(36,27,58,0.45)`; night panels on `0 18px 44px -16px rgba(0,0,0,0.6)`. The screen-light glow is a separate device: `0 0 60px 6px rgba(253,243,220,0.13)` around the film screen plus a gradient light-spill overlay beneath it. Buttons carry a small zero-blur ledge (`0 6px 0 -2px rgba(36,27,58,0.35)`) as their press-depth cue — an intentional chunky-signage device, not a general shadow style.

## Shapes

Rounded everywhere, nothing sharp but the screen itself: panels 18px, inputs and inner frames 12px, buttons 14px, pills 999px. Borders are 2px — strong plum on day panels, translucent cream on night panels; the marquee, game bar, and ready strip use near-black `#0d0a1e` borders. Dashed 2px borders mark the parking zones and empty spaces. The film screen is the one hard-cornered object (8px), framed in near-black like a real screen wall.

## Components

### Buttons
- **Shape:** 14px radius, Bungee 0.95rem, 0.05em tracking, 2px plum border, ledge shadow.
- **Primary:** amber fill, plum text (12px 20px padding). Hover lifts 2px (framer spring), press dips.
- **Violet:** violet fill, white text — used for the join action.
- **Ghost:** transparent, Karla 700, hairline border, no shadow — quiet actions (back, copy, leave, host controls).
- **Sizes:** big (1.15rem, 16px 28px, 18px radius) for the lobby CTA; sm (0.78rem, 8px 14px) for inline actions.

### Panels
- **Corner Style:** 18px radius, 2px border, ambient shadow.
- **Background:** cream by day, #2a2150 by night.
- **Internal Padding:** 22px (34px 24px for centered stage panels).

### Marquee Sign (signature)
Tilted (-1.6°, swaying ±0.9° over 8s) near-black plaque with 3px `#0d0a1e` border, an outer cream halo ring, rows of 8px chase bulbs (staggered 1.6s opacity blink) above and below, Bungee title with amber text-glow, and a letter-board tag (`#0d0a1e` pill, 0.34em tracking, amber).

### Lot Pass (room code)
Cream ticket with 2px plum border, punched-hole dot at the left edge, Bungee 1.5rem letters in 6px gaps.

### Parking Lot (lobby)
Dashed 2px team zones tinted amber/violet over panel cream; each player is a row: drawn CarIcon (40×24, team-colored) + Karla 700 name + drawn cross kick control; empty spaces render the ghost car in a dashed row; the ready strip is a near-black marquee band with sweeping amber letters.

### Game Bar
Near-black console: round chip (amber outline pill), centered scoreboard (10px team dots, uppercase 0.78rem names, Bungee 1.25rem scores that pop 1.5→1 on change), tabular Bungee timer (warn state: red + step blink at <10s), status label in green/amber/red.

### Film Screen
Near-black 8px frame, 4/3 aspect, image object-fit cover, screen-glow shadow plus bottom light-spill, spinning reel placeholder while loading, image resolves with a 0.7s ease-out scale-down from 1.04.

### Inputs
Panel-sand fill, 2px strong border, 12px radius; focus shifts the border to amber-deep with a 3px amber-soft ring. The code input is Bungee 1.5rem with 0.3em tracking, centered, auto-uppercase. Prompt textarea min-height 120px.

## Do's and Don'ts

### Do:
- **Do** key the theme to game phase: `.night` on the app root whenever a room exists and phase ≠ lobby; text color is computed inside that scope (`color: var(--ink)` on `.root`).
- **Do** use the semantic team tokens (`--t1`/`--t1-deep`, `--t2`/`--t2-deep`) which re-map brighter at night.
- **Do** draw every icon from components/Icons.tsx and keep new icons on the 2px stroke.
- **Do** theme the browser surfaces: amber selection, amber caret, 3px amber focus-visible rings, thin scrollbars.
- **Do** honor `prefers-reduced-motion` — all keyframes and transitions collapse under it.

### Don't:
- **Don't** use emojis or unicode glyphs anywhere in the UI — drawn SVG only.
- **Don't** add a second bright element to a night stage; if something new glows, something else must stop.
- **Don't** put sentences in Bungee or buttons in Karla.
- **Don't** introduce new team colors; amber and violet are the two teams, period.
- **Don't** fake the screen glow with a static border — the glow and spill pair is the device.
