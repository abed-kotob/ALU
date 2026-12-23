// Alpha-beta search shared by the board games.
//   api.moves(state)  -> legal moves ([] when the game is over)
//   api.play(state,m) -> new state (never mutates)
//   api.max(state)    -> true when the side to move wants a high score
//   api.score(state, depthLeft) -> number

export function bestMove(state, depth, api) {
  function search(s, d, alpha, beta) {
    const moves = d > 0 ? api.moves(s) : [];
    if (!moves.length) return api.score(s, d);
    const max = api.max(s);
    let value = max ? -Infinity : Infinity;
    for (const m of moves) {
      const v = search(api.play(s, m), d - 1, alpha, beta);
      if (max) {
        value = Math.max(value, v);
        alpha = Math.max(alpha, v);
      } else {
        value = Math.min(value, v);
        beta = Math.min(beta, v);
      }
      if (alpha >= beta) break;
    }
    return value;
  }

  const max = api.max(state);
  let best = max ? -Infinity : Infinity;
  let picks = [];
  for (const m of api.moves(state)) {
    // A window one point wider keeps equally good moves exact for tie-breaks.
    const v = search(
      api.play(state, m),
      depth - 1,
      max ? best - 1 : -Infinity,
      max ? Infinity : best + 1,
    );
    if (max ? v > best : v < best) {
      best = v;
      picks = [m];
    } else if (v === best) {
      picks.push(m);
    }
  }
  return picks[Math.floor(Math.random() * picks.length)];
}
