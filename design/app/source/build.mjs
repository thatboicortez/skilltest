import { mkdirSync, writeFileSync } from 'node:fs';
import { C, card, slot, back, suit, FEAT, face, pf, PEOPLE, hat, foolCard, icon, btn, round, link, h1, h2, p, at, bottom, row, col, field, nav, toggle, bars, game, pair, fan, twoRows, mini, setBack, foolHand, FOOL_CSS, seat as timed, line as timeLine } from './lib.mjs';

const D = 'font-family: Unbounded, sans-serif';
const S = {}; // name -> {title, bg, fg, html, w, h}
const add = (name, title, bg, fg, html, w = 390, h = 844) => { S[name] = { title, bg, fg, html, w, h }; };
const small = (t, color = C.muted, style = '') => `<div style="font-size: 14px; line-height: 20px; color: ${color}; text-wrap: pretty; ${style}">${t}</div>`;
const big = (kind, size, x, y, extra = '') => `<svg aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; overflow: visible" width="${size}" height="${size}" viewBox="0 0 60 60">${FEAT[kind]}${extra}</svg>`;
const faceCard = (id, x, y, w, rot, edge, live) => {
  const feat = (s) => live === undefined ? s : s.replace(/(<circle[^>]*><\/circle>)+/, (m) => `<g class="fe ${live}">${m}</g>`);
  const [kind, color] = PEOPLE[id]; const h = Math.round(w * 1.41);
  return `<div ${live === undefined ? '' : `class="sway ${live}" `}style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: ${h}px; border-radius: ${Math.round(w * 0.16)}px; background: ${color}; box-shadow: 0 0 0 6px ${edge}; transform: rotate(${rot}deg)"><svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 60 60" style="position: absolute; left: 0; top: ${Math.round((h - w) / 2)}px">${feat(FEAT[kind])}</svg></div>`;
};

/* ---------- ВХОД ---------- */
add('Main', 'Старт', C.flame, C.ink,
  at(24, 62, 342, h1('Misflip', 66) + p('Someone has to lose', 'margin-top: 12px; font-size: 19px; line-height: 26px; font-weight: 500')) +
  faceCard('max', 8, 326, 154, -15, C.flame) + faceCard('lena', 228, 326, 154, 14, C.flame) +
  foolCard(58, 232, 274, [C.bone, C.yellow, C.blue]) +
  bottom(btn('Создать аккаунт', 'SignUp', 'ink', { h: 60, fs: 18 }) + btn('Играть без аккаунта', 'Face', 'bone', { h: 56 }) +
    `<div style="text-align: center">${link('Уже есть аккаунт? Войти', 'SignUp', C.ink)}</div>`, 28));

add('SignUp', 'Регистрация', C.ink, C.bone,
  at(16, 52, 44, round('back', 'Назад', 'Main')) +
  at(24, 124, 342, h1('Создание<br>аккаунта', 34) + p('Компании и статистика сохранятся при смене телефона.', `margin-top: 14px; color: ${C.muted}`)) +
  at(16, 298, 358, col(btn('Продолжить с Apple', 'Face', 'bone') + btn('Продолжить с Google', 'Face', 'control'))) +
  at(16, 444, 358, row(`<span style="flex: 1; height: 1px; background: ${C.control}"></span><span style="font-size: 14px; color: ${C.muted}">или по электронной почте</span><span style="flex: 1; height: 1px; background: ${C.control}"></span>`, 14)) +
  at(16, 484, 358, field('mail', 'Электронная почта', 'sasha@example.com', { type: 'email' }) + btn('Получить код', 'Code', 'flame', { style: 'margin-top: 12px' })) +
  at(24, 762, 342, small(`Продолжая, ты принимаешь <a href="SignUp.dc.html" style="color: ${C.bone}; text-underline-offset: 3px">условия использования</a> и <a href="SignUp.dc.html" style="color: ${C.bone}; text-underline-offset: 3px">политику конфиденциальности</a>.`)));

const digit = (d, i) => {
  const st = `width: 52px; height: 74px; box-sizing: border-box; border-radius: 10px; display: flex; align-items: center; justify-content: center; ${D}; font-size: 28px; font-weight: 600; transform: rotate(${[-4, 2, -2, 3, 0, 0][i]}deg);`;
  if (d) return `<div style="${st} background: ${C.bone}; color: ${C.ink}">${d}</div>`;
  return `<div style="${st} border: 2px ${i === 4 ? `solid ${C.flame}` : 'dashed #6B6E78'}"></div>`;
};
add('Code', 'Код из письма', C.ink, C.bone,
  at(16, 52, 44, round('back', 'Назад', 'SignUp')) +
  at(24, 124, 342, h1('Введи код<br>из письма', 34) + p(`Код отправлен на <span style="color: ${C.bone}; font-weight: 600">sasha@example.com</span>`, `margin-top: 14px; color: ${C.muted}`)) +
  `<div role="group" aria-label="Код из письма, введено четыре цифры из шести" style="position: absolute; left: 19px; top: 296px; width: 352px; display: flex; justify-content: space-between">${['7', '0', '6', '9', '', ''].map(digit).join('')}</div>` +
  at(24, 400, 342, small('Если письма нет, проверь папку «Спам».')) +
  at(24, 456, 342, col(`<span style="font-size: 16px; line-height: 44px; color: ${C.muted}">Отправить код повторно через 0:42</span>` + link('Изменить почту', 'SignUp'), 0)) +
  bottom(btn('Продолжить', 'Face', 'flame')));

const swatches = [C.yellow, C.blue, C.bone, C.mint, C.pink, C.lilac];
const swNames = ['Жёлтый', 'Голубой', 'Белый', 'Зелёный', 'Розовый', 'Сиреневый'];
const kinds = Object.keys(FEAT); const kindNames = { cap: 'Кепка', glasses: 'Очки', angry: 'Злюка', wink: 'Подмигивает', sleepy: 'Соня', shock: 'В шоке', stache: 'Усы', fringe: 'Чёлка' };
add('Face', 'Имя и лицо', C.ink, C.bone,
  `<div style="position: absolute; left: 0; top: 0; width: 390px; height: 372px; background: ${C.lilac}; border-radius: 0 0 40px 40px; overflow: hidden">${big('wink', 390, 0, 34)}</div>` +
  at(16, 52, 44, round('back', 'Назад', 'SignUp', C.ink)) +
  at(24, 392, 342, h1('Введи имя профиля', 22)) +
  at(16, 436, 358, `<label for="nick" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Имя</label><input id="nick" type="text" value="Саша" style="box-sizing: border-box; width: 100%; height: 56px; border: 0; border-radius: 18px; background: ${C.control}; color: ${C.bone}; padding: 0 18px; font-family: Onest, sans-serif; font-size: 20px; font-weight: 600">`) +
  at(16, 510, 358, `<div role="group" aria-label="Цвет" style="display: flex; justify-content: space-between">${swatches.map((c, i) => `<button type="button" aria-label="${swNames[i]}" aria-pressed="${i === 5}" style="width: 48px; height: 48px; border: 0; border-radius: 24px; background: ${c}; ${i === 5 ? `box-shadow: 0 0 0 3px ${C.ink}, 0 0 0 6px ${C.flame}` : ''}"></button>`).join('')}</div>`) +
  at(16, 582, 358, `<div role="group" aria-label="Лицо" style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px 8px; justify-items: center">${kinds.map((kd) => `<button type="button" aria-label="${kindNames[kd]}" aria-pressed="${kd === 'wink'}" style="width: 64px; height: 64px; border: 0; padding: 0; border-radius: 32px; background: transparent">${face(kd, kd === 'wink' ? C.lilac : '#8A8D98', 64, { ring: kd === 'wink' })}</button>`).join('')}</div>`) +
  bottom(btn('Продолжить', 'Home', 'flame')));

add('Invite', 'Приглашение по ссылке', C.yellow, C.ink,
  at(24, 60, 342, h1('Макс приглашает<br>в игру', 30) + p('Пятничный стол, подкидной', 'margin-top: 12px; font-weight: 500; font-size: 17px')) +
  big('cap', 330, 30, 196) +
  `<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 356px; background: ${C.ink}; border-radius: 40px 40px 0 0"></div>` +
  at(24, 512, 342, `<div style="display: flex; align-items: center; gap: 12px; color: ${C.bone}"><div style="display: flex">${pf('max', 40)}${pf('lena', 40, { style: `margin-left: -8px; border-radius: 20px; box-shadow: 0 0 0 3px ${C.ink};` })}${pf('dima', 40, { style: `margin-left: -8px; border-radius: 20px; box-shadow: 0 0 0 3px ${C.ink};` })}</div><span style="font-size: 16px; font-weight: 600; line-height: 22px">За столом 3 из 4 игроков</span></div>`) +
  at(16, 572, 358, `<div style="color: ${C.bone}">${field('gname', 'Имя профиля', 'Саша')}</div>`) +
  bottom(btn('Присоединиться', 'Lobby', 'flame', { h: 60, fs: 18 }) + `<div style="text-align: center">${link('Уже есть аккаунт? Войти', 'SignUp', C.bone)}</div>`, 26));

/* ---------- МЕНЮ И СТОЛ ---------- */
/* нижнее меню, есть на трёх корневых экранах */
const TAB = {
  games: (c, on) => `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="${on ? c : 'none'}" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"><rect x="4" y="6" width="12" height="17" rx="3" transform="rotate(-10 10 14)"></rect><rect x="12" y="5" width="12" height="17" rx="3" transform="rotate(9 18 14)" ${on ? `stroke="${C.ink}"` : `fill="${C.ink}"`}></rect></svg>`,
  comps: (c, on) => `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="${on ? c : 'none'}" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.500" cy="9.500" r="4.500"></circle><path d="M2.500 23c0-5 3.500-7.500 8-7.500s8 2.500 8 7.500z"></path><path d="M18.500 5.500a4.500 4.500 0 0 1 0 8M22 16.500c2.300 1.200 3.500 3.300 3.500 6.500" fill="none"></path></svg>`,
};
const tabs = (cur) => {
  const it = (id, label, href, pic) => `<a href="${href}.dc.html" ${cur === id ? 'aria-current="page"' : ''} style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 52px; text-decoration: none; color: ${cur === id ? C.bone : C.muted}; font-size: 12px; font-weight: 600; line-height: 16px">${pic}<span>${label}</span></a>`;
  const c = (id) => cur === id ? C.bone : C.muted;
  return `<nav aria-label="Главное меню" style="position: absolute; left: 0; right: 0; bottom: 0; height: 90px; box-sizing: border-box; padding: 5px 16px 0; background: ${C.ink}; border-top: 1px solid ${C.control}; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr))">${
    it('games', 'Игры', 'Home', TAB.games(c('games'), cur === 'games'))}${
    it('comps', 'Компании', 'Companies', TAB.comps(c('comps'), cur === 'comps') + `<span style="position: absolute; left: 50%; top: 4px; margin-left: 12px; width: 10px; height: 10px; border-radius: 5px; background: ${C.flame}; box-shadow: 0 0 0 2px ${C.ink}"></span>`)}${
    it('profile', 'Профиль', 'Profile', pf('me', 28, { style: cur === 'profile' ? `border-radius: 14px; box-shadow: 0 0 0 2px ${C.ink}, 0 0 0 4px ${C.bone};` : '' }))}</nav>`;
};

/* плитки игр */
const word = (t, s = 40) => `<span aria-hidden="true" style="${D}; font-size: ${s}px; font-weight: 700; line-height: ${s}px; color: ${C.ink}">${t}</span>`;
const goat = `<svg aria-hidden="true" width="66" height="66" viewBox="0 0 60 60" style="display: block"><path d="M25 19C22 10 15 5 5 5c1 8 6 15 15 18zM35 19c3-9 10-14 20-14-1 8-6 15-15 18z" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"></path><path d="M17 25L5 28l11 6zM43 25l12 3-11 6z" fill="${C.ink}"></path><path d="M17 19h26l-3 22c-1 5-5 8-10 8s-9-3-10-8z" fill="${C.ink}"></path><path d="M26 49l4 10 4-10z" fill="${C.ink}"></path><circle cx="24" cy="29" r="2.600" fill="${C.bone}"></circle><circle cx="36" cy="29" r="2.600" fill="${C.bone}"></circle></svg>`;
const doubt = `<svg aria-hidden="true" width="70" height="60" viewBox="6 10 48 42" style="display: block"><path d="M14 19c3-4 8-4 12-1M34 24h11M21 45l17-5" fill="none" stroke="${C.ink}" stroke-width="3.500" stroke-linecap="round"></path><circle cx="21" cy="28" r="3.400" fill="${C.ink}"></circle><circle cx="39" cy="30" r="3.400" fill="${C.ink}"></circle></svg>`;
const minis = (list, bg) => `<span aria-hidden="true" style="position: relative; display: block; width: 96px; height: 66px">${list.map((c, i) => card(c, { w: 46, x: 2 + i * 26, y: 2, rot: list.length > 1 ? -7 + i * 7 : 0, edge: bg, big: false })).join('')}</span>`;
const GAMES = {
  durak: ['Дурак', C.flame, () => minis(['6c', 'Ah', 'Ks'], C.flame)],
  g101: ['Сто одно', C.blue, () => word('101')],
  doubt: ['Верю - не верю', C.lilac, () => doubt],
  goat: ['Козёл', C.mint, () => goat],
  poker: ['Покер', C.yellow, () => minis(['As', 'Ks', 'Qs'], C.yellow)],
  bj: ['Блэкджек', C.bone, () => word('21', 48)],
  nine: ['Девятка', C.pink, () => minis(['8d', '9d', '10d'], C.pink)],
  g1000: ['Тысяча', '#B9BCC6', () => word('1000', 32)],
};
const tile = (id, w, h, status, href = '') => {
  const [name, bg, art] = GAMES[id];
  const css = `position: relative; flex: none; box-sizing: border-box; width: ${w}px; height: ${h}px; border-radius: 24px; padding: 14px 14px 12px; background: ${bg}; color: ${C.ink}; text-decoration: none; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden`;
  const inner = `${art()}<span><span style="display: block; font-size: 15px; font-weight: 700; line-height: 19px; white-space: nowrap">${name}</span><span style="display: block; font-size: 13px; font-weight: 500; line-height: 17px">${status}</span></span>`;
  return href ? `<a href="${href}.dc.html" style="${css}">${inner}</a>` : `<div style="${css}">${inner}</div>`;
};
const gameHero = (name, bg, l, m, r) => `<div style="position: absolute; left: 0; top: 0; width: 390px; height: 372px; background: ${bg}; border-radius: 0 0 40px 40px; overflow: hidden">
<div style="position: absolute; left: 24px; top: 56px">${h1(name, 48)}<div style="margin: 4px 0 0 2px; font-size: 16px; font-weight: 500; line-height: 22px">Карточная игра<br>с друзьями и онлайн</div></div>
${card(l, { x: 58, y: 198, w: 104, rot: -13 })}${card(r, { x: 228, y: 198, w: 104, rot: 13 })}
<div style="position: absolute; left: 141px; top: 180px; width: 108px; height: 152px; border-radius: 17px; background: ${C.ink}; box-shadow: 0 0 0 6px ${bg}; color: ${C.bone}; padding: 12px 13px; box-sizing: border-box; ${D}; font-size: 28px; font-weight: 600; line-height: 30px">${m.slice(0, -1)}${suit(m.slice(-1), 20, bg, 'display: block; margin-top: 3px')}${suit(m.slice(-1), 50, bg, 'position: absolute; right: 13px; bottom: 13px')}</div></div>`;
const gameBtns = (links) => at(16, 344, 358, col(btn('Создать стол', links[0], 'bone', { h: 56, fs: 18 }) + row(btn('Играть онлайн', links[1], 'control', { h: 50, fs: 16, style: 'flex: 1' }) + btn('Играть с ботом', links[2], 'control', { h: 50, fs: 16, style: 'flex: 1' }), 10)));
const others = (ids, status, hrefs = {}) => at(24, 476, 342, row(h2('Другие игры', 'flex: 1; font-size: 18px') + link('Все игры', 'Catalog', C.bone, 'font-size: 15px'), 0, 'height: 44px')) +
  `<div style="position: absolute; left: 0; top: 522px; width: 390px; box-sizing: border-box; padding: 0 16px; display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none">${ids.map((g) => tile(g, 142, 136, status, hrefs[g])).join('')}</div>`;
const openTable = at(16, 672, 358, `<div style="display: flex; align-items: center; gap: 12px; height: 68px; box-sizing: border-box; padding: 0 12px; border-radius: 24px; background: ${C.surface}">${pf('max', 44)}<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 21px">Пятничный стол</span><span style="display: block; font-size: 14px; line-height: 18px; color: ${C.muted}">За столом 2 из 4</span></span>${btn('Войти', 'Lobby', 'flame', { h: 44, fs: 15, style: 'padding: 0 20px' })}</div>`);

add('Home', 'Игры', C.ink, C.ink, gameHero('Дурак', C.flame, '6c', 'Ah', 'Ks') + gameBtns(['NewTable', 'Online', 'Attack']) +
  `<div style="color: ${C.bone}">${others(['g101', 'doubt', 'goat', 'poker', 'bj'], 'Скоро')}${openTable}</div>` + tabs('games'));
add('HomePoker', 'Игры, когда выйдет покер', C.ink, C.ink, gameHero('Покер', C.yellow, '10s', 'As', 'Ks') + gameBtns(['', '', '']) +
  `<div style="color: ${C.bone}">${others(['durak', 'bj', 'g101', 'doubt', 'goat'], 'Играть', { durak: 'Home' })}${openTable}</div>` + tabs('games'));
add('Catalog', 'Все игры', C.ink, C.bone, nav('Все игры', 'Home') +
  at(16, 112, 358, `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">${Object.keys(GAMES).map((g) => tile(g, 174, 146, g === 'durak' ? 'Играть' : 'Скоро', g === 'durak' ? 'Home' : '')).join('')}</div>`) + tabs('games'));

const comp = (id, name, sub, last) => `<a href="Company.dc.html" style="display: flex; align-items: center; gap: 14px; min-height: 76px; color: ${C.bone}; text-decoration: none; ${last ? '' : `border-bottom: 1px solid ${C.control}`}">${pf(id, 48)}<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 21px">${name}</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">${sub}</span></span>${icon('next', 18, C.muted)}</a>`;
const rootHead = (t, right = '') => at(16, 52, 358, row(`<span style="flex: 1; padding-left: 8px">${h1(t, 28)}</span>${right}`, 0, 'height: 44px'));
add('Companies', 'Компании', C.ink, C.bone, rootHead('Компании', round('plus', 'Создать компанию', 'NewTable', C.control)) +
  `<div style="position: absolute; left: 16px; top: 120px; width: 358px; height: 236px; border-radius: 32px; background: ${C.yellow}; color: ${C.ink}; overflow: hidden">${big('cap', 190, 178, -8)}<div style="position: absolute; left: 20px; top: 20px; ${D}; font-size: 22px; font-weight: 700; line-height: 27px">Пятничный<br>стол</div><div style="position: absolute; left: 20px; top: 84px; font-size: 15px; font-weight: 500; line-height: 20px">Дурак, подкидной<br>За столом 2 из 4</div><div style="position: absolute; left: 16px; right: 16px; bottom: 16px">${btn('Присоединиться', 'Lobby', 'ink', { h: 54 })}</div></div>` +
  at(24, 376, 342, comp('lena', 'Общага', 'Дурак, последняя игра вчера') + comp('taras', 'Работа', 'Дурак, последняя игра 3 дня назад') + comp('olya', 'Семья', 'Дурак, последняя игра 12 декабря', true)) + tabs('comps'));
add('CompaniesEmpty', 'Компании, пока пусто', C.ink, C.bone, rootHead('Компании') +
  `<div style="position: absolute; left: 95px; top: 214px; width: 200px; height: 190px">${slot(4, 22, 100, -10)}${slot(96, 22, 100, 10)}<div style="position: absolute; left: 50px; top: 8px; width: 100px; height: 141px; border-radius: 16px; background: ${C.lilac}; box-shadow: 0 0 0 6px ${C.ink}"><svg aria-hidden="true" width="100" height="100" viewBox="0 0 60 60" style="position: absolute; left: 0; top: 20px">${FEAT.wink}</svg></div></div>` +
  at(32, 424, 326, `<div style="text-align: center">${h1('Компаний пока нет', 22).replaceAll('h1', 'h2')}${p('Создай стол и пригласи друзей. После первой партии компания появится здесь.', `margin-top: 10px; color: ${C.muted}`)}</div>`) +
  at(16, 566, 358, btn('Создать стол', 'NewTable', 'flame', { h: 58, fs: 18 })) + tabs('comps').replace(/<span style="position: absolute; left: 50%[^>]*><\/span>/, ''));

const modePick = (sel) => {
  const box = (on, name, text, pic) => `<button type="button" aria-pressed="${on}" style="flex: 1; min-width: 0; box-sizing: border-box; height: 196px; border: 0; border-radius: 24px; padding: 14px 14px 12px; text-align: left; font-family: Onest, sans-serif; display: flex; flex-direction: column; justify-content: space-between; background: ${on ? C.flame : C.surface}; color: ${on ? C.ink : C.bone}">${pic}<span><span style="display: block; font-size: 17px; font-weight: 700; line-height: 22px">${name}</span><span style="display: block; margin-top: 3px; font-size: 14px; line-height: 18px; color: ${on ? C.ink : C.muted}">${text}</span></span></button>`;
  const e = (on) => on ? C.flame : C.surface;
  return row(
    box(sel === 0, 'Подкидной', 'Соперники подкидывают карты', mini(142, 88, card('7h', { w: 56, x: 0, y: 4, rot: -6, big: false }) + card('7c', { w: 56, x: 38, y: 2, rot: 1, edge: e(sel === 0), big: false }) + card('7s', { w: 56, x: 78, y: 5, rot: 8, edge: e(sel === 0), big: false }))) +
    box(sel === 1, 'Переводной', 'Атаку можно перевести дальше', mini(142, 88, card('7h', { w: 56, x: 0, y: 4, rot: -5, big: false }) + card('7d', { w: 56, x: 34, y: 6, rot: 4, edge: e(sel === 1), big: false }) + `<svg width="40" height="34" viewBox="0 0 40 34" fill="none" stroke="${sel === 1 ? C.ink : C.bone}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 100px; top: 24px"><path d="M4 17h30M23 6l11 11-11 11"></path></svg>`)), 10);
};
const count = (sel, label) => `<div role="group" aria-label="${label}" style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px">${[2, 3, 4, 5, 6].map((n) => `<button type="button" aria-pressed="${n === sel}" style="height: 52px; border: 0; border-radius: 16px; background: ${n === sel ? C.bone : C.surface}; color: ${n === sel ? C.ink : C.bone}; ${D}; font-size: 18px; font-weight: 600">${n}</button>`).join('')}</div>`;

add('NewTable', 'Новый стол', C.ink, C.bone, nav('Новый стол: Дурак', 'Home') +
  at(16, 116, 358, field('tname', 'Название стола', 'Пятничный стол')) +
  at(16, 220, 358, h2('Режим', 'margin-bottom: 10px') + modePick(0)) +
  at(16, 470, 358, h2('Количество игроков', 'margin-bottom: 10px') + count(4, 'Количество игроков')) +
  at(16, 578, 358, row(`<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 22px">Заполнить места ботами</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">Бот уступит место, когда придёт игрок</span></span>${toggle('Заполнить места ботами', true)}`, 12, `min-height: 64px; border-bottom: 1px solid ${C.control}`) +
    row(`<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 22px">Не больше 5 карт в первом кону</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">В следующих конах до 6 карт</span></span>${toggle('Не больше 5 карт в первом кону', true)}`, 12, 'min-height: 64px')) +
  bottom(btn('Создать стол', 'Lobby', 'flame', { h: 60, fs: 18 })));

const seat = (x, y, id, sub) => `<div style="position: absolute; left: ${x}px; top: ${y}px; width: 100px; display: flex; flex-direction: column; align-items: center; text-align: center">${id ? pf(id, 68, { style: `border-radius: 34px; box-shadow: 0 0 0 6px ${C.ink};` }) : `<span style="width: 68px; height: 68px; box-sizing: border-box; border-radius: 34px; border: 2px dashed #6B6E78; background: ${C.ink}; display: flex; align-items: center; justify-content: center">${icon('plus', 24, C.muted)}</span>`}<span style="margin-top: 8px; font-size: 16px; font-weight: 600; line-height: 20px">${id ? (id === 'me' ? 'Ты' : PEOPLE[id][2]) : 'Свободно'}</span><span style="font-size: 13px; line-height: 17px; color: ${C.muted}">${sub}</span></div>`;
add('Lobby', 'Ожидание игроков', C.ink, C.bone, nav('Пятничный стол', 'Home') +
  at(16, 104, 358, `<div style="text-align: center; font-size: 14px; line-height: 20px; color: ${C.muted}">Подкидной, 36 карт, 4 игрока</div>`) +
  `<div style="position: absolute; left: 66px; top: 204px; width: 258px; height: 250px; border-radius: 60px; background: ${C.surface}"></div>` +
  back(54, 'position: absolute; left: 152px; top: 290px; transform: rotate(-10deg)') + back(54, `position: absolute; left: 180px; top: 288px; transform: rotate(6deg); box-shadow: 0 0 0 2px ${C.surface}`) +
  seat(145, 148, 'lena', 'за столом') + seat(16, 284, 'max', 'за столом') + seat(274, 284, '', 'займёт бот') + seat(145, 420, 'me', 'создатель') +
  at(24, 566, 342, `<div style="text-align: center">${h1('Ожидание игроков', 22).replaceAll('h1', 'h2')}${p('Отправь ссылку друзьям. Для игры нужно приложение.', `margin-top: 8px; color: ${C.muted}`)}</div>`) +
  bottom(row(btn('Отправить ссылку', '', 'bone', { style: 'flex: 1' }) + round('copy', 'Скопировать ссылку', '', C.control).replace('width: 44px; height: 44px', 'width: 56px; height: 56px').replace('border-radius: 22px', 'border-radius: 28px'), 10) + btn('Начать партию', 'Attack', 'flame', { h: 60, fs: 18 })));

// table statistics. won / lost = who gets +1 after this game (null on the company screen)
const BASE = { lena: [28, 10, 4], me: [30, 9, 9], dima: [24, 6, 6], max: [30, 5, 11] };
// place = wins minus times fool; equal points: fewer times fool is higher
const BASE6 = { olya: [17, 4, 1], lena: [17, 4, 2], taras: [15, 3, 2], max: [17, 3, 4], me: [16, 2, 3], dima: [17, 1, 5] };
const statTable = (played, won, lost, base = BASE) => {
    const td = (v, col, strong) => `<td style="padding: 0; text-align: right; font-variant-numeric: tabular-nums; color: ${col}; font-weight: ${strong ? 700 : 400}">${v}</td>`;
  const th = (t, i) => `<th scope="col" style="padding: 0; width: ${[56, 68, 62][i]}px; text-align: right; font-size: 13px; font-weight: 500; color: ${C.muted}">${t}</th>`;
  const rows = Object.entries(base).map(([id, [g, w, f]]) => { const W2 = w + (won === id), F = f + (lost === id); return { id, g: g + (played ? 1 : 0), w: W2, f: F, pts: W2 - F }; }).sort((x, y) => y.pts - x.pts || x.f - y.f);
  return `<table style="width: 100%; border-collapse: collapse; font-size: 16px; line-height: 22px"><thead><tr style="height: 30px"><th scope="col" style="padding: 0; text-align: left; font-size: 16px; font-weight: 700">Статистика</th>${['Игры', 'Победы', 'Дурак'].map(th).join('')}</tr></thead><tbody>${rows.map(({ id, g, w, f }) => { const me = id === 'me';
    return `<tr style="height: 33px"><th scope="row" style="padding: 0; text-align: left; font-weight: ${me ? 700 : 400}"><span style="display: flex; align-items: center; gap: 9px">${pf(id, 24)}${me ? 'Ты' : PEOPLE[id][2]}</span></th>${td(g, C.muted, me)}${td(w, won === id ? C.mint : C.bone, me || won === id)}${td(f, lost === id ? C.flameText : C.bone, me || lost === id)}</tr>`; }).join('')}</tbody></table>`; };
add('Company', 'Компания', C.yellow, C.ink,
  at(16, 52, 358, row(round('back', 'Назад', 'Companies', C.ink) + `<span style="flex: 1"></span>` + round('plus', 'Пригласить в компанию', 'Lobby', C.ink), 0)) +
  at(24, 112, 342, h1('Пятничный<br>стол', 34) + p('Сыграно 30 партий', 'margin-top: 10px; font-weight: 600')) +
  big('cap', 250, 128, 206) +
  `<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 426px; background: ${C.ink}; border-radius: 40px 40px 0 0"></div>` +
  at(24, 446, 342, `<div style="color: ${C.bone}">${statTable()}</div>`) +
  at(24, 624, 342, `<div style="color: ${C.bone}; border-top: 1px solid ${C.control}; padding-top: 14px; display: flex; gap: 14px; align-items: center">${pf('lena', 40)}<span><span style="display: block; font-size: 16px; font-weight: 600; line-height: 21px">Лена и Макс уже за столом</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">Ожидают 4 минуты</span></span></div>`) +
  bottom(btn('Присоединиться', 'Lobby', 'flame', { h: 60, fs: 18 })));

const line = (label, right, last) => `<div style="display: flex; align-items: center; justify-content: space-between; min-height: 56px; ${last ? '' : `border-bottom: 1px solid ${C.control}`}"><span style="font-size: 16px; font-weight: 500">${label}</span>${right}</div>`;
const val = (t) => `<span style="display: flex; align-items: center; gap: 6px; font-size: 16px; color: ${C.muted}">${t}${icon('next', 18, C.muted)}</span>`;
add('Profile', 'Профиль', C.ink, C.bone, rootHead('Профиль') +
  at(16, 124, 358, `<a href="Face.dc.html" style="display: flex; align-items: center; gap: 18px; color: ${C.bone}; text-decoration: none">${pf('me', 92)}<span style="flex: 1"><span style="display: block; ${D}; font-size: 24px; font-weight: 700; line-height: 30px">Саша</span><span style="display: block; margin-top: 4px; font-size: 15px; line-height: 20px; color: ${C.muted}">Изменить имя и аватар</span></span>${icon('edit', 22, C.bone)}</a>`) +
  at(16, 236, 358, `<a href="Decks.dc.html" style="display: flex; align-items: center; gap: 14px; height: 84px; box-sizing: border-box; padding: 0 18px 0 16px; border-radius: 28px; background: ${C.surface}; color: ${C.bone}; text-decoration: none"><span style="position: relative; display: block; width: 58px; height: 62px">${back(40, 'position: absolute; left: 2px; top: 4px; transform: rotate(-9deg)')}${back(40, `position: absolute; left: 14px; top: 3px; transform: rotate(6deg); box-shadow: 0 0 0 2px ${C.surface}`)}</span><span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 21px">Рубашки карт</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">Колпаки</span></span>${icon('next', 18, C.muted)}</a>`) +
  at(16, 332, 358, `<div style="background: ${C.surface}; border-radius: 28px; padding: 4px 18px">${line('Звук', toggle('Звук', true))}${line('Вибрация', toggle('Вибрация', true))}${line('Приглашения в игру', toggle('Приглашения в игру', false), true)}</div>`) +
  at(16, 520, 358, `<div style="background: ${C.surface}; border-radius: 28px; padding: 4px 18px">${line('Язык', val('Русский'))}${line('Почта', `<span style="font-size: 16px; color: ${C.muted}">sasha@example.com</span>`, true)}</div>`) +
  at(24, 654, 342, col(link('Выйти', 'Main') + link('Удалить аккаунт', 'Profile', C.flameText), 0)) + tabs('profile'));

/* ---------- ПАРТИЯ ---------- */
const take = (href = 'Throw') => btn('Взять', href, 'control', { h: 54, fs: 16, style: 'flex: 0 0 112px' });
const act = (l, href, kind = 'flame') => btn(l, href, kind, { h: 54, fs: 16, style: 'flex: 1' });
const opp = (id, text, o = {}) => ({ id, text, ...o });

add('Attack', 'Твой ход', C.ink, C.bone, game({
  opps: [opp('max', '6 карт', { def: true }), opp('lena', '6 карт'), opp('dima', '6 карт')], mine: .9,
  pairs: `<div style="position: absolute; left: 138px; top: 116px; width: 82px; height: 116px">${slot(0, 0, 82, 0)}</div>`,
  msg: '', hand: fan(['6c', '9s', 'Jc', 'Qh', 'Ac', '7d'], '6c'), buttons: act('Походить шестёркой', 'Throw') }));

add('Throw', 'Подкинуть или бито', C.ink, C.bone, game({
  opps: [opp('max', '5 карт', { time: .22 }), opp('lena', '4 карты', { def: true }), opp('dima', '5 карт', { time: .22 })], mine: .22,
  pairs: pair(0, '7c', 'Qc', { x0: 68 }) + pair(1, '7h', 'Kh', { x0: 72 }),
  msg: '', hand: fan(['9s', 'Ks', '8c', '10c', 'Ah', '6d'], 'Ks'),
  buttons: btn('Бито', 'Defend', 'control', { h: 54, fs: 16, style: 'flex: 0 0 112px' }) + act('Подкинуть короля', 'Defend') }));

const defOpps = [opp('max', '5 карт'), opp('lena', '6 карт'), opp('dima', '3 карты')];
const defPairs = pair(0, '8s', '10s') + pair(1, '8d', 'Jd') + pair(2, '10h', '', { open: true });
add('Defend', 'Отбиваешься', C.ink, C.bone, game({
  opps: defOpps, mine: .62, pairs: defPairs, msg: '',
  hand: fan(['9s', 'Qh', 'Ac', '7d'], 'Qh'), buttons: take('Cannot') + act('Отбить дамой', 'Transfer') }));

add('Cannot', 'Недопустимый ход', C.ink, C.bone, game({
  opps: defOpps, mine: .45, pairs: defPairs, msg: '',
  hand: fan(['9s', 'Qh', 'Ac', '7d'], ''), buttons: take('Transfer') + btn('Выбери карту', 'Defend', 'off', { h: 54, fs: 16, style: 'flex: 1' }),
  over: `<div role="status" style="position: absolute; left: 28px; top: 508px; width: 286px; box-sizing: border-box; border-radius: 20px; background: ${C.yellow}; color: ${C.ink}; padding: 13px 18px; font-size: 16px; font-weight: 600; line-height: 21px">Девятка пик не бьёт десятку червей: другая масть<svg aria-hidden="true" width="26" height="14" viewBox="0 0 26 14" fill="${C.yellow}" style="position: absolute; left: 28px; bottom: -13px"><path d="M0 0h26L9 14z"></path></svg></div>` }));

add('Transfer', 'Перевод', C.ink, C.bone, game({
  mode: 'Переводной, 36 карт',
  opps: [opp('max', '6 карт'), opp('lena', '6 карт'), opp('dima', '5 карт')], mine: .75,
  pairs: `<div style="position: absolute; left: 64px; top: 104px">${slot(12, 30, 80, 5)}${card('7h', { w: 82, edge: C.surface })}</div><svg aria-hidden="true" width="46" height="34" viewBox="0 0 46 34" fill="none" stroke="${C.bone}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: 172px; top: 150px"><path d="M4 17h36M29 6l11 11-11 11"></path></svg><div style="position: absolute; left: 232px; top: 128px; width: 80px; text-align: center">${pf('max', 60, { style: 'margin: 0 auto;' })}<div style="margin-top: 6px; font-size: 14px; font-weight: 600; line-height: 18px">Макс</div></div>`,
  msg: '', hand: fan(['9s', '10s', '8c', 'Ac', 'Qh', '7d'], '7d'),
  buttons: btn('Взять', 'Six', 'control', { h: 54, fs: 16, style: 'flex: 0 0 84px' }) + act('Отбить', 'Six') + act('Перевести', 'Six', 'bone') }));

const sp = [['6s', '8s'], ['6h', '9h'], ['8d', '10d'], ['9d', 'Jd'], ['10h', 'Qh'], ['8h', '']];
add('Six', '6 игроков, 6 атак', C.ink, C.bone, game({
  title: 'Общага', opps: [opp('max', '2 карты'), opp('lena', '1 карта'), opp('taras', '2 карты'), opp('olya', '1 карта'), opp('dima', '1 карта')],
  trump: '6c', deck: 0, mine: .36,
  pairs: sp.map(([a, b], i) => `<div style="position: absolute; left: ${20 + (i % 3) * 112}px; top: ${66 + Math.floor(i / 3) * 109}px; width: 100px; height: 102px">${b ? card(a, { w: 60, dim: true, big: false }) + card(b, { w: 60, x: 34, y: 14, rot: 4, edge: C.surface, big: false }) : slot(34, 14, 60, 4) + card(a, { w: 60, edge: C.surface, big: false })}</div>`).join(''),
  msg: '', hand: twoRows(['7s', '10s', 'Js', 'Qs', 'Ks', '7h', 'Jh', 'Kh', '7d', 'Qd', '8c', '9c', 'Ac'], 'Jh'),
  buttons: take('Offline') + act('Отбить валетом', 'Offline') }));

add('Offline', 'Игрок не в сети', C.ink, C.bone, game({
  opps: [opp('max', '6 карт'), opp('lena', '5 карт', { def: true, time: .6 }), opp('dima', 'не в сети', { off: true, hot: true, time: .7 })],
  pairs: `<div style="position: absolute; left: 130px; top: 104px">${slot(12, 30, 80, 5)}${card('9c', { w: 82, edge: C.surface })}</div>`,
  msg: 'Дима не в сети. Скоро место займёт бот', hand: fan(['10s', 'Ks', '6c', 'Jh', 'Ah', '8d'], ''),
  buttons: btn('Нет подходящих карт', 'YouFool', 'off', { h: 54, fs: 16, style: 'flex: 1' }) }));

/* ---------- КОНЕЦ ---------- */
const evening = (won, lost, y, base) => at(16, y, 358, `<div style="padding: 14px 20px 12px; border-radius: 28px; background: ${C.ink}; color: ${C.bone}">${statTable(true, won, lost, base)}</div>`);
const endBtns = (share) => bottom(btn('Реванш', 'Attack', 'flame', { h: 58, fs: 18 }) + share + `<div style="text-align: center">${link('На главную', 'Home', C.ink)}</div>`, 24);
const youFool = (id, title, text, art, y = 442, base) => add(id, title, C.bone, C.ink,
  at(0, 62, 390, `<div style="text-align: center">${h1('Ты дурак', 44)}${p(text, 'margin-top: 6px; color: #4C4E57')}</div>`) + art + evening(base ? 'olya' : 'lena', 'me', y, base) +
  endBtns(btn('Поделиться результатом', 'Share', 'sand', { h: 50, fs: 16 })));
youFool('YouFool', 'Ты дурак: 1 карта', 'На руках осталась шестёрка треф', foolCard(67, 152, 256));
youFool('YouFool3', 'Ты дурак: 2-4 карты', 'На руках осталось 3 карты', foolHand(['7h', '9s', 'Jc'], C.bone));
youFool('YouFool8', 'Ты дурак: 5 карт и больше', 'На руках осталось 8 карт', foolHand(['6c', '7h', '8s', '10c', 'Jh', 'Qs', '7s', '9h'], C.bone));
// 5-6 players: taller table, so the picture is 20% smaller
youFool('YouFoolSix', 'Ты дурак: 6 игроков', 'На руках осталось 3 карты', `<div style="position: absolute; left: 0; top: 0; width: 390px; height: 440px; transform: scale(.8); transform-origin: 50% 146px">${foolHand(['7h', '9s', 'Jc'], C.bone)}</div>`, 382, BASE6);

add('OtherFool', 'Проигрыш соперника', C.yellow, C.ink,
  at(0, 62, 390, `<div style="text-align: center">${h1('Макс дурак', 40)}${p('У тебя второе место', 'margin-top: 6px; font-weight: 500')}</div>`) +
  `<svg aria-hidden="true" style="position: absolute; left: 95px; top: 250px; overflow: visible" width="200" height="200" viewBox="0 0 60 60"><path d="M8 24C14 6 46 6 52 24Z" fill="${C.ink}"></path><g class="fe"><circle cx="22" cy="32" r="3" fill="${C.ink}"></circle><circle cx="38" cy="32" r="3" fill="${C.ink}"></circle></g><path class="fm-sad" d="M21 46c5-6 13-6 18 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"></path></svg>` + `<svg class="lone-hat" role="img" aria-label="Шутовской колпак на грустном лице" style="position: absolute; left: 55px; top: 164px; overflow: visible" width="280" height="149" viewBox="0 0 300 160"><g transform="rotate(-5 150 138)">${hat(C.flame, C.bone, C.blue)}</g></svg>` +
  evening('lena', 'max', 442) +
  endBtns(btn('Поделиться результатом', 'Share', 'ink', { h: 50, fs: 16 })).replace(`background: ${C.flame}`, `background: ${C.bone}`));

add('Draw', 'Ничья', C.blue, C.ink,
  at(0, 62, 390, `<div style="text-align: center">${h1('Ничья', 48)}${p('В этой партии нет проигравшего', 'margin-top: 6px; font-weight: 500')}</div>`) +
  faceCard('me', 40, 232, 138, -9, C.blue, '') + faceCard('dima', 212, 232, 138, 9, C.blue, 'late') +
  `<svg class="lone-hat" role="img" aria-label="Шутовской колпак лежит между картами" style="position: absolute; left: 115px; top: 354px; overflow: visible" width="160" height="88" viewBox="0 0 300 165"><g transform="rotate(9 150 90)">${hat(C.flame, C.yellow, C.bone)}</g></svg>` +
  evening('lena', null, 474).replace('/', '/') +
  bottom(btn('Реванш', 'Attack', 'ink', { h: 58, fs: 18 }) + `<div style="text-align: center">${link('На главную', 'Home', C.ink)}</div>`, 24));

add('Share', 'Картинка для чата', C.flame, C.ink,
  at(24, 26, 342, `<div style="text-align: center">${h1('Саша дурак', 40)}${p('10 раз за 31 партию', 'margin-top: 4px; font-size: 18px; font-weight: 600')}</div>`) +
  foolCard(58, 118, 274, [C.bone, C.yellow, C.blue]) +
  at(24, 438, 342, `<div style="text-align: center; font-size: 15px; font-weight: 600; line-height: 20px">Пятничный стол</div>`), 390, 488);

for (const n of ['YouFool', 'YouFool3', 'YouFool8', 'YouFoolSix', 'OtherFool', 'Draw']) S[n].css = FOOL_CSS;

/* ---------- ОНЛАЙН ---------- */
add('Online', 'Играть онлайн', C.ink, C.bone, nav('Играть онлайн', 'Home') +
  at(16, 120, 358, h1('Случайные<br>соперники', 30).replaceAll('h1', 'h2') + p('Игра подберёт соперников автоматически. Без ставок и фишек.', `margin-top: 12px; color: ${C.muted}`)) +
  at(16, 274, 358, h2('Режим', 'margin-bottom: 10px') + modePick(1)) +
  at(16, 526, 358, h2('Количество игроков', 'margin-bottom: 10px') + count(4, 'Количество игроков')) +
  bottom(btn('Найти игру', 'Search', 'flame', { h: 60, fs: 18 })));

const seatCard = (x, y, rot, id) => id
  ? faceCard(id, x, y, 132, rot, C.blue) + `<div style="position: absolute; left: ${x}px; top: ${y + 148}px; width: 132px; text-align: center; font-size: 16px; font-weight: 700; line-height: 20px; transform: rotate(${rot}deg); transform-origin: 50% -55px">${id === 'me' ? 'Ты' : PEOPLE[id][2]}</div>`
  : back(132, `position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); box-shadow: 0 0 0 6px ${C.blue}`);
add('Search', 'Поиск игроков', C.blue, C.ink,
  at(16, 52, 44, round('close', 'Отменить поиск', 'Online', C.ink)) +
  at(24, 112, 342, h1('Поиск игроков', 32) + p('Найдено 2 из 4. Прошло 14 секунд', 'margin-top: 8px; font-weight: 500')) +
  seatCard(48, 218, -4, 'me') + seatCard(208, 214, 3, 'taras') + seatCard(46, 424, 3, '') + seatCard(210, 420, -4, '') +
  bottom(`<div style="text-align: center; font-size: 16px; font-weight: 500; line-height: 22px">Мало игроков онлайн. Начать с ботами?</div>` + btn('Добавить двух ботов', 'Phrases', 'ink', { h: 58 })));

const phrases = ['Привет', 'Удачи', 'Хороший ход', 'Поторопись', 'Реванш?', 'Спасибо за игру'];
add('Phrases', 'Быстрые фразы', C.ink, C.bone, game({
  title: 'Онлайн', mode: 'Переводной, 36 карт', backTo: 'Online', right: round('chat', 'Фразы', 'Phrases', C.flame, C.ink),
  opps: [opp('taras', '6 карт'), opp('bot', '6 карт', { name: 'Бот 1' }), opp('bot', '6 карт', { name: 'Бот 2', time: .66 })],
  pairs: `<div style="position: absolute; left: 138px; top: 116px">${slot(0, 0, 82, 0)}</div>`, msg: '', hand: '', buttons: '',
  over: `<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 408px; border-radius: 36px 36px 0 0; background: ${C.bone}; color: ${C.ink}"></div>` +
    at(24, 460, 342, row(h1('Быстрые фразы', 20, `flex: 1; color: ${C.ink}`).replaceAll('h1', 'h2') + round('close', 'Закрыть', 'OnlineEnd', '#DDD8CB', C.ink), 0)) +
    at(16, 520, 358, `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">${phrases.map((t) => btn(t, '', 'sand', { h: 52, fs: 16 })).join('')}</div>`) +
    at(16, 712, 358, `<div style="display: flex; justify-content: space-between">${['wink', 'angry', 'shock', 'sleepy', 'stache'].map((f) => `<button type="button" aria-label="${kindNames[f]}" style="width: 56px; height: 56px; border: 0; padding: 0; border-radius: 28px; background: transparent">${face(f, C.lilac, 56)}</button>`).join('')}</div>`) +
    at(24, 778, 342, link('Скрыть фразы соперников', 'Phrases', C.ink, 'font-size: 15px')) }));

const place = (n, id, name, sub, opt) => `<div style="display: flex; align-items: center; gap: 14px; min-height: 66px; ${n < 4 ? `border-bottom: 1px solid ${C.control}` : ''}"><span style="width: 22px; ${D}; font-size: 18px; font-weight: 600">${n}</span>${pf(id, 44)}<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600; line-height: 21px">${name}</span>${sub ? `<span style="display: block; font-size: 14px; line-height: 18px; color: ${n === 4 ? C.flameText : C.muted}">${sub}</span>` : ''}</span>${opt ? round('flag', 'Пожаловаться на игрока ' + name, '', 'transparent', C.muted) : ''}</div>`;
add('OnlineEnd', 'Итог онлайн-игры', C.lilac, C.ink,
  at(0, 62, 390, `<div style="text-align: center">${h1('Первое место', 34)}${p('Партия завершена', 'margin-top: 6px; font-weight: 500')}</div>`) +
  big('wink', 270, 60, 118) +
  at(16, 386, 358, `<div style="padding: 6px 12px 6px 20px; border-radius: 28px; background: ${C.ink}; color: ${C.bone}">${place(1, 'me', 'Ты', '')}${place(2, 'bot', 'Бот 1', '')}${place(3, 'taras', 'Тарас', '', true)}${place(4, 'bot', 'Бот 2', 'дурак')}</div>`) +
  bottom(btn('Сыграть ещё раз', 'Search', 'ink', { h: 56 }) + row(btn('Другие игроки', 'Search', 'bone', { h: 50, fs: 16, style: 'flex: 1' }) + btn('На главную', 'Home', 'bone', { h: 50, fs: 16, style: 'flex: 1' }))));

/* ---------- РУБАШКИ ---------- */
const FREE = [['romb', 'Ромб'], ['hats', 'Колпаки'], ['suits', 'Масти'], ['collar', 'Воротник']];
const PAID = [['black', 'Чёрная'], ['stripes', 'Линии'], ['line', 'Контур'], ['spiral', 'Гипноз'], ['harlequin', 'Арлекин']];
const check = `<span style="position: absolute; right: -7px; top: -7px; width: 26px; height: 26px; border-radius: 13px; background: ${C.flame}; box-shadow: 0 0 0 3px ${C.ink}; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${C.ink}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l5 5L19.500 7"></path></svg></span>`;
const tileBack = ([k, name], sel, sub, href) => { const on = k === sel;
  const inner = `<span style="position: relative; display: block; border-radius: 12px; box-shadow: ${on ? `0 0 0 3px ${C.ink}, 0 0 0 6px ${C.flame}` : `0 0 0 1px #3A3E49`}">${back(76, '', k)}${on ? check : ''}</span><span style="display: block; margin-top: 11px; text-align: center; font-size: 14px; font-weight: 600; line-height: 18px">${name}</span>${sub ? `<span style="display: block; text-align: center; font-size: 14px; line-height: 18px; color: ${C.muted}">${sub}</span>` : ''}`;
  return href ? `<a href="${href}.dc.html" aria-label="${name}${sub ? ', ' + sub : ''}" style="display: block; flex: none; width: 76px; color: ${C.bone}; text-decoration: none">${inner}</a>` : `<div style="flex: none; width: 76px">${inner}</div>`; };
const NAMES = Object.fromEntries([...FREE, ...PAID]);
const scrollRow = (top, inner) => `<div style="position: absolute; left: 0; top: ${top}px; width: 390px; box-sizing: border-box; padding: 10px 16px; display: flex; gap: 12px; align-items: flex-start; overflow-x: auto; scrollbar-width: none">${inner}</div>`;
const decks = (sel, owned, links) => nav('Рубашки карт', 'Profile') +
  `<div style="position: absolute; left: 16px; top: 116px; width: 358px; height: 192px; border-radius: 32px; background: ${C.surface}">${back(100, `position: absolute; left: 34px; top: 27px; transform: rotate(-9deg)`, sel)}${back(100, `position: absolute; left: 62px; top: 24px; transform: rotate(5deg); box-shadow: 0 0 0 4px ${C.surface}`, sel)}<div style="position: absolute; left: 192px; top: 66px; width: 156px">${h1(NAMES[sel], 21).replaceAll('h1', 'h2')}<div style="margin-top: 6px; font-size: 15px; line-height: 20px; color: ${C.muted}">Сейчас на столе</div></div></div>` +
  at(24, 330, 342, h2('Бесплатные', 'font-size: 18px')) + scrollRow(356, FREE.map((f) => tileBack(f, sel, '', links[f[0]])).join('')) +
  at(24, 542, 342, h2('Особые', 'font-size: 18px')) + scrollRow(568, PAID.map((f) => tileBack(f, sel, owned.includes(f[0]) ? 'Куплена' : '$0.99', links[f[0]])).join('')) +
  at(24, 766, 342, `<div style="text-align: center">${link('Восстановить покупки', links.self)}</div>`);
add('Decks', 'Выбор рубашки', C.ink, C.bone, decks('hats', [], { black: 'BackBuy', self: 'Decks' }));
add('BackBuy', 'Покупка рубашки', C.ink, C.bone, `<div style="position: absolute; left: 0; top: 0; width: 390px; height: 500px; background: ${C.flame}; border-radius: 0 0 40px 40px; overflow: hidden">${back(210, 'position: absolute; left: 62px; top: 142px; transform: rotate(-11deg)', 'black')}${back(210, `position: absolute; left: 112px; top: 134px; transform: rotate(5deg); box-shadow: 0 0 0 6px ${C.flame}`, 'black')}</div>` +
  at(16, 52, 358, round('back', 'Назад', 'Decks', C.ink)) +
  at(24, 532, 342, h1('Чёрная', 34) + p('Особая рубашка. Покупается один раз и остаётся у тебя навсегда.', `margin-top: 10px; color: ${C.muted}`)) +
  bottom(btn('Купить за $0.99', 'DecksBought', 'flame', { h: 58, fs: 18 })));
add('DecksBought', 'Рубашка куплена', C.ink, C.bone, decks('black', ['black'], { hats: 'Decks', self: 'DecksBought' }));
setBack('black');
add('BlackTable', 'Партия с чёрной рубашкой', C.ink, C.bone, game({
  opps: defOpps, mine: .62, pairs: defPairs, msg: '',
  hand: fan(['9s', 'Qh', 'Ac', '7d'], 'Qh'), buttons: take('Cannot') + act('Отбить дамой', 'Transfer') }));
setBack('hats');
const shelf = (t, sub, list) => `<div><div style="display: flex; align-items: baseline; gap: 14px; margin-bottom: 22px"><h2 style="margin: 0; ${D}; font-size: 26px; font-weight: 700; line-height: 32px">${t}</h2><span style="font-size: 18px; line-height: 24px; color: ${C.muted}">${sub}</span></div><div style="display: flex; gap: 32px">${list.map(([k, name]) => `<div style="width: 210px">${back(210, 'box-shadow: 0 0 0 1px #3A3E49', k)}<div style="display: flex; align-items: center; gap: 14px; margin-top: 18px">${back(50, 'flex: none; box-shadow: 0 0 0 1px #3A3E49', k)}<span style="${D}; font-size: 17px; font-weight: 600; line-height: 22px">${name}</span></div></div>`).join('')}</div></div>`;
add('Backs', 'Все рубашки', C.surface, C.bone, at(50, 46, 1200, col(shelf('Бесплатные', 'есть у всех', FREE) + shelf('Особые', '$0.99 за каждую, один раз', PAID), 52)), 1278, 1036);

const st = (t, f, o = {}) => `<div style="width: 170px; display: flex; flex-direction: column; align-items: center; gap: 24px">${timed(pf(o.who || 'lena', 104), 104, { time: f, cls: o.cls, def: o.def, badge: 36, edge: C.surface })}<span style="font-size: 17px; font-weight: 600; line-height: 22px; text-align: center">${t}</span></div>`;
const own = (f, cls) => `<div style="width: 170px">${timeLine(f, 170, cls)}</div>`;
add('Timer', 'Линия времени', C.surface, C.bone, at(40, 40, 900, `<h2 style="margin: 0 0 34px; ${D}; font-size: 24px; font-weight: 700; line-height: 30px">Линия времени</h2><div style="display: flex; gap: 10px">${st('Времени много', .85)}${st('Меньше половины', .42, { who: 'olya' })}${st('Почти вышло', .14, { who: 'dima' })}${st('В движении', 1, { who: 'me', cls: 'live' })}${st('Отбивается', 0, { who: 'taras', def: true })}</div><h2 style="margin: 44px 0 22px; font-size: 18px; font-weight: 700; line-height: 24px">Твоё время, над кнопками</h2><div style="display: flex; gap: 10px">${own(.85)}${own(.42)}${own(.14)}${own(1, 'livebar')}</div>`), 970, 410);
S.Timer.css = `@keyframes drain{from{stroke-dashoffset:0}to{stroke-dashoffset:100}}@keyframes drainbar{from{transform:scaleX(1)}to{transform:scaleX(0)}}@keyframes hue{0%,46%{stroke:${C.mint}}54%,71%{stroke:${C.yellow}}79%,100%{stroke:${C.flame}}}@keyframes huebar{0%,46%{background:${C.mint}}54%,71%{background:${C.yellow}}79%,100%{background:${C.flame}}}.live [data-t]{animation:drain 8s linear infinite,hue 8s linear infinite}.livebar{animation:drainbar 8s linear infinite,huebar 8s linear infinite}@media (prefers-reduced-motion:reduce){.live [data-t],.livebar{animation-timing-function:steps(8)}}`;

/* ---------- OUTPUT ---------- */
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&amp;family=Unbounded:wght@500;600;700&amp;display=swap">';
const css = `body{margin:0}a{color:${C.bone}}a:hover{color:${C.flameText}}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid ${C.blue};outline-offset:3px}button{cursor:pointer}`;
const root = (s) => `<div style="position: relative; width: ${s.w}px; height: ${s.h}px; box-sizing: border-box; overflow: hidden; background: ${s.bg}; color: ${s.fg}; font-family: Onest, sans-serif">\n${s.html}\n</div>`;
const out = process.argv[2];
mkdirSync(out + '/project', { recursive: true }); mkdirSync(out + '/html', { recursive: true });
for (const [n, s] of Object.entries(S)) {
  writeFileSync(`${out}/project/${n}.dc.html`, `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>${s.title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${FONT}
<style>${css}${s.css || ''}</style>
</helmet>
${root(s)}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${s.w},"height":${s.h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`);
  writeFileSync(`${out}/html/${n}.html`, `<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width">\n<title>${s.title}</title>\n${FONT}\n<style>${css}${s.css || ''}</style>\n</head>\n<body>\n${root(s).replaceAll('.dc.html"', '.html"')}\n</body>\n</html>\n`);
}
const rows = [
  ['Вход', ['Main', 'SignUp', 'Code', 'Face', 'Invite']],
  ['Меню и стол', ['Home', 'Catalog', 'HomePoker', 'Companies', 'CompaniesEmpty', 'Company', 'Profile', 'NewTable', 'Lobby']],
  ['Партия', ['Attack', 'Throw', 'Defend', 'Cannot', 'Transfer', 'Six', 'Offline', 'Timer']],
  ['Конец партии', ['YouFool', 'YouFool3', 'YouFool8', 'YouFoolSix', 'OtherFool', 'Draw', 'Share']],
  ['Онлайн со случайными людьми', ['Online', 'Search', 'Phrases', 'OnlineEnd']],
  ['Рубашки карт', ['Decks', 'BackBuy', 'DecksBought', 'BlackTable', 'Backs']],
];
const boards = {}, notes = {}, order = [];
rows.forEach(([t, names], r) => {
  const y = r * 1240;
  notes['row' + (r + 1)] = { x: 0, y: y - 250, text: t, kind: 'title1', maxW: names.length * 470 - 80 };
  names.forEach((n, i) => { boards[n + '.dc.html'] = { x: i * 470, y, w: S[n].w, h: S[n].h, title: S[n].title, ...(['Share', 'Backs', 'Timer'].includes(n) ? {} : { is_interactive: true, radius: 40 }) }; order.push(n + '.dc.html'); });
});
writeFileSync(out + '/project/canvas.json', JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z/, 'Z') }, title: 'Misflip: экраны приложения', launch: { view: 'canvas' }, pages: [], boards, order, notes, designSystems: [] }, null, 1));
// contact sheets for review
rows.forEach(([t, names], r) => writeFileSync(`${out}/html/sheet${r + 1}.html`, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#555;display:flex;gap:20px;padding:20px}iframe{border:0;width:390px;height:844px;flex:none}</style>${names.map((n) => `<iframe src="${n}.html"></iframe>`).join('')}`));
console.log(Object.keys(S).length, 'screens');
