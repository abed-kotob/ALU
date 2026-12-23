// Metadata for every game. Code is loaded lazily, one group file at a time.
// Each row: id, title, icon, short description, how to play.

const GROUPS = {
  arcade1: [
    ['snake', 'Snake', '🐍', 'Eat apples and grow without biting yourself.', 'Arrows / WASD or swipe.'],
    ['breakout', 'Brick Breaker', '🧱', 'Smash every brick and catch power-ups.', 'Mouse or ◀ ▶ to move, Space / click to launch.'],
    ['pong', 'Paddle Duel', '🏓', 'First to seven against the computer.', 'Mouse or ▲ ▼ to move your paddle.'],
    ['invaders', 'Alien Wave', '👾', 'Hold back waves of descending aliens.', '◀ ▶ or mouse to move, Space / hold click to fire.'],
    ['asteroids', 'Rock Blaster', '🚀', 'Blast drifting asteroids into dust.', '◀ ▶ turn, ▲ thrust, Space fire. Tap to aim and shoot.'],
    ['flappy', 'Sky Flap', '🐤', 'Flap through the gaps between pipes.', 'Space, ▲ or tap to flap.'],
    ['dino', 'Dino Dash', '🦖', 'Jump cactuses and duck under birds.', 'Space / ▲ / tap to jump, ▼ to duck.'],
    ['frogger', 'Road Hopper', '🐸', 'Cross the road and ride the logs home.', 'Arrows / WASD to hop.'],
    ['muncher', 'Maze Muncher', '🟡', 'Clear the maze while ghosts chase you.', 'Arrows / WASD or swipe.'],
    ['citydefender', 'City Defender', '🎆', 'Intercept missiles before they hit your cities.', 'Click or tap where the blast should happen.'],
    ['lander', 'Moon Lander', '🌖', 'Touch down softly on the landing pad.', '▲ main thruster, ◀ ▶ side thrusters.'],
    ['whack', 'Mole Bop', '🔨', 'Bop the moles, spare the bombs.', 'Click or tap the moles.'],
  ],
  arcade2: [
    ['catcher', 'Fruit Catcher', '🧺', 'Catch falling fruit and avoid bombs.', 'Mouse or ◀ ▶ to move the basket.'],
    ['meteors', 'Meteor Dodge', '☄️', 'Survive the storm and grab stars.', 'Arrows / WASD, or drag.'],
    ['skyhopper', 'Sky Hopper', '🦘', 'Bounce from ledge to ledge, ever higher.', '◀ ▶ or move the mouse.'],
    ['tanks', 'Tank Arena', '🛡️', 'Outgun the enemy tanks.', 'Arrows / WASD to drive, click or Space to shoot.'],
    ['airhockey', 'Air Hockey', '🥅', 'First to seven goals wins.', 'Drag your mallet.'],
    ['caveflyer', 'Cave Flyer', '🚁', 'Thread a helicopter through a shrinking cave.', 'Hold Space / click to climb.'],
    ['stacker', 'Tower Stack', '🏗️', 'Drop blocks and build the tallest tower.', 'Space or tap to drop.'],
    ['knife', 'Knife Thrower', '🗡️', 'Stick every knife without hitting another.', 'Space or tap to throw.'],
    ['bubbles', 'Bubble Shooter', '🫧', 'Match three bubbles to pop them.', 'Aim with the mouse, click to shoot.'],
    ['tetris', 'Block Drop', '🟪', 'Fit falling pieces and clear lines.', '◀ ▶ move, ▲ rotate, ▼ soft drop, Space hard drop.'],
    ['colorjump', 'Colour Jump', '🌈', 'Pass only through your own colour.', 'Space or tap to hop.'],
    ['centipede', 'Bug Blaster', '🐛', 'Shoot the centipede before it reaches you.', '◀ ▶ or mouse to move, Space / hold click to fire.'],
  ],
  arcade3: [
    ['lightcycles', 'Light Trails', '🏍️', 'Trap your rival with your light trail.', 'Arrows / WASD or swipe.'],
    ['skyace', 'Sky Ace', '✈️', 'A vertical shooter with power-ups.', 'Drag or arrows to fly. You fire automatically.'],
    ['balloons', 'Balloon Pop', '🎈', 'Pop balloons before they float away.', 'Click or tap balloons.'],
    ['slicer', 'Fruit Slicer', '🍉', 'Swipe through fruit, never through bombs.', 'Drag across the fruit.'],
    ['zigzag', 'Zig Zag', '⚡', 'Stay on the winding path.', 'Space or tap to change direction.'],
    ['traffic', 'Traffic Racer', '🏎️', 'Weave through traffic at top speed.', '◀ ▶ or tap a side to change lane.'],
    ['gravity', 'Gravity Flip', '🙃', 'Flip between floor and ceiling.', 'Space or tap to flip gravity.'],
    ['pianotiles', 'Key Tap', '🎹', 'Tap the dark tiles, never the white.', 'Click / tap, or keys 1 2 3 4.'],
    ['hexescape', 'Hex Escape', '⬢', 'Slip through the closing walls.', '◀ ▶ or hold a side of the screen.'],
    ['bombmaze', 'Bomb Maze', '💣', 'Blow up crates and catch the monsters.', 'Arrows to walk, Space to drop a bomb.'],
  ],
  sports: [
    ['minigolf', 'Mini Golf', '⛳', 'Six holes. Fewest strokes wins.', 'Drag back from the ball and release.'],
    ['basketball', 'Hoop Shots', '🏀', 'Score as many baskets as you can.', 'Drag back from the ball and release.'],
    ['penalty', 'Penalty Kick', '⚽', 'Beat the keeper ten times.', 'Click where you want to shoot.'],
    ['archery', 'Archery', '🏹', 'Hit the gold, and mind the wind.', 'Drag back and release the arrow.'],
    ['bowling', 'Bowling', '🎳', 'Ten frames with real scoring.', 'Drag back from the ball and release.'],
    ['pool', 'Pocket Pool', '🎱', 'Sink every ball in the fewest shots.', 'Drag back from the cue ball and release.'],
    ['artillery', 'Artillery Duel', '💥', 'Judge angle, power and wind.', 'Drag from your cannon and release to fire.'],
    ['castlecrash', 'Castle Crash', '🏰', 'Sling rocks to topple the goblin forts.', 'Drag the rock back and release.'],
    ['fishing', 'Fishing Trip', '🎣', 'Land as many fish as you can in a minute.', 'Move to steer the hook, click to drop it.'],
    ['sprint', '100m Sprint', '🏃', 'Race the clock and a rival.', 'Alternate ◀ and ▶ as fast as you can.'],
    ['shuffleboard', 'Curling', '🥌', 'Slide stones closest to the centre.', 'Drag back from the stone and release.'],
    ['keepieuppy', 'Keepie Uppy', '🤹', 'Keep the ball in the air.', 'Click or tap the ball.'],
  ],
  puzzle1: [
    ['2048', 'Merge 2048', '🔢', 'Merge tiles all the way to 2048.', 'Arrows or swipe.'],
    ['minesweeper', 'Minesweeper', '🚩', 'Clear the field without hitting a mine.', 'Click to reveal, right-click or Flag mode to mark.'],
    ['sudoku', 'Sudoku', '9️⃣', 'Classic 9×9 with a unique solution.', 'Pick a cell, then type or tap a number.'],
    ['fifteen', '15 Puzzle', '🔳', 'Slide the tiles into order.', 'Click a tile next to the gap.'],
    ['lightsout', 'Lights Off', '💡', 'Switch every light off.', 'Clicking a light toggles it and its neighbours.'],
    ['hanoi', 'Tower of Hanoi', '🗼', 'Move the stack to the last peg.', 'Click a peg to lift, another to drop.'],
    ['codebreaker', 'Code Breaker', '🔐', 'Deduce the secret colour code.', 'Choose colours, then submit your guess.'],
    ['sokoban', 'Box Pusher', '📦', 'Push every crate onto a target.', 'Arrows or the buttons. U to undo.'],
    ['flood', 'Colour Flood', '🎨', 'Flood the board with one colour.', 'Pick a colour to spread from the top-left.'],
    ['gems', 'Gem Match', '💎', 'Swap gems to line up three or more.', 'Click two neighbouring gems to swap.'],
    ['samegame', 'Cluster Pop', '🟦', 'Clear groups of matching blocks.', 'Click a group of two or more.'],
    ['nonogram', 'Nonogram', '🖼️', 'Paint the picture from number clues.', 'Click cycles filled, crossed, empty.'],
  ],
  puzzle2: [
    ['pipes', 'Pipe Connect', '🚰', 'Rotate pipes until water reaches every one.', 'Click a tile to rotate it.'],
    ['watersort', 'Colour Sort', '🧪', 'Sort the liquids into their own tubes.', 'Click a tube to pour from, then one to pour into.'],
    ['pegs', 'Peg Solitaire', '📍', 'Jump pegs until only one is left.', 'Click a peg, then a hole two steps away.'],
    ['maze', 'Maze Runner', '🌀', 'Find your way to the flag.', 'Arrows / WASD, or drag towards where you want to go.'],
    ['takuzu', 'Binary Puzzle', '☯️', 'Balance suns and moons in each line.', 'No three in a row; equal numbers; lines differ.'],
    ['wordsearch', 'Word Search', '🔎', 'Find the hidden words.', 'Click the first and last letter of a word.'],
    ['unblock', 'Unblock', '🚗', 'Slide the cars so the red one escapes.', 'Drag cars along their lane.'],
    ['jigsaw', 'Picture Swap', '🧩', 'Rebuild the scrambled picture.', 'Click two pieces to swap them.'],
    ['blockfit', 'Block Fit', '🧊', 'Place shapes and clear full lines.', 'Pick a shape, then click the board.'],
    ['dropmerge', 'Drop Merge', '⏬', 'Drop numbers and chain the merges.', 'Click a column to drop.'],
    ['flow', 'Dot Connect', '🔗', 'Join matching dots and fill the grid.', 'Drag from a dot to its twin.'],
    ['mirrors', 'Laser Mirrors', '🔦', 'Turn mirrors to light the target.', 'Click a mirror to rotate it.'],
  ],
  board: [
    ['tictactoe', 'Tic-Tac-Toe', '❌', 'Beat an unbeatable computer, if you can.', 'Click a square.'],
    ['connect4', 'Four in a Row', '🔴', 'Line up four discs before the computer.', 'Click a column.'],
    ['reversi', 'Reversi', '⚫', 'Flip your way to the majority.', 'Click a highlighted square.'],
    ['checkers', 'Checkers', '🏁', 'Jump every enemy piece.', 'Pick a piece, then a highlighted square. Captures are forced.'],
    ['gomoku', 'Gomoku', '⚪', 'Get five stones in a row.', 'Click an intersection.'],
    ['chess', 'Chess', '♞', 'Full rules against a computer opponent.', 'Pick a piece, then a highlighted square.'],
    ['dotsboxes', 'Dots & Boxes', '⬜', 'Claim the most boxes.', 'Click a line between two dots.'],
    ['nim', 'Nim', '🪵', 'Take sticks; do not take the last one.', 'Click a stick to take it and those to its right.'],
    ['mancala', 'Mancala', '🫘', 'Sow seeds and fill your store.', 'Click one of your bottom pits.'],
    ['battleship', 'Sea Battle', '🚢', 'Sink the hidden fleet first.', 'Click the enemy waters to fire.'],
    ['memory', 'Memory Match', '🃏', 'Find all the matching pairs.', 'Flip two tiles at a time.'],
    ['ultimate', 'Ultimate Tic-Tac-Toe', '#️⃣', 'Nine boards in one.', 'Your square picks the board your rival plays in.'],
  ],
  brain: [
    ['simon', 'Echo Lights', '🔔', 'Repeat the growing light sequence.', 'Watch, then click the pads in order.'],
    ['reaction', 'Reaction Time', '⏱️', 'How fast are your reflexes?', 'Click as soon as the panel turns green.'],
    ['typing', 'Typing Speed', '⌨️', 'Measure your words per minute.', 'Type the text shown.'],
    ['mathsprint', 'Math Sprint', '➗', 'Solve as many sums as you can in a minute.', 'Type the answer or use the keypad.'],
    ['aimtrainer', 'Aim Trainer', '🎯', 'Hit 30 targets as fast as possible.', 'Click the targets.'],
    ['stroop', 'Colour Words', '🖍️', 'Name the ink, not the word.', 'Choose the colour of the lettering.'],
    ['numbermemory', 'Number Memory', '🧠', 'Remember ever longer numbers.', 'Memorise, then type it back.'],
    ['chimp', 'Chimp Test', '🐒', 'Click hidden numbers in order.', 'Start at 1; numbers hide after your first click.'],
    ['visualmemory', 'Tile Memory', '🔲', 'Recall which tiles lit up.', 'Watch, then click the same tiles.'],
    ['oddcolor', 'Odd Colour Out', '👁️', 'Spot the one tile that differs.', 'Click the odd tile.'],
    ['schulte', 'Number Hunt', '🔍', 'Click 1 to 25 in order.', 'Faster is better.'],
    ['hangman', 'Word Rescue', '🎈', 'Guess the word before your balloons run out.', 'Type or tap letters.'],
    ['wordguess', 'Word Guess', '🟩', 'Find the five-letter word in six tries.', 'Type a word and press Enter.'],
    ['anagram', 'Anagram', '🔀', 'Unscramble as many words as you can.', 'Type the word and press Enter.'],
    ['wordrain', 'Word Rain', '🌧️', 'Type falling words before they land.', 'Type a word to clear it.'],
    ['capitals', 'Capital Quiz', '🌍', 'Match countries to their capitals.', 'Choose the right answer.'],
    ['timestop', 'Time Stop', '⏲️', 'Stop the clock at exactly ten seconds.', 'Click to start, click to stop.'],
    ['arrowrush', 'Arrow Rush', '↗️', 'Follow the arrows, or do the opposite.', 'Blue: same way. Red: opposite way.'],
  ],
};

// Every game has exactly one category.
const CATEGORY_IDS = {
  Classics: 'snake breakout pong invaders asteroids frogger muncher tetris centipede lightcycles lander bombmaze',
  Action: 'citydefender whack catcher meteors tanks stacker knife bubbles skyace balloons slicer pianotiles',
  'Jump & Run': 'flappy dino skyhopper caveflyer colorjump zigzag traffic gravity hexescape',
  Sports: 'airhockey minigolf basketball penalty archery bowling pool artillery castlecrash fishing sprint shuffleboard keepieuppy',
  Puzzle: '2048 minesweeper sudoku fifteen lightsout hanoi codebreaker sokoban flood gems samegame nonogram pipes watersort pegs maze takuzu unblock jigsaw blockfit dropmerge flow mirrors',
  Strategy: 'tictactoe connect4 reversi checkers gomoku chess dotsboxes nim mancala battleship ultimate',
  Words: 'wordsearch typing hangman wordguess anagram wordrain capitals',
  Brain: 'memory simon reaction mathsprint aimtrainer stroop numbermemory chimp visualmemory oddcolor schulte timestop arrowrush',
};

// Themed collections; a game can be in several or none.
const COLLECTION_IDS = {
  '🚀 Space': 'invaders asteroids lander citydefender meteors skyace lightcycles hexescape',
  '🐸 Animals & Nature': 'snake flappy dino frogger whack skyhopper centipede fishing chimp',
  '🍉 Food & Fun': 'slicer catcher balloons keepieuppy muncher bubbles stacker',
  '🤖 Vs Computer': 'pong airhockey lightcycles artillery shuffleboard sprint tictactoe connect4 reversi checkers gomoku chess dotsboxes nim mancala battleship ultimate',
  '⚡ Quick Play': 'reaction timestop flappy whack aimtrainer oddcolor stroop arrowrush penalty knife zigzag',
  '🌿 Relaxing': 'sudoku jigsaw watersort pipes flow nonogram fifteen pegs flood mirrors samegame minigolf fishing wordsearch 2048',
};

export const CATEGORIES = Object.keys(CATEGORY_IDS);
export const COLLECTIONS = Object.keys(COLLECTION_IDS);

const categoryOf = {};
for (const [category, ids] of Object.entries(CATEGORY_IDS)) {
  for (const id of ids.split(' ')) categoryOf[id] = category;
}

export const GAMES = Object.entries(GROUPS).flatMap(([group, rows]) =>
  rows.map(([id, title, icon, description, help]) => ({
    id,
    title,
    icon,
    description,
    help,
    group,
    category: categoryOf[id],
    collections: COLLECTIONS.filter((name) => COLLECTION_IDS[name].split(' ').includes(id)),
  })),
);

const loaders = {
  arcade1: () => import('./games/arcade1.js'),
  arcade2: () => import('./games/arcade2.js'),
  arcade3: () => import('./games/arcade3.js'),
  sports: () => import('./games/sports.js'),
  puzzle1: () => import('./games/puzzle1.js'),
  puzzle2: () => import('./games/puzzle2.js'),
  board: () => import('./games/board.js'),
  brain: () => import('./games/brain.js'),
};

export async function loadGame(meta) {
  const mod = await loaders[meta.group]();
  return mod.default[meta.id];
}
