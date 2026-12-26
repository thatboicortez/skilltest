import { applyAction } from '../apply.ts';
import { chooseAction, type BotLevel } from '../bots/choose.ts';
import { newMemory, remember, type Memory } from '../bots/memory.ts';
import { createGame } from '../create.ts';
import { legalActions, waitingFor } from '../legal.ts';
import { at } from '../table.ts';
import type { Action, GameEvent, GameState, Mode } from '../types.ts';
import { viewFor } from '../view.ts';
import { checkMemory, checkRanks, checkState, checkViews } from './invariants.ts';
import { seeded } from './seeded.ts';

export type Policy = BotLevel | 'random';

/** The strong bot thinks less here: thousands of games have to end, not to be won. */
const EFFORT = { guesses: 24, positions: 1_000 };

export interface Options {
  seed: number;
  players: number;
  mode: Mode;
  policies: readonly Policy[];
  onStep?: (state: GameState, events: GameEvent[]) => void;
}

/** Longer than any real game. A game that reaches it hangs. */
const MAX_ACTIONS = 5000;

/** Plays one game to the end and checks it after every move. Throws when something is wrong. */
export function simulate(options: Options): { state: GameState; actions: number } {
  const { seed, players, mode, policies, onStep } = options;
  const random = seeded(seed);
  const previous = seed % 4 === 0 ? { fool: random(players) } : undefined;
  let state = createGame({ players, mode, fiveInFirstBout: true }, random, previous);
  checkState(state);
  onStep?.(state, []);

  let memory = newMemory(viewFor(state, 0));
  let actions = 0;
  while (!state.result) {
    if (actions === MAX_ACTIONS) throw new Error('the game does not end');
    const [player, action] = nextMove(state, policies, memory, random);
    const step = applyAction(state, player, action);
    if (!step.ok) throw new Error(`legal move ${JSON.stringify(action)} refused: ${step.reason}`);
    state = JSON.parse(JSON.stringify(step.state)) as GameState;
    memory = remember(memory, step.events);
    checkState(state);
    checkMemory(state, memory);
    checkRanks(state);
    checkViews(state);
    onStep?.(state, step.events);
    actions += 1;
  }
  return { state, actions };
}

/** Players who can move are asked in a random order, like messages that come to a server. */
function nextMove(
  state: GameState,
  policies: readonly Policy[],
  memory: Memory,
  random: (max: number) => number,
): [number, Action] {
  const ready = state.hands.flatMap((_, player) =>
    legalActions(state, player).length > 0 ? [player] : [],
  );
  while (ready.length > 0) {
    const [player] = ready.splice(random(ready.length), 1) as [number];
    const level = at(policies, player);
    if (level !== 'random') {
      const options = { level, memory, random, effort: EFFORT };
      const action = chooseAction(viewFor(state, player), options);
      if (action) return [player, action];
    } else {
      const legal = legalActions(state, player);
      return [player, at(legal, random(legal.length))];
    }
  }
  throw new Error(`everybody waits, expected a move from ${waitingFor(state).join()}`);
}
