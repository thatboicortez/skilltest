/** Where everything is on the game screen. Pure numbers, so it can be tested for every phone. */

export const CARD_W = 88;
export const CARD_H = 124;

/** Centre of a card, its size compared with CARD_W, and the turn in degrees. */
export interface Place {
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

export interface Layout {
  /** Cards are drawn this many times bigger than CARD_W. */
  unit: number;
  seat: { size: number; top: number; centers: number[] };
  table: { x: number; y: number; w: number; h: number };
  /** On a wide screen the words are under the deck, not beside it. */
  stock: { x: number; y: number; scale: number; textBelow: boolean };
  /** Centre of the deck: cards come from here. */
  deck: Place;
  /** Pairs of the card and the card that beats it. */
  pairs: { attack: Place; defense: Place }[];
  hand: Place[];
  handTop: number;
  barTop: number;
}

const SIDE = 16;
/** The buttons sit on the lower edge of the table, half of them below it. */
const HALF_BUTTON = 24;
/** On a wide screen the title is on the left of the opponents. */
const TITLE = 220;
const RATIO = CARD_H / CARD_W;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

interface Counts {
  opponents: number;
  hand: number;
  pairs: number;
}

export function layoutFor(size: { w: number; h: number; unit?: number }, counts: Counts): Layout {
  const { unit = 1 } = size;
  const inUnits = { w: size.w / unit, h: size.h / unit };
  const wide = inUnits.w > inUnits.h && inUnits.w >= 700;
  const { seat, table, stock, deck, pairs, hand, handTop, barTop } = (
    wide ? wideLayout : highLayout
  )(inUnits, counts);
  const bigger = <T extends { x: number; y: number }>(place: T): T => ({
    ...place,
    x: place.x * unit,
    y: place.y * unit,
  });
  return {
    unit,
    seat: {
      size: seat.size * unit,
      top: seat.top * unit,
      centers: seat.centers.map((center) => center * unit),
    },
    table: { ...bigger(table), w: table.w * unit, h: table.h * unit },
    stock: bigger(stock),
    deck: bigger(deck),
    pairs: pairs.map(({ attack, defense }) => ({
      attack: bigger(attack),
      defense: bigger(defense),
    })),
    hand: hand.map(bigger),
    handTop: handTop * unit,
    barTop: barTop * unit,
  };
}

type InUnits = (size: { w: number; h: number }, counts: Counts) => Omit<Layout, 'unit'>;

/** A phone or a tablet held upright. */
const highLayout: InUnits = (size, counts) => {
  const { w, h } = size;
  const face = clamp(Math.round(h * 0.066), 42, counts.opponents > 3 ? 48 : 54);
  const seatTop = h < 700 ? 58 : 66;
  const tableTop = seatTop + face + 52;

  const barTop = h - 20;
  // The hand always has the same height, so the table does not jump when cards are taken.
  const handCard = clamp(Math.round(h * 0.112), 68, CARD_W);
  const handHeight = Math.round(handCard * 2.04);
  const handTop = barTop - 6 - handHeight;

  const table = { x: SIDE, y: tableTop, w: w - 2 * SIDE, h: handTop - HALF_BUTTON - 4 - tableTop };
  const stockScale = clamp((table.h - 90) / 190, 0.6, 1);
  const stock = {
    x: table.x + 20,
    y: table.y + Math.round(16 * stockScale),
    scale: stockScale,
    textBelow: false,
  };
  const stockHeight = Math.round(96 * stockScale);

  return {
    seat: {
      size: face,
      top: seatTop,
      centers: Array.from(
        { length: counts.opponents },
        (_, i) => 12 + ((w - 24) * (i + 0.5)) / counts.opponents,
      ),
    },
    table,
    stock,
    deck: {
      x: stock.x + 25 * stockScale,
      y: stock.y + 35 * stockScale,
      scale: (50 / CARD_W) * stockScale,
      rotate: 0,
    },
    pairs: placePairs(
      {
        x: table.x,
        y: table.y + stockHeight,
        w: table.w,
        h: table.h - stockHeight - HALF_BUTTON - 6,
      },
      counts.pairs,
    ),
    hand: placeHand({ x: SIDE, y: handTop, w: w - 2 * SIDE, h: handHeight }, handCard, counts.hand),
    handTop,
    barTop,
  };
};

/**
 * A tablet on its side or a computer. The table takes the whole width, the deck lies on the left,
 * the opponents sit next to the title, and the hand is one row of big cards.
 */
const wideLayout: InUnits = ({ w, h }, counts) => {
  const face = clamp(Math.round(h * 0.08), 48, 60);
  const seatTop = 14;
  const tableTop = seatTop + face + 52;
  const seatStep = Math.min(190, (w - 2 * TITLE) / counts.opponents);

  const barTop = h - 20;
  const handCard = clamp(Math.round(h * 0.155), CARD_W, 120);
  const handHeight = Math.round(handCard * RATIO) + 26;
  const handTop = barTop - 6 - handHeight;

  const table = { x: SIDE, y: tableTop, w: w - 2 * SIDE, h: handTop - HALF_BUTTON - 4 - tableTop };
  const stockScale = clamp(w / 750, 1.2, 1.5);
  const stock = {
    x: table.x + 24,
    y: table.y + (table.h - 72 * stockScale - 46) / 2,
    scale: stockScale,
    textBelow: true,
  };
  // The same room is left on the right, so the cards lie in the middle of the screen.
  const deckWidth = 24 + 112 * stockScale + 8;

  return {
    seat: {
      size: face,
      top: seatTop,
      centers: Array.from(
        { length: counts.opponents },
        (_, i) => w / 2 + (i - (counts.opponents - 1) / 2) * seatStep,
      ),
    },
    table,
    stock,
    deck: {
      x: stock.x + 25 * stockScale,
      y: stock.y + 35 * stockScale,
      scale: (50 / CARD_W) * stockScale,
      rotate: 0,
    },
    pairs: placePairs(
      {
        x: table.x + deckWidth,
        y: table.y + 6,
        w: table.w - 2 * deckWidth,
        h: table.h - HALF_BUTTON - 14,
      },
      counts.pairs,
      { one: 110, two: 100 },
    ),
    hand: placeWideHand(
      { x: SIDE, y: handTop, w: w - 2 * SIDE, h: handHeight },
      handCard,
      counts.hand,
    ),
    handTop,
    barTop,
  };
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Four and more pairs make two rows, if one row does not leave the cards as big. */
function placePairs(box: Box, count: number, max = { one: 86, two: 70 }): Layout['pairs'] {
  const inOneRow = (box.w - 24) / ((count - 1) * 1.5 + 1.44);
  const two = count > 3 && inOneRow < max.two;
  const columns = two ? 3 : Math.max(1, count);
  const rows = two ? 2 : 1;
  // Shift of the upper card, so that both ranks and suits are seen.
  const dx = two ? 0.56 : 0.38;
  const dy = two ? 0.2 : 0.3;
  const step = two ? 1.78 : 1.5;
  const fitHeight = (box.h / rows - 4) / (RATIO + dy + 0.03);
  const fitWidth = (box.w - 24) / ((columns - 1) * step + 1 + dx + 0.06);
  const width = Math.min(two ? max.two : max.one, fitHeight, fitWidth);
  const scale = width / CARD_W;
  const pairWidth = width * (1 + dx);
  const pairHeight = width * (RATIO + dy);
  const left = box.x + (box.w - (width * step * (columns - 1) + pairWidth)) / 2;
  const rowHeight = Math.min(box.h / rows, pairHeight + 12);
  const top = box.y + (box.h - rowHeight * rows) / 2 + (rowHeight - pairHeight) / 2;
  return Array.from({ length: count }, (_, i) => {
    const x = left + (i % columns) * width * step + width / 2;
    const y = top + Math.floor(i / columns) * rowHeight + (width * RATIO) / 2;
    return {
      attack: { x, y, scale, rotate: 0 },
      defense: { x: x + width * dx, y: y + width * dy, scale, rotate: 4 },
    };
  });
}

/**
 * One row is a fan. On a phone eight and more cards make two rows, seventeen and more make three.
 * On a tablet more cards fit in a row.
 */
function placeHand(box: Box, cardWidth: number, count: number): Place[] {
  const inFan = Math.max(7, Math.floor((box.w - cardWidth) / (cardWidth * 0.55)) + 1);
  const rows = count <= inFan ? 1 : count <= Math.max(16, inFan * 2) ? 2 : 3;
  const perRow = Math.ceil(count / rows);
  const width = cardWidth * (rows === 1 ? 1 : rows === 2 ? 0.86 : 0.66);
  const height = width * RATIO;
  const raised = 14;
  const rowStep = rows === 1 ? 0 : (box.h - raised - height) / (rows - 1);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const column = i % perRow;
    const inRow = rows === 1 ? count : perRow;
    const gap = Math.min(width, (box.w - width) / Math.max(1, inRow - 1));
    const start = box.x + (box.w - width - gap * (inRow - 1)) / 2;
    const turn = rows === 1 && count > 1 ? (column / (count - 1)) * 2 - 1 : 0;
    const top = rows === 1 ? (box.h - height) / 2 + 6 + turn * turn * 7 : raised + row * rowStep;
    return {
      x: start + column * gap + width / 2,
      y: box.y + top + height / 2,
      scale: width / CARD_W,
      rotate: turn * 5,
    };
  });
}

/**
 * One row, whatever is taken: the cards come closer and get smaller, but at least half of each one
 * is seen. Only a hand of more than about 25 cards needs a second row.
 */
function placeWideHand(box: Box, cardWidth: number, count: number): Place[] {
  const inOneRow = box.w / (1 + (count - 1) / 2);
  const rows = inOneRow >= 72 ? 1 : 2;
  const perRow = Math.ceil(count / rows);
  const raised = 14;
  const width =
    rows === 1
      ? Math.min(cardWidth, inOneRow)
      : Math.min((box.h - raised) / (RATIO + 0.64), box.w / (1 + (perRow - 1) / 2));
  const height = width * RATIO;
  const gap = Math.min(width, (box.w - width) / Math.max(1, perRow - 1));
  const start = box.x + (box.w - width - gap * (perRow - 1)) / 2;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const column = i % perRow;
    const turn = rows === 1 && count > 1 ? (column / (count - 1)) * 2 - 1 : 0;
    const top =
      rows === 1 ? (box.h - height) / 2 + 6 + turn * turn * 7 : raised + row * width * 0.64;
    return {
      x: start + column * gap + width / 2,
      y: box.y + top + height / 2,
      scale: width / CARD_W,
      // A few cards are a fan, a long row is almost straight.
      rotate: turn * Math.min(5, count),
    };
  });
}
