/* Towers of Hanoi with three discs, learned by tabular Q-learning.
   A state is the peg of every disc, small to large: 27 states, six moves. */
export const MOVES = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];
export const START = [0, 0, 0];
const key = (s) => s[0] + s[1] * 3 + s[2] * 9;
const top = (s, peg) => s.indexOf(peg);
export const solved = (s) => s.every((peg) => peg === 2);

export const legal = (s) =>
  MOVES.map((_, i) => i).filter((i) => {
    const a = top(s, MOVES[i][0]);
    const b = top(s, MOVES[i][1]);
    return a !== -1 && (b === -1 || a < b);
  });

export const apply = (s, move) => {
  const next = [...s];
  next[top(s, MOVES[move][0])] = MOVES[move][1];
  return next;
};

export function createAgent({ alpha = 0.1, gamma = 0.6, episodes = 5000 } = {}) {
  const q = Array.from({ length: 27 }, () => new Float64Array(6));
  let episode = 0;
  const best = (s) => legal(s).reduce((a, b) => (q[key(s)][b] > q[key(s)][a] ? b : a));

  const runEpisode = () => {
    const epsilon = Math.max(0.02, 1 - episode / (episodes * 0.5));
    let s = START;
    let steps = 0;
    while (!solved(s) && steps < 400) {
      const options = legal(s);
      const move = Math.random() < epsilon ? options[Math.floor(Math.random() * options.length)] : best(s);
      const next = apply(s, move);
      const done = solved(next);
      const future = done ? 0 : q[key(next)][best(next)];
      q[key(s)][move] += alpha * ((done ? 100 : -1) + gamma * future - q[key(s)][move]);
      s = next;
      steps += 1;
    }
    episode += 1;
    return steps;
  };

  /* Moves the agent would play without any exploration */
  const plan = (limit = 40) => {
    const path = [START];
    while (!solved(path[path.length - 1]) && path.length <= limit) {
      const s = path[path.length - 1];
      path.push(apply(s, best(s)));
    }
    return path;
  };

  return { runEpisode, plan, get episode() { return episode; } };
}
