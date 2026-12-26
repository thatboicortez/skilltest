import { rankOf, suitOf, type PlayerView } from '@durak/engine';
import type { Layout } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { isRed, SuitIcon } from './art.tsx';
import { CardBack } from './CardBack.tsx';

interface Props {
  view: PlayerView;
  place: Layout['stock'];
  unit: number;
}

export function Stock({ view, place, unit }: Props) {
  const { trump, trumpCard, deckCount } = view;
  const { x, y, scale, textBelow } = place;
  const width = deckCount > 1 ? 122 : deckCount === 1 ? 90 : 54;
  const height = deckCount > 0 ? 72 : 56;
  return (
    <>
      <div className="stock" style={{ left: x, top: y, scale: String(scale) }}>
        {trumpCard ? (
          <>
            <span
              className={`stock-trump ${isRed(trumpCard) ? 'card-red' : ''} ${deckCount === 1 ? 'alone' : ''}`}
            >
              {rankOf(trumpCard)}
              <SuitIcon suit={suitOf(trumpCard)} />
            </span>
            {deckCount > 2 && <CardBack className="stock-back stock-under" />}
            {deckCount > 1 && <CardBack className="stock-back" />}
          </>
        ) : (
          <span className={`stock-suit ${trump === 'h' || trump === 'd' ? 'card-red' : ''}`}>
            <SuitIcon suit={trump} />
          </span>
        )}
      </div>
      <div
        className="stock-text"
        style={
          textBelow
            ? { left: x, top: y + (height * scale + 29) * unit }
            : { left: x + width * scale * unit, top: y + 35 * scale * unit }
        }
      >
        <strong>{ru.trump(trump)}</strong>
        <span>{deckCount > 0 ? ru.inDeck(deckCount) : ru.deckEmpty}</span>
      </div>
    </>
  );
}
