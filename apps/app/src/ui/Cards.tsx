import { byCost, SUITS, suitOf, type Card, type PlayerView } from '@durak/engine';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { useRef, useState, type RefObject } from 'react';
import { canPlayCard, defenseOf, movesWith } from '../game/controls.ts';
import { CARD_H, CARD_W, type Layout, type Place } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { CardBack, CardFace, Face } from './art.tsx';

const FLY = { duration: 0.22, ease: [0.22, 0.8, 0.3, 1] } as const;
const STAGGER = 0.04;
/** A finger that moved less than this wanted to tap. */
const TAP = 10;

const toStyle = ({ x, y, scale, rotate }: Place) => ({
  x: x - CARD_W / 2,
  y: y - CARD_H / 2,
  scale,
  rotate,
});

const variants = {
  leave: (to: Place) => ({ ...toStyle(to), opacity: 0, transition: { ...FLY, duration: 0.45 } }),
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
  const { selected, target, leaving, fresh, flights } = useApp();
  const seatPlace = (player: number): Place => {
    const { centers, top, size } = layout.seat;
    const index = (player - view.me + view.config.players) % view.config.players;
    return { x: centers[index - 1] ?? 0, y: top + size / 2, scale: 0.35, rotate: -8 };
  };
  const mine: Place = {
    x: layout.table.x + layout.table.w / 2,
    y: layout.handTop + 80,
    scale: 1,
    rotate: 0,
  };
  const away: Place = {
    x: layout.table.x + layout.table.w + CARD_W,
    y: layout.table.y + 60,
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
    const raised = selected.includes(card);
    items.push({
      card,
      place: raised ? { ...place, y: place.y - 14, rotate: 0 } : place,
      z: 100 + i,
      from: layout.deck,
      where: 'hand',
    });
  });

  // With one open card there is nothing to choose, the slot only shows where the card will go.
  const defense = defenseOf(movesWith(view, selected), target);
  const mustBeat = view.defender === ME && !view.taking;
  const aimed =
    (defense?.type === 'defend' && defense.against) ||
    target ||
    view.table.find((pair) => !pair.defense)?.attack;
  const slot =
    view.table.length === 0
      ? canPlayCard(view) && layout.pairs[0]?.attack
      : mustBeat && layout.pairs[view.table.findIndex(({ attack }) => attack === aimed)]?.defense;

  const drop = (card: Card, info: PanInfo) => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return;
    const x = info.point.x - window.scrollX - box.left;
    const y = info.point.y - window.scrollY - box.top;
    if (y > layout.handTop) return;
    const near = view.table
      .map(({ attack, defense: beaten }, i) => {
        const place = layout.pairs[i]?.attack;
        if (beaten || !place) return { attack, distance: Infinity };
        return { attack, distance: Math.hypot(place.x - x, place.y - y) };
      })
      .sort((a, b) => a.distance - b.distance)[0];
    actions.drop(card, near && near.distance < 90 ? near.attack : null);
  };

  return (
    <>
      {slot && <span className="slot" style={place3d(slot)} />}
      <TransferHint view={view} selected={selected} layout={layout} />
      <AnimatePresence custom={leaving.to === 'discard' ? away : from(leaving.player)}>
        {items.map((item) => (
          <TableCard
            key={item.card}
            item={item}
            selected={selected.includes(item.card)}
            delay={Math.max(0, arriving.indexOf(item.card)) * STAGGER}
            compact={item.place.scale < 0.76}
            onTap={
              item.where === 'hand'
                ? () => actions.tap(item.card)
                : item.where === 'attack' && !item.covered && mustBeat
                  ? () => actions.aim(item.card)
                  : undefined
            }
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
              initial={{ ...toStyle(layout.deck), opacity: 1 }}
              animate={{ ...toStyle(seatPlace(player)), opacity: 0 }}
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

const place3d = (place: Place) => {
  const { x, y, scale, rotate } = toStyle(place);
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
  selected: boolean;
  compact: boolean;
  delay: number;
  onTap: (() => void) | undefined;
  onDrop: (info: PanInfo) => void;
}

function TableCard({ item, selected, compact, delay, onTap, onDrop }: TableCardProps) {
  const [dragged, setDragged] = useState(false);
  const moved = useRef(false);
  const { card, place, z, from, where, covered = false } = item;
  const inHand = where === 'hand';
  return (
    <motion.div
      className={`place place-${where}`}
      style={{ zIndex: dragged ? 300 : z }}
      initial={toStyle(from)}
      animate={toStyle(place)}
      exit="leave"
      variants={variants}
      transition={{ ...FLY, delay }}
    >
      <motion.button
        type="button"
        className="card-button"
        aria-label={ru.cardName(card)}
        aria-pressed={inHand ? selected : undefined}
        tabIndex={onTap ? 0 : -1}
        drag={inHand}
        dragSnapToOrigin
        dragMomentum={false}
        dragElastic={1}
        dragTransition={{ bounceStiffness: 700, bounceDamping: 45 }}
        onPointerDown={() => {
          moved.current = false;
        }}
        onDrag={(_, { offset }) => {
          if (moved.current || Math.hypot(offset.x, offset.y) < TAP) return;
          moved.current = true;
          setDragged(true);
        }}
        onDragEnd={(_, info) => {
          setDragged(false);
          if (moved.current) onDrop(info);
        }}
        onClick={() => {
          if (!moved.current) onTap?.();
        }}
      >
        <CardFace card={card} selected={selected} dim={covered} compact={compact} />
      </motion.button>
    </motion.div>
  );
}

/** Shows who gets the attack. With more cards on the table the button is enough. */
function TransferHint({
  view,
  selected,
  layout,
}: {
  view: PlayerView;
  selected: readonly Card[];
  layout: Layout;
}) {
  const place = layout.pairs[0]?.attack;
  const can = movesWith(view, selected).some(({ type }) => type === 'transfer');
  if (!can || !place || view.table.length !== 1 || layout.table.w < 320) return null;
  return (
    <span className="transfer-hint" style={{ left: place.x + 82, top: place.y - 18 }}>
      <svg aria-hidden="true" viewBox="0 0 40 34" className="mode-arrow">
        <path d="M4 17h30M23 6l11 11-11 11" />
      </svg>
      <Face bot size={40} />
    </span>
  );
}
