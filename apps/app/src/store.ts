import type { Action, Card, GameConfig } from '@durak/engine';
import { create } from 'zustand';
import { defenseOf, movesWith, tapCard, type Refusal } from './game/controls.ts';
import { framesOf, type Frame, type Leaving } from './game/frames.ts';
import { LocalTable, ME, type Update } from './game/localTable.ts';
import { devOptions } from './game/random.ts';

export interface Score {
  games: number;
  wins: number;
  fools: number;
}

interface AppState {
  screen: 'home' | 'setup' | 'game' | 'end';
  config: GameConfig;
  frame: Frame | null;
  /** Where the cards of the last bout go. */
  leaving: Leaving;
  /** Cards on their way to the others from the deck. */
  flights: { id: number; drawn: Frame['drawn'] };
  /** New cards in the hand, they arrive one after another. */
  fresh: readonly Card[];
  selected: readonly Card[];
  /** The attack card the player wants to beat. */
  target: Card | null;
  refusal: (Refusal & { id: number }) | null;
  /** Score of this table by seats. Starts again with a new table. */
  scores: Score[];
}

const SETTINGS = 'settings';
const SHOW_RESULT_AFTER = 1_100;

function savedConfig(): GameConfig {
  const config: GameConfig = { players: 2, mode: 'throwIn', fiveInFirstBout: true };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') as Partial<GameConfig>;
    if ([2, 3, 4, 5, 6].includes(saved.players ?? 0)) config.players = saved.players ?? 2;
    if (saved.mode === 'transfer') config.mode = 'transfer';
    if (saved.fiveInFirstBout === false) config.fiveInFirstBout = false;
  } catch {
    // Private mode or broken data: the usual settings are fine.
  }
  return config;
}

const noGame = {
  frame: null,
  leaving: { to: 'discard' },
  flights: { id: 0, drawn: [] },
  fresh: [],
  selected: [],
  target: null,
  refusal: null,
} satisfies Partial<AppState>;

export const useApp = create<AppState>(() => ({
  screen: 'home',
  config: savedConfig(),
  ...noGame,
  scores: [],
}));

const { getState: get, setState: set } = useApp;
const { random, speed } = devOptions();

let table: LocalTable | null = null;
let queue: Frame[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let lastUpdate: Update | null = null;
let counter = 0;

function openTable(previous?: { fool: number | null }): void {
  closeTable();
  set({ screen: 'game', ...noGame });
  table = new LocalTable({ config: get().config, random, onUpdate: receive, previous, speed });
  table.start();
}

function closeTable(): void {
  table?.close();
  table = null;
  clearTimeout(timer);
  timer = undefined;
  queue = [];
  lastUpdate = null;
}

function receive(update: Update): void {
  queue.push(...framesOf(lastUpdate?.view ?? null, update));
  lastUpdate = update;
  if (timer === undefined) showNext();
}

function showNext(): void {
  timer = undefined;
  const frame = queue.shift();
  if (!frame) return;
  show(frame);
  if (frame.view.result) {
    timer = setTimeout(showResult, SHOW_RESULT_AFTER / speed);
  } else if (frame.hold > 0) {
    timer = setTimeout(showNext, frame.hold / speed);
  } else if (queue.length > 0) {
    showNext();
  }
}

export function show(frame: Frame): void {
  const { frame: before, selected, target, leaving, flights } = get();
  const { view } = frame;
  const seen = new Set([
    ...(before?.view.hand ?? []),
    ...(before?.view.table.flatMap(({ attack, defense }) => [attack, defense]) ?? []),
  ]);
  const stillGood = movesWith(view, selected).length > 0;
  const open = view.table.some(({ attack, defense }) => attack === target && !defense);
  set({
    frame,
    leaving: frame.leaving ?? leaving,
    flights: frame.drawn.length > 0 ? { id: ++counter, drawn: frame.drawn } : flights,
    fresh: view.hand.filter((card) => !seen.has(card)),
    selected: stillGood ? selected : [],
    target: open ? target : null,
  });
}

function showResult(): void {
  const { frame, scores, config } = get();
  const result = frame?.view.result;
  if (!result) return;
  set({
    screen: 'end',
    scores: Array.from({ length: config.players }, (_, seat) => {
      const { games, wins, fools } = scores[seat] ?? { games: 0, wins: 0, fools: 0 };
      return {
        games: games + 1,
        wins: wins + Number(result.winner === seat),
        fools: fools + Number(result.fool === seat),
      };
    }),
  });
}

function send(action: Action): void {
  const card = 'card' in action ? action.card : get().selected[0];
  set({ selected: [], target: null, refusal: null });
  const reason = table?.send(action);
  if (reason && card) refuse({ reason, card });
}

function refuse(refusal: Refusal): void {
  set({ refusal: { ...refusal, id: ++counter }, selected: [] });
}

export const actions = {
  home(): void {
    closeTable();
    set({ screen: 'home', ...noGame, scores: [] });
  },
  setup(): void {
    set({ screen: 'setup' });
  },
  configure(change: Partial<GameConfig>): void {
    const config = { ...get().config, ...change };
    set({ config });
    try {
      localStorage.setItem(SETTINGS, JSON.stringify(config));
    } catch {
      // The choice still works until the app is closed.
    }
  },
  start(): void {
    set({ scores: [] });
    openTable();
  },
  rematch(): void {
    const result = get().frame?.view.result;
    openTable(result ? { fool: result.fool } : undefined);
  },
  tap(card: Card): void {
    const { frame, selected } = get();
    if (!frame) return;
    const answer = tapCard(frame.view, selected, card);
    if ('reason' in answer) refuse(answer);
    else set({ selected: answer.selected, refusal: null });
  },
  aim(attack: Card): void {
    set({ target: attack });
  },
  /** A card is dragged to the table, maybe right onto the card to beat. */
  drop(card: Card, against: Card | null): void {
    const { frame, selected, target } = get();
    if (!frame) return;
    const { view } = frame;
    const together = selected.includes(card) ? selected : [card];
    const moves = movesWith(view, together);
    const [first] = moves;
    if (!first) {
      const answer = tapCard(view, [], card);
      if ('reason' in answer) refuse(answer);
      return;
    }
    const onto = moves.find((move) => move.type === 'defend' && move.against === against);
    const canChoose = new Set(moves.map(({ type }) => type)).size > 1;
    if (onto) send(onto);
    else if (canChoose) set({ selected: [card], refusal: null });
    else send(defenseOf(moves, target) ?? first);
  },
  send,
  hideRefusal(): void {
    set({ refusal: null });
  },
  skipToEnd(): void {
    table?.finish();
  },
  pause(): void {
    table?.pause();
  },
  resume(): void {
    table?.resume();
  },
};

export { ME };
