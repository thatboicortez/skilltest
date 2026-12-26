export const C = {
  ink: '#0C0D10', surface: '#191B21', control: '#24272F', bone: '#F3F0E8', boneDim: '#CFCBC0',
  flame: '#FF5A36', flameText: '#FF7B5C', red: '#D93813', muted: '#A3A5AE',
  yellow: '#F2B632', blue: '#8FB8FF', mint: '#86D3AC', pink: '#F5A6C8', lilac: '#C3AEF7', bot: '#8A8D98',
};
const D = "font-family: Unbounded, sans-serif";

const SUIT = {
  s: '<path d="M12 2C5 8 2 11 2 14.4 2 17 4 18.8 6.4 18.8 8.2 18.8 9.8 18 10.8 16.6 10.6 19 9.8 20.8 8.4 22H15.6C14.2 20.8 13.4 19 13.2 16.6 14.2 18 15.8 18.8 17.6 18.8 20 18.8 22 17 22 14.4 22 11 19 8 12 2Z"></path>',
  h: '<path d="M12 21C5 15 2 11.5 2 7.8 2 4.9 4.2 3 6.8 3 9 3 11 4.3 12 6.4 13 4.3 15 3 17.2 3 19.8 3 22 4.9 22 7.8 22 11.5 19 15 12 21Z"></path>',
  d: '<path d="M12 1.5L20.5 12 12 22.5 3.5 12Z"></path>',
  c: '<circle cx="12" cy="6.8" r="4.9"></circle><circle cx="6.6" cy="14" r="4.9"></circle><circle cx="17.4" cy="14" r="4.9"></circle><path d="M10.6 11h2.8c0 5 .8 8.6 2.4 11H8.2c1.6-2.4 2.4-6 2.4-11Z"></path>',
};
export const suit = (s, size, color, style = '') =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" style="flex: none; ${style}">${SUIT[s]}</svg>`;

// card: 'К♠' style codes -> [rank, suit]
export const parse = (code) => [code.slice(0, -1), code.slice(-1)];
export function card(code, { x = 0, y = 0, w = 88, rot = 0, dim = false, raised = false, edge = '', big = true, z = '' } = {}) {
  const [r, s] = parse(code);
  const isRed = s === 'h' || s === 'd';
  const col = isRed ? (dim ? '#B52A0A' : C.red) : C.ink;
  const h = Math.round(w * 1.41);
  const fs = Math.max(19, Math.round(w * 0.265));
  const pad = Math.round(w * 0.115);
  const shadow = raised ? `box-shadow: 0 0 0 3px ${C.ink}, 0 0 0 6px ${C.flame};` : edge ? `box-shadow: 0 0 0 2px ${edge};` : '';
  return `<div style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: ${h}px; border-radius: ${Math.round(w * 0.16)}px; background: ${dim ? C.boneDim : C.bone}; color: ${col}; ${shadow} box-sizing: border-box; padding: ${pad}px; ${D}; font-size: ${fs}px; font-weight: 600; line-height: ${Math.round(fs * 1.05)}px; letter-spacing: ${r === '10' ? '-1px' : '0'}; ${rot ? `transform: rotate(${rot}deg);` : ''}${z}">${r}${suit(s, Math.round(w * 0.2), col, `display: block; margin-top: ${Math.round(w * 0.03)}px`)}${big ? suit(s, Math.round(w * 0.45), col, `position: absolute; right: ${pad}px; bottom: ${pad}px`) : ''}</div>`;
}
export const slot = (x, y, w, rot = 0, col = '#6B6E78') =>
  `<div style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; height: ${Math.round(w * 1.41)}px; border-radius: ${Math.round(w * 0.16)}px; border: 2px dashed ${col}; box-sizing: border-box; transform: rotate(${rot}deg)"></div>`;
const spin = (g) => g + '<g transform="rotate(180 50 70.5)">' + g + '</g>';
const star = (n, R, r, fill, turn = 0) => '<path fill="' + fill + '" d="' + Array.from({ length: n * 2 }, (_, q) => { const a = Math.PI * q / n + turn, d = q % 2 ? r : R; return (q ? 'L' : 'M') + (50 + d * Math.sin(a)).toFixed(1) + ' ' + (70.5 - d * Math.cos(a)).toFixed(1); }).join('') + 'Z"></path>';
const S12 = ['s', 'h', 'c', 'd', 's', 'h', 'c', 'd', 's', 'h', 'c', 'd'];
const frame = (n, r, c, w) => '<rect x="' + n + '" y="' + n + '" width="' + (100 - 2 * n) + '" height="' + (141 - 2 * n) + '" rx="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"></rect>';
export const BACKS = {
  romb: () => [C.flame, '<g fill="none" stroke="' + C.ink + '" stroke-width="5" transform="translate(0 .5)"><path d="M50 26L80 70 50 114 20 70Z"></path><path d="M50 48L65 70 50 92 35 70Z" fill="' + C.ink + '"></path></g>'],
  hats: () => [C.flame, '<rect x="6.500" y="6.500" width="87" height="128" rx="11" fill="none" stroke="' + C.ink + '" stroke-width="2.600"></rect>' + spin('<g transform="translate(9.500 28.500) scale(.27)">' + hat(C.bone, C.yellow, C.blue) + '</g>')],
  // 3 x 4 real checkerboard: colour alternates in every row, so nothing breaks in the middle
  suits: () => { const w = 100 / 3, h = 35.25;
    return [C.ink, S12.map((s, q) => { const c = q % 3, r = Math.floor(q / 3), on = (c + r) % 2 === 0, cx = w * (c + .5), cy = h * (r + .5);
      return (on ? '<rect x="' + (w * c).toFixed(3) + '" y="' + h * r + '" width="' + w.toFixed(3) + '" height="' + h + '" fill="' + C.flame + '"></rect>' : '') + '<g transform="translate(' + cx.toFixed(3) + ' ' + cy + ')' + (r > 1 ? ' rotate(180)' : '') + ' translate(-12 -12)" fill="' + (on ? C.ink : C.bone) + '">' + SUIT[s] + '</g>'; }).join('')]; },
  collar: () => [C.flame, star(12, 92, 62, C.ink) + star(12, 66, 44, C.yellow, Math.PI / 12) + star(12, 47, 31, C.blue) + star(12, 32, 20, C.bone, Math.PI / 12) + '<circle cx="50" cy="70.500" r="12" fill="' + C.ink + '"></circle><circle cx="50" cy="70.500" r="5" fill="' + C.flame + '"></circle>'],
  black: () => ['#000000', frame(13, 7, C.bone, 1.8)],
  stripes: () => ['#000000', '<clipPath id="stripes"><rect x="9" y="9" width="82" height="123" rx="9"></rect></clipPath><g clip-path="url(#stripes)" stroke="' + C.bone + '">' + Array.from({ length: 15 }, (_, q) => { const k2 = 120.5 + (q - 7) * 13.6, t = Math.abs(q - 7) / 7; return '<path d="M' + (k2 + 10).toFixed(1) + ' -10L' + (k2 - 151).toFixed(1) + ' 151" stroke-width="' + (1.6 + 4.6 * (1 - t)).toFixed(2) + '"></path>'; }).join('') + '</g>'],
  line: () => ['#000000', frame(6.5, 10.5, C.bone, 1.5) + spin('<g transform="translate(9.500 28.500) scale(.27)" fill="none" stroke="' + C.bone + '" stroke-width="5.500" stroke-linejoin="round"><path d="M112 82C106 38 40 40 22 78 50 74 66 92 72 126M188 82C194 38 260 40 278 78 250 74 234 92 228 126M124 126L112 82C118 44 134 22 150 12 166 22 182 44 188 82L176 126"></path><rect x="66" y="126" width="168" height="24" rx="12"></rect><g fill="' + C.bone + '" stroke="none"><circle cx="22" cy="82" r="12"></circle><circle cx="278" cy="82" r="12"></circle><circle cx="150" cy="14" r="12"></circle></g></g>')],
  spiral: () => [C.bone, Array.from({ length: 13 }, (_, q) => { const k2 = 1.42 * Math.pow(.8, q); return '<rect x="-50" y="-70.500" width="100" height="141" rx="14" fill="' + (q % 2 ? C.bone : '#000000') + '" transform="translate(50 70.500) rotate(' + q * 11 + ') scale(' + k2.toFixed(4) + ')"></rect>'; }).join('')],
  harlequin: () => { const cs = [C.yellow, C.lilac, C.mint, C.flame, C.blue, C.pink], w = 25, h = 35.25; let o = '', n = 0;
    for (let r = 0; r <= 8; r++) for (let c = 0; c <= 4; c++) { const x = c * w + (r % 2 ? w / 2 : 0), y = r * h / 2; if (x > 100) continue;
      o += '<path d="M' + x + ' ' + (y - 15.6) + 'L' + (x + 11) + ' ' + y + ' ' + x + ' ' + (y + 15.6) + ' ' + (x - 11) + ' ' + y + 'Z" fill="' + cs[(c * 2 + r * 5 + (r >> 1)) % 6] + '"></path>'; }
    return ['#000000', o]; },
};
let defBack = 'hats';
export const setBack = (k2) => { defBack = k2; return ''; };
export const back = (w, style = '', kind = defBack) => {
  const h = Math.round(w * 1.41), [bg, art] = BACKS[kind]();
  return `<div style="width: ${w}px; height: ${h}px; border-radius: ${Math.round(w * 0.16)}px; overflow: hidden; background: ${bg}; ${style}"><svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 100 141" style="display: block">${art}</svg></div>`;
};

const k = C.ink;
const eyes = (y = 32) => `<circle cx="22" cy="${y}" r="3" fill="${k}"></circle><circle cx="38" cy="${y}" r="3" fill="${k}"></circle>`;
const st = `fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
export const FEAT = {
  cap: `<path d="M8 24C14 6 46 6 52 24Z" fill="${k}"></path>${eyes()}<path d="M22 42c5 4 11 4 16 0" ${st}></path>`,
  glasses: `<circle cx="21" cy="28" r="8" ${st}></circle><circle cx="39" cy="28" r="8" ${st}></circle><path d="M29 28h2M24 44h12" ${st}></path>`,
  angry: `<path d="M16 24l9 3M44 24l-9 3" ${st}></path>${eyes()}<path d="M21 41c5 6 13 6 18 0z" fill="${k}"></path>`,
  wink: `<circle cx="21" cy="28" r="3.2" fill="${k}"></circle><path d="M34 29c2.500-2.500 6-2.500 8.500 0M20 39c5 7 15 7 20-1" ${st}></path>`,
  sleepy: `<path d="M15 29c3 3 7 3 10 0M35 29c3 3 7 3 10 0" ${st}></path><circle cx="30" cy="43" r="3.500" ${st}></circle>`,
  shock: `<circle cx="20" cy="27" r="7" ${st}></circle><circle cx="40" cy="27" r="7" ${st}></circle><circle cx="20" cy="27" r="2" fill="${k}"></circle><circle cx="40" cy="27" r="2" fill="${k}"></circle><ellipse cx="30" cy="45" rx="4" ry="5" fill="${k}"></ellipse>`,
  stache: `${eyes(27)}<path d="M30 38c-3-4-8-3-10 0-1 2-4 3-7 1 2 7 12 8 17 2 5 6 15 5 17-2-3 2-6 1-7-1-2-3-7-4-10 0z" fill="${k}"></path>`,
  fringe: `<path d="M4 27C5 12 16 1 30 1s25 11 26 26L46 20l-7 7-9-8-9 8-7-7z" fill="${k}"></path>${eyes(34)}<path d="M23 44c4 3 10 3 14 0" ${st}></path>`,
};
export function face(kind, color, size, { ring = false, off = false, style = '' } = {}) {
  const css = `flex: none; display: block; ${ring ? `border-radius: ${size}px; box-shadow: 0 0 0 3px ${C.ink}, 0 0 0 6px ${C.flame};` : ''}${style}`;
  if (kind === 'bot')
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 60 60" style="${css}"><path d="M30 12V4" stroke="${color}" stroke-width="4" stroke-linecap="round"></path><circle cx="30" cy="5" r="4" fill="${color}"></circle><rect x="4" y="11" width="52" height="47" rx="13" fill="${color}"></rect><rect x="16" y="25" width="8" height="10" rx="2" fill="${k}"></rect><rect x="36" y="25" width="8" height="10" rx="2" fill="${k}"></rect><path d="M20 46h20M26 43v6M34 43v6" stroke="${k}" stroke-width="3" stroke-linecap="round"></path></svg>`;
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 60 60" style="${css}"><circle cx="30" cy="30" r="30" fill="${off ? '#4A4D57' : color}"></circle>${FEAT[kind]}</svg>`;
}
export const hat = (side, mid, band) =>
  `<path d="M72 138C66 92 50 74 22 78 40 40 88 38 112 82 118 44 134 22 150 12 166 22 182 44 188 82 212 38 260 40 278 78 250 74 234 92 228 138Z" fill="${side}"></path><path d="M112 82C118 44 134 22 150 12 166 22 182 44 188 82L176 138H124Z" fill="${mid}"></path><rect x="66" y="126" width="168" height="24" rx="12" fill="${band}"></rect><circle cx="22" cy="82" r="13" fill="${k}"></circle><circle cx="278" cy="82" r="13" fill="${k}"></circle><circle cx="150" cy="14" r="13" fill="${k}"></circle>`;
const dots = (r) => `<circle cx="122" cy="192" r="${r}" fill="${C.bone}"></circle><circle cx="178" cy="192" r="${r}" fill="${C.bone}"></circle>`;
const stroke = `fill="none" stroke="${C.bone}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`;
const MOOD = {
  sad: `<g class="fe">${dots(9)}</g><path class="fm-sad" d="M118 242c18-18 46-18 64 0" ${stroke}></path>`,
  annoyed: `<g class="fe">${dots(9)}</g><path class="fb-l" d="M104 168l32 11" ${stroke}></path><path class="fb-r" d="M196 168l-32 11" ${stroke}></path><clipPath id="wave"><rect x="110" y="215" width="80" height="46" rx="4"></rect></clipPath><g clip-path="url(#wave)"><path class="fm-wave" d="M74 238${'c7-10 13-10 19 0s13 10 19 0'.repeat(5)}" ${stroke}></path></g>`,
  shocked: `<g class="fe"><g fill="none" stroke="${C.bone}" stroke-width="7"><circle cx="120" cy="190" r="18"></circle><circle cx="180" cy="190" r="18"></circle></g><g class="fp"><circle cx="120" cy="190" r="6" fill="${C.bone}"></circle><circle cx="180" cy="190" r="6" fill="${C.bone}"></circle></g></g><ellipse class="fm-o" cx="150" cy="242" rx="12" ry="17" fill="${C.bone}"></ellipse>`,
};
// calm loops: mostly still, short movement, only transforms
export const FOOL_CSS = `
@keyframes blink{0%,44%,50%,93%,100%{scale:1 1}47%,96%{scale:1.1 .18}}
@keyframes hop{0%,58%,88%,100%{translate:0 0;scale:1 1}62%{translate:0 0;scale:1.05 .95}68%{translate:0 -10px;scale:.98 1.03}74%{translate:0 0;scale:1.04 .96}80%{translate:0 -4px;scale:1 1}}
@keyframes jerk{0%,68%,86%,100%{translate:0 0;rotate:0deg}71%{translate:-5px 0;rotate:-1.5deg}74%{translate:5px 0;rotate:1.5deg}77%{translate:-4px 0;rotate:-1deg}81%{translate:3px 0;rotate:.6deg}}
@keyframes tremble{0%,40%,64%,100%{translate:0 0}43%,49%,55%,61%{translate:-2.5px 0}46%,52%,58%{translate:2.5px 0}}
@keyframes hat{0%,60%,96%,100%{rotate:0deg}68%{rotate:-3deg}76%{rotate:3deg}84%{rotate:-1.5deg}90%{rotate:.8deg}}
@keyframes sadmouth{0%,30%,100%{scale:1 1;translate:0 0}50%{scale:.8 1.15;translate:0 2px}70%{scale:1.06 .9;translate:0 0}}
@keyframes wave{to{translate:-38px 0}}
@keyframes browl{0%,42%,92%,100%{translate:0 0;rotate:0deg}56%,80%{translate:0 -9px;rotate:-20deg}}
@keyframes browr{0%,42%,92%,100%{translate:0 0;rotate:0deg}56%,80%{translate:0 -9px;rotate:20deg}}
@keyframes omouth{0%,38%,100%{scale:1 1}50%{scale:1.2 1.25}62%{scale:.7 .6}80%{scale:.85 .8}}
@keyframes pupils{0%,20%,100%{translate:0 0}28%,44%{translate:-7px 0}54%,72%{translate:7px 0}}
@keyframes sway{0%,100%{rotate:0deg}50%{rotate:2deg}}
.fe,.fm-sad,.fm-o,.fb-l,.fb-r,.fp{transform-box:fill-box;transform-origin:50% 50%}
.fe{animation:blink 5s linear infinite}.fe.late{animation-delay:-1.9s}
.fc{transform-origin:50% 96%}.fh{transform-box:fill-box;transform-origin:50% 100%}
.fc-sad{animation:hop 3.6s ease-in-out infinite}.fc-sad .fh{animation:hat 3.6s ease-in-out infinite}
.fc-annoyed{animation:jerk 3.4s linear infinite}.fc-annoyed .fh{animation:hat 3.4s ease-in-out infinite}
.fc-shocked{animation:tremble 3s linear infinite}.fc-shocked .fh{animation:hat 3s ease-in-out infinite}
.fm-sad{animation:sadmouth 3.6s ease-in-out infinite}.fm-wave{animation:wave 1.3s linear infinite}
.fb-l{animation:browl 2.8s ease-in-out infinite}.fb-r{animation:browr 2.8s ease-in-out infinite}
.fm-o{animation:omouth 3s ease-in-out infinite}.fp{animation:pupils 4s ease-in-out infinite}
.lone-hat{transform-origin:50% 90%;animation:hop 3.6s ease-in-out infinite}
.sway{animation:sway 4s ease-in-out infinite}.sway.late{animation-delay:-2s}
@media (prefers-reduced-motion:reduce){.fc,.fc *,.fe,.fm-sad,.lone-hat,.sway{animation:none!important}}`;
export const mood = (n) => n === 1 ? 'sad' : n < 5 ? 'annoyed' : 'shocked';
// front card (the lowest one) wears the hat, up to 5 others fan out to the left, the rest is "+N"
export const foolHand = (cards, bg) => {
  const [front, ...rest] = cards, shown = rest.slice(0, 5), more = rest.length - shown.length;
  const w = shown.length > 3 ? 226 : 246, cw = shown.length > 3 ? 86 : 108, step = shown.length > 3 ? 40 : 50;
  const half = 72 * w / 300, span = shown.length * step, cx = Math.min((390 + span) / 2 - 6, 382 - w * .47), top = 152 + (256 - w) / 2;
  const others = shown.map((c, i) => ({ c, i })).reverse().map(({ c, i }) => card(c, { w: cw, x: Math.round(cx - half - (i + 1) * step), y: Math.round(272 + i * 3), rot: -4 - i * 2.4, edge: C.ink })).join('');
  const [r, s] = parse(front);
  return others + foolCard(Math.round(cx - w / 2), Math.round(top), w, undefined, 'Карты проигравшего, на первой шутовской колпак', { r, s, mood: mood(cards.length), edge: bg }) +
    (more ? `<span style="position: absolute; left: ${Math.round(cx - half - span - 14)}px; top: 372px; min-width: 44px; height: 32px; box-sizing: border-box; padding: 0 8px; border-radius: 16px; background: ${C.flame}; box-shadow: 0 0 0 4px ${bg}; color: ${C.ink}; display: flex; align-items: center; justify-content: center; ${D}; font-size: 15px; font-weight: 700">+${more}</span>` : '');
};
export const foolCard = (x, y, w, colors = [C.flame, C.yellow, C.blue], label = 'Грустная шестёрка треф в шутовском колпаке', { r = '6', s = 'c', mood: m = 'sad', edge = '' } = {}) =>
  `<svg class="fc fc-${m}" role="img" aria-label="${label}" style="position: absolute; left: ${x}px; top: ${y}px; overflow: visible" width="${w}" height="${Math.round(w * 32 / 30)}" viewBox="0 0 300 320"><g transform="rotate(-6 150 190)"><rect x="78" y="104" width="144" height="204" rx="22" fill="${k}"${edge ? ` stroke="${edge}" stroke-width="12" paint-order="stroke"` : ''}></rect>${MOOD[m]}<g transform="translate(182 268) scale(1.15)" fill="${C.bone}">${SUIT[s]}</g><text x="94" y="294" font-family="Unbounded, sans-serif" font-size="30" font-weight="600" fill="${C.bone}">${r}</text><g class="fh">${hat(...colors)}</g></g></svg>`;

const ICON = {
  back: '<path d="M15 5l-7 7 7 7"></path>', plus: '<path d="M12 5v14M5 12h14"></path>', close: '<path d="M6 6l12 12M18 6L6 18"></path>',
  next: '<path d="M9 5l7 7-7 7"></path>', chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"></path>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"></path>',
  flag: '<path d="M6 21V4h12l-3 4.500 3 4.500H6"></path>', copy: '<path d="M9 9h11v11H9zM15 9V4H4v11h5"></path>',
};
export const icon = (n, size = 20, col = C.bone) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex: none">${ICON[n]}</svg>`;

const KIND = {
  flame: [C.flame, C.ink, 700], bone: [C.bone, C.ink, 700], control: [C.control, C.bone, 600],
  ink: [C.ink, C.bone, 700], sand: ['#DDD8CB', C.ink, 600], off: [C.surface, C.muted, 600],
};
export function btn(label, href, kind = 'flame', { h = 56, fs = 17, style = '', ic = '' } = {}) {
  const [bg, fg, fw] = KIND[kind];
  const css = `box-sizing: border-box; height: ${h}px; border: 0; border-radius: ${h / 2}px; background: ${bg}; color: ${fg}; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 10px; font-family: Onest, sans-serif; font-size: ${fs}px; font-weight: ${fw}; white-space: nowrap; ${style}`;
  const inner = (ic ? icon(ic, 20, fg) : '') + label;
  return href ? `<a href="${href}.dc.html" style="${css}">${inner}</a>` : `<button type="button" style="${css}">${inner}</button>`;
}
export const round = (n, label, href, bg = '#1B1D23', col = C.bone) => {
  const css = `width: 44px; height: 44px; flex: none; border: 0; padding: 0; border-radius: 22px; background: ${bg}; display: flex; align-items: center; justify-content: center`;
  return href ? `<a href="${href}.dc.html" aria-label="${label}" style="${css}">${icon(n, 20, col)}</a>` : `<button type="button" aria-label="${label}" style="${css}">${icon(n, 20, col)}</button>`;
};
export const link = (label, href, col = C.bone, style = '') =>
  `<a href="${href}.dc.html" style="color: ${col}; font-size: 16px; font-weight: 600; line-height: 22px; text-underline-offset: 4px; display: inline-flex; align-items: center; min-height: 44px; ${style}">${label}</a>`;

export const h1 = (t, size = 30, style = '') => `<h1 style="margin: 0; ${D}; font-size: ${size}px; font-weight: 700; line-height: ${Math.round(size * 1.14)}px; ${style}">${t}</h1>`;
export const h2 = (t, style = '') => `<h2 style="margin: 0; font-size: 16px; font-weight: 700; line-height: 22px; ${style}">${t}</h2>`;
export const p = (t, style = '') => `<p style="margin: 0; font-size: 16px; line-height: 23px; text-wrap: pretty; ${style}">${t}</p>`;
export const at = (x, y, w, inner, style = '') => `<div style="position: absolute; left: ${x}px; top: ${y}px; width: ${w}px; box-sizing: border-box; ${style}">${inner}</div>`;
export const bottom = (inner, b = 38) => `<div style="position: absolute; left: 16px; right: 16px; bottom: ${b}px; display: flex; flex-direction: column; gap: 10px">${inner}</div>`;
export const row = (inner, gap = 10, style = '') => `<div style="display: flex; align-items: center; gap: ${gap}px; ${style}">${inner}</div>`;
export const col = (inner, gap = 10, style = '') => `<div style="display: flex; flex-direction: column; gap: ${gap}px; ${style}">${inner}</div>`;
export const field = (id, label, value, { type = 'text', bg = C.control, fg = C.bone, lab = C.muted } = {}) =>
  `<div style="display: flex; flex-direction: column; gap: 8px"><label for="${id}" style="font-size: 14px; font-weight: 500; line-height: 19px; color: ${lab}">${label}</label><input id="${id}" type="${type}" value="${value}" style="box-sizing: border-box; width: 100%; height: 56px; border: 0; border-radius: 18px; background: ${bg}; color: ${fg}; padding: 0 18px; font-family: Onest, sans-serif; font-size: 18px; font-weight: 600"></div>`;
export const nav = (title, backTo, right = '') =>
  `<div style="position: absolute; left: 16px; right: 16px; top: 52px; height: 44px; display: flex; align-items: center; justify-content: space-between">${round('back', 'Назад', backTo)}<h1 style="margin: 0; ${D}; font-size: 16px; font-weight: 600; line-height: 22px">${title}</h1>${right || '<span style="width: 44px"></span>'}</div>`;
export const toggle = (label, on) =>
  `<button type="button" role="switch" aria-checked="${on}" aria-label="${label}" style="width: 56px; height: 44px; flex: none; border: 0; padding: 6px 0; background: transparent"><span style="display: flex; box-sizing: border-box; width: 56px; height: 32px; padding: 4px; border-radius: 16px; background: ${on ? C.flame : '#3A3E49'}; justify-content: ${on ? 'flex-end' : 'flex-start'}"><span style="width: 24px; height: 24px; border-radius: 12px; background: ${on ? C.ink : C.bone}"></span></span></button>`;
export const bars = (rows, max, { nameW = 56 } = {}) =>
  `<div style="display: grid; grid-template-columns: ${nameW}px minmax(0, 1fr) 24px; gap: 0 12px; align-items: center; font-size: 16px; line-height: 32px">` +
  rows.map(([n, v, c, me]) => `<div style="font-weight: ${me ? 700 : 400}">${n}</div><div style="width: ${v ? Math.round(v / max * 100) + '%' : '12px'}; height: 12px; border-radius: 6px; background: ${c}"></div><div style="text-align: right; font-weight: ${me ? 700 : 400}; font-variant-numeric: tabular-nums">${v}</div>`).join('') + '</div>';

export const PEOPLE = {
  me: ['wink', C.lilac, 'Саша'], max: ['cap', C.yellow, 'Макс'], lena: ['glasses', C.blue, 'Лена'], dima: ['angry', C.bone, 'Дима'],
  olya: ['fringe', C.pink, 'Оля'], taras: ['stache', C.mint, 'Тарас'], bot: ['bot', C.bot, 'Бот'],
};
export const pf = (id, size, o) => face(PEOPLE[id][0], PEOPLE[id][1], size, o);

const SUITNAME = { s: 'пики', h: 'червы', d: 'бубны', c: 'трефы' };
// time left: green > 1/2, yellow > 1/4, then red. Length tells the same without colour
export const tone = (f) => f > .5 ? C.mint : f > .25 ? C.yellow : C.flame;
export const ring = (size, f, { grey = false, cls = '' } = {}) => {
  const st = size > 80 ? 6 : 4, r = size / 2 + st + .5, box = 2 * r + st, len = 2 * Math.PI * r, c = grey ? C.muted : tone(f);
  return `<svg ${cls ? `class="${cls}" ` : ''}aria-hidden="true" width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" fill="none" stroke-width="${st}" style="position: absolute; left: ${(size - box) / 2}px; top: ${(size - box) / 2}px"><circle cx="${box / 2}" cy="${box / 2}" r="${r}" stroke="#343843"></circle><circle data-t cx="${box / 2}" cy="${box / 2}" r="${r}" stroke="${c}" stroke-linecap="round" pathLength="100" stroke-dasharray="${(f * 100).toFixed(1)} 100" transform="rotate(-90 ${box / 2} ${box / 2})"></circle></svg>`; };
export const shield = (s = 22, edge = C.ink) => `<span role="img" aria-label="Отбивается" style="position: absolute; right: -5px; bottom: -4px; width: ${s}px; height: ${s}px; border-radius: ${s / 2}px; background: ${C.bone}; box-shadow: 0 0 0 3px ${edge}; display: flex; align-items: center; justify-content: center"><svg aria-hidden="true" width="${s * .64}" height="${s * .64}" viewBox="0 0 24 24" fill="${C.ink}"><path d="M12 1.500l9 3.200v6.600c0 5.400-3.700 9.300-9 11.200-5.300-1.900-9-5.800-9-11.200V4.700Z"></path></svg></span>`;
export const seat = (inner, size, { time, def, grey, cls, badge, edge } = {}) => `<div ${time ? `role="timer" aria-label="Осталось ${Math.round(time * 100)}% времени" ` : ''}style="position: relative; width: ${size}px; height: ${size}px">${inner}${time ? ring(size, time, { grey, cls }) : ''}${def ? shield(badge, edge) : ''}</div>`;
export const line = (f, w = 358, cls = '') => `<div role="timer" aria-label="Твоё время, осталось ${Math.round(f * 100)}%" style="width: ${w}px; height: 6px; border-radius: 3px; background: #343843; overflow: hidden"><div ${cls ? `class="${cls}" ` : ''}style="width: 100%; height: 6px; border-radius: 3px; background: ${tone(f)}; transform-origin: 0 50%; width: ${(f * 100).toFixed(1)}%"></div></div>`;
export function game({ title = 'Пятничный стол', mode = 'Подкидной, 36 карт', opps, trump = '9d', deck = 12, mine = 0, pairs = '', msg, hand, buttons, right, over = '', backTo = 'Home' }) {
  const fs = opps.length > 3 ? 48 : 54;
  const ts = parse(trump)[1];
  const o = opps.map((q) => `<div style="display: flex; flex-direction: column; align-items: center; gap: 4px">${seat(pf(q.id, fs, { off: q.off }), fs, { time: q.time, def: q.def, grey: q.off })}<div style="margin-top: 6px; font-size: 15px; font-weight: 600; line-height: 18px">${q.name || PEOPLE[q.id][2]}</div><div style="font-size: 13px; line-height: 16px; white-space: nowrap; color: ${q.hot ? C.flameText : C.muted}">${q.text}</div></div>`).join('');
  const tcol = ts === 'h' || ts === 'd' ? C.red : C.ink;
  const stock = deck > 0
    ? `<div style="position: absolute; left: 20px; top: 18px; width: 112px; height: 72px"><div style="position: absolute; left: 34px; top: 10px; width: 76px; height: 50px; border-radius: 8px; background: ${C.bone}; display: flex; align-items: center; justify-content: flex-end; gap: 3px; padding-right: 7px; box-sizing: border-box; color: ${tcol}; ${D}; font-size: 19px; font-weight: 700">${parse(trump)[0]}${suit(ts, 15, tcol)}</div><div style="position: absolute; left: 4px; top: 4px; width: 50px; height: 70px; border-radius: 9px; background: ${['black', 'line', 'stripes'].includes(defBack) ? '#5A5D67' : '#B93414'}"></div>${back(50, `position: absolute; left: 0; top: 0; box-shadow: 0 0 0 1px ${C.surface}`)}</div>
<div style="position: absolute; left: 146px; top: 30px"><div style="font-size: 15px; font-weight: 600; line-height: 22px">Козырь: ${SUITNAME[ts]}</div><div style="font-size: 14px; line-height: 20px; color: ${C.muted}">В колоде ${deck} карт</div></div>`
    : `<div style="position: absolute; left: 20px; top: 16px; display: flex; align-items: center; gap: 12px"><span style="width: 40px; height: 40px; border-radius: 10px; background: ${C.bone}; display: flex; align-items: center; justify-content: center">${suit(ts, 24, tcol)}</span><span><span style="display: block; font-size: 15px; font-weight: 600; line-height: 20px">Козырь: ${SUITNAME[ts]}</span><span style="display: block; font-size: 14px; line-height: 19px; color: ${C.muted}">Колода пуста</span></span></div>`;
  return `<div style="position: absolute; left: 16px; right: 16px; top: 52px; display: flex; align-items: center; justify-content: space-between">${round('back', 'Выйти из партии', backTo)}<div style="text-align: center"><h1 style="margin: 0; ${D}; font-size: 15px; font-weight: 600; line-height: 20px">${title}</h1><div style="font-size: 13px; line-height: 18px; color: ${C.muted}">${mode}</div></div>${right || round('chat', 'Пригласить друга', 'Lobby').replace(ICON.chat, ICON.plus)}</div>
<div style="position: absolute; left: 12px; right: 12px; top: 110px; display: grid; grid-template-columns: repeat(${opps.length}, minmax(0, 1fr)); gap: 4px; text-align: center">${o}</div>
<div style="position: absolute; left: 16px; top: 216px; width: 358px; height: 326px; box-sizing: border-box; border-radius: 36px; background: ${C.surface}">${stock}${msg ? pairs : `<div style="position: absolute; left: 0; top: 18px">${pairs}</div>`}
<div style="position: absolute; left: 18px; right: 18px; bottom: 16px; text-align: center; font-size: 15px; font-weight: 500; line-height: 20px; text-wrap: balance">${msg}</div></div>
<div style="position: absolute; left: 16px; top: 556px; width: 358px; height: 176px">${hand}</div>
${mine ? `<div style="position: absolute; left: 16px; top: 740px">${line(mine)}</div>` : ''}<div style="position: absolute; left: 16px; right: 16px; bottom: 38px; display: flex; gap: 10px">${buttons}</div>${over}`;
}
export const pair = (i, a, b, { w = 76, x0 = 14, y0 = 108, dx = 113, open = false } = {}) =>
  `<div style="position: absolute; left: ${x0 + i * dx}px; top: ${y0}px; width: ${w + 30}px; height: ${Math.round(w * 1.41) + 28}px">${b ? card(a, { w, dim: true, big: false }) + card(b, { w, x: 29, y: 26, rot: 4, edge: C.surface }) : (open ? slot(29, 26, w, 4) : '') + card(a, { w, edge: C.surface })}</div>`;
export function fan(cards, sel) {
  const n = cards.length, w = 88, step = Math.min(88, (358 - w) / Math.max(1, n - 1)), x0 = (358 - (w + step * (n - 1))) / 2;
  return cards.map((c, i) => {
    const t = n > 1 ? i / (n - 1) * 2 - 1 : 0;
    const up = c === sel;
    return card(c, { w, x: Math.round(x0 + i * step), y: up ? 6 : Math.round(28 + t * t * 8), rot: up ? 0 : +(t * 5).toFixed(1), raised: up, edge: up ? '' : C.ink });
  }).join('');
}
export function twoRows(cards, sel) {
  const w = 80, half = Math.ceil(cards.length / 2);
  return [cards.slice(0, half), cards.slice(half)].map((r, ri) => r.map((c, i) => card(c, { w, x: Math.round(i * (358 - w) / (half - 1)), y: ri * 62 + (c === sel ? -6 : 4), raised: c === sel, edge: c === sel ? '' : C.ink })).join('')).join('');
}
export const mini = (w, h, inner) => `<span aria-hidden="true" style="position: relative; display: block; width: ${w}px; height: ${h}px">${inner}</span>`;
