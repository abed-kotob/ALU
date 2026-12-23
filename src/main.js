import './style.css';
import { GAMES, CATEGORIES, COLLECTIONS, loadGame } from './catalog.js';
import { runGame, getBestText } from './engine/shell.js';
import { el, pick, shuffle } from './engine/util.js';

const FEATURED = ['muncher', 'chess', 'tetris', 'minigolf', 'invaders', 'gems', 'bubbles', 'artillery'];
const THEMES = { midnight: 'Midnight', daylight: 'Daylight', neon: 'Neon', sunset: 'Sunset', forest: 'Forest', ocean: 'Ocean' };
const FAVOURITES = '★ Favourites';

const byId = new Map(GAMES.map((game) => [game.id, game]));
const app = document.querySelector('#app');

const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(`arcade.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`arcade.${key}`, JSON.stringify(value));
    } catch {
      // Private windows may refuse storage; the site still works.
    }
  },
};

// ---- Theme -----------------------------------------------------------
function setupThemes() {
  const select = document.querySelector('#theme');
  for (const [id, name] of Object.entries(THEMES)) {
    el('option', '', select, name).value = id;
  }
  const apply = (id) => {
    const theme = id in THEMES ? id : 'midnight';
    document.documentElement.dataset.theme = theme;
    select.value = theme;
    store.set('theme', theme);
  };
  select.addEventListener('change', () => apply(select.value));
  apply(store.get('theme', 'midnight'));
}

// ---- Favourites and recently played -----------------------------------
const favourites = new Set(store.get('favourites', []).filter((id) => byId.has(id)));
const recent = () => store.get('recent', []).filter((id) => byId.has(id));
const remember = (id) => store.set('recent', [id, ...recent().filter((other) => other !== id)].slice(0, 12));

function favButton(game, onChange) {
  const button = el('button', 'fav');
  button.dataset.id = game.id;
  const paint = (b) => {
    const on = favourites.has(game.id);
    b.textContent = on ? '★' : '☆';
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', `Favourite ${game.title}`);
  };
  button.addEventListener('click', () => {
    if (!favourites.delete(game.id)) favourites.add(game.id);
    store.set('favourites', [...favourites]);
    for (const b of document.querySelectorAll(`.fav[data-id="${game.id}"]`)) paint(b);
    onChange?.();
  });
  paint(button);
  return button;
}

function card(game, parent, onFavourite) {
  const wrap = el('div', 'card-wrap', parent);
  const link = el('a', 'card', wrap);
  link.href = `#/game/${game.id}`;
  const img = el('img', 'thumb', link);
  img.loading = 'lazy';
  img.width = 400;
  img.height = 300;
  img.alt = '';
  img.src = `thumbs/${game.id}.webp`;
  const body = el('div', 'card-body', link);
  el('h3', '', body, game.title);
  el('p', '', body, game.description);
  const foot = el('div', 'card-foot', body);
  el('span', 'tag', foot, game.category);
  const best = getBestText(game.id);
  if (best) el('span', 'best', foot, `🏆 ${best}`);
  wrap.append(favButton(game, onFavourite));
  return wrap;
}

function shelf(parent, title, games, onFavourite) {
  if (!games.length) return;
  el('h2', 'section-title', parent, title);
  const row = el('div', 'shelf', parent);
  for (const game of games) card(game, row, onFavourite);
}

// ---- Featured screen --------------------------------------------------
let featuredAt = 0;

function featured(parent) {
  const box = el('section', 'hero', parent);
  box.setAttribute('aria-label', 'Featured games');
  const stage = el('div', 'hero-stage', box);
  const screen = el('a', 'hero-screen', stage);
  const image = el('img', '', screen);
  image.width = 960;
  image.height = 720;

  const info = el('div', 'hero-info', stage);
  el('span', 'hero-kicker', info, '✨ Featured game');
  const title = el('h1', 'hero-title', info);
  const description = el('p', 'hero-desc', info);
  const tag = el('span', 'tag', info);
  const actions = el('div', 'hero-actions', info);
  const play = el('a', 'btn primary big', actions, '▶ Play now');
  const previous = el('button', 'btn arrow', actions, '‹');
  previous.setAttribute('aria-label', 'Previous featured game');
  const next = el('button', 'btn arrow', actions, '›');
  next.setAttribute('aria-label', 'Next featured game');

  const strip = el('div', 'hero-strip', box);
  const picks = FEATURED.map((id, i) => {
    const button = el('button', 'hero-pick', strip);
    button.setAttribute('aria-label', `Show ${byId.get(id).title}`);
    const img = el('img', '', button);
    img.src = `thumbs/${id}.webp`;
    img.alt = '';
    el('span', '', button, byId.get(id).title);
    button.addEventListener('click', () => show(i));
    return button;
  });

  function show(i) {
    featuredAt = (i + FEATURED.length) % FEATURED.length;
    const game = byId.get(FEATURED[featuredAt]);
    image.src = `thumbs/hero/${game.id}.webp`;
    image.alt = `${game.title} screenshot`;
    title.textContent = game.title;
    description.textContent = `${game.description} ${game.help}`;
    tag.textContent = game.category;
    screen.href = play.href = `#/game/${game.id}`;
    picks.forEach((b, k) => b.classList.toggle('active', k === featuredAt));
    // Keep the active pick in view without scrolling the page.
    const active = picks[featuredAt];
    strip.scrollTo({ left: active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });
  }
  previous.addEventListener('click', () => show(featuredAt - 1));
  next.addEventListener('click', () => show(featuredAt + 1));

  // Rotate on its own, but not while someone is looking at it closely.
  let hovering = false;
  box.addEventListener('pointerenter', () => (hovering = true));
  box.addEventListener('pointerleave', () => (hovering = false));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timer = still
    ? 0
    : setInterval(() => {
        if (!hovering && !document.hidden && !box.contains(document.activeElement)) show(featuredAt + 1);
      }, 5000);

  show(featuredAt);
  return () => clearInterval(timer);
}

// ---- Home page --------------------------------------------------------
const filters = { query: '', category: 'All', collection: '' };
let homeScroll = 0;

function renderHome() {
  document.title = 'Arcade - 100 free web games';
  app.innerHTML = '';
  const stopFeatured = featured(app);

  const toolbar = el('div', 'toolbar', app);
  const search = el('input', 'search', toolbar);
  search.type = 'search';
  search.placeholder = `Search ${GAMES.length} games…`;
  search.value = filters.query;
  search.setAttribute('aria-label', 'Search games');
  const surprise = el('button', 'btn primary', toolbar, '🎲 Surprise me');
  surprise.addEventListener('click', () => (location.hash = `#/game/${pick(GAMES).id}`));

  const categoryRow = el('div', 'chips', app);
  const collectionRow = el('div', 'chips themes', app);
  el('span', 'chips-label', collectionRow, 'Themes');
  const results = el('div', '', app);

  const chip = (row, label, isActive, onClick) => {
    const button = el('button', 'chip', row, label);
    button.addEventListener('click', () => {
      onClick();
      paint();
    });
    return () => {
      const on = isActive();
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', String(on));
    };
  };
  const chips = [
    ...['All', FAVOURITES, ...CATEGORIES].map((name) =>
      chip(categoryRow, name, () => filters.category === name, () => (filters.category = name)),
    ),
    ...COLLECTIONS.map((name) =>
      chip(collectionRow, name, () => filters.collection === name, () => {
        filters.collection = filters.collection === name ? '' : name;
      }),
    ),
  ];

  const onFavourite = () => {
    if (filters.category === FAVOURITES) paint();
  };

  function paint() {
    for (const update of chips) update();
    results.innerHTML = '';
    const query = filters.query.trim().toLowerCase();
    const { category, collection } = filters;
    const matches = GAMES.filter(
      (game) =>
        (category === 'All' || (category === FAVOURITES ? favourites.has(game.id) : game.category === category)) &&
        (!collection || game.collections.includes(collection)) &&
        (!query || `${game.title} ${game.description} ${game.category} ${game.collections.join(' ')}`.toLowerCase().includes(query)),
    );

    if (category === 'All' && !collection && !query) {
      // The unfiltered view is grouped by category.
      shelf(results, '🕘 Jump back in', recent().map((id) => byId.get(id)), onFavourite);
      for (const name of CATEGORIES) {
        const games = GAMES.filter((game) => game.category === name);
        const heading = el('h2', 'section-title', results, name);
        el('span', 'count', heading, ` ${games.length}`);
        const grid = el('div', 'grid', results);
        for (const game of games) card(game, grid, onFavourite);
      }
      return;
    }

    const heading = el('h2', 'section-title', results, collection || (category === 'All' ? 'Search results' : category));
    el('span', 'count', heading, ` ${matches.length}`);
    if (!matches.length) {
      el('p', 'empty', results, category === FAVOURITES ? 'No favourites here yet. Tap ☆ on a game to add it.' : 'No games match. Try another word or category.');
      return;
    }
    const grid = el('div', 'grid', results);
    for (const game of matches) card(game, grid, onFavourite);
  }

  search.addEventListener('input', () => {
    filters.query = search.value;
    paint();
  });
  paint();
  window.scrollTo(0, homeScroll);

  return () => {
    homeScroll = window.scrollY;
    stopFeatured();
  };
}

// ---- Game page --------------------------------------------------------
function renderGame(game) {
  document.title = `${game.title} - Arcade`;
  app.innerHTML = '';
  const section = el('section', 'game', app);
  const back = el('a', 'back', section, '← All games');
  back.href = '#/';
  const head = el('div', 'game-head', section);
  el('h1', '', head, `${game.icon} ${game.title}`);
  head.append(favButton(game));
  const tags = el('div', 'game-tags', section);
  for (const name of [game.category, ...game.collections]) el('span', 'tag', tags, name);
  const stage = el('div', 'stage', section);
  const loading = el('p', 'empty', stage, 'Loading…');
  el('p', 'help', section, `How to play: ${game.help}`);
  const others = GAMES.filter((other) => other.category === game.category && other.id !== game.id);
  shelf(section, 'More like this', shuffle(others).slice(0, 8));
  window.scrollTo(0, 0);
  remember(game.id);

  let stop = null;
  let gone = false;
  loadGame(game)
    .then((definition) => {
      if (gone) return;
      loading.remove();
      stop = runGame(stage, game, definition);
    })
    .catch((error) => {
      console.error(error);
      loading.textContent = 'This game did not load. Please reload the page.';
    });
  return () => {
    gone = true;
    stop?.();
  };
}

// ---- Routing ----------------------------------------------------------
let cleanup = null;

function route() {
  cleanup?.();
  const id = decodeURIComponent(location.hash.replace(/^#\/?(game\/)?/, ''));
  const game = byId.get(id);
  cleanup = game ? renderGame(game) : renderHome();
}

history.scrollRestoration = 'manual';
setupThemes();
window.addEventListener('hashchange', route);
route();
