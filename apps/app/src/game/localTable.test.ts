import { seeded } from '@durak/engine/testing/seeded';
import {
  BOT_LEVELS,
  chooseAction,
  newMemory,
  type BotLevel,
  type GameConfig,
  type PlayerView,
} from '@durak/engine';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { LocalTable, ME, MOVE_TIME, THROW_TIME, type Update } from './localTable.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Somebody who plays the seat of the player in a sensible way. */
const choice = (view: PlayerView, seed = 1) =>
  chooseAction(view, { level: 'medium', memory: newMemory(view), random: seeded(seed) });

function open(seed: number, config: Partial<GameConfig> = {}, speed = 1, level?: BotLevel) {
  const updates: Update[] = [];
  const table = new LocalTable({
    config: { players: 3, mode: 'throwIn', fiveInFirstBout: true, ...config },
    random: seeded(seed),
    onUpdate: (update) => updates.push(update),
    speed,
    ...(level && { level }),
  });
  table.start();
  const last = (): Update => {
    const update = updates.at(-1);
    if (!update) throw new Error('no updates');
    return update;
  };
  return { table, updates, last };
}

test('a player who never answers still gets to the end of the game', () => {
  for (const mode of ['throwIn', 'transfer'] as const) {
    for (let seed = 1; seed <= 25; seed++) {
      const { last } = open(seed, { mode, players: 2 + (seed % 5) });
      for (let i = 0; i < 3000 && !last().view.result; i++) vi.advanceTimersByTime(1000);
      expect(last().view.result, `${mode}, seed ${seed}`).not.toBeNull();
      expect(last().clock).toBeNull();
    }
  }
});

test('the first update deals six cards to everyone', () => {
  const { updates } = open(1);
  expect(updates[0]?.events).toEqual(
    [0, 1, 2].map((player) => ({ type: 'drew', player, count: 6 })),
  );
});

/**
 * Waits for a seed and a moment when the player has to decide something. The strong bot never
 * throws in before the defender answers, so nothing starts the time again.
 */
function until(check: (update: Update) => boolean, config: Partial<GameConfig> = {}) {
  for (let seed = 1; seed < 200; seed++) {
    const game = open(seed, config, 1, 'high');
    for (let i = 0; i < 60; i++) {
      if (check(game.last())) return game;
      vi.advanceTimersByTime(250);
    }
    game.table.close();
  }
  throw new Error('no such moment');
}

const mustDefend = ({ view }: Update): boolean => view.legal.some(({ type }) => type === 'take');
const mayThrow = ({ view }: Update): boolean => view.legal.some(({ type }) => type === 'pass');

describe('time', () => {
  test('a defender who does nothing takes', () => {
    const { last, updates } = until(mustDefend, { players: 2 });
    expect(last().clock?.total).toBe(MOVE_TIME);
    const count = updates.length;
    vi.advanceTimersByTime(MOVE_TIME + 100);
    expect(updates.slice(count).flatMap(({ events }) => events)).toContainEqual({
      type: 'taking',
      player: ME,
    });
  });

  test('throwing in has a short time, a pass of someone else does not start it again', () => {
    const { last, updates } = until(mayThrow, { players: 4 });
    expect(last().clock?.total).toBe(THROW_TIME);
    const start = updates.length - 1;
    const passedByMe = () =>
      updates
        .slice(start)
        .some(({ events }) => events.some((e) => e.type === 'passed' && e.player === ME));
    // A new card on the table gives everybody the full time again.
    for (let i = 0; i < 20 && !passedByMe(); i++) vi.advanceTimersByTime(THROW_TIME / 4);
    expect(passedByMe()).toBe(true);
    let compared = 0;
    updates.slice(start).forEach(({ events, clock }, i) => {
      if (events.length === 0 || events.some(({ type }) => type !== 'passed')) return;
      expect(clock?.id).toBe(updates[start + i - 1]?.clock?.id);
      compared += 1;
    });
    expect(compared).toBeGreaterThan(0);
  });

  /** A phone stops all timers of a hidden page, only its clock goes on. */
  const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);

  test('it goes on while the app is hidden: back too late, the move is made', () => {
    const { table, updates } = until(mustDefend, { players: 2 });
    const count = updates.length;
    sleep(120_000);
    table.wake();
    expect(updates.slice(count).flatMap(({ events }) => events)).toContainEqual({
      type: 'taking',
      player: ME,
    });
  });

  test('back in time: only the rest of the time is left', () => {
    const { table, last } = until(mustDefend, { players: 2 });
    sleep(10_000);
    table.wake();
    const left = last().clock?.left ?? 0;
    expect(left).toBeGreaterThan(MOVE_TIME - 12_000);
    expect(left).toBeLessThanOrEqual(MOVE_TIME - 10_000 + 1_500);
    // Hiding the app again and again gives nothing.
    sleep(10_000);
    table.wake();
    expect(last().clock?.left).toBe(left - 10_000);
    expect(last().view.taking).toBe(false);
    vi.advanceTimersByTime(left - 10_000);
    expect(last().view.taking).toBe(true);
  });

  test('a bot is not late because the phone stopped the page', () => {
    const { table, updates } = until(({ view }) => !view.waiting.includes(ME), { players: 2 });
    const count = updates.length;
    sleep(120_000);
    table.wake();
    expect(updates).toHaveLength(count);
    vi.advanceTimersByTime(3_000);
    expect(updates.length).toBeGreaterThan(count);
  });
});

test('a refused move changes nothing', () => {
  const { table, updates } = until(mustDefend);
  const count = updates.length;
  expect(table.send({ type: 'pass' })).toBe('NOT_YOUR_TURN');
  expect(updates).toHaveLength(count);
});

test('a closed table is silent', () => {
  const { table, updates } = open(3);
  table.close();
  const count = updates.length;
  vi.advanceTimersByTime(100_000);
  expect(updates).toHaveLength(count);
  expect(table.send({ type: 'take' })).toBe('GAME_OVER');
});

test('the rest of the game can be skipped only after leaving it', () => {
  let skipped = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { table, last } = open(seed, { players: 4 });
    table.finish();
    expect(last().view.result).toBeNull();
    for (let i = 0; i < 2000 && !last().view.result && !last().view.out.includes(ME); i++) {
      const action = choice(last().view, i);
      if (action) table.send(action);
      vi.advanceTimersByTime(500);
    }
    if (last().view.result) continue;
    table.finish();
    expect(last().view.result).not.toBeNull();
    skipped += 1;
  }
  expect(skipped).toBeGreaterThan(0);
});

test.each(BOT_LEVELS)(
  'a game with bots of the level %s ends, also when it is skipped',
  (level) => {
    for (let seed = 1; seed <= 4; seed++) {
      const { table, last } = open(seed, { players: 2 + seed }, 1, level);
      for (let i = 0; i < 2000 && !last().view.result; i++) {
        if (last().view.out.includes(ME)) table.finish();
        const action = choice(last().view, i);
        if (action) table.send(action);
        vi.advanceTimersByTime(500);
      }
      expect(last().view.result, `seed ${seed}`).not.toBeNull();
    }
  },
  30_000,
);

test('a bout of others never ends before the player says «бито»', () => {
  let ended = 0;
  let withNothingToThrow = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { table, updates, last } = open(seed, { players: 2 + (seed % 3) });
    let passed = false;
    let seen = 0;
    for (let i = 0; i < 4000 && !last().view.result; i++) {
      for (; seen < updates.length; seen++) {
        const before = updates[seen - 1]?.view;
        for (const event of updates[seen]?.events ?? []) {
          if (event.type === 'played') passed = false;
          if (event.type === 'passed' && event.player === ME) passed = true;
          if (event.type !== 'beaten' && event.type !== 'took') continue;
          if (before && before.defender !== ME && before.hand.length > 0) {
            expect(passed).toBe(true);
            ended += 1;
          }
          passed = false;
        }
      }
      const { view } = last();
      if (view.legal.length === 1 && view.legal[0]?.type === 'pass') withNothingToThrow += 1;
      const action = choice(view, i);
      if (action) table.send(action);
      vi.advanceTimersByTime(300);
    }
    table.close();
  }
  expect(ended).toBeGreaterThan(50);
  expect(withNothingToThrow).toBeGreaterThan(50);
});
