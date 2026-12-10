# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + React 19 + TypeScript, with Framer Motion for motion and Zustand for state. Realtime uses public MQTT-over-WebSocket brokers (no account); images use Pollinations (no account). Deploys free to Vercel.

## Users

College bootcamp participants at the "Overtime" event, playing in teams of 3–5 at a physical stall. Two teams share a round: one creates, one guesses. A stall operator may host on a laptop or phone and show the room code and scores. Players use their own phones; no accounts, downloads, or installs.

## Product Purpose

A live, room-based movie-charades game where one team secretly picks a movie and writes an image prompt, an AI generates the image, and the other team guesses the movie from the image. Success means a round is set up and played in under three minutes, with no setup friction for players and no cost for the stall.

## Positioning

The prompt is the performance. Unlike a quiz, the creator team's skill is describing a movie without naming it, and the guesser team reads the AI's interpretation. A five-character room code plus QR join, zero accounts, and a zero-cost stack make it runnable at a physical stall.

## Operating Context

A noisy, time-boxed college event stall. Teams rotate through; each match is short (default 3 rounds, 2 turns per round). Players join by scanning a QR or typing a five-character room code. The venue WiFi is shared, so image generation may be rate-limited; the UI must make waiting legible and never look broken. A host device (laptop or phone) can run the room and show the code and scores.

## Capabilities and Constraints

- Room create/join by code; team selection (Team 1 / Team 2); up to 5 players per team.
- Secret movie entry hidden from the guessing team.
- Prompt writing with movie-name detection.
- One AI image per turn, generated from the prompt.
- Timed guessing, fuzzy answer matching, scoring, multi-round play.
- Host controls: start, next turn, skip, end, reset.
- Zero budget: free image generation and free realtime transport.
- No accounts, no backend server, no database.
- Must work on phones and a laptop; mobile-first.
- Image generation is rate-limited on shared IPs; the app must retry and communicate status.
- Realtime is best-effort over public brokers; retained state lets late joiners catch up.

## Brand Commitments

Stall name: "Generative AI Creator". Game name: "Prompt Pictures". Voice: warm, playful, encouraging, cinema-flavored. The visual world is "The Drive-In at Dusk" (see DESIGN.md), locked with the user on 2026-12-10; the user explicitly requires no emojis anywhere in the UI — icons are drawn SVG only. Phone-first and fast rounds are binding.

## Evidence on Hand

No real participant data, testimonials, or assets. The movie list is authored. All imagery is generated at runtime. Do not fabricate event statistics or testimonials.

## Product Principles

1. The first round starts in under a minute; every screen has one obvious next action.
2. The secret stays secret: the guessing team never sees the movie or the prompt before the reveal.
3. Waiting is part of the show: generation, connection, and turn changes are staged, never blank.
4. Playful, not childish: the cinema world carries the delight; controls stay legible under stall conditions.
5. Zero cost, zero accounts, zero installs for players.

## Accessibility & Inclusion

Players use phones in a bright, noisy hall. Body text must clear 4.5:1 contrast, controls must be thumb-sized, focus states must be visible, and all motion must respect `prefers-reduced-motion`.
