# The Cornball

A solitaire card game ("Lantisen" in Swedish), live at https://cornball.se. A small, finished
hobby project: one screen, no router, no server of its own. Keep it small.

## The game

The 52 slots are four rows of thirteen. The four aces are never shown: they are the gaps.

- A two may go to a gap in the first column. Any other card may go to the gap directly to the
  right of its predecessor in suit (the 8♥ to the right of the 7♥). Nothing fits behind a king or
  behind another gap: such a gap is *locked*.
- A card is *placed* when it is part of an unbroken run from the two at the start of its row.
- When all four gaps are locked the round is over. Placed cards stay, the rest (gaps included) are
  reshuffled. There are five rounds; stuck in the fifth is game over, all 48 placed is a win.
  A deal that leaves nothing to move is dealt again, so a round never starts stuck.
- Score: 20 per placed card, 40 for ten to queen, 60 for a king, times `rounds - roundPlaced + 1`;
  minus 100 per round after the first and 5 per move. An undo counts as a move. It gives back the
  whole position, including the round each card was placed in.

`npm run board -- --seed 1` deals a game in the terminal and lists the legal moves, which is the
quickest way to see the rules at work.

## Stack

Vite, React 19, TypeScript (strict), plain CSS with nesting and custom properties, react-intl
(English and Swedish), @dnd-kit/core for dragging, Firestore (lite SDK) for high scores and
statistics. Vitest with Testing Library for unit and component tests, Playwright for end-to-end.
Node 24 or later.

| Path | What lives there |
| --- | --- |
| `src/game/` | The rules. Pure TypeScript, no React, no DOM: `rules.ts`, `reducer.ts`, `store.ts`, `text.ts` (board notation), `fixtures.ts` (test positions). |
| `src/components/` | The screen. `board.tsx` holds the drag and drop, `use-flip.ts` the card animations, `modal.tsx` the native `<dialog>`. |
| `src/backend/` | High scores and statistics behind one `Backend` interface: `firestore.ts` in production, `local.ts` (localStorage) everywhere else. `outbox.ts` holds high scores until they have arrived. |
| `src/sw.js` | The service worker; `scripts/service-worker.ts` is the Vite plugin that builds it. |
| `src/i18n/` | `en.ts` is the source of truth for message ids; `sv.ts` must have the same keys. |
| `src/styles/` | One CSS file per area, imported by `index.css`. Colours and the typeface are custom properties in `variables.css`. |
| `e2e/`, `scripts/` | Playwright tests (`offline.spec.ts` runs against a build, the rest against the dev server); `board.ts` and `screenshot.ts`. |

## Conventions

- Game logic goes in `src/game/` and gets a unit test there. Components only render state and call
  the store; side effects of the game (statistics) hang off the store's events, never off a
  rendering effect, so they fire once.
- Files in `src/game/` import each other with the `.ts` extension, because the scripts run them
  directly in Node. Everything else imports without extensions.
- The shuffle is seeded. `newGame(1)` is pinned by a snapshot: do not change `random.ts` or the
  deal order without meaning to, since seeds appear in tests and bug reports.
- Every text the player reads is a react-intl message, in both languages. Message ids are type
  checked against `en.ts`.
- No new dependency without a reason that a few lines of code cannot answer.
- Remote data is read with `use()` inside a `<Suspense>`; the promise is created in an event
  handler or a `useState` initialiser, never during render.
- Cards and gaps are `<button>`s and dialogs are `<dialog>`s. Keep them reachable by keyboard and
  labelled.

## Without a connection

- The service worker keeps every built file in a cache, so the game opens and plays offline. It
  exists only in a build (`npm run build && npm run preview`, on :1236), never on the dev server.
- Each build with any change gets a cache of its own. A new version is fetched in the background and
  takes over when the game is opened after all its tabs are closed; a reload is not enough. Do not
  add `skipWaiting`: an open page would lose the chunks it has yet to load.
- A high score is written to the outbox (localStorage) before it is sent and removed when it has
  arrived, with the date it was made. What is left is sent at the start and on the `online` event,
  under the same document id, so it cannot be entered twice. Counters are best effort.
- A list that fails to load says so; it is never shown as empty.
- The icons `icon-*.png` and `apple-touch-icon.png` are the hat of `hat.tsx` on `--felt`.

## Look

The palette is the straw hat on green felt: `--straw`, `--band` (the hat's red) and `--bark` (its
outline) on `--felt`. One typeface, Familjen Grotesk, in two weights (500 and 700). Headings and
text in dialogs are `--ink`; the one button that matters is `--felt` with white text. No serif, no
green headings, no yellow buttons: Victor found they made the game look generated. Use the custom
properties; do not introduce new colours or a second typeface without asking Victor.

- The board always fits the screen: `#deck` sizes itself from its container (`deck.css`), and an
  e2e test checks four screen sizes. Never give cards a fixed size.
- Movement answers the player: a card sent on its way rises, leans and lands (`use-flip.ts`; the
  further it goes, the higher and longer), a held card lifts, a wrong move shakes, a card that
  comes home glints, the score jumps. Many cards at once (the first deal, a new round) leave one
  after the other. The only unprompted animation is the wave when the game is won. All of it is
  switched off by `prefers-reduced-motion`.
- More than six cards moving at once is a deal: they are swept into a face-down pile at the
  bottom of the screen and dealt out again, turning over on the way. A won game ends with a finale (`finale.ts`): the rows light up one by one, then
  the wave, the hat is thrown and straw rains over the table, then the dialog, where the score is
  counted up.
- Celebration grows with how rare the moment is (`celebrate.ts`): a card that comes home glints,
  a finished row glints from end to end and the hat nods, a won game gets the finale. Nothing
  bigger than the glint for a single card, no sparks (Victor found a burst from the king odd) and
  no fireworks.
- A CSS animation that should end uses `backwards`, not `both` or `forwards`: a filled animation
  never leaves `document.getAnimations()`, which the e2e tests wait on.
- The icons (`icon.tsx`) are line icons with round ends, stroke 2 on a 24 grid, to go with the
  typeface. No filled icons.
- A placed card has a tint of felt and a watermark check; Victor found the tint alone too vague.
- A gap that can be filled has a dashed straw outline; a locked one has a faded
  outline and a faint cross.
- Dialogs (`modal.css`) are set on one left edge, nothing centred, in three sizes of type: the
  heading, the text and the score. A dialog that ends on a button which does what closing would
  (round over, game over, win, new game) has no close button (`closeButton={false}`); the others
  have it in the corner, level with the heading. `Summary` shows how the game stands, with the
  board in small: one pip per card, filled where the card is in place.
- In a dialog the button to press next has `data-autofocus`.
- The card faces are SVGs in `src/assets/deck/`: Dmitry Fomin's "English pattern" deck from
  Wikimedia Commons (CC0), with its outline removed (the card itself is CSS, on `--paper`), pressed
  to 180 x 251 with `preserveAspectRatio="none"`, recoloured (`#df0000`, `#1156a1`, `#e2d200`) and
  run through svgo. They have no background of their own.

## Commands

```sh
npm start              # dev server on http://localhost:1234
npm run check          # lint, typecheck and unit tests: run before every commit
npm run e2e            # Playwright, starts its own server on :1235
npm run build          # production build to dist/
npm run board -- --seed 7 --auto 20      # deal and play in the terminal
npm run screenshot -- --out shot.png     # see "Looking at the game"
```

## Looking at the game

Without a `.env` the game stores scores in localStorage, so playing locally never touches the
production high score list or counters. Do not add the production Firebase keys to a local `.env`.

- Sentry and Google Analytics are loaded on cornball.se only (`index.html`), so previews and local
  runs report nothing.
- `?seed=<n>` deals a fixed game.
- `?board=oneMoveFromWin` (or `oneMoveFromRow`, or any other name in `fixtures.ts`) opens on a prepared position; on
  the dev server, and anywhere with `?debug`. The quickest way to see the win: open that and
  double-click the king of clubs.
- `window.cornball` exists on the dev server, and anywhere with `?debug`:
  `print()` (the board as text), `moves()`, `setBoard(text)`, `setRound(n)` and `store`
  (`move`, `autoMove`, `undo`, `newRound`, `newGame`, `load`).
- `npm run screenshot` starts a server, opens the game in headless Chromium and saves a PNG. Flags:
  `--board open|solved|oneMoveFromWin|oneMoveFromRow|oneMoveFromStuck`, `--round n`, `--size 915x412`,
  `--lang sv-SE`, `--eval "<js>"` to act before the shot (`cornball` is in scope), `--wait ms`,
  `--drag "s3 120 40"` to pick a card up and hold it that many pixels away.
  For example the win dialog: `--board oneMoveFromWin --eval "cornball.store.autoMove(51)"`.
- Check a visual change at a desktop size and at a phone in landscape (`--size 915x412`), in both
  languages when texts changed. Read the PNG; do not assume.

A change to dragging or animation needs an e2e test or a manual run in a real browser: jsdom has no
layout, so the component tests cannot see it.

## Version control

- `master` deploys to cornball.se through Netlify, so nothing is committed there directly. Work on a
  branch and open a pull request; Netlify builds a preview for it and CI runs lint, typecheck,
  unit tests, build and e2e.
- Victor approves and merges pull requests. Do not merge on your own, and do not merge with red CI.
- Keep a pull request to one concern, and say in its description what changed for the player and
  how it was verified. Attach screenshots for anything visible.
- Bump `version` in `package.json` with a release-worthy change: patch for fixes, minor for
  features.
