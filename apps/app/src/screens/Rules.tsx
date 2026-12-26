import type { Card } from '@durak/engine';
import type { ReactNode } from 'react';
import { ru, type RulesPicture } from '../locales/ru.ts';
import { CardFace } from '../ui/art.tsx';
import { TopBar } from '../ui/TopBar.tsx';

const Pair = ({ attack, defense, label }: { attack: Card; defense: Card; label: string }) => (
  <figure>
    <span className="rules-pair">
      <CardFace card={attack} compact dim />
      <CardFace card={defense} compact />
    </span>
    <figcaption>{label}</figcaption>
  </figure>
);

const PICTURES: Record<RulesPicture, ReactNode> = {
  beat: (
    <div className="rules-picture">
      <Pair attack="7s" defense="10s" label={ru.rules.sameSuit} />
      <Pair attack="Ks" defense="6d" label={ru.rules.byTrump} />
    </div>
  ),
  transfer: (
    <div className="rules-picture">
      <figure>
        <span className="rules-row">
          <CardFace card="7h" compact />
          <CardFace card="7c" compact />
          <svg aria-hidden="true" viewBox="0 0 40 34" className="mode-arrow">
            <path d="M4 17h30M23 6l11 11-11 11" />
          </svg>
        </span>
        <figcaption>{ru.rules.toNext}</figcaption>
      </figure>
    </div>
  ),
};

/** How to play durak, in simple words. */
export function Rules() {
  return (
    <main className="screen">
      <div className="scroll padded rules">
        <TopBar title={ru.rules.title} />
        <p className="rules-intro">{ru.rules.intro}</p>
        <div className="rules-sections">
          {ru.rules.sections.map(({ title, picture, lines }) => (
            <section key={title}>
              <h2>{title}</h2>
              {picture && PICTURES[picture]}
              <ul>
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
