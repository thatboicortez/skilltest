import { rankOf, suitOf, type PlayerView } from '@durak/engine';
import type { Layout } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { CardBack, isRed, SuitIcon } from './art.tsx';

export function Stock({ view, place }: { view: PlayerView; place: Layout['stock'] }) {
  const { trump, trumpCard, deckCount } = view;
  const { x, y, scale } = place;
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
            {deckCount > 2 && <span className="stock-under" />}
            {deckCount > 1 && (
              <span className="stock-back">
                <CardBack />
              </span>
            )}
          </>
        ) : (
          <span className={`stock-suit ${trump === 'h' || trump === 'd' ? 'card-red' : ''}`}>
            <SuitIcon suit={trump} />
          </span>
        )}
      </div>
      <div
        className="stock-text"
        style={{
          left: x + (deckCount > 1 ? 122 : deckCount === 1 ? 90 : 54) * scale,
          top: y + 35 * scale,
        }}
      >
        <strong>{ru.trump(trump)}</strong>
        <span>{deckCount > 0 ? ru.inDeck(deckCount) : ru.deckEmpty}</span>
      </div>
    </>
  );
}
