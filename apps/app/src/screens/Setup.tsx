import type { Card, Mode } from '@durak/engine';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { BackIcon, CardFace } from '../ui/art.tsx';

const PICTURE: Record<Mode, Card[]> = { throwIn: ['7h', '7c', '7s'], transfer: ['7h', '7d'] };

export function Setup() {
  const { players, mode, fiveInFirstBout } = useApp((state) => state.config);
  return (
    <main className="screen setup">
      <header className="top-bar">
        <button type="button" className="round" aria-label={ru.back} onClick={actions.home}>
          <BackIcon />
        </button>
        <h1>{ru.newGame}</h1>
        <span />
      </header>

      <div className="setup-body">
        <fieldset>
          <legend>{ru.mode}</legend>
          <div className="modes">
            {(['throwIn', 'transfer'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className="mode"
                aria-pressed={mode === value}
                onClick={() => actions.configure({ mode: value })}
              >
                <span className={`mode-cards mode-${value}`}>
                  {PICTURE[value].map((card) => (
                    <CardFace key={card} card={card} compact />
                  ))}
                  {value === 'transfer' && (
                    <svg aria-hidden="true" viewBox="0 0 40 34" className="mode-arrow">
                      <path d="M4 17h30M23 6l11 11-11 11" />
                    </svg>
                  )}
                </span>
                <strong>{ru.modes[value].name}</strong>
                <span className="mode-about">{ru.modes[value].about}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>{ru.players}</legend>
          <div className="counts">
            {[2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={players === count}
                onClick={() => actions.configure({ players: count })}
              >
                {count}
              </button>
            ))}
          </div>
          <p className="hint">{ru.playersAbout(players - 1)}</p>
        </fieldset>

        <button
          type="button"
          role="switch"
          aria-checked={fiveInFirstBout}
          className="switch"
          onClick={() => actions.configure({ fiveInFirstBout: !fiveInFirstBout })}
        >
          <span>
            <strong>{ru.fiveInFirstBout}</strong>
            <span className="hint">{ru.fiveInFirstBoutAbout}</span>
          </span>
          <span className="switch-track" />
        </button>
      </div>

      <button type="button" className="button flame large" onClick={actions.start}>
        {ru.start}
      </button>
    </main>
  );
}
