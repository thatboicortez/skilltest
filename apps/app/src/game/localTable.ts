import {
  applyAction,
  chooseAction,
  createGame,
  timeoutAction,
  viewFor,
  waitingFor,
  type Action,
  type GameConfig,
  type GameEvent,
  type GameState,
  type PlayerView,
  type RandomInt,
  type Reason,
} from '@durak/engine';

export interface Clock {
  /** Changes when the time starts again. */
  id: number;
  total: number;
  left: number;
  running: boolean;
}

/** The same message a server will send to a player. */
export interface Update {
  view: PlayerView;
  events: GameEvent[];
  clock: Clock | null;
}

interface Options {
  config: GameConfig;
  random: RandomInt;
  onUpdate: (update: Update) => void;
  previous?: { fool: number | null } | undefined;
  /** 2 is twice as fast. */
  speed?: number;
}

export const ME = 0;
export const MOVE_TIME = 30_000;
export const THROW_TIME = 20_000;
/** The screen needs this long to show the end of a bout. */
export const BOUT_END = 1_700;
const DEAL = 1_300;
const THINK = 650;
const THINK_MORE = 500;
/** When somebody already said «бито», the bots with nothing to add do not make everybody wait. */
const PASS_TOO = 160;

/** A game with bots on this device. Seat 0 is the player. In stage 3 a server takes this place. */
export class LocalTable {
  readonly #random: RandomInt;
  readonly #onUpdate: (update: Update) => void;
  readonly #speed: number;
  #state: GameState;
  #botTimer: ReturnType<typeof setTimeout> | undefined;
  #clockTimer: ReturnType<typeof setTimeout> | undefined;
  #clock: Clock | null = null;
  #clockKey = '';
  #deadline = 0;
  #paused = false;
  #closed = false;

  constructor({ config, random, onUpdate, previous, speed = 1 }: Options) {
    this.#random = random;
    this.#onUpdate = onUpdate;
    this.#speed = speed;
    this.#state = createGame(config, random, previous);
  }

  start(): void {
    const dealt = this.#state.hands.map((hand, player): GameEvent => ({
      type: 'drew',
      player,
      count: hand.length,
    }));
    this.#publish(dealt, DEAL);
  }

  send(action: Action): Reason | null {
    return this.#act(ME, action);
  }

  /** Bots play to the end at once. Only for a player who is already out. */
  finish(): void {
    if (!this.#state.out.includes(ME)) return;
    while (!this.#state.result) {
      const move = this.#botMove();
      if (!move) return;
      const step = applyAction(this.#state, move.player, move.action);
      if (!step.ok) return;
      this.#state = step.state;
    }
    this.#publish([{ type: 'over', result: this.#state.result }], 0);
  }

  /** Nobody loses time while the app is hidden. */
  pause(): void {
    if (this.#paused || this.#closed) return;
    this.#paused = true;
    this.#stopTimers();
    if (this.#clock) {
      const left = Math.max(0, this.#deadline - Date.now());
      this.#clock = { ...this.#clock, left: Math.min(left, this.#clock.total), running: false };
    }
    this.#send([]);
  }

  resume(): void {
    if (!this.#paused || this.#closed) return;
    this.#paused = false;
    if (this.#clock) {
      this.#clock = { ...this.#clock, running: true };
      this.#startClock(this.#clock.left);
    }
    this.#planBot(0);
    this.#send([]);
  }

  close(): void {
    this.#closed = true;
    this.#stopTimers();
  }

  #act(player: number, action: Action): Reason | null {
    if (this.#closed) return 'GAME_OVER';
    const step = applyAction(this.#state, player, action);
    if (!step.ok) return step.reason;
    this.#state = step.state;
    const ended = step.events.some(({ type }) => type === 'beaten' || type === 'took');
    this.#publish(step.events, ended ? BOUT_END : 0);
    return null;
  }

  #publish(events: GameEvent[], delay: number): void {
    this.#updateClock(delay / this.#speed);
    this.#planBot(delay);
    this.#send(events);
  }

  #send(events: GameEvent[]): void {
    this.#onUpdate({ view: viewFor(this.#state, ME), events, clock: this.#clock });
  }

  #stopTimers(): void {
    clearTimeout(this.#botTimer);
    clearTimeout(this.#clockTimer);
  }

  /** Any bot that wants to move, in a random order. */
  #botMove(): { player: number; action: Action } | null {
    const moves = this.#state.hands.flatMap((_, player) => {
      if (player === ME) return [];
      const action = chooseAction(viewFor(this.#state, player));
      return action ? [{ player, action }] : [];
    });
    return moves[this.#random(Math.max(1, moves.length))] ?? null;
  }

  #planBot(delay: number): void {
    clearTimeout(this.#botTimer);
    if (this.#paused) return;
    const move = this.#botMove();
    if (!move) return;
    const follows = move.action.type === 'pass' && this.#state.passed.includes(true);
    const think = delay + (follows ? PASS_TOO : THINK + this.#random(THINK_MORE));
    this.#botTimer = setTimeout(() => this.#act(move.player, move.action), think / this.#speed);
  }

  /** A new card on the table or another kind of decision starts the time again. A pass does not. */
  #updateClock(delay: number): void {
    const { attacker, defender, taking, table, moves, bout, result } = this.#state;
    const waiting = waitingFor(this.#state);
    const throwing = table.length > 0 && !waiting.includes(defender);
    const key = [bout, moves, taking, throwing, throwing ? '' : [attacker, defender]].join();
    if (result) {
      this.#clock = null;
      clearTimeout(this.#clockTimer);
      return;
    }
    if (key === this.#clockKey) return;
    this.#clockKey = key;
    const total = throwing ? THROW_TIME : MOVE_TIME;
    this.#clock = { id: (this.#clock?.id ?? 0) + 1, total, left: total, running: !this.#paused };
    if (!this.#paused) this.#startClock(total + delay);
  }

  #startClock(left: number): void {
    clearTimeout(this.#clockTimer);
    this.#deadline = Date.now() + left;
    this.#clockTimer = setTimeout(() => this.#timeIsOver(), left);
  }

  #timeIsOver(): void {
    const { bout } = this.#state;
    for (const player of waitingFor(this.#state)) {
      if (this.#state.bout !== bout) return;
      const action = timeoutAction(this.#state, player);
      if (action) this.#act(player, action);
    }
  }
}
