/* Шкет и Маня — сцены. Каждая сцена: когда может выпасть, что написано и как всё расставлено в 3D-комнате.
   setup(W, c): W.pose(герой, поза) и W.P.<предмет>(...). Координаты: x — влево/вправо, z — к нам, верх матраса W.TOP.
   Всё личное (имя, дата, прозвища, подписи) — в CONFIG, чтобы править в одном месте. */
(function () {
'use strict';

const CONFIG = {
  name: 'Вета',
  from: ['Женя', 'Попка-карамелька'], // подпись в записках — как Вета его называет, выбирается случайно
  since: [2025, 6, 19],         // живут вместе с 19 июля 2025 (месяц с нуля: 6 = июль)
  penguin: 'Пингвин',
  nicks: ['тефтелька', 'фрикаделька', 'кошка', 'львёнок', 'принцесса', 'чебупелька'],
  cheeky: ['попка', 'писька', 'попка-фрикаделька', 'писька-фрикаделька', 'тефтеля', 'фрикаделька', 'кошка', 'львёнок', 'принцесса', 'чебупелька'],
};

/* ---------- мелочи ---------- */
function plural(n, f) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b > 1 && b < 5) return f[1];
  if (b === 1) return f[0];
  return f[2];
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pick = (arr, r = Math.random()) => arr[Math.floor(r * arr.length)];
function monthsTogether(d) {
  const [y, m, day] = CONFIG.since;
  let n = (d.getFullYear() - y) * 12 + (d.getMonth() - m);
  if (d.getDate() < day) n--;
  return n;
}
function daysTogether(d) {
  const [y, m, day] = CONFIG.since;
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(y, m, day)) / 86400000);
}
function makeCtx(o) {
  const now = o.now || new Date();
  const seed = o.seed == null ? Math.random() : o.seed;
  return {
    tod: o.tod, now, away: o.away || 0, first: !!o.first, variant: o.variant || '', visits: o.visits || 0, fixed: o.fixed || {},
    months: monthsTogether(now), years: now.getFullYear() - CONFIG.since[0],
    nick: pick(CONFIG.nicks, seed), cheeky: pick(CONFIG.cheeky, (seed * 7.31) % 1), sign: pick(CONFIG.from, (seed * 3.71) % 1),
  };
}
const P = () => CONFIG.penguin;
const HR = 3600e3;
const evening = c => c.tod === 'evening' || c.tod === 'night';
const FILMS = {
  boberFilmV1: {
    id:'boberFilmV1', title:'По документам — Бобер',
    src:'media/bober-film-v1.mp4', poster:'media/bober-film-v1.jpg',
    intro:'Вета, помнишь, кто первым заметил капибарку? Шкет до сих пор уверен, что ты ходила в магазин за его старшим братом.',
    endText:'Шкет решил, что теперь будет ходить сам. На Бобре.',
    credits:'Оригинальная музыка «Вальс Бобра». Реплики Веты синтезированы с её согласия.',
  },
  penguinFilmV1: {
    id: 'penguinFilmV1', title: 'Пингвин тоже свой',
    src: 'media/penguin-film-v1.mp4', poster: 'media/penguin-film-v1.jpg',
    intro: 'Вета, этот мультик для тебя. Сегодня Пингвин — главный герой.',
    endText: 'Пингвин тоже свой. И очень любимый.',
    credits: 'Музыка: Secret Garden — Eugenio Mininni. Звуковые эффекты: Mixkit.',
  },
  vetaFilmV2: {
    id: 'vetaFilmV2', title: 'Как мы сшили Вету',
    src: 'media/veta-film-v3.mp4', poster: 'media/veta-film-v2.jpg',
    intro: 'Мы захотели, чтобы ты всегда была рядом. И сшили свою маленькую Вету.',
    endText: 'Теперь нас четверо. А любим тебя мы всё так же втроём.',
    credits: 'Музыка: Carefree — Kevin MacLeod. Звуковые эффекты: Mixkit.',
    creditLinks: [
      { label: 'Оригинал музыки', href: 'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037' },
      { label: 'CC BY 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' },
      { label: 'Авторы и обработка', href: 'media/CREDITS.txt' },
    ],
  },
};
const FILM = FILMS.boberFilmV1;
const months = n => `${n} ${plural(n, ['месяц', 'месяца', 'месяцев'])}`;
const years = n => `${n} ${plural(n, ['год', 'года', 'лет'])}`;

/* кто ушёл гулять: как про него сказать, что в записке и что принёс (юзер иногда прячет игрушки и говорит Вете, что они ушли гулять) */
const WHO = {
  bober: { name: 'Бобер', went:'ушёл', back:'вернулся', left:'оставил', brought:'принёс', note:'Проверю, не скользко ли у подъезда. Шкета с собой не беру', noteLines:['Скоро буду.', 'Шкет, сиди дома.', 'Бобер'], gift:'самую большую мандаринку', giftKind:'tangerine' },
  manya: { name: 'Маня', went: 'ушла', back: 'вернулась', left: 'оставила', brought: 'принесла', note: 'Ушла гулять, вернусь к ужину', noteLines: ['Ушла гулять,', 'вернусь к ужину.', '   Маня'], gift: 'цветочек', giftKind: 'flower' },
  shket: { name: 'Шкет', went: 'ушёл', back: 'вернулся', left: 'оставил', brought: 'принёс', note: 'Ушёл гулять, вернусь к ужину', noteLines: ['Ушёл гулять,', 'вернусь к ужину.', '   Шкет'], gift: 'мандаринку прямо с дерева', giftKind: 'tangerine' },
  peng: { name: 'Пингвин', went: 'ушёл', back: 'вернулся', left: 'оставил', brought: 'принёс', note: 'Ушёл гулять. Не скучайте. Ну, можно чуть-чуть', noteLines: ['Ушёл гулять.', 'Не скучайте.', 'Ну, чуть-чуть можно.'], gift: 'камушек в форме сердечка', giftKind: 'stone' },
};

/* ---------- сцены ---------- */
function cinemaSetup(W) {
  W.pose('manya', { x: -0.95, z: -0.35, ry: 0.15, eyes: 'happy', arms: ['hug', 'hug'] });
  W.pose('shket', { x: 0.05, z: -0.3, ry: -1.57, eyes: 'wide' });
  W.pose('peng', { x: 1.0, z: -0.35, ry: -0.15, eyes: 'happy', flips: ['down', 'out'] });
  W.P.laptopBack(0.05, 0.42, 0.85); W.P.popcorn(1.0, 0.5);
  W.P.screenLight(0.05, W.TOP + 0.45, 0.4);
}
const SCENES = [
  {
    id:FILMS.boberFilmV1.id, title:FILMS.boberFilmV1.title, rarity:'common', hint:'третья серия нашего мультика',
    when:()=>false, setup:W=>family(W),
    text:()=>'Мы с Ветой нашли в магазине капибару. По документам он Бобер. А по версии Шкета — его старший брат.',
  },
  {
    id: FILMS.penguinFilmV1.id, title: FILMS.penguinFilmV1.title, rarity: 'common', hint: 'наш первый мультик',
    when: () => false,
    text: () => 'Вета, у нас премьера! Мы сняли маленький мультик про Пингвина. Садись поудобнее — сегодня он главный герой.',
    setup: cinemaSetup,
  },
  {
    id: FILMS.vetaFilmV2.id, title: FILMS.vetaFilmV2.title, rarity: 'common', hint: 'вторая серия нашего мультика',
    when: () => false,
    text: () => 'Маня взяла нитки, Шкет приготовил собачку на свитшот, а Пингвин вызвался делать самое маленькое колечко в мире. Смотри, как появилась твоя плюшевая двойняшка.',
    setup: cinemaSetup,
  },
  {
    id: 'hello', title: 'Знакомство', rarity: 'common', hint: 'при первом заходе',
    when: () => false,
    text: c => `Привет, ${CONFIG.name}! Это мы — Шкет, Маня и ${P()}. Теперь мы живём ещё и здесь. Уходи сколько хочешь: когда вернёшься, мы будем чем-нибудь заняты.`,
    setup: W => {
      W.pose('manya', { eyes: 'happy', arms: ['down', 'wave'] });
      W.pose('shket', { eyes: 'happy', ry: -1.4 });
      W.pose('peng', { eyes: 'happy', flips: ['down', 'wave'] });
      W.P.hearts([[-0.5, 2.0, 0], [0.4, 2.3, 0], [1.5, 2.5, -0.2]]);
    },
  },
  {
    id: 'cuddle', title: 'Обнимашки', rarity: 'common',
    when: () => true,
    text: c => `Шкет и Маня обнимались — говорят, тренировались к твоему приходу. ${P()} делает вид, что ему всё равно. Ему не всё равно.`,
    setup: W => {
      W.pose('manya', { x: -0.55, z: -0.15, ry: 0.4, eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('shket', { x: -0.4, z: 0.42, ry: -1.9, eyes: 'happy' });
      W.pose('peng', { x: 1.2, z: -0.25, ry: -0.6, eyes: 'wide', flips: ['down', 'out'] });
      W.P.hearts([[-0.7, 1.9, 0.1], [-0.2, 2.1, 0.1]]);
    },
  },
  {
    id: 'movie', title: 'Кино без тебя', rarity: 'common', hint: 'вечером',
    when: evening,
    text: c => `Включили кино без тебя. Шкет клянётся, что дальше начала не смотрел. Попкорн съел тоже не он. ${P()} плакал на грустном месте, но просит никому не говорить.`,
    setup: W => {
      W.pose('manya', { x: -0.95, z: -0.35, ry: 0.15, eyes: 'wide', arms: ['hug', 'hug'] });
      W.pose('shket', { x: 0.05, z: -0.3, ry: -1.57, eyes: 'wide' });
      W.pose('peng', { x: 1.0, z: -0.35, ry: -0.15, eyes: 'wide' });
      W.P.laptopBack(0.05, 0.42, 0.85);
      W.P.popcorn(1.0, 0.5);
      W.P.screenLight(0.05, W.TOP + 0.45, 0.4);
    },
  },
  {
    id: 'pillow', title: 'Маня-подушка', rarity: 'common', hint: 'ночью или утром',
    when: c => c.tod === 'night' || c.tod === 'morning',
    text: c => `Шкет уснул на Мане, как на подушке. Маня не шевелится уже два часа — боится разбудить. ${P()} опять в ногах и всё это запоминает.`,
    setup: W => {
      W.pose('manya', { x: -0.6, z: -0.35, ry: 0.15, eyes: 'closed', arms: ['hug', 'hug'], anim: 'sleep' });
      W.pose('shket', { x: -0.55, z: 0.1, y: W.TOP + 0.14, ry: -1.57, s: 0.62, eyes: 'closed', anim: 'sleep' });
      W.pose('peng', { x: 1.35, z: 0.6, s: 0.66, eyes: 'grumpy', lie: 'side' });
      W.P.zzz(-0.25, 1.3, 0.2);
    },
  },
  {
    id: 'tangerine', title: 'Мандариновая шапочка', rarity: 'common',
    when: () => true,
    text: c => `Шкет положил мандаринку на голову и сидит. Говорит, у капибар так принято. Маня в шоке. ${P()} завидует: у него мандаринка скатывается.`,
    setup: W => {
      W.pose('shket', { x: 0, z: 0.45, ry: -1.4, eyes: 'happy', onHead: 'tangerine' });
      W.pose('manya', { eyes: 'wide', arms: ['down', 'out'] });
      W.pose('peng', { eyes: 'grumpy' });
      W.P.tangerine(0.75, W.TOP, 0.5, 0.09);
    },
  },
  {
    id: 'window', title: 'Ждали у окна', rarity: 'common', hint: 'если не заходить пару часов',
    when: c => c.away >= 3 * HR, boost: c => c.away >= 3 * HR,
    text: c => `Сидели у окна и высматривали тебя. Маня дважды приняла голубя за тебя. ${P()} сказал, что не ждал. Ждал больше всех.`,
    setup: W => {
      W.sky({ pigeon: true });
      W.pose('manya', { x: 0.0, z: -0.5, ry: 1.9, eyes: 'open' });
      W.pose('shket', { x: -0.7, z: 0.2, ry: 0.67, eyes: 'wide' });
      W.pose('peng', { x: 1.25, z: -0.55, ry: 2.3, eyes: 'wide' });
    },
  },
  {
    id: 'tea', title: 'Чаепитие', rarity: 'common', hint: 'днём',
    when: c => c.tod !== 'night',
    text: c => `Устроили чаепитие. Розовую чашку не трогают — это твоя. ${P()} третий раз спрашивает, когда ты придёшь.`,
    setup: W => {
      W.pose('manya', { eyes: 'happy', arms: ['down', 'hold'] });
      W.pose('shket', { x: 0.05, z: -0.3, ry: -1.57, eyes: 'open' });
      W.pose('peng', { eyes: 'open' });
      W.P.teapot(-0.45, 0.62); W.P.cup(-0.05, 0.75); W.P.cup(0.3, 0.7); W.P.cup(0.65, 0.6, '#f6c6cf', true);
      W.P.hearts([[0.65, W.TOP + 0.45, 0.6]], 0.16);
      W.P.cookies(-1.0, 0.75);
    },
  },
  {
    id: 'hide', title: 'Прятки', rarity: 'common',
    when: () => true,
    text: c => `Играют в прятки. Шкет спрятался под одеяло, но уши торчат. ${P()} спрятался за маленькой подушкой и уверен, что его не видно. Маня честно считает до ста.`,
    setup: W => {
      W.pose('manya', { eyes: 'closed', arms: ['eyes', 'eyes'] });
      W.pose('shket', { x: 0.1, z: 0.15, ry: -1.3, s: 0.8, eyes: 'closed' });
      W.P.lump(0.1, 0.3, 0.78, 0.58, 0.66);
      W.pose('peng', { eyes: 'happy' });
      W.P.pillow(1.05, W.TOP + 0.28, 0.32, 0.32, 0.22, 0.12, '#f6e1e5');
    },
  },
  {
    id: 'book', title: 'Сказка на ночь', rarity: 'common', hint: 'вечером',
    when: evening,
    text: c => `Маня читает сказку на ночь. Шкет уснул на второй странице, но просит не останавливаться. А ${P()} больше всего любит место про море.`,
    setup: W => {
      W.pose('manya', { x: 0, z: -0.3, ry: 0, eyes: 'open', arms: ['hold', 'hold'] });
      W.P.book(0, W.TOP + 0.66, 0.14, 0.45, Math.PI);
      W.pose('shket', { x: -1.15, z: 0.35, ry: -1.0, eyes: 'closed', anim: 'sleep' });
      W.P.zzz(-0.95, 1.0, 0.35);
      W.pose('peng', { x: 1.15, eyes: 'happy' });
    },
  },
  {
    id: 'strike', title: 'Забастовка', rarity: 'common',
    when: () => true,
    text: c => `${P()} объявил забастовку: он больше не подставка для ног. Требования — своя подушка и уважение. Шкет и Маня обдумывают.`,
    setup: W => {
      W.pose('peng', { x: 0.25, z: -0.1, ry: -0.1, eyes: 'grumpy', flips: ['down', 'up'] });
      W.P.sign(1.2, 0.05, ['Я НЕ', 'ПОДСТАВКА!']);
      W.pose('shket', { x: -0.55, z: 0.5, ry: -1.0, eyes: 'wide' });
      W.pose('manya', { x: -1.25, z: -0.3, ry: 0.45, eyes: 'wide', arms: ['hug', 'hug'] });
    },
  },
  {
    id: 'dance', title: 'Дискотека', rarity: 'common', hint: 'вечером',
    when: evening,
    text: c => `Включили музыку и танцуют. Маня — красиво, ${P()} — с достоинством, Шкет — как может. А плюшевая Вета — лучше всех.`,
    setup: W => {
      W.pose('veta', { eyes: 'happy', arms: ['up', 'wave'], anim: 'hop' });
      W.pose('manya', { eyes: 'happy', arms: ['up', 'up'], anim: 'hop' });
      W.pose('shket', { eyes: 'happy', ry: -1.4, anim: 'wiggle' });
      W.pose('peng', { eyes: 'happy', flips: ['up', 'up'], anim: 'wiggle' });
      W.P.notes(-0.8, 2.1, 0);
    },
  },
  {
    id: 'box', title: 'Шкет обиделся', rarity: 'common', hint: 'если не заходить пару дней',
    when: c => c.away >= 36 * HR, boost: () => true,
    text: c => `Тебя долго не было, и Шкет обиделся: сидит в коробке. Маня говорит, мандаринка поможет. Попробуй его покормить.`,
    setup: (W, c) => {
      if (c.variant === 'resolved') {
        W.pose('shket', { x: -0.45, z: 0.5, ry: -1.6, eyes: 'happy' });
        W.P.box(0.6, 0.5, 'ОБИЖЕН', true);
        W.pose('manya', { eyes: 'happy', arms: ['up', 'up'] });
        W.pose('peng', { eyes: 'happy' });
        W.P.hearts([[-0.45, 1.3, 0.5], [0.0, 1.5, 0.4]]);
        return;
      }
      W.P.box(-0.05, 0.42, 'ОБИЖЕН');
      W.pose('shket', { x: -0.05, z: 0.4, ry: -1.57, s: 0.7, eyes: 'grumpy' });
      W.pose('manya', { x: -1.15, eyes: 'open', arms: ['down', 'hold'] });
      W.P.tangerine(-0.82, W.TOP + 0.52, 0.24, 0.08);
      W.pose('peng', { x: 1.15, eyes: 'wide' });
    },
    resolved: { char: 'shket', text: c => `Отошёл! Мандаринка — лучшее извинение. Коробку Шкет оставил: вдруг ещё пригодится.` },
  },
  {
    id: 'fort', title: 'Подушечная крепость', rarity: 'common', hint: 'если не заходить сутки',
    when: c => c.away >= 20 * HR, boost: () => true,
    text: c => `Пока тебя не было, построили крепость из подушек. На флаге — «Ждём Вету». Пароль — обнимашки. ${P()} стоит на страже.`,
    setup: W => {
      W.P.pillow(-0.8, W.TOP + 0.36, 0.15, 0.2, 0.4, 0.42);
      W.P.pillow(0.8, W.TOP + 0.36, 0.15, 0.2, 0.4, 0.42, '#f3efe8');
      W.P.roof(0, 0.15, 0.82, 0.95);
      W.P.flag(0, W.TOP + 1.3, 0.15, 'Ждём Вету');
      W.pose('manya', { x: -0.3, z: 0.1, s: 0.55, eyes: 'happy' });
      W.pose('shket', { x: 0.3, z: 0.3, s: 0.55, ry: -1.57, eyes: 'happy' });
      W.pose('peng', { x: 1.45, z: -0.1, s: 0.78, eyes: 'grumpy' });
      W.P.note(-1.3, 0.35, ['мы скучали'], 0.25);
    },
  },
  {
    id: 'throne', title: 'Месть Пингвина', rarity: 'rare',
    when: () => true,
    text: c => `Пока никого нет, ${P()} спит на твоей подушке, а Шкета с Маней положил в ногах. Говорит, это восстановление справедливости.`,
    setup: W => {
      W.pose('peng', { x: 0.05, z: -0.95, y: W.TOP + 0.3, s: 0.78, lie: 'side', eyes: 'closed', anim: 'sleep' });
      W.P.zzz(-1.15, 1.45, -0.8);
      W.pose('manya', { x: 0.75, z: 0.35, s: 0.7, ry: -0.5, eyes: 'grumpy', arms: ['hug', 'hug'] });
      W.pose('shket', { x: 1.3, z: 0.6, ry: -2.6, s: 0.7, eyes: 'grumpy' });
    },
  },
  {
    id: 'sick', title: 'Больничка', rarity: 'rare',
    when: () => true,
    text: c => `Играют в больничку. Маню положили под капельницу с компотом, а Шкет держит её за ручку — как тогда держал тебя. Говорит, у него опыт.`,
    setup: W => {
      W.pose('manya', { x: 0.35, z: -0.55, s: 0.8, lie: 'side', eyes: 'open' });
      W.P.ivStand(-1.55, -0.45, -0.25, W.TOP + 0.45, -0.3);
      W.pose('shket', { x: 0.3, z: 0.4, ry: -2.6, eyes: 'open', hat: 'nurse' });
      W.pose('peng', { x: 1.5, z: -0.3, ry: -0.5, eyes: 'wide' });
      W.P.hearts([[-0.1, 1.3, 0]]);
    },
  },
  {
    id: 'meatball', title: 'В гости заходила тефтеля', rarity: 'rare',
    when: () => true,
    text: c => `Заходила Злая тефтеля. Ворчала, требовала подливы. Шкет предложил ей мандаринку — не помогло. ${P()} спрятался за Маню.`,
    setup: W => {
      W.P.meatball(0.15, 0.55, 0.32);
      W.pose('shket', { x: -0.9, z: 0.45, ry: -0.5, eyes: 'open' });
      W.P.tangerine(-0.3, W.TOP, 0.78, 0.08);
      W.pose('manya', { x: 0.95, z: -0.25, ry: -0.3, eyes: 'wide', arms: ['hug', 'hug'] });
      W.pose('peng', { x: 1.55, z: -0.8, ry: -0.5, eyes: 'wide' });
    },
  },
  {
    id: 'onsen', title: 'Мандариновая ванна', rarity: 'rare',
    when: () => true,
    text: c => `Шкет устроил себе ванну с мандаринками, как настоящая японская капибара. Маня охраняет полотенце. ${P()} ждёт очередь, но вода тёплая, а он за холодную.`,
    setup: W => {
      W.P.tub(-0.35, 0.35, 0.62);
      W.pose('shket', { x: -0.35, z: 0.35, y: W.TOP + 0.08, ry: -1.4, s: 0.78, eyes: 'closed', onHead: 'tangerine' });
      W.pose('manya', { x: 0.85, z: -0.2, ry: -0.25, eyes: 'happy' });
      W.P.towel(0.95, 0.62);
      W.pose('peng', { x: 1.6, z: -0.7, ry: -0.5, eyes: 'grumpy' });
    },
  },

  {
    id: 'morningMess', title: 'Утро после сна', rarity: 'common', hint: 'утром',
    when: c => c.tod === 'morning',
    text: c => `Утро. Вета потягивается, кудри во все стороны. Все раскиданы кто куда: Маня сползла с подушки, Шкет — звёздочкой пузом кверху, а ${P()} опять на полу — каждую ночь одно и то же. Говорит, сам так решил.`,
    setup: morningSetup,
  },
  {
    id: 'starfish', title: 'Звёздочка', rarity: 'common',
    when: () => true,
    text: c => `Шкет залез на подушку посмотреть в окно — и упал. Как всегда, приземлился пузом кверху, лапы в разные стороны. Говорит, так и задумано: он загорает.`,
    setup: W => {
      W.pose('shket', { x: 0.05, z: 0.25, ry: 0.7, s: 0.86, lie: 'star', eyes: 'happy' });
      W.pose('manya', { x: -1.05, z: -0.1, ry: 0.45, eyes: 'wide', arms: ['eyes', 'eyes'] });
      W.pose('peng', { x: 1.15, z: -0.15, ry: -0.5, eyes: 'grumpy', flips: ['down', 'out'] });
    },
  },
  /* плюшевая Вета: игрушки сшили её сами — «чтобы ты была с нами, даже когда уходишь» */
  {
    id: 'vetaDoll', title: 'Новенькая', rarity: 'common', hint: 'знакомство с плюшевой Ветой', film: 'vetaFilmV2',
    when: () => true,
    text: c => `Пока тебя не было, мы сшили… тебя! Маленькую плюшевую Вету — чтобы ты была с нами, даже когда уходишь. Маня делала волосы, Шкет — свитшот, а ${P()} — колечко в нос. Говорит, это было самое сложное.`,
    setup: W => {
      W.pose('veta', { x: 0, z: -0.4, eyes: 'happy', arms: ['wave', 'down'] });
      W.pose('manya', { x: -0.95, z: -0.15, ry: 0.65, eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('shket', { x: 0.7, z: 0.3, ry: -2.5, eyes: 'happy' });
      W.pose('peng', { x: 1.3, z: -0.45, ry: -0.7, eyes: 'happy', flips: ['out', 'down'] });
      W.P.hearts([[0, 2.0, -0.4], [-0.6, 1.7, 0], [1.2, 2.0, -0.4]]);
    },
  },
  {
    id: 'vetaHug', title: 'Обнимашки с Ветой', rarity: 'common',
    when: () => true,
    text: c => `Обнимают плюшевую Вету по очереди — тренируются к твоему приходу. ${P()} лёг ей в ноги. По привычке.`,
    setup: W => {
      W.pose('veta', { x: -0.05, z: -0.6, eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('manya', { x: -0.78, z: -0.4, ry: 0.9, eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('shket', { x: 0.62, z: -0.3, ry: -2.6, eyes: 'happy' });
      W.pose('peng', { x: 0.95, z: 0.75, s: 0.62, lie: 'side', eyes: 'happy' });
      W.P.hearts([[-0.3, 2.0, -0.4], [0.35, 1.8, -0.3]]);
    },
  },
  {
    id: 'manyaGamer', title: 'Маня-геймер', rarity: 'common',
    when: () => true,
    text: c => `Маня заняла твоё место и играет в приставку. Говорит, проходит уровень за тебя. Шкет болеет, а ${P()} ждёт свою очередь уже второй час.`,
    setup: W => {
      W.P.pillow(-0.35, W.TOP + 0.06, -0.2, 0.6, 0.15, 0.5, '#f1ede4');
      W.pose('manya', { x: -0.35, z: -0.25, y: W.TOP + 0.14, ry: 0.2, eyes: 'open', arms: ['hold', 'hold'] });
      W.P.gamepad(-0.3, W.TOP + 0.75, 0.12, 0.2, 0.9);
      W.pose('shket', { x: 0.45, z: 0.35, ry: -2.2, eyes: 'happy', anim: 'wiggle' });
      W.pose('peng', { x: 1.2, z: -0.3, ry: -0.6, eyes: 'grumpy', flips: ['down', 'down'] });
    },
  },
  /* тёплая ветка Пингвина: Вете его жалко — «они всё время вдвоём, а он уходит» */
  {
    id: 'pengCalled', title: 'Пингвина позвали', rarity: 'common',
    when: () => true,
    text: c => `Маня и Шкет заметили, что ${P()} опять сидит один. Пришли и обняли с двух сторон. ${P()} сказал «отстаньте» — но никуда не ушёл.`,
    setup: W => {
      W.pose('peng', { x: 0.2, z: -0.25, ry: 0, eyes: 'happy', flips: ['out', 'out'] });
      W.pose('manya', { x: -0.62, z: 0.0, ry: 0.9, eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('shket', { x: 0.85, z: 0.05, ry: -2.8, eyes: 'happy' });
      W.P.hearts([[0.2, 2.2, -0.2], [-0.5, 1.8, 0.1], [0.95, 1.4, 0.1]]);
    },
  },
  {
    id: 'pengPillow', title: 'Своя подушка', rarity: 'common',
    when: () => true,
    text: c => `Шкет и Маня сшили подушку — голубую, под цвет платка. Сказали: «Это тебе, ${P()}». Он ответил, что это ерунда, и не слезает с неё уже час.`,
    setup: W => {
      W.P.pillow(0.95, W.TOP + 0.06, 0.15, 0.78, 0.16, 0.62, '#a9cdee');
      W.pose('peng', { x: 0.95, z: -0.05, y: W.TOP + 0.16, ry: -0.3, s: 0.8, eyes: 'happy' });
      W.pose('manya', { x: -0.95, z: -0.1, ry: 0.5, eyes: 'happy', arms: ['wave', 'down'] });
      W.pose('shket', { x: -0.2, z: 0.45, ry: -0.5, eyes: 'happy' });
      W.P.hearts([[0.95, 2.0, -0.1]]);
    },
  },
  {
    id: 'pengMiddle', title: 'Пингвин в серединке', rarity: 'common', hint: 'вечером или ночью',
    when: evening,
    text: c => `Сегодня в серединке спит ${P()}. Маня сказала — по очереди. Шкет согласился, но только на одну ночь. ${P()} улыбается во сне.`,
    setup: W => {
      W.pose('peng', { x: 0.05, z: -0.75, s: 0.8, eyes: 'closed', flips: ['out', 'out'], anim: 'sleep' });
      W.pose('manya', { x: -0.85, z: -0.8, ry: 0.45, s: 0.85, eyes: 'closed', arms: ['hug', 'hug'], anim: 'sleep' });
      W.pose('shket', { x: 0.8, z: -0.75, y: W.TOP + 0.12, ry: -2.3, s: 0.85, eyes: 'closed', anim: 'sleep' });
      W.P.blanket();
      W.P.zzz(0.15, 1.9, -0.7);
    },
  },
  {
    id: 'walk', title: 'Ушли гулять', rarity: 'common',
    when: c => c.visits > 3,
    text: c => {
      const w = WHO[c.variant] || WHO.shket;
      return `${w.name} ${w.went} гулять и ${w.left} записку: «${w.note}». Остальные делают вид, что не волнуются.`;
    },
    setup: (W, c) => {
      const who = WHO[c.variant] ? c.variant : 'shket';
      family(W);
      W.pose(who,{visible:false});
      W.P.note(0.05, 0.3, WHO[who].noteLines, 0.12);   // ближе к центру кровати: передний край закрывает свёрнутое одеяло
    },
  },
  {
    id: 'back', title: 'Вернулись с прогулки', rarity: 'common', hint: 'после «Ушли гулять»',
    when: () => false,
    text: c => {
      const w = WHO[c.variant] || WHO.shket;
      return `${w.name} ${w.back} с прогулки и ${w.brought} тебе ${w.gift}. Говорит, гулять — хорошо, а дома лучше.`;
    },
    setup: (W, c) => {
      const who = WHO[c.variant] ? c.variant : 'shket';
      family(W);
      const p = W.heroPos(who);
      W.P.souvenir(WHO[who].giftKind, p.x + (who === 'peng' ? -0.5 : 0.5), Math.min(p.z + 0.2, 0.35));
      W.P.hearts([[p.x, 1.9, p.z]]);
    },
  },

  /* ---------- особые дни ---------- */
  {
    id: 'month', title: 'Наше 19-е', rarity: 'special', hint: 'откроется 19-го числа',
    when: c => c.now.getDate() === CONFIG.since[2] && c.now.getMonth() !== CONFIG.since[1] && c.months >= 1,
    text: c => `Сегодня 19-е: ${months(c.months)} как вы живёте вместе. Шкет, Маня и ${P()} испекли торт. Свечку задуваешь ты.`,
    note: c => `${cap(c.cheeky)}, ${months(c.months)} вместе. Спасибо, что ты у меня есть. Люблю тебя.`,
    setup: (W, c) => {
      W.P.banner(`${months(c.months)}!`);
      W.pose('manya', { eyes: 'happy', arms: ['down', 'wave'], hat: 'party' });
      W.pose('shket', { x: -0.35, z: 0.5, eyes: 'happy', hat: 'party', hatColor: '#9fe0c8' });
      W.pose('peng', { eyes: 'happy', hat: 'party', hatColor: '#ffd36b' });
      W.P.cake(0.5, 0.62); W.P.confetti(40);
    },
  },
  {
    id: 'anniversary', title: 'Годовщина', rarity: 'special', hint: 'откроется 19 июля',
    when: c => c.now.getDate() === CONFIG.since[2] && c.now.getMonth() === CONFIG.since[1] && c.years >= 1,
    text: c => `${years(c.years)} вместе! Все надели колпаки, ${P()} даже простил тебе ноги. Ждут только тебя.`,
    note: c => `${years(c.years)} с тобой — лучшее, что со мной было. Моя ${c.cheeky}, люблю тебя.`,
    setup: (W, c) => {
      W.P.banner(`${years(c.years)} вместе!`, '#c7a4f0');
      W.pose('manya', { eyes: 'happy', arms: ['up', 'up'], hat: 'party' });
      W.pose('shket', { x: -0.35, z: 0.5, eyes: 'happy', hat: 'party', hatColor: '#9fe0c8' });
      W.pose('peng', { eyes: 'happy', flips: ['down', 'wave'], hat: 'party', hatColor: '#ffd36b' });
      W.P.cake(0.5, 0.62); W.P.confetti(70);
    },
  },
  {
    id: 'newyear', title: 'Новый год', rarity: 'special', hint: 'откроется под Новый год',
    when: c => (c.now.getMonth() === 11 && c.now.getDate() >= 25) || (c.now.getMonth() === 0 && c.now.getDate() <= 7),
    text: c => `Нарядили ёлку. Шкет хотел быть звездой на макушке, Маня уговорила его быть просто шариком. ${P()} счастлив: наконец-то нормальная погода.`,
    note: c => `С Новым годом, ${c.nick}! Пусть он будет тёплым, как Маня, и сладким, как мандаринки Шкета.`,
    setup: W => {
      W.sky({ snow: true });
      W.P.fir(-1.17,-.55,1.27);
      W.pose('manya',{x:-.78,z:.26,s:.59,eyes:'happy',arms:['down','wave'],hat:'santa'});
      W.pose('peng',{x:.06,z:-.46,s:1.01,eyes:'open',hat:'santa'});
      brothers(W,.445,{x:.16,z:.29,hat:'santa',eyes:'happy'},{x:1.13,z:.02,hat:'santa'});
    },
  },
  {
    id: 'feb14', title: '14 февраля', rarity: 'special', hint: 'откроется 14 февраля',
    when: c => c.now.getMonth() === 1 && c.now.getDate() === 14,
    text: c => `День всех влюблённых. Шкет надул сердечко, Маня покраснела, ${P()} сказал «фу», но в открытке подписался первым.`,
    note: c => `Ты моя валентинка, ${c.cheeky}.`,
    setup: W => {
      W.P.balloon(0.15, 2.05, 0.35, 0.05, W.TOP + 0.62, 0.5);
      W.pose('manya', { eyes: 'happy', arms: ['hug', 'hug'] });
      W.pose('shket', { eyes: 'happy', ry: -1.5 });
      W.pose('peng', { eyes: 'grumpy' });
      W.P.hearts([[-1.2, 2.0, 0], [1.0, 2.4, -0.2], [-0.4, 2.5, -0.3]]);
    },
  },
  {
    id: 'mar8', title: '8 Марта', rarity: 'special', hint: 'откроется 8 марта',
    when: c => c.now.getMonth() === 2 && c.now.getDate() === 8,
    text: c => `Нарвали тебе цветов. Где — не говорят. ${P()} настаивает, что жёлтый выбирал он.`,
    note: c => `С 8 Марта, ${c.nick}! Ты у меня самая-самая.`,
    setup: W => {
      W.P.bouquet(0.25, 0.6, CONFIG.name);
      W.pose('manya', { eyes: 'happy', arms: ['down', 'out'] });
      W.pose('shket', { x: -0.45, z: 0.5, eyes: 'happy' });
      W.pose('peng', { eyes: 'happy' });
    },
  },
];

/* ---------- прятки: где может сидеть Шкет ---------- */
const HIDE_SPOTS = [
  { where: 'на подушке за Маней', shket: { x: -0.55, z: -1.05, y: 0.5, ry: -1.2, s: 0.55 } },
  { where: 'на подоконнике', shket: { x: 0.93, z: -1.45, y: 1.54, ry: -1.0, s: 0.3 } },
  { where: 'за одеялом', shket: { x: 0.9, z: 0.82, ry: -1.57, s: 0.55 } },
  { where: 'за Пингвином', shket: { x: 1.25, z: -0.8, ry: -1.2, s: 0.62 } },
  { where: 'на полке', shket: { x: -1.72, z: -1.42, y: 2.08, ry: -1.57, s: 0.28 } },
  { where: 'за Маней', shket: { x: -1.25, z: -0.7, ry: -1.3, s: 0.6 } },
];
function hideSetup(spot) {
  return W => {
    W.pose('manya', { eyes: 'open' });
    W.pose('peng', { eyes: 'happy' });
    W.pose('shket', Object.assign({ eyes: 'happy' }, HIDE_SPOTS[spot].shket));
  };
}
/* ---------- уложить спать: как у Веты — она посередине, Маня и Шкет у подушки, Пингвин в ногах ---------- */
function sleepSetup(W) {
  W.sky({ tod: 'night' });
  W.pose('veta', { x: -.34, z: -.22, lie: 'back', tilt: 0.3, eyes: 'closed', anim: 'sleep' });
  W.pose('manya', { x: -1.18, z: -0.71, ry: 0.5, s:.72, eyes: 'closed', arms: ['hug', 'hug'], anim: 'sleep' });
  brothers(W,.55,{x:-.79,z:-.22,y:W.TOP+.483,ry:-1.19,eyes:'closed',anim:'sleep'},
    {x:1.04,z:-.74,y:W.TOP+.193,ry:-2.26,eyes:'closed',anim:'sleep'});
  W.P.blanket();
  W.pose('peng', { x: .55, z: .94, s: .87, lie: 'side', eyes: 'closed', anim: 'sleep' });
  W.P.zzz(-0.75, 1.75, -0.6); W.P.zzz(0.15, 1.45, -0.7); W.P.zzz(0.75, 0.75, 1.0);
}
/* утро после сна: Вета потягивается, кудри растрёпаны; все раскиданы — Шкет звёздочкой пузом кверху,
   Пингвин на полу у кровати. c.fixed — кого уже поправили кнопками («Перевернуть Шкета», «Поднять Пингвина») */
function morningSetup(W, c) {
  const fixed = (c && c.fixed) || {};
  const done = fixed.shket && fixed.peng;
  W.sky({ tod: 'morning' });
  if(done){family(W);W.pose('veta',{x:.53,z:-.91,s:.87,hair:'curly',eyes:'happy'});return;}
  W.pose('veta',{x:-.1,z:-.7,hair:'curly',eyes:'closed',arms:['up','up']});
  W.pose('manya', { x: -0.75, z: -0.75, y: W.TOP + 0.02, s: 0.85, lie: 'side', eyes: 'closed', anim: 'sleep' });
  if (fixed.shket) W.pose('shket', { x:.16,z:.33,s:.48,ry:-1.4,eyes:'happy' });
  else W.pose('shket', { x: 0.35, z: 0.1, ry: 0.7, s: 0.48, lie: 'star', eyes: 'closed', anim: 'sleep' });
  W.pose('bober',{x:-1.1,z:.27,s:1.2,ry:-1.34,eyes:'open'});
  if (fixed.peng) W.pose('peng', { x:1.04,s:1.03,eyes: 'grumpy', flips: ['down', 'out'] });
  else { W.pose('peng', { x: .79, y: -.4, z: 1.71, s: .85, lie: 'side', eyes: 'grumpy' }); W.aim(-0.45); }
}

/* ---------- квартира: комнаты, их раскладки и занятия ---------- */
const ROOMS = [
  { id: 'bedroom', name: 'Спальня', ready: true, text: 'Спальня — тут мы живём. Можно нарядиться, поиграть в прятки или лечь спать.' },
  { id: 'kitchen', name: 'Кухня', ready: true, text: 'Кухня. Пахнет мандаринами. Приготовим что-нибудь вместе?' },
  { id: 'bath', name: 'Ванная', ready: true, text: 'Ванная. Пахнет пеной. Кого искупаем? А ещё тут живут резиновые уточки.' },
  { id: 'balcony', name: 'Балкон', ready: true, text: 'Балкон. Тут растут наши цветы — поливай их каждый день, и они расцветут. Можно пускать пузыри.' },
  { id: 'hall', name: 'Коридор', ready: true, text: 'Коридор. Большое зеркало — можно сфотографироваться всем вместе.' },
  { id: 'pantry', name: 'Кладовая', ready: true, text: 'Кладовая. Тут стоит сундук: каждый день в нём что-то новое.' },
];
// В общих планах уменьшаем обоих братьев вместе, чтобы влезли в экран телефона.
function brothers(W,scale,small,big) {
  W.pose('shket',{ry:-1.18,...small,s:scale});
  W.pose('bober',{ry:-1.95,...big,s:2.5*scale});
}
function family(W,room='bedroom',look='') {
  const bath=room==='bath', kitchen=room==='kitchen', pantry=room==='pantry';
  const atOven=look==='oven', happy=look==='dish';
  const z=bath?.35:kitchen?-.39:-.19;
  const eyes=atOven?'wide':happy?'happy':'open';
  W.pose('manya',{x:bath?-1.16:pantry?-1.24:-1.23,z:z+(kitchen?.16:.32),ry:atOven?2.55:.36,s:.671,eyes,arms:happy?['up','up']:['down','down']});
  W.pose('peng',{x:pantry?-.3:-.28,z:pantry?-.43:z-.08,ry:atOven?2.93:.12,s:bath?.97:1.04,eyes,flips:happy?['up','up']:['down','down']});
  brothers(W,bath?.44:.51,
    {x:pantry?-.83:.28,z:pantry?.95:bath?.95:kitchen?.04:.58,ry:atOven?1.31:-.86,eyes},
    {x:pantry?1.05:1.045,z:pantry?-.41:bath?.28:atOven?.02:kitchen?-.15:-.19,ry:pantry?-2.65:atOven?2.47:-1.87,eyes});
  if(room==='bedroom')W.pose('veta',{x:.50,z:-.91,s:.88,eyes:'happy'});
}
// Для питья и примерки подарка оставляем получателю свободное место перед камерой.
function focusToy(W,id) {
  STUDIO.toys.forEach(k=>W.pose(k,{visible:false}));
  W.pose('veta',{visible:false});
  W.pose(id,{x:0,z:-.34,eyes:'happy',s:id==='bober'?1.66:id==='shket'?.84:.88,
    ry:id==='bober'||id==='shket'?-1.07:0});
}
const LAYOUT=Object.fromEntries(ROOMS.map(r=>[r.id,(W,c)=>{
  family(W,r.id);
  if(r.id==='bedroom' && c?.now && [11,0,1].includes(c.now.getMonth()))W.P.fir(-1.59,-.84,.98);
}]));
function bathSetup(id) {
  return W=>{
    const tub={manya:{ry:0,legs:'down',z:-.9},shket:{ry:-.25,s:.42},peng:{ry:0,s:.92},bober:{x:-.14,ry:0,s:1.06}};
    W.pose(id,{x:0,z:-.8,y:W.TOP+.22,eyes:'happy',...tub[id]});
    const others=STUDIO.toys.filter(k=>k!==id);
    others.forEach((k,i)=>W.pose(k,{x:(i-1)*1.12,z:.52,ry:k==='shket'?-1.18:k==='bober'?-1.8:0,
      s:k==='peng'?.85:k==='bober'?1.05:k==='shket'?(id==='bober'?.424:.42):.57}));
  };
}
function hugSetup(W) {
  W.pose('manya',{x:-1.08,z:.18,s:.66,ry:.72,eyes:'happy',arms:['hug','hug']});
  W.pose('peng',{x:-.32,z:-.22,s:1.09,eyes:'happy',flips:['out','out']});
  brothers(W,.5,{x:.04,z:.56,eyes:'happy'},{x:.78,z:-.17,eyes:'happy'});
}
const KITCHEN_LOOK = {oven:W=>family(W,'kitchen','oven'),dish:W=>family(W,'kitchen','dish')};
const ENTER = {
  bedroom: ['Дома!', 'Моя подушка на месте?', 'Спальня — лучшая комната.'],
  kitchen: ['Чем пахнет?', 'Я помогу! Наверное.', 'Где тут холодильник?', 'Кухня! Моя любимая комната.'],
  bath: ['Только не меня первого!', 'Где моя уточка?', 'Тут скользко!'],
  balcony: ['Свежий воздух!', 'Смотри, как цветы подросли!', 'Голуби тут бывают. Я видел.'],
  hall: ['Мы куда-то идём?', 'Смотри, зеркало! Это мы!', 'Сфоткаемся?'],
  pantry: ['Тут темновато…', 'Что в сундуке?', 'Пахнет вареньем.'],
  peng: ['Опять идти…', 'Я шёл с достоинством. И в полный рост.', 'Можно было и подождать пингвина.'],
};
const INGREDIENTS = {
  flour: 'Мука', milk: 'Молоко', egg: 'Яйцо', tangerine: 'Мандаринка', clover: 'Клевер', carrot: 'Морковка', apple: 'Яблоко', fish: 'Рыбка',
};
const RECIPES = [
  { id: 'pancakes', name: 'Блинчики', need: ['flour', 'milk', 'egg'], bake: true, likes: { shket: 2, manya: 2, peng: 1, bober: 1 } },
  { id: 'pie', name: 'Мандариновый пирог', short: 'Пирог', need: ['flour', 'egg', 'tangerine'], bake: true, likes: { shket: 2, manya: 1, peng: 1, bober: 1 } },
  { id: 'salad', name: 'Клеверный салат', short: 'Салат', need: ['clover', 'carrot', 'apple'], bake: false, likes: { shket: 1, manya: 2, peng: 0, bober: 2 } },
  { id: 'fishcakes', name: 'Рыбные котлетки', short: 'Котлетки', need: ['fish', 'flour', 'egg'], bake: true, likes: { shket: 0, manya: 0, peng: 2, bober: 0 } },
];
const COOK_LINES = {
  add: {
    flour: ['Мука! Апчхи!', 'Шкет весь в муке.'], milk: ['Молочко!', 'Буль-буль.'], egg: ['Яичко — аккуратно!', 'Не разбей… а, уже.'],
    tangerine: ['Мандаринка! Можно одну мне?', 'Шкет облизывается.'], clover: ['Клевер! Бе-е!', 'Самое вкусное — клевер.'],
    carrot: ['Хрум!', 'Морковка — для зрения.'], apple: ['Яблочко!', 'Красное, как моя щёчка.'], fish: ['РЫБКА!', 'Это я принёс. Ну, почти.'],
  },
  wrong: ['Это не из этого рецепта!', 'Хм, а это сюда точно?', 'Не-не, это в другой раз.'],
  stir: ['Мешаем-мешаем…', 'Кругами, кругами!', 'Я тоже хочу мешать!'],
  bake: ['Пахнет вкусно!', 'Ну скоро?', 'Не открывай, а то опадёт!'],
  done: ['Готово!', 'Ура, получилось!', 'Мы повара!'],
};

const ROOM_LINES = {
  bath: {
    into: { bober:'По одному. Шкет, я вижу, что ты уже в тапках.', manya: 'Только не в глаза!', shket: 'Ванна! Мой любимый день!', peng: 'Наконец-то вода. Но тёплая…' },
    scrub: ['Щекотно!', 'Пена!', 'Ещё за ушком!', 'Хи-хи!'],
    rinse: ['Брр!', 'Как дождик!', 'Фух!'],
    dry: { bober:'Теперь я ещё на полразмера больше.', manya: 'Я чистая и пушистая!', shket: 'Блестящая капибара готова.', peng: 'Свежий пингвин. Почти как из Антарктиды.' },
    duck: ['Уточка!', 'Кря!', 'Ещё одну!', 'Это моя уточка. Нет, моя!'],
    full: 'Ванна полна уточек!',
  },
  balcony: {
    water: ['Пейте, цветочки!', 'Расти большой!', 'Полили!'],
    grown: ['Смотри, подросли!', 'Скоро будет цветок!', 'Распустился!', 'Красота!'],
    again: 'Сегодня уже поливали — подрастут завтра.',
    bubbles: ['Пузыри!', 'Лови!', 'Бульк!'],
    pigeon: { bober:'Пост есть пост. Крошки выданы.', manya: 'Голубь! Привет!', shket: 'Он ест наши крошки?', peng: 'А мне? Я тоже птица.' },
  },
  hall: {
    photo: ['Улыбочку!', 'Сыр!', 'Чур, я в центре!'],
    hug: ['Обнимашки!', 'Все вместе!', 'Иди к нам, {nick}!'],
  },
  pantry: {
    already: ['Сегодня сундук уже открывали.', 'Новое будет завтра. Я проверю ночью.'],
    treat: 'Тут печеньки! Всем по одной.',
  },
};
/* что может выпасть из сундука — по одной вещи в день, по порядку */
const UNLOCKS = [
  { id: 'chef', name: 'Поварской колпак', short: 'Повар', kind: 'hat' },
  { id: 'flowers', name: 'Венок из цветов', short: 'Венок', kind: 'hat' },
  { id: 'bunny', name: 'Ушки зайчика', short: 'Ушки', kind: 'hat' },
  { id: 'cap', name: 'Кепка', short: 'Кепка', kind: 'hat' },
];

/* ---------- реплики: {nick} / {Nick} — прозвище, выбирается заново на каждую реплику ---------- */
const TALK = {
  bober: ['Да, я капибара. Документы потом поправим.', 'Шкет со мной. Куда же я без него.', 'Вета, ты пока отдыхай. За этим я присмотрю.', 'Слышишь тишину? Пойду проверю, что он там делает.'],
  shket: ['Бобер, а куда мы идём? А теперь? А теперь?', 'Я не прилип. Я помогаю ему ходить!', 'Я не толстый, я плюшевый.', '{Nick}, ты пришла!', 'Я тебя ждал. Маня тоже, но меньше.', 'Мандаринку бы…', 'Можно я сегодня сплю в серединке?', 'Я храбрый. Я с тобой на капельницу ходил.', 'Погладь за ушком. Нет, за другим.',
    '{Nick} вернулась!', '{Nick}, почеши пузико. Ну пожалуйста.', 'Я без тебя мандарины считал. Их стало меньше.', 'Лучше тебя никого нет, {nick}.', '{Nick}, а ты меня сегодня возьмёшь с собой?',
    'Когда я падаю, всегда приземляюсь пузом кверху. Это талант.', 'Если я лежу звёздочкой — не трогай, я загораю.'],
  manya: ['Бе-е.', 'Шкет опять занял подушку.', 'Я овечка, мне можно спать днём.', '{Nick}, обними!', 'Я тебя ждала и считала овец. Сбилась на себе.', 'Шёрстка сегодня особенно мягкая. Проверь.', 'Я не трусиха, я осторожная.',
    'Бе-е! {Nick} пришла!', 'Мы скучали, {nick}. Особенно я.', '{Nick}, ты сегодня особенно красивая.', 'Посмотрим вечером кино, {nick}?', 'Можно я сегодня сплю у тебя под щекой?', 'Подержи на мне пальчик подольше — обнимемся!'],
  // характер Пингвина: Вета кладёт его спать под ноги — он ворчит, что он не подставка, но втайне гордится
  peng: ['Я не подставка для ног. Я пингвин.', 'Я тебе не подушка для ног, {nick}. Запомни.', '{Nick}, а меня погладить?', 'Я большой, но ранимый.', 'Холодно? Мне — нормально.', 'Шкет опять ест мандарины без меня.',
    '{Nick}, я тоже тут вообще-то.', 'Ночью я опять держал твои ноги. Где спасибо?', 'Ладно, ноги на меня можно. Но только твои, {nick}.', 'Я лучшая подставка для ног в этом доме. Только никому не говори.',
    '{Nick}, если подержать на мне палец подольше — это обнимашки. Просто к сведению.'],
};
/* обнимашки — долго держать палец на герое */
const HUG = {
  bober: ['Под крыло к Пингвину. Ко мне — под бок.', 'Подвинься, мелкий. Вете тоже место нужно.', 'Ну иди сюда. Держу.'],
  shket: ['Крепче! Я плюшевый, мне не больно.', 'Обнимашки! Мандаринка не нужна, я сам подарок.', 'Ещё секундочку, {nick}…'],
  manya: ['Бе-е-е! Обнимашки!', 'Самые тёплые обнимашки — от {nick}.', 'Не отпускай, {nick}.'],
  peng: ['Ладно. Только никому не говори.', '…ещё секундочку.', 'Я не плачу. Это снег.', 'Вот теперь я не одиночка.', 'Так и быть, {nick}. Обнимай.'],
};
/* плюшевая Вета: по тапу про неё говорят игрушки (за неё саму слов не придумываем) */
const VETA_TALK = {
  bober: ['Шкет, тихо. Она только прилегла.', 'Плед я уже принёс.'],
  manya: ['Похожа, правда? Я делала волосы — каждую прядку!', 'Это ты! Только плюшевая. Как мы.', 'Мы её обнимаем, когда ты уходишь.'],
  shket: ['Свитшот шил я. Собачку на груди тоже я прикрепил.', 'Она мягкая. Почти как ты, {nick}.', 'Я сплю рядом с ней. Как с тобой.'],
  peng: ['Колечко в нос делал я. Пришлось пожертвовать пуговицей.', 'Я лёг ей в ноги. По привычке. Не обсуждается.', 'Она меня ни разу не скинула с кровати. Пока.'],
};
const VETA_HUG = ['Обнимашки с Ветой! Все сюда!', 'Мы тоже тебя обнимаем, {nick}!', 'Вета в серединке — так правильно.'];
const VETA_NO = { food: 'Это нам! А Вета поест что-нибудь вкусное на кухне.', wear: 'Вету не наряжаем — она и так самая красивая.' };
const PENG_FIRST_HUG ='Меня… обняли? Меня?! Ладно. Это было неплохо.';
/* Пингвин оттаивает: после нескольких обнимашек у него появляются тёплые реплики */
const PENG_WARM = ['А обнимашки сегодня будут, {nick}?', 'Маня и Шкет позвали меня играть. Я, конечно, отказался. Сначала.',
  'Знаешь, быть подставкой для ног — это тоже быть рядом с тобой.', 'Я больше не одиночка. Но гордость при мне.', 'Я считаю обнимашки. Просто так, для статистики.'];
const HUNGRY = {
  bober: ['Нам на двоих, пожалуйста. Шкет свою порцию уже съел.', 'Пора обедать. Я накрою.'],
  shket: ['Я бы поел. Это намёк, {nick}.', 'Кажется, в животе урчит. Или это Маня.'],
  manya: ['Клевера бы…', 'Бе-е. Голодное бе-е, {nick}.'],
  peng: ['Рыбки не найдётся, {nick}? Спрашиваю для себя.', 'Пингвины тоже кушают, если что.'],
};
const PET = {
  bober: ['За ухом. Вот так.', 'Шкет уверяет, что я распушился от важности.'],
  shket: ['Мррр… Капибары так не умеют, но я научился.', 'Ещё, {nick}! За ушком!', 'Всё, я растаял.'],
  manya: ['Ещё, ещё! Бе-е-е!', 'Шёрстка любит, когда её гладит {nick}.', 'Маня довольна.'],
  peng: ['Ладно. Можно. Только недолго.', '…ещё чуть-чуть, {nick}.', 'Я всё ещё обижен, но гладь.'],
};
const HELLO = ['Привет, {nick}!', '{Nick} пришла!', 'Ура, {nick}!', 'О, {nick}! Мы тут как раз…'];
const FOODS = [
  { id: 'tangerine', name: 'Мандаринка' }, { id: 'clover', name: 'Клевер' }, { id: 'fish', name: 'Рыбка' },
  { id: 'cookie', name: 'Печенька' }, { id: 'watermelon', name: 'Арбуз' },
];
const LIKES = {
  bober: { tangerine:1, watermelon:1, cookie:2, clover:2, fish:0 },
  shket: { tangerine: 2, watermelon: 2, cookie: 1, clover: 1, fish: 0 },
  manya: { clover: 2, cookie: 2, watermelon: 1, tangerine: 0, fish: 0 },
  peng: { fish: 2, cookie: 1, watermelon: 1, tangerine: 0, clover: 0 },
};
const FEED = {
  bober: {2:['Спасибо, Вета. Второе оставим мелкому.', 'Вот это я люблю.'],1:['Спасибо. Хорошо посидели.', 'Самое время подкрепиться.'],0:['Рыбку лучше Пингвину. Он её ждёт.']},
  shket: { 2: ['Ням! Ты лучшая, {nick}!', 'Ням. А ещё есть?', 'Вот это я понимаю — забота.'], 1: ['Сойдёт. Спасибо, {nick}.', 'Съел. Но мандаринка была бы лучше.'], 0: ['Рыбу? Капибаре? {Nick}, ну ты чего.'] },
  manya: { 2: ['Бе-е-е! Вкуснятина!', 'Ты меня знаешь, {nick}.', 'Самая вкусная еда — из твоих рук.'], 1: ['Спасибо, {nick}! Бе.', 'Вкусно. А обнимашку можно?'], 0: ['Маня вежливо отказалась.', 'Это к Шкету. Или к Пингвину.'] },
  peng: { 2: ['РЫБКА! Наконец-то меня кормят.', 'Вот. Вот это уважение.', 'Рыбка! Прощаю тебе ноги. Почти.'], 1: ['Ну… спасибо. Рыбка была бы лучше.', 'Съел. Но я всё ещё не подставка.'], 0: ['Пингвины такое не едят. Запомни, {nick}.'] },
};
const WEAR = [
  { id: 'party', name: 'Колпак', kind: 'hat' }, { id: 'beanie', name: 'Шапка', kind: 'hat' }, { id: 'crown', name: 'Корона', kind: 'hat' },
  { id: 'santa', name: 'Колпак Деда Мороза', short: 'Дед Мороз', kind: 'hat' }, { id: 'bow', name: 'Бантик', kind: 'bow' }, { id: 'glasses', name: 'Очки', kind: 'glasses' },
  { id: 'none', name: 'Снять всё', short: 'Снять', kind: 'none' },
];
const WEAR_LINES = {
  bober: ['Сидит как надо.', 'Шкет, примерить можно. Растягивать нельзя.', 'На этикетке хоть размер правильный?'],
  shket: ['Я теперь важная капибара.', 'Сфоткай меня, {nick}!', 'Это мне? Ого.', 'Мне идёт? Скажи, что идёт.'],
  manya: ['Мне идёт? Бе-е!', 'Теперь я модная овечка.', 'Спасибо, {nick}! Покручусь перед зеркалом.'],
  peng: ['Наконец-то стиль.', 'Ладно, это я ношу.', 'Пингвин в образе. Не трогать.'],
};
const UNDRESS = { bober:'Уберу на место. Шкет, я сказал на место.', shket: 'Ну вот, был красивый…', manya: 'Бе. Без шапочки холодно.', peng: 'Верни. Мне шло.' };
const HIDE = {
  start: ['Шкет спрятался! Найдёшь?', 'Раз, два, три… Шкет спрятался!'],
  hot: ['Горячо!', 'Ой, совсем рядом!', 'Ещё чуть-чуть!'],
  warm: ['Тепло…', 'Уже теплее!'],
  cold: ['Холодно.', 'Мимо. Совсем холодно.', 'Не там, {nick}.'],
  found: ['Нашла! Как ты догадалась?', 'Ну вот, нашла. Я же так хорошо спрятался!', 'Нашла! Теперь ты водишь. Шучу.'],
};
const SLEEPY = ['Ещё пять минуточек…', 'Мне снилась ты, {nick}…', 'Zzz… рыбка…', 'Тсс… все спят.', 'Не буди, мне снится мандарин.'];
const WAKE = ['Доброе утро, {nick}!', 'Уже утро? Ура, {nick}!', 'Выспались! Спасибо, {nick}.'];
/* Шкета перевернули с пуза на лапы */
const STAR = ['Я не упал. Я загорал.', 'Это поза для звёзд. А я — звезда.', 'Мир перевернулся. А, нет, это я.', 'Я так и планировал. Честно.'];

window.SCENES_API = {
  brothers, family, focusToy, CONFIG, FILM, FILMS, SCENES, byId: Object.fromEntries(SCENES.map(s => [s.id, s])),
  HIDE_SPOTS, hideSetup, sleepSetup, morningSetup, WHO, ROOMS, LAYOUT, KITCHEN_LOOK, ENTER, INGREDIENTS, RECIPES, COOK_LINES,
  bathSetup, hugSetup, ROOM_LINES, UNLOCKS,
  TALK, HUNGRY, PET, HUG, PENG_FIRST_HUG, PENG_WARM, VETA_TALK, VETA_HUG, VETA_NO, HELLO, FOODS, LIKES, FEED, WEAR, WEAR_LINES, UNDRESS, HIDE, SLEEPY, WAKE, STAR,
  plural, cap, pick, makeCtx, daysTogether, monthsTogether,
};
})();
