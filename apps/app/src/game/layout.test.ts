import { describe, expect, test } from 'vitest';
import { CARD_H, CARD_W, layoutFor, type Place } from './layout.ts';

const sizes = [
  { w: 360, h: 640 },
  { w: 390, h: 664 },
  { w: 390, h: 844 },
  { w: 520, h: 800 },
  { w: 520, h: 920 },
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
          expect(card.top).toBeGreaterThanOrEqual(stock.y + 70 * stock.scale);
          expect(card.bottom).toBeLessThanOrEqual(table.y + table.h);
        }
        expect(attack.scale * CARD_W).toBeGreaterThanOrEqual(44);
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
      const rows = [...new Set(places.map(({ y }) => y))];
      const scale = places[0]?.scale ?? 1;
      rows.slice(1).forEach((y, i) => {
        expect(y - (rows[i] ?? 0)).toBeGreaterThanOrEqual(corner * scale);
      });
    }
  });

  test('up to 14 cards have at least 40 px each for a finger', () => {
    for (let hand = 2; hand <= 14; hand++) {
      const { hand: places } = layoutFor(size, { opponents: 3, hand, pairs: 0 });
      places.forEach((place, i) => {
        const next = places[i + 1];
        if (next && Math.abs(next.y - place.y) < 20) {
          expect(next.x - place.x).toBeGreaterThanOrEqual(40);
        }
      });
    }
  });
});
