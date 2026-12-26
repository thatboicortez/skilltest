import { FREE_BACKS, PAID_BACKS, type BackKind } from '../data/backs.ts';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { CheckIcon } from '../ui/art.tsx';
import { CardBack } from '../ui/CardBack.tsx';
import { BackButton, TopBar } from '../ui/TopBar.tsx';

export function Decks() {
  const chosen = useApp((state) => state.profile.back);
  return (
    <main className="screen">
      <div className="scroll padded decks">
        <TopBar title={ru.cardBacks} />
        <div className="deck-now">
          <span className="two-backs">
            <CardBack />
            <CardBack />
          </span>
          <p>
            <strong>{ru.backNames[chosen]}</strong>
            <span className="hint">{ru.onTable}</span>
          </p>
        </div>
        <h2>{ru.freeBacks}</h2>
        <div className="shelf">
          {FREE_BACKS.map((back) => (
            <BackTile
              key={back}
              back={back}
              chosen={chosen === back}
              onPress={() => actions.changeProfile({ back })}
            />
          ))}
        </div>
        <h2>{ru.paidBacks}</h2>
        <div className="shelf">
          {PAID_BACKS.map((back) => (
            <BackTile key={back} back={back} price={ru.price} onPress={() => actions.look(back)} />
          ))}
        </div>
        <button type="button" className="link" onClick={() => actions.notice(ru.later.buy)}>
          {ru.restore}
        </button>
      </div>
    </main>
  );
}

interface BackTileProps {
  back: BackKind;
  chosen?: boolean;
  price?: string;
  onPress: () => void;
}

function BackTile({ back, chosen, price, onPress }: BackTileProps) {
  return (
    <button type="button" className="back-tile" aria-pressed={chosen} onClick={onPress}>
      <span className="back-frame">
        <CardBack kind={back} />
        {chosen && (
          <span className="back-check">
            <CheckIcon />
          </span>
        )}
      </span>
      <strong>{ru.backNames[back]}</strong>
      {price && <span className="hint">{price}</span>}
    </button>
  );
}

export function BuyBack() {
  const back = useApp((state) => state.shopBack);
  return (
    <main className="screen buy">
      <div className="buy-stage">
        <BackButton />
        <span className="two-backs">
          <CardBack kind={back} />
          <CardBack kind={back} />
        </span>
      </div>
      <div className="buy-about">
        <h1>{ru.backNames[back]}</h1>
        <p>{ru.paidAbout}</p>
      </div>
      <button
        type="button"
        className="button flame large bottom"
        onClick={() => actions.notice(ru.later.buy)}
      >
        {ru.buyFor}
      </button>
    </main>
  );
}
