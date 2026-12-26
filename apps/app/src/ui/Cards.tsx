import { byCost, SUITS, suitOf, type Card, type PlayerView } from '@durak/engine';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useRef, useState, type RefObject } from 'react';
import { canTransfer, isRefusal, moveFor, type Near } from '../game/controls.ts';
import { CARD_H, CARD_W, type Layout, type Place } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { CardFace } from './art.tsx';
import { CardBack } from './CardBack.tsx';

const FLY = { duration: 0.22, ease: [0.22, 0.8, 0.3, 1] } as const;
const STAGGER = 0.04;
/** A finger that moved less than this wanted to tap. */
const TAP = 10;
/** The finger is on a card or on the place next to it. */
const TOUCH = 62;

const toStyle = ({ x, y, scale, rotate }: Place, unit: number) => ({
  x: x - (CARD_W * unit) / 2,
  y: y - (CARD_H * unit) / 2,
  scale,
  rotate,
});

const variants = {
  leave: ({ to, unit }: { to: Place; unit: number }) => ({
    ...toStyle(to, unit),
    opacity: 0,
    transition: { ...FLY, duration: 0.45 },
  }),
};

interface Item {
  card: Card;
  place: Place;
  z: number;
  from: Place;
  where: 'hand' | 'attack' | 'defense';
  covered?: boolean;
}

interface Props {
  view: PlayerView;
  layout: Layout;
  board: RefObject<HTMLDivElement | null>;
}

export function Cards({ view, layout, board }: Props) {
  const { leaving, fresh, flights } = useApp();
  const { unit } = layout;
  /** The place where the card in the air will go. */
  const [aim, setAim] = useState<string | null>(null);
  const seatPlace = (player: number): Place => {
    const { centers, top, size } = layout.seat;
    const index = (player - view.me + view.config.players) % view.config.players;
    return { x: centers[index - 1] ?? 0, y: top + size / 2, scale: 0.35, rotate: -8 };
  };
  const mine: Place = {
    x: layout.table.x + layout.table.w / 2,
    y: layout.handTop + 80 * unit,
    scale: 1,
    rotate: 0,
  };
  const away: Place = {
    x: layout.table.x + layout.table.w + CARD_W * unit,
    y: layout.table.y + 60 * unit,
    scale: 0.6,
    rotate: 40,
  };
  const from = (player: number): Place => (player === ME ? mine : seatPlace(player));

  const hand = sortHand(view);
  const arriving = hand.filter((card) => fresh.includes(card));
  const items: Item[] = [];
  view.table.forEach(({ attack, by, defense }, i) => {
    const place = layout.pairs[i];
    if (!place) return;
    const z = 10 + i * 2;
    items.push({
      card: attack,
      place: place.attack,
      z,
      from: from(by),
      where: 'attack',
      covered: defense !== null,
    });
    if (defense) {
      items.push({
        card: defense,
        place: place.defense,
        z: z + 1,
        from: from(view.defender),
        where: 'defense',
      });
    }
  });
  hand.forEach((card, i) => {
    const place = layout.hand[i];
    if (!place) return;
    items.push({
      card,
      place,
      z: 100 + i,
      from: layout.deck,
      where: 'hand',
    });
  });

  // Places for my card: next to every attack that is not beaten, and one more for a transfer.
  const mustBeat = view.defender === ME && !view.taking && view.legal.length > 0;
  const slots: { key: string; place: Place; target?: Near['target'] }[] = [];
  const first = layout.pairs[0]?.attack;
  if (view.table.length === 0 && view.legal.length > 0 && first) {
    slots.push({ key: 'attack', place: first });
  }
  if (mustBeat) {
    view.table.forEach(({ attack, defense }, i) => {
      const place = layout.pairs[i]?.defense;
      if (!defense && place) slots.push({ key: attack, place, target: { attack } });
    });
  }
  const last = layout.pairs[view.table.length]?.attack;
  if (canTransfer(view) && last) {
    slots.push({ key: 'transfer', place: last, target: 'transfer' });
  }

  /** What is under the finger, the closest first. null is not over the table. */
  const nearest = (info: PanInfo): Near[] | null => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return null;
    const x = info.point.x - window.scrollX - box.left;
    const y = info.point.y - window.scrollY - box.top;
    if (y > layout.handTop + 16 * unit) return null;
    return slots
      .flatMap(({ place, target }) =>
        target ? [{ target, distance: Math.hypot(place.x - x, place.y - y) }] : [],
      )
      .sort((a, b) => a.distance - b.distance)
      .map(({ target, distance }) => ({ target, touched: distance < TOUCH * unit }));
  };

  const follow = (card: Card, info: PanInfo) => {
    const near = nearest(info);
    const move = near && moveFor(view, card, near);
    setAim(
      !move || isRefusal(move)
        ? null
        : move.type === 'defend'
          ? move.against
          : move.type === 'throw'
            ? null
            : move.type,
    );
  };
  const drop = (card: Card, info: PanInfo) => {
    setAim(null);
    const near = nearest(info);
    if (near) actions.drop(card, near);
  };

  return (
    <>
      {slots.map(({ key, place }) => (
        <span
          key={key}
          className={`slot ${aim === key ? 'slot-aimed' : ''}`}
          style={place3d(place, unit)}
        >
          {key === 'transfer' && (
            <>
              <svg aria-hidden="true" viewBox="0 0 40 34" className="mode-arrow">
                <path d="M4 17h30M23 6l11 11-11 11" />
              </svg>
              {ru.transfer}
            </>
          )}
        </span>
      ))}
      <AnimatePresence
        custom={{ to: leaving.to === 'discard' ? away : from(leaving.player), unit }}
      >
        {items.map((item) => (
          <TableCard
            key={item.card}
            item={item}
            unit={unit}
            delay={Math.max(0, arriving.indexOf(item.card)) * STAGGER}
            compact={item.place.scale < 0.76}
            onFollow={(info) => follow(item.card, info)}
            onDrop={(info) => drop(item.card, info)}
          />
        ))}
      </AnimatePresence>
      <div key={flights.id} aria-hidden="true">
        {flights.drawn.flatMap(({ player, count }, seat) =>
          Array.from({ length: Math.min(count, 6) }, (_, i) => (
            <motion.div
              key={`${player}-${i}`}
              className="place flight"
              initial={{ ...toStyle(layout.deck, unit), opacity: 1 }}
              animate={{ ...toStyle(seatPlace(player), unit), opacity: 0 }}
              transition={{
                ...FLY,
                delay: i * STAGGER * 2 + seat * STAGGER,
                opacity: { delay: i * STAGGER * 2 + seat * STAGGER + 0.16, duration: 0.08 },
              }}
            >
              <CardBack />
            </motion.div>
          )),
        )}
      </div>
    </>
  );
}

const place3d = (place: Place, unit: number) => {
  const { x, y, scale, rotate } = toStyle(place, unit);
  return { transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scale})` };
};

/** Suits together, trumps on the right. */
function sortHand({ hand, trump }: PlayerView): Card[] {
  const order = byCost(trump);
  const suit = (card: Card) => (suitOf(card) === trump ? 9 : SUITS.indexOf(suitOf(card)));
  return [...hand].sort((a, b) => suit(a) - suit(b) || order(a, b));
}

interface TableCardProps {
  item: Item;
  unit: number;
  compact: boolean;
  delay: number;
  onFollow: (info: PanInfo) => void;
  onDrop: (info: PanInfo) => void;
}

function TableCard({ item, unit, compact, delay, onFollow, onDrop }: TableCardProps) {
  const [dragged, setDragged] = useState(false);
  const moved = useRef(false);
  const { card, place, z, from, where, covered = false } = item;
  const face = <CardFace card={card} selected={dragged} dim={covered} compact={compact} />;
  return (
    <motion.div
      className={`place place-${where}`}
      style={{ zIndex: dragged ? 300 : z }}
      initial={toStyle(from, unit)}
      animate={toStyle(place, unit)}
      exit="leave"
      variants={variants}
      transition={{ ...FLY, delay }}
    >
      {where === 'hand' ? (
        <motion.button
          type="button"
          className="card-button"
          aria-label={ru.cardName(card)}
          drag
          dragSnapToOrigin
          dragMomentum={false}
          dragElastic={1}
          dragTransition={{ bounceStiffness: 700, bounceDamping: 45 }}
          onPointerDown={() => {
            moved.current = false;
          }}
          onDrag={(_, info) => {
            if (!moved.current && Math.hypot(info.offset.x, info.offset.y) < TAP) return;
            moved.current = true;
            setDragged(true);
            onFollow(info);
          }}
          onDragEnd={(_, info) => {
            setDragged(false);
            if (moved.current) onDrop(info);
            // After the click that ends a drag with a mouse. Later clicks can come without a pointer.
            setTimeout(() => (moved.current = false));
          }}
          onClick={(event) => {
            // Enter and Space play the card: a keyboard cannot drag.
            if (event.detail === 0) actions.drop(card);
            else if (!moved.current) actions.tap(card);
          }}
        >
          {face}
        </motion.button>
      ) : (
        <div role="img" aria-label={ru.cardName(card)}>
          {face}
        </div>
      )}
    </motion.div>
  );
}
