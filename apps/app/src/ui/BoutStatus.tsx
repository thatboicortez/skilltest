import type { Frame } from '../game/frames.ts';
import { ru } from '../locales/ru.ts';
import { ME } from '../store.ts';
import { nameOf } from './names.ts';

/** Says how the bout goes: everything is beaten or somebody takes the cards. */
export function BoutStatus({ frame, top }: { frame: Frame; top: number }) {
  const { view, outcome } = frame;
  const status = () => {
    const taker = outcome?.type === 'took' ? outcome.player : view.taking ? view.defender : null;
    if (taker !== null) {
      const text = taker === ME ? ru.youTake : ru.takes(nameOf(taker, view.config.players));
      return { kind: 'taking', text };
    }
    if (outcome) return { kind: 'beaten', text: ru.pass };
    const beaten = view.table.length > 0 && view.table.every(({ defense }) => defense);
    return beaten ? { kind: 'beaten', text: ru.allBeaten } : null;
  };
  const now = status();
  if (!now) return null;
  return (
    <p key={now.text} role="status" className={`bout-status ${now.kind}`} style={{ top }}>
      {now.text}
    </p>
  );
}
