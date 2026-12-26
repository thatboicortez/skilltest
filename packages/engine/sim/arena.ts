/**
 * How strong the bots are, every kind against another one: npm run arena
 * --a=high --b=medium --games=600 --players=2 --mode=throwIn --guesses=1000 --positions=10000
 * Levels are low, medium, high, and simple: the medium one without its slips.
 * One player is `a`, all others are `b`. The seats change from game to game.
 */
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { chooseAction, type BotLevel } from '../src/bots/choose.ts';
import { FULL_EFFORT } from '../src/bots/strong.ts';
import { simpleMove } from '../src/bots/simple.ts';
import { newMemory, remember } from '../src/bots/memory.ts';
import { applyAction, createGame, viewFor, type Mode } from '../src/index.ts';
import { seeded } from '../src/testing/seeded.ts';

interface Job {
  a: string;
  b: string;
  players: number;
  mode: Mode;
  guesses: number;
  positions: number;
  from: number;
  to: number;
}
const sum = { games: 0, fool: 0, won: 0, draws: 0, moves: 0, ms: 0, slowest: 0 };

function run(job: Job): typeof sum {
  const total = { ...sum };
  for (let seed = job.from; seed < job.to; seed++) {
    // The same cards twice, once for each side.
    const random = seeded(seed >> 1);
    const thoughts = seeded(seed + 1e6);
    const { players, mode } = job;
    let state = createGame({ players, mode, fiveInFirstBout: true }, random, {
      fool: (seed >> 1) % players,
    });
    const hero = seed % 2 ? 0 : 1;
    let memory = newMemory(viewFor(state, 0));
    const effort = { guesses: job.guesses, positions: job.positions };
    while (!state.result) {
      let moved = false;
      for (let i = 0; i < players && !moved; i++) {
        const player = (state.attacker + i) % players;
        const view = viewFor(state, player);
        const kind = player === hero ? job.a : job.b;
        const before = performance.now();
        const action =
          kind === 'simple'
            ? simpleMove(view)
            : chooseAction(view, { level: kind as BotLevel, memory, random: thoughts, effort });
        const ms = performance.now() - before;
        if (!action) continue;
        if (kind === 'high') {
          total.moves++;
          total.ms += ms;
          total.slowest = Math.max(total.slowest, ms);
        }
        const step = applyAction(state, player, action);
        if (!step.ok) throw new Error(`${kind} ${JSON.stringify(action)}: ${step.reason}`);
        state = step.state;
        memory = remember(memory, step.events);
        moved = true;
      }
      if (!moved) throw new Error('everybody waits');
    }
    total.games++;
    if (state.result.fool === hero) total.fool++;
    if (state.result.winner === hero) total.won++;
    if (state.result.fool === null) total.draws++;
  }
  return total;
}

if (isMainThread) {
  const { values } = parseArgs({
    options: {
      a: { type: 'string', default: 'high' },
      b: { type: 'string', default: 'medium' },
      games: { type: 'string', default: '600' },
      players: { type: 'string', default: '2' },
      mode: { type: 'string', default: 'throwIn' },
      guesses: { type: 'string', default: String(FULL_EFFORT.guesses) },
      positions: { type: 'string', default: String(FULL_EFFORT.positions) },
    },
  });
  const games = Number(values.games);
  const threads = Math.max(1, availableParallelism() - 2);
  const part = Math.ceil(games / threads / 2) * 2;
  const reports = await Promise.all(
    Array.from(
      { length: threads },
      (_, i) =>
        new Promise<typeof sum>((resolve, reject) => {
          const job = {
            ...values,
            players: Number(values.players),
            guesses: Number(values.guesses),
            positions: Number(values.positions),
            from: i * part,
            to: (i + 1) * part,
          };
          new Worker(new URL(import.meta.url), { workerData: job })
            .on('message', resolve)
            .on('error', reject);
        }),
    ),
  );
  const t = reports.reduce((x, y) => ({
    games: x.games + y.games,
    fool: x.fool + y.fool,
    won: x.won + y.won,
    draws: x.draws + y.draws,
    moves: x.moves + y.moves,
    ms: x.ms + y.ms,
    slowest: Math.max(x.slowest, y.slowest),
  }));
  const percent = (n: number) => `${((100 * n) / t.games).toFixed(1)}%`;
  console.log(
    `${values.a} against ${values.b}, ${values.players} players, ${values.mode}: fool ${percent(t.fool)}, first ${percent(t.won)}, draws ${percent(t.draws)}, ${t.games} games; ${(t.ms / Math.max(1, t.moves)).toFixed(1)} ms a move, slowest ${t.slowest.toFixed(0)} ms`,
  );
} else {
  parentPort?.postMessage(run(workerData as Job));
}
