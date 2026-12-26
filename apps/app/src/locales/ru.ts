import { rankOf, suitOf, type Card, type Rank, type Suit } from '@durak/engine';
import type { Refusal } from '../game/controls.ts';

/** Nominative, accusative, instrumental. */
const RANK: Record<Rank, [string, string, string]> = {
  '6': ['шестёрка', 'шестёрку', 'шестёркой'],
  '7': ['семёрка', 'семёрку', 'семёркой'],
  '8': ['восьмёрка', 'восьмёрку', 'восьмёркой'],
  '9': ['девятка', 'девятку', 'девяткой'],
  '10': ['десятка', 'десятку', 'десяткой'],
  J: ['валет', 'валета', 'валетом'],
  Q: ['дама', 'даму', 'дамой'],
  K: ['король', 'короля', 'королём'],
  A: ['туз', 'туза', 'тузом'],
};
const SUIT_OF: Record<Suit, string> = { s: 'пик', h: 'червей', c: 'треф', d: 'бубен' };
const SUIT: Record<Suit, string> = { s: 'пики', h: 'червы', c: 'трефы', d: 'бубны' };

const forms = new Intl.PluralRules('ru');
/** plural(3, 'карта', 'карты', 'карт') is «3 карты». */
const plural = (n: number, one: string, few: string, many: string): string => {
  const form = forms.select(n);
  return `${n} ${form === 'one' ? one : form === 'few' ? few : many}`;
};
const cardCount = (n: number): string => plural(n, 'карта', 'карты', 'карт');
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const cardName = (card: Card): string => `${RANK[rankOf(card)][0]} ${SUIT_OF[suitOf(card)]}`;

const PLACES = ['первое', 'второе', 'третье', 'четвёртое', 'пятое', 'шестое'];

function refusal({ reason, card, against }: Refusal): string {
  const target = against ? `${RANK[rankOf(against)][1]} ${SUIT_OF[suitOf(against)]}` : 'эту карту';
  const cannotBeat = `${capital(cardName(card))} не бьёт ${target}`;
  switch (reason) {
    case 'WRONG_SUIT':
      return `${cannotBeat}: другая масть`;
    case 'TOO_LOW':
      return `${cannotBeat}: нужна карта старше`;
    case 'NEEDS_HIGHER_TRUMP':
      return `${cannotBeat}: нужен козырь старше`;
    case 'RANK_NOT_ON_TABLE':
      return 'Подкинуть можно карту того же достоинства, что на столе';
    case 'LIMIT_REACHED':
      return 'Больше карт положить нельзя';
    case 'ALREADY_PASSED':
      return 'После «Бито» подкидывать можно, только если на столе появится новая карта';
    case 'NOT_YOUR_TURN':
    case 'DEFENDER_CANNOT_THROW':
      return 'Сейчас ход другого игрока';
    default:
      return 'Сейчас этой картой нельзя сходить';
  }
}

export const ru = {
  /** Brand slogan, the same in every language. */
  slogan: 'Someone has to lose',
  durak: 'Дурак',
  cardGame: 'Карточная игра',
  playWithBot: 'Играть с ботом',
  back: 'Назад',

  newGame: 'Игра с ботом',
  mode: 'Режим',
  modes: {
    throwIn: { name: 'Подкидной', about: 'Соперники подкидывают карты' },
    transfer: { name: 'Переводной', about: 'Атаку можно перевести дальше' },
  },
  players: 'Количество игроков',
  playersAbout: (bots: number) => `Ты и ${plural(bots, 'бот', 'бота', 'ботов')}`,
  fiveInFirstBout: 'Не больше 5 карт в первом кону',
  fiveInFirstBoutAbout: 'В следующих конах до 6 карт',
  start: 'Начать партию',

  bot: (n: number, all: number) => (all > 1 ? `Бот ${n}` : 'Бот'),
  you: 'Ты',
  deckOf36: '36 карт',
  cards: cardCount,
  noCards: 'Без карт',
  taking: 'Берёт карты',
  takes: (name: string) => `${name} берёт карты`,
  youTake: 'Ты берёшь карты',
  allBeaten: 'Всё отбито',
  defends: 'Отбивается',
  trump: (suit: Suit) => `Козырь: ${SUIT[suit]}`,
  inDeck: (n: number) => `В колоде ${cardCount(n)}`,
  deckEmpty: 'Колода пуста',
  hand: 'Твои карты',
  yourTime: 'Твоё время',
  cardName: (card: Card) => capital(cardName(card)),

  attackWith: (cards: readonly Card[]) => {
    const [first] = cards;
    if (!first) return 'Походить';
    return cards.length === 1
      ? `Походить ${RANK[rankOf(first)][2]}`
      : `Походить: ${cardCount(cards.length)}`;
  },
  throwIn: (card: Card) => `Подкинуть ${RANK[rankOf(card)][1]}`,
  beatWith: (card: Card) => `Отбить ${RANK[rankOf(card)][2]}`,
  beat: 'Отбить',
  transfer: 'Перевести',
  take: 'Взять',
  pass: 'Бито',
  chooseCard: 'Выбери карту',
  othersThrow: 'Соперники подкидывают',
  wait: 'Ожидание хода',
  skip: 'Пропустить до конца',
  refusal,

  leaveGame: 'Выйти из партии',
  leaveQuestion: 'Выйти из партии?',
  leaveAbout: 'Эта партия не сохранится.',
  leave: 'Выйти',
  stay: 'Продолжить игру',

  youAreFool: 'Ты дурак',
  isFool: (name: string) => `${name} дурак`,
  leftInHand: (cards: readonly Card[]) => {
    const [first] = cards;
    if (!first || cards.length > 1) return `На руках осталось ${cardCount(cards.length)}`;
    const left = ['J', 'K', 'A'].includes(rankOf(first)) ? 'остался' : 'осталась';
    return `На руках ${left} ${cardName(first)}`;
  },
  yourPlace: (place: number) => `У тебя ${PLACES[place] ?? ''} место`,
  draw: 'Ничья',
  drawAbout: 'В этой партии нет проигравшего',
  statistics: 'Статистика',
  games: 'Игры',
  wins: 'Победы',
  fool: 'Дурак',
  rematch: 'Реванш',
  home: 'На главную',
  foolPicture: 'Карты проигравшего, на первой шутовской колпак',
};
