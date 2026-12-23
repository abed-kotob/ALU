# Arcade

A website with 100 original browser games, built with plain JavaScript and Vite (no framework).

- A large featured-game screen on the home page
- Eight categories, six themed collections, search, favourites and "surprise me"
- Six colour themes
- Keyboard, mouse and touch controls
- Best scores, favourites and theme saved in the browser (no accounts, no server)

## Games

| Category | Count | Examples |
| --- | --- | --- |
| Classics | 12 | Snake, Brick Breaker, Maze Muncher, Block Drop |
| Action | 12 | Fruit Slicer, Tank Arena, Bubble Shooter |
| Jump & Run | 9 | Sky Flap, Dino Dash, Gravity Flip |
| Sports | 13 | Mini Golf, Bowling, Pocket Pool, Archery |
| Puzzle | 23 | Sudoku, Minesweeper, Box Pusher, Colour Sort |
| Strategy | 11 | Chess, Checkers, Reversi, Sea Battle |
| Words | 7 | Word Guess, Word Search, Typing Speed |
| Brain | 13 | Echo Lights, Reaction Time, Chimp Test |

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

The build uses relative asset paths, so `dist/` can be hosted on any static host.

## Test

```bash
npm test          # puzzle generators, chess rules, bowling scoring
```

`npm run thumbs` opens every game in a real browser, plays it with random input, reports errors and saves a new thumbnail. It needs [Playwright](https://playwright.dev) installed and `npm run dev` running. Pass ids to redo only some: `npm run thumbs -- chess snake`.

## Project layout

```
index.html             page shell and theme picker
src/main.js            home page, game page, routing
src/catalog.js         every game's title, category and collections
src/style.css          themes and layout
src/engine/            game runner, sound, AI search, rules, puzzle generators
src/games/*.js         games, grouped into files that load on demand
public/thumbs/         thumbnails (hero/ holds the large featured ones)
scripts/thumbs.mjs     browser check and thumbnail maker
tests/                 logic tests
```

## Adding a game

1. Add it to a file in `src/games/`, keyed by an id. A canvas game looks like `{ canvas(g) { return { update, draw, down, key }; } }`; a board game like `{ dom(g) { ... } }`. See `src/engine/shell.js` for what `g` offers.
2. Add a row to `GROUPS` in `src/catalog.js`, and list the id under one category.
3. Run `npm run thumbs -- yourid` to make its thumbnail.

## History

The repository previously held a VHDL ALU. Those files are still in git history at commit `ca917bd`.
