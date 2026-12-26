import { describe, expect, test } from 'vitest';
import { CARD_H, CARD_W, layoutFor, type Place } from './layout.ts';

const sizes = [
  { w: 320, h: 568 },
  { w: 344, h: 882 },
  { w: 360, h: 640 },
  { w: 390, h: 664 },
  { w: 390, h: 844 },
  { w: 520, h: 800 },
  { w: 520, h: 920 },
  { w: 768, h: 884 },
  { w: 884, h: 768 },
  { w: 1060, h: 736 },
  { w: 1133, h: 650 },
  { w: 1300, h: 736 },
];

const edges = ({ x, y, scale }: Place) => ({
  left: x - (CARD_W * scale) / 2,
  right: x + (CARD_W * scale) / 2,
  top: y - (CARD_H * scale) / 2,
  bottom: y + (CARD_H * scale) / 2,
});

describe.each(sizes)('$w x $h', (size) => {
  test('pairs stay on the table and under the deck', () => {
    for (let pairs = 1; pairs <= 6; pairs++) {
      const { table, stock, pairs: places } = layoutFor(size, { opponents: 5, hand: 6, pairs });
      expect(places).toHaveLength(pairs);
      for (const { attack, defense } of places) {
        for (const place of [attack, defense]) {
          const card = edges(place);
          expect(card.left).toBeGreaterThanOrEqual(table.x + 4);
          expect(card.right).toBeLessThanOrEqual(table.x + table.w - 4);
          if (stock.textBelow) {
            expect(card.left).toBeGreaterThanOrEqual(stock.x + 112 * stock.scale);
            expect(card.top).toBeGreaterThanOrEqual(table.y);
          } else {
            expect(card.top).toBeGreaterThanOrEqual(stock.y + 70 * stock.scale);
          }
          expect(card.bottom).toBeLessThanOrEqual(table.y + table.h);
        }
        // Cards on the table are not pressed, they only have to be readable.
        expect(attack.scale * CARD_W).toBeGreaterThanOrEqual(size.w < 340 ? 34 : 44);
      }
    }
  });

  test('pairs do not cover the ranks of each other', () => {
    for (let pairs = 2; pairs <= 6; pairs++) {
      const { pairs: places } = layoutFor(size, { opponents: 3, hand: 6, pairs });
      places.forEach((pair, i) => {
        const next = places[i + 1];
        if (!next || next.attack.y !== pair.attack.y) return;
        expect(edges(pair.defense).left).toBeGreaterThanOrEqual(edges(pair.attack).left + 14);
        expect(edges(next.attack).left).toBeGreaterThanOrEqual(edges(pair.defense).left + 24);
      });
    }
  });

  test('the hand is inside the screen and above the time line', () => {
    for (let hand = 1; hand <= 30; hand++) {
      const layout = layoutFor(size, { opponents: 3, hand, pairs: 0 });
      expect(layout.hand).toHaveLength(hand);
      for (const place of layout.hand) {
        const card = edges(place);
        expect(card.left).toBeGreaterThanOrEqual(10);
        expect(card.right).toBeLessThanOrEqual(size.w - 10);
        expect(card.top).toBeGreaterThanOrEqual(layout.handTop);
        expect(card.bottom).toBeLessThanOrEqual(layout.barTop);
      }
    }
  });

  test('a row of the hand does not cover ranks and suits of the row above', () => {
    // Padding, rank and small suit of a card in styles.css.
    const corner = 9 + 25 + 3 + 18;
    for (let hand = 8; hand <= 30; hand++) {
      const { hand: places } = layoutFor(size, { opponents: 3, hand, pairs: 0 });
      // One row is a fan.
      if (places.some(({ rotate }) => rotate !== 0)) continue;
      const rows = [...new Set(places.map(({ y }) => y))];
      const scale = places[0]?.scale ?? 1;
      rows.slice(1).forEach((y, i) => {
        expect(y - (rows[i] ?? 0)).toBeGreaterThanOrEqual(corner * scale);
      });
    }
  });

  test('up to 14 cards have enough width for a finger', () => {
    const enough = size.w < 360 ? 36 : 40;
    for (let hand = 2; hand <= 14; hand++) {
      const { hand: places } = layoutFor(size, { opponents: 3, hand, pairs: 0 });
      places.forEach((place, i) => {
        const next = places[i + 1];
        if (next && Math.abs(next.y - place.y) < 20) {
          expect(next.x - place.x).toBeGreaterThanOrEqual(enough);
        }
      });
    }
  });
});

test('on a tablet everything is the same, only bigger', () => {
  const counts = { opponents: 3, hand: 9, pairs: 4 };
  const phone = layoutFor({ w: 640, h: 850 }, counts);
  const tablet = layoutFor({ w: 1280, h: 1700, unit: 2 }, counts);
  expect(tablet.unit).toBe(2);
  expect(tablet.seat.size).toBeCloseTo(phone.seat.size * 2);
  expect(tablet.table.h).toBeCloseTo(phone.table.h * 2);
  expect(tablet.barTop).toBeCloseTo(phone.barTop * 2);
  phone.hand.forEach((place, i) => {
    expect(tablet.hand[i]?.x).toBeCloseTo(place.x * 2);
    expect(tablet.hand[i]?.y).toBeCloseTo(place.y * 2);
    expect(tablet.hand[i]?.scale).toBeCloseTo(place.scale);
  });
});

test('on a wide screen the hand is one row, also after taking a lot', () => {
  for (const size of [
    { w: 1060, h: 736 },
    { w: 1133, h: 650 },
    { w: 1300, h: 736 },
  ]) {
    for (let hand = 1; hand <= 25; hand++) {
      const { hand: places } = layoutFor(size, { opponents: 1, hand, pairs: 0 });
      places.slice(1).forEach((place, i) => {
        expect(place.x - (places[i]?.x ?? 0)).toBeGreaterThanOrEqual(36);
      });
    }
  }
});

test('on a wide screen the opponents are beside the title', () => {
  for (let opponents = 1; opponents <= 5; opponents++) {
    const { seat } = layoutFor({ w: 884, h: 768 }, { opponents, hand: 6, pairs: 0 });
    expect((seat.centers[0] ?? 0) - seat.size / 2).toBeGreaterThanOrEqual(220);
  }
});
