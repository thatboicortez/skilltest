import { COLOR } from '../ui/colors.ts';

export const FACES = [
  'cap',
  'glasses',
  'angry',
  'wink',
  'sleepy',
  'shock',
  'stache',
  'fringe',
] as const;
export type FaceKind = (typeof FACES)[number];

export const FACE_COLORS = ['yellow', 'blue', 'bone', 'mint', 'pink', 'lilac'] as const;
export type FaceColor = (typeof FACE_COLORS)[number];

export interface Person {
  id: string;
  name: string;
  face: FaceKind | 'bot';
  color: FaceColor | 'bot';
}

export const MY_ID = 'me';
export const isBot = (person: Person): boolean => person.face === 'bot';
export const colorOf = (person: Person): string => COLOR[person.color];

export const bot = (n: number, name: string): Person => ({
  id: `bot${n}`,
  name,
  face: 'bot',
  color: 'bot',
});

const friend = (id: string, name: string, face: FaceKind, color: FaceColor): Person => ({
  id,
  name,
  face,
  color,
});

/** Examples for the test version. In stage 3 real friends come from the server. */
export const FRIENDS = {
  max: friend('max', 'Макс', 'cap', 'yellow'),
  lena: friend('lena', 'Лена', 'glasses', 'blue'),
  dima: friend('dima', 'Дима', 'angry', 'bone'),
  olya: friend('olya', 'Оля', 'fringe', 'pink'),
  taras: friend('taras', 'Тарас', 'stache', 'mint'),
};
