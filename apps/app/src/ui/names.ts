import { MY_ID, type Person } from '../data/people.ts';
import { ru } from '../locales/ru.ts';

export const nameOf = (person: Person | undefined): string =>
  !person ? '' : person.id === MY_ID ? ru.you : person.name;
