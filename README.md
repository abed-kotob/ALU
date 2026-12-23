# Arcade

A small website of browser games, built with plain JavaScript and Vite (no framework).

## Games

- **Snake**: eat the food, grow longer, avoid walls and yourself. Arrow keys or WASD.
- **Memory Match**: find all eight pairs of cards.
- **Tic-Tac-Toe**: play X against an unbeatable computer, or switch to two players.
- **Breakout**: break every brick with the ball. Mouse or arrow keys, Space or click to launch.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

The build uses relative asset paths, so `dist/` can be hosted on any static host (GitHub Pages, Netlify, Lovable, etc.).

## Project layout

```
index.html          page shell
src/main.js         hash router and game hub
src/style.css       styles
src/ui.js           shared helpers
src/games/*.js      one file per game
```

## Adding a game

Create `src/games/yourgame.js` that exports `title`, `description` and `mount(container)`. `mount` builds the game inside `container` and returns a cleanup function that removes timers and event listeners. Then register it in `src/main.js`.

## History

The previous VHDL ALU files were removed. They are still in git history at commit `ca917bd`.
