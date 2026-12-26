import type { Action, RandomInt } from '../types.ts';
import type { PlayerView } from '../view.ts';
import type { Memory } from './memory.ts';
import { simpleMove } from './simple.ts';
import { FULL_EFFORT, strongMove, type Effort } from './strong.ts';
import { weakMove } from './weak.ts';

export const BOT_LEVELS = ['low', 'medium', 'high'] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

/** The medium bot sometimes moves like a beginner, in percent. */
const SLIPS = 30;

/**
 * A strong bot that is going to lose can pass the same cards round for ever. A usual game has up
 * to 30 bouts. After this many it moves like the medium one, and the game ends.
 */
const LONG_GAME = 50;

export interface BotOptions {
  level: BotLevel;
  /** What was on the table before. Only the strong bot uses it. */
  memory: Memory;
  random: RandomInt;
  effort?: Effort;
}

/** The move of a bot, null means that it waits. It knows only what its player may know. */
export function chooseAction(view: PlayerView, options: BotOptions): Action | null {
  const { memory, random, effort = FULL_EFFORT } = options;
  const level = view.bout > LONG_GAME ? 'medium' : options.level;
  switch (level) {
    case 'low':
      return weakMove(view, random);
    case 'medium':
      return view.legal.length > 1 && random(100) < SLIPS
        ? weakMove(view, random)
        : simpleMove(view);
    case 'high':
      return strongMove(view, memory, random, effort);
  }
}
