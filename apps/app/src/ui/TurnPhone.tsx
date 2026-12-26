import { ru } from '../locales/ru.ts';

/** Shown by the styles, only on a phone that lies on its side. */
export const TurnPhone = () => (
  <p className="turn-phone">
    <svg aria-hidden="true" viewBox="0 0 48 48">
      <rect x="15" y="5" width="18" height="34" rx="4" />
      <path d="M22 34h4M5 30a20 20 0 0 0 12 13M43 18A20 20 0 0 0 31 5" />
    </svg>
    {ru.turnPhone}
  </p>
);
