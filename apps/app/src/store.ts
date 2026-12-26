import { BOT_LEVELS, type Action, type BotLevel, type Card, type GameConfig } from '@durak/engine';
import { create } from 'zustand';
import type { BackKind, PaidBack } from './data/backs.ts';
import { addGame, EXAMPLES, type Company, type Scores } from './data/companies.ts';
import { bot, MY_ID, type FaceColor, type FaceKind, type Person } from './data/people.ts';
import { isRefusal, moveFor, type Near, type Refusal } from './game/controls.ts';
import { framesOf, type Frame, type Leaving } from './game/frames.ts';
import { LocalTable, ME, type Update } from './game/localTable.ts';
import { devOptions } from './game/random.ts';
import { ru } from './locales/ru.ts';

export type Screen =
  | 'games'
  | 'catalog'
  | 'rules'
  | 'companies'
  | 'company'
  | 'profile'
  | 'face'
  | 'decks'
  | 'buy'
  | 'newTable'
  | 'lobby'
  | 'setup'
  | 'game'
  | 'end';
export type Tab = 'games' | 'companies' | 'profile';

export interface Profile {
  name: string;
  face: FaceKind;
  color: FaceColor;
  back: BackKind;
}

/** The people at the table. Seat 0 is the player. */
export interface Table {
  /** null is a game with bots without a company. */
  company: { id: string; name: string } | null;
  seats: readonly Person[];
  scores: Scores;
}

interface AppState {
  screen: Screen;
  /** Screens to go back to. */
  trail: readonly Screen[];
  /** What a button that does not work yet says. */
  notice: string | null;
  profile: Profile;
  companies: readonly Company[];
  /** The company that is open. */
  companyId: string | null;
  /** The back that is looked at in the shop. */
  shopBack: PaidBack;
  table: Table;

  config: GameConfig;
  /** Of the games with bots only. At a table with friends the bots are medium. */
  botLevel: BotLevel;
  fillWithBots: boolean;
  frame: Frame | null;
  /** Where the cards of the last bout go. */
  leaving: Leaving;
  /** Cards on their way to the others from the deck. */
  flights: { id: number; drawn: Frame['drawn'] };
  /** New cards in the hand, they arrive one after another. */
  fresh: readonly Card[];
  refusal: (Refusal & { id: number }) | null;
  /** Changes with every tap on a card that can only be dragged. */
  dragHint: number | null;
}

const SETTINGS = 'settings';
const PROFILE = 'profile';
const BOT_LEVEL = 'botLevel';
const SHOW_RESULT_AFTER = 1_100;

/** Private mode or broken data give an empty object, the usual settings are fine then. */
function saved<T>(key: string): Partial<T> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<T>;
  } catch {
    return {};
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The choice still works until the app is closed.
  }
}

function savedConfig(): GameConfig {
  const config: GameConfig = { players: 2, mode: 'throwIn', fiveInFirstBout: true };
  const { players, mode, fiveInFirstBout } = saved<GameConfig>(SETTINGS);
  if (players && [2, 3, 4, 5, 6].includes(players)) config.players = players;
  if (mode === 'transfer') config.mode = 'transfer';
  if (fiveInFirstBout === false) config.fiveInFirstBout = false;
  return config;
}

function savedLevel(): BotLevel {
  const { level } = saved<{ level: BotLevel }>(BOT_LEVEL);
  return BOT_LEVELS.find((one) => one === level) ?? 'medium';
}

const noGame = {
  frame: null,
  leaving: { to: 'discard' },
  flights: { id: 0, drawn: [] },
  fresh: [],
  refusal: null,
  dragHint: null,
} satisfies Partial<AppState>;

export const useApp = create<AppState>(() => ({
  screen: 'games',
  trail: [],
  notice: null,
  profile: {
    name: ru.defaultName,
    face: 'wink',
    color: 'lilac',
    back: 'hats',
    ...saved<Profile>(PROFILE),
  },
  companies: EXAMPLES,
  companyId: null,
  shopBack: 'black',
  table: { company: null, seats: [], scores: {} },
  config: savedConfig(),
  botLevel: savedLevel(),
  fillWithBots: true,
  ...noGame,
}));

const { getState: get, setState: set } = useApp;
const { random, speed } = devOptions();

let table: LocalTable | null = null;
let queue: Frame[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let lastUpdate: Update | null = null;
let counter = 0;

export const meOf = ({ name, face, color }: Profile): Person => ({ id: MY_ID, name, face, color });

/** The player, friends who are here, and bots on the seats that are left. */
export function seatsFor(players: number, friends: readonly Person[] = []): Person[] {
  const people = [meOf(get().profile), ...friends].slice(0, players);
  const bots = players - people.length;
  return [...people, ...Array.from({ length: bots }, (_, i) => bot(i + 1, ru.bot(i + 1, bots)))];
}

function openTable(previous?: { fool: number | null }): void {
  closeTable();
  const { config, table: people, botLevel } = get();
  const level = people.company ? 'medium' : botLevel;
  // The face could be changed since the last game.
  const seats = [meOf(get().profile), ...people.seats.slice(1)];
  set({ screen: 'game', ...noGame, table: { ...people, seats } });
  table = new LocalTable({ config, random, onUpdate: receive, previous, level, speed });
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
  const { frame: before, leaving, flights } = get();
  const { view } = frame;
  const seen = new Set([
    ...(before?.view.hand ?? []),
    ...(before?.view.table.flatMap(({ attack, defense }) => [attack, defense]) ?? []),
  ]);
  set({
    frame,
    leaving: frame.leaving ?? leaving,
    flights: frame.drawn.length > 0 ? { id: ++counter, drawn: frame.drawn } : flights,
    fresh: view.hand.filter((card) => !seen.has(card)),
  });
}

function showResult(): void {
  const { frame, table: played, companies, config } = get();
  const result = frame?.view.result;
  if (!result) return;
  const scores = addGame(played.scores, played.seats, result);
  set({ screen: 'end', table: { ...played, scores } });
  const { company } = played;
  if (!company) return;
  const known = companies.find(({ id }) => id === company.id);
  const last = { scores, lastGame: ru.today };
  set({
    companies: known
      ? companies.map((one) => (one === known ? { ...one, ...last } : one))
      : [
          ...companies,
          {
            ...company,
            ...last,
            picture: meOf(get().profile),
            friends: [],
            waiting: [],
            mode: config.mode,
            players: config.players,
          },
        ],
  });
}

function send(action: Action): void {
  set({ refusal: null, dragHint: null });
  table?.send(action);
}

const refuse = (refusal: Refusal): void =>
  set({ refusal: { ...refusal, id: ++counter }, dragHint: null });

const open = (screen: Screen): void => {
  const { screen: now, trail } = get();
  set({ screen, trail: [...trail, now] });
};

function sitDown(company: Table['company'], friends: readonly Person[], scores: Scores): void {
  set({ table: { company, scores, seats: seatsFor(get().config.players, friends) } });
}

export const actions = {
  open,
  back(): void {
    const { trail } = get();
    set({ screen: trail.at(-1) ?? 'games', trail: trail.slice(0, -1) });
  },
  tab(screen: Tab): void {
    closeTable();
    set({ screen, trail: [], ...noGame });
  },
  notice(text: string): void {
    set({ notice: text });
  },
  closeNotice(): void {
    set({ notice: null });
  },
  changeProfile(change: Partial<Profile>): void {
    const profile = { ...get().profile, ...change };
    set({ profile });
    save(PROFILE, profile);
  },
  look(back: PaidBack): void {
    set({ shopBack: back });
    open('buy');
  },
  configure(change: Partial<GameConfig>): void {
    const config = { ...get().config, ...change };
    set({ config });
    save(SETTINGS, config);
  },
  chooseLevel(botLevel: BotLevel): void {
    set({ botLevel });
    save(BOT_LEVEL, { level: botLevel });
  },
  fillWithBots(fillWithBots: boolean): void {
    set({ fillWithBots });
  },

  openCompany(id: string): void {
    set({ companyId: id });
    open('company');
  },
  joinCompany(id: string): void {
    const company = get().companies.find((one) => one.id === id);
    if (!company) return;
    const { mode, players, name, waiting, friends, scores } = company;
    set({ config: { ...get().config, mode, players }, fillWithBots: true });
    sitDown({ id, name }, waiting.length > 0 ? waiting : friends, scores);
    open('lobby');
  },
  createTable(name: string): void {
    const title = name.trim() || ru.tableNameDefault;
    sitDown({ id: `mine${Date.now()}`, name: title }, [], {});
    open('lobby');
  },
  /** Bots without a company, the statistics start again. */
  startWithBots(): void {
    sitDown(null, [], {});
    openTable();
  },
  startTable(): void {
    if (get().fillWithBots) openTable();
    else set({ notice: ru.later.friends });
  },
  rematch(): void {
    const result = get().frame?.view.result;
    openTable(result ? { fool: result.fool } : undefined);
  },

  /** Cards are only dragged. A tap explains why a card is no good, or how to play it. */
  tap(card: Card): void {
    const view = get().frame?.view;
    if (!view) return;
    const move = moveFor(view, card);
    if (isRefusal(move)) refuse(move);
    else set({ dragHint: ++counter, refusal: null });
  },
  /** A card is dropped on the table, or chosen with a keyboard. */
  drop(card: Card, near: readonly Near[] = []): void {
    const view = get().frame?.view;
    if (!view) return;
    const move = moveFor(view, card, near);
    if (isRefusal(move)) refuse(move);
    else send(move);
  },
  send,
  hideHint(): void {
    set({ refusal: null, dragHint: null });
  },
  skipToEnd(): void {
    table?.finish();
  },
  wake(): void {
    table?.wake();
  },
};

export { ME };
