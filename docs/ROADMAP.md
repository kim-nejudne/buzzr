# Roadmap

Status: [ ] todo · [~] in progress · [x] done · [!] blocked (see note)

Change markers with `node .claude/scripts/roadmap.mjs mark`. A done item collapses to one line; its details are in PROGRESS.md and git history.

## M1 — Skeleton

- [x] F01 Project skeleton and tooling

- [x] F02 Shared types, schemas and constants

- [x] F03 Landing page and route shell

## M2 — Rooms and joining

- [x] F04 Room codes and RoomStore

- [x] F05 Reducer foundation: lobby, players, toView

- [x] F06 Room creation over HTTP

- [x] F07 Socket gateway: joins and state broadcast

- [x] F08 Host a game and the Screen lobby

- [x] F09 Player join flow

- [x] F10 Host pairing and host remote shell

- [x] F11 Dev tool: fake players

## M3 — Buzzer core

- [x] F12 Fairness: latency and ranking

- [x] F13 Reducer: question flow

- [x] F14 Reducer: buzz collection and window close

- [x] F15 Gateway: effects runner, ping and buzz

- [x] F16 Host remote primary action

- [x] F17 Player buzzer screen

- [x] F18 Screen question and buzz views

## M4 — Host controls and scoring

- [x] F19 Reducer: judging, lockout and reopen

- [x] F20 Reducer: undo, score adjust, kick, settings, final ranking

- [x] F21 Gateway: remaining host events

- [x] F22 Host remote: judging, secondary actions, tabs

- [x] F23 Screen host controls and shortcuts

- [x] F24 Screen and player result states

## M5 — Question editor and images

- [x] F25 Saved sets and the set list

- [x] F26 Set editor

- [x] F27 Reorder, preview and print sheet

- [x] F28 Import and export JSON

- [x] F29 Image pipeline in the editor

- [x] F30 Image upload, serving and preload

## M6 — Polish

- [x] F31 Sounds and animations

- [x] F32 Reconnects and room lifecycle

- [x] F33 Device polish and feedback

## M7 — Deploy

- [x] F34 Dockerfile and deploy guide

## M8 — Host options

Kim's request of 2026-10-28: the host can let players buzz as soon as a question appears, and can give the buzz winner a fixed time to answer. Proposed spec wording is in DECISIONS, Proposed spec changes (answer timer, lobby settings). Auto-open buzzers already exists (F13); F37 makes it reachable without a paired phone.

- [x] F35 Answer timer: server and phone setting

- [x] F36 Answer countdown and time's-up on the devices

- [x] F37 Settings in the Screen lobby

## M9 — Backlog

Kim's review of 2026-10-28: every Backlog item is scheduled here, grouped by area. The choices are in DECISIONS rows dated 2026-10-28 marked "backlog plan". Proposed spec wording is in DECISIONS, Proposed spec changes (backlog). The old "deploy workflow" item was already done (`deploy-buzzer.yml`) and became the CI job in F46.

- [x] F38 Screen lobby fit

- [x] F39 Buzz eligibility and monotonic window

- [x] F40 Host remote: game over, stable order, tab keys

- [x] F41 Connection awareness

- [x] F42 Join address and room-check limit

- [x] F43 Preview: show answer

- [x] F44 Favicon and hover states

- [x] F45 Socket test harness and typed host emit

- [x] F46 Slim runtime image and CI job

## M10 — Starter sets

Kim's request of 2026-10-29: 60 built-in sets (20 categories × Easy, Medium, Hard, 15 questions each) for Filipino game nights, written in Claude Desktop and reviewed in Claude Code. The choices are in the DECISIONS row dated 2026-10-29 marked "starter plan". Proposed spec wording is in DECISIONS, Proposed spec changes (starter sets).

- [x] F47 Starter set data

- [x] F48 Seed starter sets into My sets

## M11 — New game

Kim's request of 2026-10-29: after a game ends, the host picks another set and starts a new game in the same room. The choices are in the DECISIONS row dated 2026-10-29 marked "new game plan". Proposed spec wording is in DECISIONS, Proposed spec changes (new game).

- [x] F49 New game: server

- [x] F50 New game: picker on the Screen and the remote

## M12 — Audit fixes

Kim's request of 2026-10-29: schedule every finding of the product audit (M12–M23). The choices are in the DECISIONS rows dated 2026-10-29 marked "audit plan". Proposed spec wording is in DECISIONS, Proposed spec changes (audit). M12 takes the three Backlog bugs and the missing host-remote link.

- [x] F51 Host remote link after room creation

- [x] F52 Screen fixes from the backlog

## M13 — Set library

Built-in sets move out of My sets into a read-only library, and every set picker gets search, categories and difficulty (DECISIONS, audit plan).

- [x] F53 Set category and difficulty fields

- [x] F54 Built-in sets library

- [x] F55 Set browser: search, categories and difficulty

- [x] F56 Set preview before hosting

## M14 — Mixed games

- [x] F57 Game builder

## M15 — Lobby and phone

- [x] F58 Landing explainer and host-first layout

- [x] F59 Practice buzz and who's here: server

- [x] F60 Practice buzz and who's here: devices

- [x] F61 Leave, rename and outcome haptics on the phone

## M16 — Screen and pace

- [x] F62 Screen sound: mute and volume

- [x] F63 Buzz time limit: server

- [x] F64 Buzz time limit: devices

- [x] F65 Standings: rank on the phone and a Screen rail

- [x] F66 Screen polish

## M17 — Host depth

- [x] F67 Half points and custom score adjust

- [x] F68 Undo every judgement of the question

- [x] F69 Read-aloud mode (no TV)

- [x] F70 Pairing PIN

- [x] F71 False start: server

- [x] F72 False start: devices

- [x] F73 Settings presets

## M18 — Players and sharing

- [x] F74 Avatars: server

- [x] F75 Avatars: devices

- [x] F76 Session totals: server

- [x] F77 Session totals: devices

- [x] F78 Results card

## M19 — Editor

- [x] F79 Bulk paste questions

- [x] F80 Export all and import many

## M20 — Teams

- [x] F81 Teams: server

- [x] F82 Teams: Screen and phone

- [x] F83 Teams: host controls

## M21 — Answer modes

- [x] F84 Multiple choice: data and editor

- [x] F85 Multiple choice: server

- [x] F86 Multiple choice: devices

- [x] F87 Typed answers: data, editor and server

- [x] F88 Typed answers: devices

## M22 — Category board

- [x] F89 Category board: server

- [x] F90 Category board: builder and devices

## M23 — Taglish

- [x] F91 Taglish copy

## M24 — Responsive layout

Source: the UX audit in `docs/ux/` (start with `README.md` and `00-foundations.md`). Each feature closes the audit issue IDs it lists. Check every feature at the audit's device matrix (375×667, 667×375, 820×1180, 1024×768, 1440×900, 1920×1080) with `/playtest` screenshots, and keep phone layouts at least as good as today.

- [x] F92 Responsive foundations

- [x] F93 Landing and host picker on every screen

- [x] F94 Set library grid

- [x] F95 Set editor toolbar and outline

- [x] F96 Player phone: landscape and short screens

- [x] F97 Player on tablet and desktop

- [x] F98 Host remote on the phone

- [x] F99 Host remote dashboard on tablet and desktop

- [x] F100 Screen legibility on any display

- [x] F101 Screen host bar and overlays

## M25 — Import

- [x] F102 Import a bare array of sets

## M26 — Super-admin

- [x] F103 Built-in sets on the server

- [x] F104 Client reads built-ins from the server

- [x] F105 Admin login

- [x] F106 Admin import, delete, hide sample, export

- [x] F107 Edit built-ins with draft and publish

## M27 — AI categories

- [x] F108 Draft-only built-in sets

- [x] F109 Question generator

- [x] F110 Generation and category API

- [x] F111 Admin dashboard

- [x] F112 Deploy config for generation

## M28 — Generation review flow

- [x] F113 Job cancel and replacement jobs

- [x] F114 Reviewed flag and question routes

- [x] F115 Generation page and progress

- [x] F116 Category review and publish

- [x] F117 Level review list

- [x] F118 Replace and add a question

## M29 — Admin redesign

Source: the admin audit in `docs/ux/07-admin.md` (issues `ADM-01`–`ADM-08`, target layouts, device matrix as `docs/ux/README.md`).

- [x] F119 Admin shell and panes

- [x] F120 Category list and merged category page

- [x] F121 Overview panel, search and filters

- [x] F122 Level review layout and sticky footer

- [x] F123 Duplicate and long-text warnings

- [x] F124 Preview on Screen

- [x] F125 Review keyboard shortcuts

- [x] F126 Hide a category

- [x] F127 Generation history log

- [x] F128 History page and spend tiles

## M30 — Set picker

- [x] F129 Category emoji: server and generation

- [x] F130 Category emoji: admin picker

- [x] F131 Set picker category cards

## M31 — Hallmark redesign

Source: `design.md` (the locked Squeeze system) and `docs/ux/08-hallmark-redesign.md` (the read, the picks, per-feature targets and **How each M31 feature runs**). Kim chose this on 2026-11-16: replace Prime Time, every surface, full depth. Content, routes, handlers and `data-testid`s stay. No game logic changes. Every feature runs Hallmark's `sloplint --kept` against `.hallmark/before.json` and the device matrix in `docs/ux/README.md`.

- [x] F132a Squeeze foundations

- [x] F132b Squeeze fonts
  - Spec: `design.md` Tokens; DECISIONS 2026-10-28 (self-hosted fonts)
  - Depends: F132a
  - Split from F132 on 2026-11-16: the unattended run may not `npm install` (ask-only in `.claude/settings.json`).
  - Done when:
    - Kim runs `npm install -D @fontsource/gabarito @fontsource/manrope`.
    - `client/src/main.tsx` imports `@fontsource/gabarito/800.css`, `@fontsource/manrope/500.css` and `@fontsource/manrope/700.css` in place of the `shortcut:` comment.
    - `/playtest` shows `document.fonts` holding Gabarito 800 and Manrope 500 and 700 on / and /screen, with no request to a third-party host.
  - Tests: existing suites green.

- [x] F133 Floor sweep

- [x] F134 Landing and join

- [x] F135 Player phone

- [x] F136 Screen lobby and chrome

- [x] F137 Screen game

- [x] F138 Host remote

- [x] F139 Set library and pickers

- [x] F140 Set editor and answer sheet

- [x] F141 Admin

- [x] F142 Redesign sweep and handoff

## M32 — Overprint redesign

Source: `design.md` (the locked Overprint system), `docs/ux/09-overprint-redesign.md` (the picks, the buzzer's states, per-feature targets and **How each M32 feature runs**) and the mocks in `.hallmark/mocks/overprint/`. Kim chose this on 2026-11-16: Overprint over Werkstatt and Paste-up, every surface, full depth, and the phone buzzer as the red Lit dome (variant E). Content, routes, handlers and `data-testid`s stay. No game logic changes. Every feature runs Hallmark's `sloplint --kept` against the record F143 takes, and the device matrix in `docs/ux/README.md`. Kim answers `09` § Open before launch; unanswered items take their defaults.

- [x] F143 Overprint foundations

- [x] F143b Overprint fonts

- [x] F144 Landing and join

- [x] F145 Player phone and the Lit buzzer

- [x] F146 Screen lobby and chrome

- [x] F147 Screen game

- [x] F148 Host remote

- [x] F149 Set library and pickers

- [x] F150 Set editor and answer sheet

- [x] F151 Admin

- [x] F152 Redesign sweep and handoff

## M33 — Live review fixes

Source: `docs/ux/10-live-review-fixes.md` (every finding from the 2026-11-17 UI/UX and QA review of the live site, with files, viewports, screenshots under `.playtest/review-2026-11-17/`, and **How each M33 feature runs**). Kim put every finding on the roadmap on 2026-11-17. `design.md` stays locked. Content, routes, handlers and `data-testid`s stay. Only F161 changes game logic.

- [x] F153 Screen names in full

- [x] F154 Screen game details

- [x] F155 Screen lobby fit

- [x] F156 Settings type and states

- [x] F157 Host remote fixes

- [x] F158 Phone lobby, join and Landing fit

- [x] F159 Phone game polish

- [x] F160 Meta lines and picker details

- [x] F161 Final results survive a leave

- [x] F162 Live review sweep

## M34 — Hum redesign (superseded)

**Superseded on 2026-11-25.** Kim scrapped Hum before any of it was built. Its entries (F163–F173) were removed so the autopilot sees no blocked work. They remain in git: `4bceb72` holds the roadmap text, and `docs/ux/11-hum-redesign.md` is the record.

## M35 — Marquee redesign

**Sources:**
- `design.md`, the locked Marquee system.
- `docs/ux/12-marquee-redesign.md`: the picks, the buzzer's states, the mocks, per-feature targets, and **How each M35 feature runs**.
- The Figma exports in `.hallmark/mocks/marquee/`. The source of truth is the Figma file `aTbiy97Iu6rpuTcveQ7Vpr`, but no unattended session calls Figma.

**How Kim chose it, on 2026-11-25:**
- Arcade as inspiration, not a copy.
- Three directions drawn in Figma; direction B, Marquee board, picked.
- Every surface then built from shared components and variables, and approved for the build.

**Rules for every feature:**
- Content, routes, handlers and `data-testid`s stay. No game logic changes.
- Every feature runs Hallmark's `sloplint --kept` against the record F174 takes, and the device matrix in `docs/ux/README.md`.
- Kim answers `12` § Open before launch; unanswered items take their defaults.

**Dependency:** `@fontsource/antonio`, `@fontsource-variable/sofia-sans` and `@fontsource/dotgothic16` are already in `devDependencies`, next to the existing fonts. They were added on 2026-11-25 with this plan, because the unattended run may not use npm. Each is OFL-1.1 and replaces one of Overprint's faces.

- [x] F174 Marquee foundations and fonts

- [x] F175 Landing and join

- [x] F176 Player phone and the bulb-ring buzzer

- [x] F177 Screen lobby and chrome

- [x] F178 Screen game

- [x] F179 Scoreboard and final results

- [x] F180 Host remote

- [x] F181 Set library and pickers

- [x] F182 Set editor and answer sheet

- [x] F183 Admin

- [x] F184 Redesign sweep and handoff

## M37 — Game night fixes

**Source:** Kim asked on 2026-12-26 for easier category picking on a phone, no scoreboard mid-game and a quick way to change level. Every choice was settled in an interview the same day; see the M37 rows in `docs/DECISIONS.md`, and the proposed spec text there. M37 and M38 come before the open M36 features.

- [ ] F194 Automatic scoreboard off by default
  - Spec: Proposed spec changes, Game night fixes (Settings)
  - Done when:
    - A new room has `scoreboardEvery` 0, so the scoreboard never opens by itself.
    - The "Scoreboard every" setting, the Scoreboard button and the standings list beside the question work as before.
    - A switch between Free play and a set keeps the host's value, as both modes now start at 0.
  - Tests: reducer tests for the default and the switch.

- [ ] F195 Remove Tonight
  - Spec: Proposed spec changes, Game night fixes (Final)
  - Done when:
    - The night's totals are gone from the Screen's Final, the remote's Game over, the phone's result and the shared results image.
    - The server keeps no totals and sends none. `gameNumber` and the "Game N" pill stay.
    - The Final and the results image use the freed room, at 1920×1080, 1280×720 and in portrait.
  - Tests: the Tonight tests go; game 2's Final, Game over, phone and card show no totals.

- [ ] F196 Pinned category search
  - Spec: Proposed spec changes, Game night fixes (Set picker)
  - Done when:
    - The search box comes before Keep scores and stays in view while the list scrolls, in Host a game and New game.
    - It stands out from the list, and has a 44px clear button when it holds text. Clearing keeps the focus in the box.
    - Opening the picker does not open the keyboard. Focus never lands under the pinned box.
  - Tests: picker tests for the order and the clear button. Playtest at 375×667, 667×375 and 1280×800.

- [ ] F197 Category and level on the phones
  - Spec: Proposed spec changes, Game night fixes (Player view, Host remote)
  - Done when:
    - A strip at the very top of the player's phone and the remote reads "Animals · Easy" in every phase. The level follows the room's language on the player's phone.
    - It is always one line. A long category is cut with "…"; the level never is.
    - Holding the strip shows the whole text over the page while held, with no layout shift and no text selection or callout. A keyboard and a screen reader get the whole text too.
    - A set with no category shows its title. Free play shows "Free play".
  - Tests: views tests for the new fields; phone and remote tests for the text, the hold and each fallback. Playtest at 320×568 and 375×667.

- [ ] F198 Change level from Game over
  - Spec: Proposed spec changes, Game night fixes (Final)
  - Depends: F197
  - Done when:
    - After a built-in category, Game over on the remote and the bar of a hosting Screen offer Easy, Medium and Hard, with the finished level highlighted. A level the category lacks is not offered.
    - A level loads that set with scores kept and returns the room to the lobby. The finished level asks for a confirm first.
    - They don't show after a My set, a built game, a set with no level or Free play, or when the built-in sets fail to load. New game works as before and still resets scores by default.
    - Two devices starting at once: the second gets the existing "already been set up" toast.
  - Tests: remote and Screen tests for each case. Playtest at 375×667 and 1280×720.

## M38 — Multiple choice with buzzers

**Source:** Kim asked on 2026-12-26 to turn multiple choice on or off. Settled in an interview the same day; see the M38 rows in `docs/DECISIONS.md`.

**In short:** with the switch on, the Screen shows four choices with the question. Players buzz, the host calls the winner, the player says a choice out loud and the host taps Correct, Half or Wrong. Phones stay plain buzzers. The tap-to-answer Choice mode goes away.

- [ ] F199 Multiple choice: the switch and the server
  - Spec: Proposed spec changes, Multiple choice (Settings, Data model, Transitions)
  - Done when:
    - `RoomSettings.multipleChoice` is off by default. A change applies from the next question.
    - With it on, a buzz question with choices carries them in the Screen and host views, in an order shuffled once per game. The correct one reaches the Screen only at REVEAL and never the phone.
    - A question with no choices, or with the switch off, plays as a plain buzz question.
    - Mode `choice` is gone from play: no tap to answer, no choice scoring. A saved or imported set with it reads as buzz questions that keep their choices. Typed questions are unchanged.
  - Tests: reducer, views and schema tests for each bullet, including a mid-question change of the switch.

- [ ] F200 Multiple choice: Screen, remote and phone
  - Spec: Proposed spec changes, Multiple choice (Screen view, Host remote)
  - Depends: F199
  - Done when:
    - The Screen shows the question with choices A to D and the buzzer status and winner. At REVEAL the correct one is marked.
    - The remote lists the choices with the correct one marked; Read aloud covers the mark until REVEAL. Correct, Half and Wrong are unchanged.
    - Settings has a Multiple choice switch on the remote and in a hosting Screen's lobby.
    - The phone's choice buttons are gone.
  - Tests: Screen, remote and phone tests. Playtest a full game at 1920×1080, 1280×720 and 375×667.

- [ ] F201 Multiple choice: the set editor
  - Spec: Proposed spec changes, Multiple choice (Set editor)
  - Depends: F199
  - Done when:
    - A buzz question can take 1 to 3 optional wrong choices beside its answer. The Choice mode is gone from the menu.
    - An old Choice question opens with its choices in place. Preview, export and import keep them.
    - A wrong choice equal to the answer or to another one is flagged.
  - Tests: editor and import tests.

- [ ] F202 Wrong choices for the 60 starter sets
  - Spec: Proposed spec changes, Multiple choice (Built-in sets)
  - Depends: F199
  - Done when:
    - Each of the 900 starter questions has three wrong choices: believable, clearly wrong, of the answer's kind and length, and none accepted by the host notes.
    - At startup the server adds them to stored questions that have none and whose id, text and answer still match. Edited questions, drafts and everything else in the file stay as they are, and a second start changes nothing.
  - Tests: every starter question has three distinct wrong choices; the fill for a match, an edit, existing choices and a second start.

- [ ] F203 Multiple choice: Add choices in admin
  - Spec: Proposed spec changes, Multiple choice (Admin)
  - Depends: F199, F202
  - Done when:
    - A category's **Add choices** has Claude write three wrong choices for each question that has none, and check them. The result is a draft to review; nothing goes live by itself.
    - New categories and regenerated questions come with wrong choices.
    - The level review shows and edits the choices. The cost is in the history like any job's.
  - Tests: generator and route tests with the fake client; admin page tests.

## M36 — Free play

**Source:** Kim asked on 2026-12-25 for a mode with no question set: the group makes up its own game and uses only the buzzers. Every choice was settled in an interview the same day; see the M36 rows in `docs/DECISIONS.md`, and the proposed spec text at its end.

**In short:** one host, who may also play. Phones first, with the TV Screen optional. After a buzz the host taps Correct, Wrong or Clear. Correct gives 1 point by default. Rounds go on until End game.

**Rules for every feature:**
- Question-set games keep their behaviour, labels and tests.
- The server stays the only source of truth, and `reduce` stays pure.
- New phone and Screen text goes in `client/src/lib/copy.ts` in English and Taglish. Kim reviews the Taglish.
- New controls follow `design.md` (Marquee).

- [x] F185 Reducer: Free play rounds

- [x] F186 Create and switch Free play rooms over HTTP

- [x] F187 Host remote for Free play

- [x] F188 Free play on the landing page

- [ ] F189 Player phone in Free play, with the winner's buzz sound
  - Spec: Proposed spec changes, Free play (Player view)
  - Depends: F185
  - Done when:
    - Between rounds the phone reads "Get ready…", with this player's points from the last round. Nothing says "answer" or "question".
    - The phone of the player who won the buzz plays the buzz sound, once per win. A reconnect never replays it.
    - Phones stay silent while any Screen is connected to the room. The gateway counts Screens as it counts host remotes.
    - The top bar's menu has a sound button (Sound on, Quiet, Muted), kept per device.
    - The audio library loads only in a Free play room, so other players' phones don't download it.
    - Checked by Kim on a real iPhone and a real Android phone: the first buzz after joining is heard. An iPhone on silent may stay quiet; note what happens.
  - Tests: `buzzerState.test.ts` for each Free play state; a sound test for winner, loser, a connected Screen, muted and reconnect.

- [ ] F190 The Screen in Free play
  - Spec: Proposed spec changes, Free play (Screen view)
  - Depends: F186
  - Done when:
    - "Round N" and the buzzer status fill the space the question had. There is no title card.
    - The buzz banner, "also buzzed" gaps, judged flashes, standings rail, scoreboard and sounds work as they do now.
    - On a Screen that holds the host token, the control bar and the keys match the remote: Space for the primary action, C, X, R for Clear, S and U. V, N, → and ← do nothing. The `?` help lists only the keys that work.
  - Tests: `hostControls.test.ts` for the keys; a Screen test for the round layout. `/playtest` at 1920×1080 and 1280×720.

- [ ] F191 Ending and switching
  - Spec: Proposed spec changes, Free play (New game, Final)
  - Depends: F187, F189, F190
  - Done when:
    - End game shows the podium, the ranking and Share results as now, titled "Free play".
    - If every score is 0, the Screen, remote and phones show a plain "Game over" with no podium, rank or Share results. The Screen plays no fanfare.
    - The New game picker offers **Free play** as its own card above the sets, on the Screen and the remote. A Free play room can pick any set there. It works when the built-in sets fail to load.
    - Keep scores works both ways and stays off by default.
  - Tests: `NewGamePicker.test.tsx` for the card and a switch each way; final views with and without scores.

- [ ] F192 Host plays too: server
  - Spec: Proposed spec changes, Free play (Host plays too)
  - Depends: F186
  - Done when:
    - `player:join` takes an optional `hostToken`. A valid one marks the player as `hosting`; a wrong one is refused. A player socket still can't send host events.
    - In Free play with a connected `hosting` player, `host:open` and auto-open start a 3-second countdown in the locked round, and the buzzers open for everyone when it ends. A second `host:open` during it is refused. Clear cancels it.
    - The countdown is in every view, with a server end time. Its timer carries the round, the opening counter and its own time, so a stale one does nothing.
    - The reopen after Wrong has no countdown.
    - A `hosting` join is refused in a question-set game, and a switch to a set removes `hosting` players, because the host sees the answers there.
  - Tests: reducer tests for the countdown, cancel, stale timer, auto-open and the switch; socket tests for the token and the refused host events.

- [ ] F193 Host plays too: remote and countdown
  - Spec: Proposed spec changes, Free play (Host plays too)
  - Depends: F187, F189, F190, F192
  - Done when:
    - The remote has an **I'm playing too** switch in Free play. Turning it on asks for a name; turning it off leaves the game, with a confirm if the host has points.
    - While it is on, the Game tab shows the buzzer above the controls. Both fit at 375×667 with no scroll, and a thumb on BUZZ can't reach Correct, Wrong or Clear by accident.
    - It uses a second socket with its own store, so the player view never replaces the host view. A refresh restores both.
    - Phones and the Screen count down 3, 2, 1 before the buzzers open. It holds still under reduced motion.
    - The README covers Free play in a short section.
  - Tests: `Host` tests for on, off, refresh and the two views side by side. `/playtest` runs a full game with a playing host and two bots.

## Bugs

- [x] B01 Room created cramped on /sets at desktop

## Backlog (not scheduled)

- Tests (F187): `SetEditor.test.tsx` "Add N questions adds only what fits within 100 and says so" takes about 6.5 s in a full `npm test` on Kim's laptop, over Vitest's 5 s limit, so the run fails. It fails the same way on `e1d57d0`, before M36. Give the two 100-question tests a longer timeout, or make the editor's 100-row render cheaper.
- (F184 finish review) /sets at 375 is 3900px tall (Overprint's was 3145): each row stacks name, the level line and a row of three 54px buttons. A denser phone row (level line beside the actions, or Size s buttons under 54px) would shorten the list. Composition.
- (F184 finish review) /sets: the level line ("Easy · 15 questions") repeats the chosen pill, and the "Other" row repeats "10 questions" under its name. Overprint showed every pill's own count, so levels compared at a glance; the pills now hide counts (sr-only, F181). Kim to judge: counts on the pills, or drop the line.
- (F184 finish review) /sets at 1440: the pills are packed right, so a one-pill row ("None") starts ~160px right of the three-pill rows' Easy. A fixed three-slot pill column would line them up. Composition.
- (F184 finish review) The two phone forms disagree: `/play` join is top-aligned (as `player.png`), `/host` pairing is centred in the window. Pick one. Composition.
- (F184 finish review) Marquee's bulb border and DotGothic figures live on Landing, the Screen and the phone's buzzer; /sets, the join and pairing forms and the admin sign-in are plain dark forms with amber heads until a code or PIN is typed. A per-screen composition (a bulb rule on the form heads, say) would carry the idea there. Composition.
- Scoreboard: the leader's "+20" in `screen-scoreboard-1080.png` (points since the scoreboard last showed). Needs the previous scores kept beside `lastOrder` on the Screen (F179).
- (F152 finish review) The disabled primaries (Join on the phone, Pair on the remote, Join on Landing) empty to a 2px ink-2 outline as `design.md` Controls says, which the review read as another field under the name or PIN box. Kim to judge: a dimmed ink block would read as the action still.
- (F153) Team names still truncate on the standings rail's team rows (the scoreboard's team cards wrap since F179). F153 covered player names only; teams could take the same wrap rule.
- (F153) The Screen name fit estimates width from the character count. A name of wide letters (W, M) wraps to a second line instead of stepping down further; a measured fit would keep it on one line.
- (F175) Landing at 1440 keeps `PageShell wide` (72rem), so the marquee sign is 1088px wide against the mock's 1246. Kim to judge: a wider Landing-only shell (it would need `data-width` beyond `wide`).
- (F152 finish review) The two phone forms (`/play` join, `/host` pairing) are bare stock with outlines and no pass or ink bar, so they carry the least Overprint of any screen. Composition.
- (F180) Remote at `lg`: `host.png` sets the Game and Players columns on panels of their own (the well). F180 keeps them on the ground, because the panes scroll with a 4px focus-ring margin (F99) that a panel's padding would have to absorb.
- (F180) The remote's offline player row: the mock dims the whole row, including its buttons; F41 dims the name line only, since the buttons still work. Kim to judge.
- (F142 finish review) The room code as Gabarito tiles beyond Landing: the phone's "Join room" head, the remote's "Room DBPA." line and the Screen board's corner still set it as plain text. Composition, not a defect.
- (F142 finish review) Landing at 1440: the join tiles and Host a game sit ~180px apart with the right ~40% empty. Close the gap or stack them as at 375.
- (F142 finish review) The Screen's start gate is bare text on felt at TV size; Prime Time showed the lobby (code, QR) behind a scrim. Render the lobby behind the gate.
- (F142 finish review) A lone built-in set with no difficulty (the sample, "Sample: General Knowledge") shows only as the "Other" row with a "None" tile, so its title is not on /sets. Show the set's title when a row holds one set with no level.
- (F142 finish review) Disabled primaries (Join, Sign in) sink to the dark felt (`disabled:bg-bg-deep`), which the review read as heavier than the peach action. Kim to judge; `design.md` names no disabled state.
- (F139) /sets filters in the URL (`?q=&level=`), so a reload or a shared link keeps the search and chips, and the Built-in catalogue's chosen level per row survives a visit to the editor. They have only ever been component state (DECISIONS F139).
- (F138) Remote at `lg` (F99 layout): with an open Settings disclosure and no players, the Players pane shrinks to a strip with its own scroll arrows, so "No one has joined yet." is hidden (seen in the F138 playtest at 1440×900). Give the Players pane a minimum height, or let Settings take only the space left.
- (F135) Phone choice reveal on a landscape phone (667×375): the check and "Your pick" squeeze the picked tile's text ("Canberr a"). It was there before F135; the tile could drop the check when the badge shows (seen in `.playtest/F135/667x375-11-choice-reveal.png`).
- (F131) `SetBrowser`'s `mode="select"` (one radio per set) has no caller left now that both pickers use `CategoryPicker`; remove it and its tests, or keep it for a future picker.
- (F131) Remember the picker's last level across visits (localStorage), so a host who always plays Hard gets Hard from a card's body on the next game.
- Category emoji (F130): a **Remove** in the picker that sends `{emoji: null}` (the route already takes it), and arrow-key moves through the grid.
- History page (F128): `/admin/history` shows the newest 50 jobs (the route's default). A **Show more** that asks for `?limit=500`, or paging by `endedAt`, would reach older lines. A filter by outcome or kind could follow.
- Generation history: `generation-history.jsonl` grows without bound and every `GET /api/admin/history` reads and parses it all. At a few lines a day that is years away from mattering; a cap (keep the newest N lines) or monthly rotation with stored totals would bound it (F127).
- Pairing PIN: **Hide** (or a host joining) could revoke the room's PIN on the server, so a closed dialog's PIN stops working at once instead of at its 60 s. Needs a `DELETE /api/rooms/:code/pairing` (F70).
- False start: a vibration of its own on the phone's `fx falseStart` (the press gives only the 30 ms tap today), if the spec's vibrate list grows to include it (F72).
- Avatars: show the avatar on the Screen's buzz banner, "also buzzed" list and Too early chips, and on the remote's Game over standings (F75 covered only the Done-when surfaces). A way to change the avatar after joining would need a `player:avatar` event like `player:rename` (F74, F75).
- Teams: the results card image (F78) and the remote's Game over standings could rank teams first too, and scoreboard player rows could carry a team mark beside their own colour dot (F82).
- Bundle: the main `index` chunk passed Vite's 500 kB warning (501.6 kB, 150.7 kB gzip) with F83. Lazy-load a page that only one device opens (the editor at `/sets`, or the results card renderer) to get back under it (F83).
- Choice questions: the Print answer sheet could list the choices with the correct one marked (F84 prints the correct choice as the answer only), and the editor could warn about two choices with the same text.
- Choice questions: a "Choice time" stepper (5–30 s) in Settings for `choiceSeconds`, settable over `host:settings` only today; the Screen lobby's settings column is full at 1280×720, so it needs a squeeze or a fold (F85, F86). The Screen could play the correct or wrong sound at a choice reveal (no `fx` is sent then), and the remote could name who picked what from `choice.answers` (F86).
- Typed questions: a group's shown spelling breaks a tie by code point, so "PARIS" beats "paris" on the remote; prefer the spelling closest to the answer, or the first typed (F87, F88). Marking from the Screen's keyboard (it shows no groups, so Reveal and score uses the pre-marks there), and the correct and wrong sounds at a typed reveal (F88).
- Category board: the set editor keeps a set's `board`, so deleting a question that sits on a tile leaves a board the schema refuses at Host time. The editor could show the board, drop it with a warning, or refuse to delete a tile's question (F89). A `BOARD` → FINAL Next once every tile is used, if End game proves too hidden (F89).
- Category board: the phone still reads "Question 9 of 9" (set order) on a board set, and shows nothing in BOARD; it could name the tile ("Animals · 200") as the Screen and remote do, from a board-tile field on `PlayerView` (F90). A tile-reveal sound on the pick (F90).
- Taglish: the phone's results card image (`resultsCard.ts`) is still drawn in English; server errors in toasts stay English (they would need an error code per message); the join form and "Joining…" stay English, since the language arrives with the first snapshot — `GET /api/rooms/:code/exists` could return it (F91). Kim to review the drafted Taglish strings in `client/src/lib/copy.ts`.
- Tests: one full `npm test` run in a few fails a single client test with `expect(document.title).toBe('Buzzr')` (seen in F84, F85, F87 and F92; the next run passes). Some suite leaves `document.title` set for the next file in the same worker; reset it in the shared jsdom setup, or find the page that changes it on unmount.
- Responsive (F92 leftovers): the hand-written filled and outline buttons on SetEditor and PasteQuestions (Sets moved in F94) and the hand-written `CARD`s on Host, HostBoard, TypedMarking, ReadAloud and PasteQuestions should move to `BUTTON_PRIMARY`, `BUTTON_OUTLINE` and `CARD` as F94, F95 and F98 lay those pages out again. The editor's drag handle, ↑/↓ buttons, correct-choice radio and the join form's avatar cells are still under 44px (EDT and PLY features).
- Responsive (F93): RoomCreated is top-aligned on a tall window. Landing centres only its hero and cards, so at 1440×900 the created room leaves the lower half empty. Centring it too would need Landing to tell the picker (top-aligned) from the created room.
- Responsive (F93): the search box placeholder is Bungee (`INPUT`), and is cut short at 375px ("SEARCH TITLE OR CATEG…"). A shorter placeholder or a DM Sans one for search would fix it (F94 touches `SetBrowser` on `/sets`).
- Responsive (F94): the `⋯` and Backup menus always open below. On the last card near the window's foot the menu runs past it and the page scrolls; flipping above when there is no room would avoid that. The `docs/ux/02` sketch also puts the tabs on the search row at `xl`, which would need SetBrowser to take a toolbar slot; F94 left them on their own row (7 cards still show at 1440×900).
- Responsive (F99, HST-11): keyboard shortcuts on a laptop remote. On `pointer-fine` at `lg`, the remote accepts the Screen's keys (Space, C, V, X, R, N, ←, S, U), routed to the same `host:*` actions, with key hints on the buttons as on the Screen bar. Reuse the Screen's key map (`shortcutFor` in `ScreenHostControls.tsx`); do not write a second one. The keys are off while typing in an input. Done when: at 1440×900, Space opens buzzers and C, V and X judge, with the existing `host:*` events.
- Responsive (F100): the lobby's join block (title, URL, room code, QR) is sized from its column's width, capped by height. On a short, wide hosting Screen (2560×1080 with Game setup and the host bar's fixed 8vh reserve) 50 players get two rows of chips and "+29 more". F101's measured bar reserve gives some back. Fitting the join block to a share of the height would give the rest.
- Responsive (F100): on a phone used as a hosting Screen, the stacked lobby scrolls. The chips and their "+N more" can sit below the fold, under Game setup's Start button. It is graceful, not designed (SCR-08).
- Generation (F113): store a category's guidance with its sets (or in the built-in file), so replacements and regenerates keep it across restarts. Today it lives in memory and a regenerate has none.
- Generation (F113): abort the SDK's in-flight request on a cancel (the generator already takes an `AbortSignal`), so a cancel stops spending at once rather than after the current call.
