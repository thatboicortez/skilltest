import { canPass, canTake } from '../game/controls.ts';
import type { Frame } from '../game/frames.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { nameOf } from './names.ts';

/** On the lower edge of the table: how the bout goes, and the only buttons of the game. */
export function TableEdge({ frame, top }: { frame: Frame; top: number }) {
  const status = useStatus(frame);
  const button = buttonFor(frame);
  return (
    <div className="table-edge" style={{ top }}>
      {status && (
        <p key={status.text} role="status" className={`bout-status ${status.kind}`}>
          {status.text}
        </p>
      )}
      {button && (
        <button type="button" className="button flame edge-button" onClick={button.press}>
          {button.label}
        </button>
      )}
    </div>
  );
}

function buttonFor({ view }: Frame): { label: string; press: () => void } | null {
  if (!view.result && view.out.includes(ME)) return { label: ru.skip, press: actions.skipToEnd };
  if (canTake(view)) return { label: ru.take, press: () => actions.send({ type: 'take' }) };
  if (canPass(view)) return { label: ru.pass, press: () => actions.send({ type: 'pass' }) };
  return null;
}

function useStatus({ view, outcome }: Frame): { kind: string; text: string } | null {
  const seats = useApp((state) => state.table.seats);
  const taker = outcome?.type === 'took' ? outcome.player : view.taking ? view.defender : null;
  if (taker !== null) {
    const text = taker === ME ? ru.youTake : ru.takes(nameOf(seats[taker]));
    return { kind: 'taking', text };
  }
  if (outcome) return { kind: 'beaten', text: ru.pass };
  const beaten = view.table.length > 0 && view.table.every(({ defense }) => defense);
  return beaten ? { kind: 'beaten', text: ru.allBeaten } : null;
}
