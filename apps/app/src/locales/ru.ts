import { rankOf, suitOf, type Card, type Mode, type Rank, type Suit } from '@durak/engine';
import type { BackKind } from '../data/backs.ts';
import type { GameId } from '../data/games.ts';
import type { FaceColor, FaceKind } from '../data/people.ts';
import type { Refusal } from '../game/controls.ts';

/** Nominative, accusative. */
const RANK: Record<Rank, [string, string]> = {
  '6': ['шестёрка', 'шестёрку'],
  '7': ['семёрка', 'семёрку'],
  '8': ['восьмёрка', 'восьмёрку'],
  '9': ['девятка', 'девятку'],
  '10': ['десятка', 'десятку'],
  J: ['валет', 'валета'],
  Q: ['дама', 'даму'],
  K: ['король', 'короля'],
  A: ['туз', 'туза'],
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

const GAMES: Record<GameId, string> = {
  durak: 'Дурак',
  oneHundredOne: 'Сто одно',
  doubt: 'Верю - не верю',
  goat: 'Козёл',
  poker: 'Покер',
  blackjack: 'Блэкджек',
  nine: 'Девятка',
  thousand: 'Тысяча',
};

const BACKS: Record<BackKind, string> = {
  rhombus: 'Ромб',
  hats: 'Колпаки',
  suits: 'Масти',
  collar: 'Воротник',
  black: 'Чёрная',
  stripes: 'Линии',
  line: 'Контур',
  spiral: 'Гипноз',
  harlequin: 'Арлекин',
};

const FACES: Record<FaceKind, string> = {
  cap: 'Кепка',
  glasses: 'Очки',
  angry: 'Хмурое',
  wink: 'Подмигивает',
  sleepy: 'Сонное',
  shock: 'Удивлённое',
  stache: 'Усы',
  fringe: 'Чёлка',
};

const COLORS: Record<FaceColor, string> = {
  yellow: 'Жёлтый',
  blue: 'Голубой',
  bone: 'Белый',
  mint: 'Зелёный',
  pink: 'Розовый',
  lilac: 'Сиреневый',
};

/** What a button that does not work yet says. */
const LATER = {
  online: 'Игра со случайными соперниками появится позже.',
  invite: 'Приглашения по ссылке появятся позже. Пока за столом играют боты.',
  friends: 'Игра с друзьями появится позже. Включи «Заполнить места ботами», чтобы начать.',
  share: 'Поделиться результатом можно будет позже.',
  buy: 'Покупки появятся в приложении.',
  sound: 'Звук появится позже.',
  vibration: 'Вибрация появится позже.',
  invitations: 'Приглашения появятся позже.',
  language: 'Другие языки появятся позже.',
  account: 'Вход в аккаунт появится позже.',
};
export type Later = keyof typeof LATER;

export type RulesPicture = 'beat' | 'transfer';
interface RulesSection {
  title: string;
  picture?: RulesPicture;
  lines: string[];
}

/** How to play, as one would tell it to a friend. The exact rules are in docs/RULES.md. */
const SECTIONS: RulesSection[] = [
  {
    title: 'Начало',
    lines: [
      'Каждому раздают по 6 карт. Ещё одну кладут под колоду, её масть становится козырем.',
      'Первым ходит тот, у кого самый младший козырь. В следующей партии ходят на дурака.',
    ],
  },
  {
    title: 'Ход',
    picture: 'beat',
    lines: [
      'Положи карту на стол. Следующий игрок должен её отбить: картой старше той же масти или козырем.',
      'Козырь можно отбить только козырем старше.',
      'Карты по старшинству: 6, 7, 8, 9, 10, валет (J), дама (Q), король (K), туз (A).',
      'Если отбиться нечем или не хочется, забери карты себе.',
    ],
  },
  {
    title: 'Подкидывание',
    lines: [
      'Пока игрок отбивается, остальные могут подкидывать ему карты. Например, на столе семёрка и десятка: подкинуть можно любую семёрку или десятку.',
      'За один ход кладут не больше 6 карт, а в начале партии не больше 5. И не больше, чем карт у того, кто отбивается.',
      'Больше не подкидываешь, нажми «Бито».',
    ],
  },
  {
    title: 'Что потом',
    lines: [
      'Всё отбито: карты уходят из игры, и ходит тот, кто отбивался.',
      'Карты забрали: этот игрок пропускает ход.',
      'После этого все берут карты из колоды, чтобы снова было 6.',
    ],
  },
  {
    title: 'Переводной дурак',
    picture: 'transfer',
    lines: [
      'На тебя пошли семёркой, и у тебя тоже есть семёрка? Положи её рядом, и отбиваться будет уже следующий игрок, от обеих карт.',
      'Перевести можно, пока ещё ничего не отбито и у следующего игрока хватает карт.',
    ],
  },
  {
    title: 'Конец',
    lines: [
      'Когда колода закончилась, карты больше не берут. Избавься от всех карт, и ты вне игры.',
      'Кто вышел первым, победил. Кто остался с картами последним, дурак.',
      'Если последние игроки закончили одновременно, это ничья.',
    ],
  },
];

const RULES = {
  open: 'Правила игры',
  title: 'Как играть',
  intro: 'Избавься от всех своих карт. Кто останется с картами последним, тот и дурак.',
  sameSuit: 'Старше той же масти',
  byTrump: 'Козырь, здесь бубны',
  toNext: 'Отбивается следующий',
  sections: SECTIONS,
};

export const ru = {
  rules: RULES,

  tabs: { games: 'Игры', companies: 'Компании', profile: 'Профиль' },
  tabsName: 'Главное меню',
  notYet: 'Пока недоступно',
  later: LATER,
  gameLater: (id: GameId) => `Игра «${GAMES[id]}» появится позже.`,
  understood: 'Понятно',

  gameNames: GAMES,
  soon: 'Скоро',
  play: 'Играть',
  otherGames: 'Другие игры',
  allGames: 'Все игры',
  createTable: 'Создать стол',
  playOnline: 'Играть онлайн',
  atTable: (count: number, all: number) => `За столом ${count} из ${all}`,
  enter: 'Войти',

  companies: 'Компании',
  createCompany: 'Создать компанию',
  join: 'Присоединиться',
  durakMode: (mode: Mode) => `Дурак, ${mode === 'transfer' ? 'переводной' : 'подкидной'}`,
  lastGame: (when: string) => `Дурак, последняя игра ${when}`,
  today: 'сегодня',
  gamesPlayed: (n: number) => `Сыграно ${plural(n, 'партия', 'партии', 'партий')}`,
  inviteToCompany: 'Пригласить в компанию',
  alreadyWaiting: (names: readonly string[]) => `${names.join(' и ')} уже за столом`,
  waitingFor: 'Ожидают 4 минуты',

  newTable: 'Новый стол: Дурак',
  tableName: 'Название стола',
  tableNameDefault: 'Новый стол',
  fillWithBots: 'Заполнить места ботами',
  fillWithBotsAbout: 'Бот уступит место, когда придёт игрок',
  lobbyMode: (mode: Mode, players: number) =>
    `${mode === 'transfer' ? 'Переводной' : 'Подкидной'}, 36 карт, ${plural(players, 'игрок', 'игрока', 'игроков')}`,
  seatTaken: 'за столом',
  seatMine: 'создатель',
  seatFree: 'Свободно',
  seatBot: 'займёт бот',
  seatWaits: 'ждёт игрока',
  waitingPlayers: 'Ожидание игроков',
  sendToFriends: 'Отправь ссылку друзьям. Для игры нужно приложение.',
  exampleTable: 'Это пример компании: за друзей пока играют боты.',
  sendLink: 'Отправить ссылку',
  copyLink: 'Скопировать ссылку',

  profile: 'Профиль',
  defaultName: 'Игрок',
  editProfile: 'Изменить имя и аватар',
  cardBacks: 'Рубашки карт',
  sound: 'Звук',
  vibration: 'Вибрация',
  invitations: 'Приглашения в игру',
  language: 'Язык',
  russian: 'Русский',
  email: 'Почта',
  noEmail: 'Не указана',
  signOut: 'Выйти',
  deleteAccount: 'Удалить аккаунт',
  enterName: 'Введи имя профиля',
  profileName: 'Имя профиля',
  color: 'Цвет',
  colorNames: COLORS,
  face: 'Лицо',
  faceNames: FACES,
  save: 'Сохранить',

  backNames: BACKS,
  onTable: 'Сейчас на столе',
  freeBacks: 'Бесплатные',
  paidBacks: 'Особые',
  price: '$0.99',
  restore: 'Восстановить покупки',
  buyFor: 'Купить за $0.99',
  paidAbout: 'Особая рубашка. Покупается один раз и остаётся у тебя навсегда.',

  /** Brand slogan, the same in every language. */
  slogan: 'Someone has to lose',
  durak: 'Дурак',
  gameAbout: ['Карточная игра', 'с друзьями и онлайн'],
  playWithBot: 'Играть с ботом',
  back: 'Назад',
  turnPhone: 'Поверни телефон вертикально',

  newGame: 'Игра с ботом',
  mode: 'Режим',
  modes: {
    throwIn: { name: 'Подкидной', about: 'Соперники подкидывают карты' },
    transfer: { name: 'Переводной', about: 'Атаку можно перевести дальше' },
  },
  players: 'Количество игроков',
  playersAbout: (bots: number) => `Ты и ${plural(bots, 'бот', 'бота', 'ботов')}`,
  botLevel: 'Уровень ботов',
  botLevels: { low: 'Низкий', medium: 'Средний', high: 'Высокий' },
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

  take: 'Взять',
  pass: 'Бито',
  transfer: 'Перевести',
  dragHint: 'Перетащи карту на стол',
  skip: 'Пропустить до конца',
  refusal,

  leaveGame: 'Выйти из партии',
  leaveQuestion: 'Выйти из партии?',
  leaveAbout: 'Эта партия не сохранится. Пока окно открыто, время хода идёт.',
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
  share: 'Поделиться результатом',
  foolPicture: 'Карты проигравшего, на первой шутовской колпак',
};
