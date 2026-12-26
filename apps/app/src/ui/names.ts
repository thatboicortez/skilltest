import { ME } from '../game/localTable.ts';
import { ru } from '../locales/ru.ts';

export const nameOf = (seat: number, players: number): string =>
  seat === ME ? ru.you : ru.bot(seat, players - 1);
