import type { ReactNode } from 'react';
import { ru } from '../locales/ru.ts';
import { actions } from '../store.ts';
import { BackIcon } from './art.tsx';

export function BackButton() {
  return (
    <button type="button" className="round" aria-label={ru.back} onClick={actions.back}>
      <BackIcon />
    </button>
  );
}

export function TopBar({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="top-bar">
      <BackButton />
      <h1>{title}</h1>
      {right ?? <span />}
    </header>
  );
}
