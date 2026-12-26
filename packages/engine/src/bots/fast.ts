/* eslint-disable @typescript-eslint/no-non-null-assertion -- typed arrays of a fixed size */
import { RANKS, strengthOf, suitOf, SUITS, type Card, type Suit } from '../cards.ts';
import type { Action, GameState } from '../types.ts';

/**
 * The same rules as in `applyAction`, on numbers instead of objects: the strong bot plays
 * thousands of games in its head before one move. `fast.test.ts` compares both after every move.
 *
 * A card is suit * 9 + strength, the trump suit is always the last one. A hand is two sets of bits.
 */
export const RANK_COUNT = RANKS.length;
const TRUMPS = 27;
const SUIT_BITS = 0b111_111_111;
/** The lowest card of the three plain suits. */
const ONE_RANK = 1 | (1 << 9) | (1 << 18);
const MAX_PLAYERS = 6;

/** A move is one number: the kind, then a pair or a set of suits, then a card or a rank. */
export const LEAD = 0;
export const THROW = 1;
export const DEFEND = 2;
export const TRANSFER = 3;
export const TAKE = 4;
export const PASS = 5;
const move = (kind: number, middle = 0, low = 0): number => (kind << 10) | (middle << 6) | low;
export const kindOf = (code: number): number => code >> 10;
const middleOf = (code: number): number => (code >> 6) & 15;
const lowOf = (code: number): number => code & 63;

export function bitCount(bits: number): number {
  let count = 0;
  for (let rest = bits; rest !== 0; rest &= rest - 1) count++;
  return count;
}
const lowestBit = (bits: number): number => 31 - Math.clz32(bits & -bits);
const inEverySuit = (ranks: number): number => ranks | (ranks << 9) | (ranks << 18);

export class FastGame {
  players = 0;
  transfers = false;
  /** Five cards in the bout that is played now. */
  five = false;
  readonly plain = new Int32Array(MAX_PLAYERS);
  readonly trump = new Int32Array(MAX_PLAYERS);
  readonly deck = new Uint8Array(36);
  /** The next card of the deck, and where the deck ends. */
  top = 0;
  end = 0;
  readonly attacks = new Uint8Array(MAX_PLAYERS);
  /** -1 is an open attack. */
  readonly defenses = new Int8Array(MAX_PLAYERS);
  pairs = 0;
  open = 0;
  /** Ranks on the table, as bits. */
  ranks = 0;
  attacker = 0;
  defender = 0;
  taking = false;
  /** Sets of players, as bits. */
  passed = 0;
  out = 0;
  limit = 0;
  moves = 0;
  readonly lastPlayed = new Int32Array(MAX_PLAYERS);
  over = false;
  /** -1 is nobody. */
  winner = -1;
  fool = -1;

  copy(from: FastGame): this {
    this.players = from.players;
    this.transfers = from.transfers;
    this.five = from.five;
    this.plain.set(from.plain);
    this.trump.set(from.trump);
    this.deck.set(from.deck);
    this.top = from.top;
    this.end = from.end;
    this.attacks.set(from.attacks);
    this.defenses.set(from.defenses);
    this.pairs = from.pairs;
    this.open = from.open;
    this.ranks = from.ranks;
    this.attacker = from.attacker;
    this.defender = from.defender;
    this.taking = from.taking;
    this.passed = from.passed;
    this.out = from.out;
    this.limit = from.limit;
    this.moves = from.moves;
    this.lastPlayed.set(from.lastPlayed);
    this.over = from.over;
    this.winner = from.winner;
    this.fool = from.fool;
    return this;
  }

  count(player: number): number {
    return bitCount(this.plain[player]!) + bitCount(this.trump[player]!);
  }

  isEmpty(player: number): boolean {
    return (this.plain[player]! | this.trump[player]!) === 0;
  }

  isOut(player: number): boolean {
    return (this.out & (1 << player)) !== 0;
  }

  nextAfter(player: number): number {
    let seat = player;
    do seat = seat + 1 === this.players ? 0 : seat + 1;
    while (this.isOut(seat));
    return seat;
  }

  add(player: number, card: number): void {
    if (card >= TRUMPS) this.trump[player]! |= 1 << (card - TRUMPS);
    else this.plain[player]! |= 1 << card;
  }

  /** The players who may throw in are asked one by one, the lead attacker first. */
  toMove(): number {
    if (this.pairs === 0) return this.attacker;
    if (this.open > 0 && !this.taking) return this.defender;
    return this.nextToPass();
  }

  private nextToPass(): number {
    let player = this.attacker;
    for (let i = 0; i < this.players; i++) {
      const asked = player !== this.defender && ((this.passed | this.out) & (1 << player)) === 0;
      if (asked && !this.isEmpty(player)) return player;
      player = player + 1 === this.players ? 0 : player + 1;
    }
    return -1;
  }

  private play(player: number, card: number): void {
    if (card >= TRUMPS) this.trump[player]! &= ~(1 << (card - TRUMPS));
    else this.plain[player]! &= ~(1 << card);
    this.ranks |= 1 << (card % RANK_COUNT);
    this.lastPlayed[player] = ++this.moves;
    this.passed = 0;
  }

  private attackWith(player: number, card: number): void {
    this.play(player, card);
    this.attacks[this.pairs] = card;
    this.defenses[this.pairs] = -1;
    this.pairs++;
    this.open++;
  }

  /** The move must be legal. */
  apply(player: number, code: number): void {
    switch (kindOf(code)) {
      case LEAD:
        for (let suit = 0; suit < 4; suit++) {
          if (middleOf(code) & (1 << suit)) this.attackWith(player, suit * 9 + lowOf(code));
        }
        break;
      case THROW:
        this.attackWith(player, lowOf(code));
        break;
      case DEFEND:
        this.play(player, lowOf(code));
        this.defenses[middleOf(code)] = lowOf(code);
        this.open--;
        break;
      case TRANSFER:
        this.limit = this.boutLimit(this.nextAfter(player));
        this.attackWith(player, lowOf(code));
        this.attacker = player;
        this.defender = this.nextAfter(player);
        break;
      case TAKE:
        this.taking = true;
        break;
      case PASS:
        this.passed |= 1 << player;
        break;
    }
    if ((this.taking || this.open === 0) && this.nextToPass() < 0) this.finishBout();
  }

  private boutLimit(defender: number): number {
    return Math.min(this.five ? 5 : 6, this.count(defender));
  }

  private finishBout(): void {
    const { defender, taking } = this;
    if (taking) {
      for (let i = 0; i < this.pairs; i++) {
        this.add(defender, this.attacks[i]!);
        if (this.defenses[i]! >= 0) this.add(defender, this.defenses[i]!);
      }
    }
    this.pairs = 0;
    this.open = 0;
    this.ranks = 0;
    this.taking = false;
    this.passed = 0;

    if (this.top < this.end) {
      for (let i = 0; i < this.players; i++) {
        const player = (this.attacker + i) % this.players;
        if (player !== defender) this.draw(player);
      }
      this.draw(defender);
    }
    if (this.top === this.end) this.leave();
    if (this.over) return;

    this.attacker = !taking && !this.isOut(defender) ? defender : this.nextAfter(defender);
    this.defender = this.nextAfter(this.attacker);
    this.five = false;
    this.limit = this.boutLimit(this.defender);
  }

  private draw(player: number): void {
    if (this.isOut(player)) return;
    for (let count = this.count(player); count < 6 && this.top < this.end; count++) {
      this.add(player, this.deck[this.top++]!);
    }
  }

  private leave(): void {
    let first = -1;
    let left = 0;
    let last = -1;
    const hadWinner = this.out !== 0;
    for (let player = 0; player < this.players; player++) {
      if (this.isOut(player)) continue;
      if (this.isEmpty(player)) {
        this.out |= 1 << player;
        if (first < 0 || this.lastPlayed[player]! < this.lastPlayed[first]!) first = player;
      } else {
        left++;
        last = player;
      }
    }
    if (!hadWinner && first >= 0) this.winner = first;
    if (left > 1) return;
    this.over = true;
    this.fool = last;
    if (last < 0 && this.players === 2) this.winner = -1;
  }

  /**
   * Moves worth a thought, the cheapest first. The defender answers the attacks one by one:
   * their order changes nothing, nobody throws in before all of them are beaten.
   */
  options(player: number, list: number[]): number[] {
    list.length = 0;
    const plain = this.plain[player]!;
    const trump = this.trump[player]!;
    if (this.pairs === 0) {
      this.leads(plain, trump, list);
    } else if (player === this.defender) {
      this.answers(plain, trump, list);
    } else {
      list.push(move(PASS));
      if (this.pairs < this.limit) {
        eachCard(plain & inEverySuit(this.ranks), trump & this.ranks, (card) =>
          list.push(move(THROW, 0, card)),
        );
      }
    }
    return list;
  }

  private leads(plain: number, trump: number, list: number[]): void {
    for (let rank = 0; rank < RANK_COUNT; rank++) {
      const suits = suitsOf(plain, trump, rank);
      for (let set = 1; set <= suits; set++) {
        if ((set & suits) === set && bitCount(set) <= this.limit) list.push(move(LEAD, set, rank));
      }
    }
  }

  private answers(plain: number, trump: number, list: number[]): void {
    if (this.transfers && this.open === this.pairs) {
      const rank = 1 << (this.attacks[0]! % RANK_COUNT);
      if (this.pairs + 1 <= this.boutLimit(this.nextAfter(this.defender))) {
        eachCard(plain & inEverySuit(rank), trump & rank, (card) =>
          list.push(move(TRANSFER, 0, card)),
        );
      }
    }
    const pair = this.hardestAttack();
    const against = this.attacks[pair]!;
    eachCard(plain & higherPlain(against), trump & higherTrumps(against), (card) =>
      list.push(move(DEFEND, pair, card)),
    );
    list.push(move(TAKE));
  }

  /** Trumps first, then the highest rank. */
  private hardestAttack(): number {
    let hardest = -1;
    let most = -1;
    for (let i = 0; i < this.pairs; i++) {
      if (this.defenses[i]! >= 0) continue;
      const card = this.attacks[i]!;
      const cost = card >= TRUMPS ? card : card % RANK_COUNT;
      if (cost > most) {
        most = cost;
        hardest = i;
      }
    }
    return hardest;
  }

  /** A quick sensible move: like the medium bot, for the games the strong bot plays in its head. */
  quickMove(player: number): number {
    const plain = this.plain[player]!;
    const trump = this.trump[player]!;
    if (this.pairs === 0) return this.quickLead(plain, trump);
    if (player === this.defender) return this.quickAnswer(player, plain, trump);
    return this.quickThrow(player, plain, trump);
  }

  private quickLead(plain: number, trump: number): number {
    for (let rank = 0; plain !== 0 && rank < RANK_COUNT; rank++) {
      let suits = suitsOf(plain, 0, rank);
      if (suits === 0) continue;
      while (bitCount(suits) > this.limit) suits &= suits - 1;
      return move(LEAD, suits, rank);
    }
    return move(LEAD, 8, lowestBit(trump));
  }

  private quickAnswer(player: number, plain: number, trump: number): number {
    if (this.transfers && this.open === this.pairs) {
      const same = plain & inEverySuit(1 << (this.attacks[0]! % RANK_COUNT));
      if (same !== 0 && this.pairs + 1 <= this.boutLimit(this.nextAfter(player))) {
        return move(TRANSFER, 0, lowestBit(same));
      }
    }
    const early = this.end - this.top > 6 && this.pairs <= 2;
    const pair = this.hardestAttack();
    let first = -1;
    // Every open attack needs its own card.
    for (let i = 0; i < this.pairs; i++) {
      const at = i === 0 ? pair : i <= pair ? i - 1 : i;
      if (this.defenses[at]! >= 0) continue;
      const against = this.attacks[at]!;
      const cheap = plain & higherPlain(against);
      const dear = trump & higherTrumps(against);
      let card: number;
      if (cheap !== 0) {
        card = lowestBit(cheap);
        plain &= ~(1 << card);
      } else if (dear !== 0 && !(early && lowestBit(dear) >= 6)) {
        card = TRUMPS + lowestBit(dear);
        trump &= ~(1 << (card - TRUMPS));
      } else {
        return move(TAKE);
      }
      if (first < 0) first = card;
    }
    return move(DEFEND, pair, first);
  }

  private quickThrow(player: number, plain: number, trump: number): number {
    if (this.pairs >= this.limit) return move(PASS);
    const noDeck = this.top === this.end;
    const match = plain & inEverySuit(this.ranks);
    for (let rank = 0; match !== 0 && rank < (noDeck ? RANK_COUNT : 6); rank++) {
      const same = match & (ONE_RANK << rank);
      if (same !== 0) return move(THROW, 0, lowestBit(same));
    }
    const last = trump & this.ranks;
    if (noDeck && last !== 0 && this.count(player) === 1) {
      return move(THROW, 0, TRUMPS + lowestBit(last));
    }
    return move(PASS);
  }
}

const suitsOf = (plain: number, trump: number, rank: number): number =>
  ((plain >> rank) & 1) |
  (((plain >> (rank + 9)) & 1) << 1) |
  (((plain >> (rank + 18)) & 1) << 2) |
  (((trump >> rank) & 1) << 3);

/** Cards of the hand that beat it: of the same plain suit, and trumps. */
function higherPlain(card: number): number {
  if (card >= TRUMPS) return 0;
  const start = card - (card % RANK_COUNT);
  return (SUIT_BITS << start) & ~((2 << card) - 1);
}
const higherTrumps = (card: number): number =>
  card >= TRUMPS ? SUIT_BITS & ~((2 << (card - TRUMPS)) - 1) : SUIT_BITS;

/** Plain cards from the lowest rank, then trumps. */
function eachCard(plain: number, trump: number, use: (card: number) => void): void {
  for (let rank = 0; rank < RANK_COUNT; rank++) {
    for (let bits = plain & (ONE_RANK << rank); bits !== 0; bits &= bits - 1) use(lowestBit(bits));
  }
  for (let bits = trump; bits !== 0; bits &= bits - 1) use(TRUMPS + lowestBit(bits));
}

/** Suits in the order of a fast game: the trump suit is the last. */
const suitOrder = (trump: Suit): Suit[] => [...SUITS.filter((suit) => suit !== trump), trump];

export function numberOf(card: Card, trump: Suit): number {
  return suitOrder(trump).indexOf(suitOf(card)) * RANK_COUNT + strengthOf(card);
}

export function cardOf(number: number, trump: Suit): Card {
  const suit = suitOrder(trump)[Math.floor(number / RANK_COUNT)]!;
  return `${RANKS[number % RANK_COUNT]!}${suit}`;
}

export function fastFrom(state: GameState): FastGame {
  const game = new FastGame();
  const toNumber = (card: Card): number => numberOf(card, state.trump);
  game.players = state.config.players;
  game.transfers = state.config.mode === 'transfer';
  game.five = state.bout === 1 && state.config.fiveInFirstBout;
  state.hands.forEach((hand, player) => hand.forEach((card) => game.add(player, toNumber(card))));
  state.deck.forEach((card, i) => (game.deck[i] = toNumber(card)));
  game.end = state.deck.length;
  for (const { attack, defense } of state.table) {
    game.attacks[game.pairs] = toNumber(attack);
    game.defenses[game.pairs] = defense ? toNumber(defense) : -1;
    game.ranks |= 1 << strengthOf(attack);
    if (defense) game.ranks |= 1 << strengthOf(defense);
    else game.open++;
    game.pairs++;
  }
  game.attacker = state.attacker;
  game.defender = state.defender;
  game.taking = state.taking;
  state.passed.forEach((passed, player) => (game.passed |= Number(passed) << player));
  for (const player of state.out) game.out |= 1 << player;
  game.winner = state.out[0] ?? -1;
  game.limit = state.limit;
  game.moves = state.moves;
  state.lastPlayed.forEach((when, player) => (game.lastPlayed[player] = when));
  return game;
}

export function actionOf(code: number, game: FastGame, trump: Suit): Action {
  const card = cardOf(lowOf(code), trump);
  switch (kindOf(code)) {
    case LEAD: {
      const suits = [0, 1, 2, 3].filter((suit) => middleOf(code) & (1 << suit));
      return { type: 'attack', cards: suits.map((suit) => cardOf(suit * 9 + lowOf(code), trump)) };
    }
    case THROW:
      return { type: 'throw', card };
    case DEFEND:
      return { type: 'defend', against: cardOf(game.attacks[middleOf(code)]!, trump), card };
    case TRANSFER:
      return { type: 'transfer', card };
    case TAKE:
      return { type: 'take' };
    default:
      return { type: 'pass' };
  }
}
