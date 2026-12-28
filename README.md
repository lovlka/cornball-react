# The Cornball

A solitaire card game, live at [cornball.se](https://cornball.se). Built with React, TypeScript and Vite;
a port of [the earlier Chaplin based game](https://github.com/lovlka/cornball-js).

[![Netlify Status](https://api.netlify.com/api/v1/badges/92f819fa-d0e2-446e-a3f6-d24f24b07fd2/deploy-status)](https://app.netlify.com/sites/cornball/deploys)

## About The Cornball

The goal of The Cornball is to put all the cards in order from 2 to king with one color on each line. What color is put on each line does not matter.

Twos can only be put in a gap on the far left on the board. Other cards can only be put in a gap to the right of the card in the same color that is right before in order. No card can be put in a gap after the king.

Drag a card to the right gap or double-click the card to automatically find the right place. Click on a gap and the right card for that gap will flash.

Thank you for playing The Cornball!

## Development

Requires Node 24 or later.

```sh
npm install
npm start          # http://localhost:1234
npm run check      # lint, typecheck, unit tests
npm run e2e        # Playwright (first time: npx playwright install chromium)
npm run build
```

High scores and statistics are stored in Firestore when `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN` and
`FIRESTORE_PROJECT_ID` are set (see `.env.example`), and in the browser's localStorage otherwise.

[AGENTS.md](./AGENTS.md) describes the code, the conventions and the tools for working on it.

The card faces are adapted from Dmitry Fomin's "English pattern" deck on Wikimedia Commons, released
The icons follow the shapes of [Feather](https://feathericons.com) (MIT).
under CC0.
