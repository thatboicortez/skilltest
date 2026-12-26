import { BOT_LEVELS, type Card, type Mode } from '@durak/engine';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { CardFace } from './art.tsx';

const PICTURE: Record<Mode, Card[]> = { throwIn: ['7h', '7c', '7s'], transfer: ['7h', '7d'] };

export function ModeChoice() {
  const mode = useApp((state) => state.config.mode);
  return (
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
  );
}

export function PlayersChoice({ hint }: { hint?: string }) {
  const players = useApp((state) => state.config.players);
  return (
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
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  );
}

export function LevelChoice() {
  const level = useApp((state) => state.botLevel);
  return (
    <fieldset>
      <legend>{ru.botLevel}</legend>
      <div className="counts levels">
        {BOT_LEVELS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={level === value}
            onClick={() => actions.chooseLevel(value)}
          >
            {ru.botLevels[value]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

interface SwitchProps {
  label: string;
  about: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export function Switch({ label, about, on, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="switch"
      onClick={() => onChange(!on)}
    >
      <span>
        <strong>{label}</strong>
        <span className="hint">{about}</span>
      </span>
      <span className="switch-track" />
    </button>
  );
}

export function FiveInFirstBout() {
  const on = useApp((state) => state.config.fiveInFirstBout);
  return (
    <Switch
      label={ru.fiveInFirstBout}
      about={ru.fiveInFirstBoutAbout}
      on={on}
      onChange={(fiveInFirstBout) => actions.configure({ fiveInFirstBout })}
    />
  );
}
