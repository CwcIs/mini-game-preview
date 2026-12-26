// Flight opening and home scene, in the same 1280 x 720 design space as Captain.
(() => {
  'use strict';
  const byId = (id) => document.getElementById(id);
  const front = byId('front'),
    canvas = byId('scene'),
    retry = byId('retry'),
    meter = byId('progress');
  let ctx = canvas.getContext('2d', { alpha: false });
  const pi = Math.PI,
    { sin, cos, pow, min, max } = Math;
  const assets = ['room', 'atlas', 'cabin', 'duel', 'cards', 'title', 'radar', 'fleet', 'chest'];
  const reduced = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const start = performance.now();
  let title,
    rivals,
    supply,
    instruments,
    air,
    room,
    captain,
    profile,
    activePage,
    progress = 0,
    readyAt = 0,
    enterAt = 0,
    dealAt = 0;
  let t = 0,
    now = 0,
    last = 0,
    lastPaint = -1,
    mode = 'loading',
    dirty = true;
  const controls = new Map();
  const timeout = setTimeout(failed, 45000);
  function failed() {
    if (mode !== 'loading') return;
    retry.hidden = false;
    meter.hidden = true;
  }
  function load(src, done) {
    const image = new Image();
    image.onload = () => {
      done(image);
      dirty = true;
    };
    image.onerror = failed;
    image.src = src;
  }
  load('departure.webp', (image) => {
    air = image;
    meter.firstElementChild.hidden = true;
  });
  load('table.webp', (image) => (room = image));
  load('instruments.webp', (image) => (instruments = image));
  load('flight-case.webp', (image) => (supply = image));
  load('rivals.webp', (image) => (rivals = image));
  load('sky-duel.webp', (image) => (title = image));
  document.fonts.load('700 28px FlightSerif').then(
    () => (dirty = true),
    () => {},
  );
  function resize() {
    const w = max(960, min(1920, Math.round((innerWidth * devicePixelRatio) / 16) * 16));
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = (w * 9) / 16;
      dirty = true;
    }
  }
  resize();
  addEventListener('resize', resize);
  function move(x = 0, y = 0, s = 1, a = 1, r = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(r);
    ctx.globalAlpha *= sat(a);
  }
  function end() {
    ctx.restore();
  }
  function sat(x) {
    return max(0, min(x, 1));
  }
  function smooth(x) {
    x = sat(x);
    return x * x * (3 - 2 * x);
  }
  function ease(x) {
    return 1 - pow(1 - sat(x), 4);
  }
  function time(a, d) {
    return smooth((t - a) / d);
  }
  function paint(f, l, w = 1) {
    if (f) {
      ctx.fillStyle = f;
      ctx.fill();
    }
    if (l) {
      ctx.strokeStyle = l;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }
  function polygon(points, f, l, w) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    paint(f, l, w);
  }
  function line(x, y, u, v, col, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    paint(null, col, width);
  }
  function dot(x, y, r, f, l, w) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * pi);
    paint(f, l, w);
  }
  function path(d, f, l, w = 1.5) {
    const p = new Path2D(d);
    if (f) {
      ctx.fillStyle = f;
      ctx.fill(p);
    }
    if (l) {
      ctx.strokeStyle = l;
      ctx.lineWidth = w;
      ctx.stroke(p);
    }
  }
  function ramp(a, b, ...list) {
    let g = ctx.createLinearGradient(0, a, 0, b);
    list.forEach((z, i) => g.addColorStop(i / (list.length - 1), z));
    return g;
  }
  function light(x, y, r, color, a) {
    move(x, y, 1, a);
    ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(0.34, color + '65');
    g.addColorStop(1, color + '00');
    dot(0, 0, r, g);
    end();
  }
  function txt(str, x, y, size, col, gap = 0, face = 'serif', bold = 700) {
    ctx.font =
      bold +
      ' ' +
      size +
      'px FlightSerif,"Noto ' +
      (face == 'serif' ? 'Serif' : 'Sans') +
      ' CJK SC",' +
      face;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.letterSpacing = gap + 'px';
    ctx.fillStyle = col;
    ctx.fillText(str, x + gap / 2, y + size * 0.354);
  }
  const cream = '#fff1cc',
    gold = '#efbf71',
    brown = '#452011',
    ink = '#08141b';
  function star(x, y, r, f, n = 5) {
    polygon(
      Array.from({ length: n * 2 }, (_, i) => {
        let a = (i * pi) / n,
          d = i % 2 ? 0.45 * r : r;
        return [x + d * sin(a), y - d * cos(a)];
      }),
      f,
    );
  }
  function airMark(col) {
    path(
      'M0 -13 Q2 -12 2 -9 L2 -4 13 3 13 5 2 2 1.5 9 5 11 5 13 0 12 -5 13 -5 11 -1.5 9 -2 2 -13 5 -13 3 -2 -4 -2 -9 Q-2 -12 0 -13Z',
      col,
    );
  }
  function emblem(x, y, scale, alpha) {
    if (!title) return;
    move(x, y, scale, alpha);
    ctx.shadowColor = '#050f19af';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    const h = (550 * title.height) / title.width;
    ctx.drawImage(title, -275, -h * 0.52, 550, h);
    end();
  }
  function panel(w, h, r, fill, edge, l = 1) {
    let a = w / 2,
      b = h / 2;
    polygon(
      [
        [-a + r, -b],
        [a - r, -b],
        [a, -b + r],
        [a, b - r],
        [a - r, b],
        [-a + r, b],
        [-a, b - r],
        [-a, -b + r],
      ],
      fill,
      edge,
      l,
    );
  }
  // One set of bounds drives keyboard focus, pointer hits and the artwork.
  function button(id, label, x, y, w, h, run) {
    const node = document.createElement('button');
    node.type = 'button';
    node.id = id;
    node.setAttribute('aria-label', label);
    node.hidden = true;
    Object.assign(node.style, {
      left: (x - w / 2) / 12.8 + '%',
      top: (y - h / 2) / 7.2 + '%',
      width: w / 12.8 + '%',
      height: h / 7.2 + '%',
    });
    node.onclick = () => {
      if (!node.hidden) run();
      dirty = true;
    };
    for (const evt of [
      'pointerdown',
      'pointerup',
      'pointercancel',
      'pointerenter',
      'pointerleave',
      'focus',
      'blur',
    ])
      node.addEventListener(evt, () => (dirty = true));
    front.append(node);
    controls.set(id, node);
    return node;
  }
  function state(id) {
    const node = controls.get(id);
    return node?.matches(':active') ? -1 : node?.matches(':hover,:focus-visible') ? 1 : 0;
  }
  function enter(x, y, a, s) {
    const h = state('enter');
    move(x, y + (h < 0 ? 3 : 0), s * (h < 0 ? 0.96 : h ? 1.04 : 1), a);
    ctx.shadowColor = '#06101a';
    ctx.shadowOffsetY = 3;
    ctx.shadowBlur = 9;
    txt('进入游戏', 0, -3, 38, h ? '#fffbea' : cream, 7);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    for (const sign of [-1, 1]) {
      move();
      ctx.scale(sign, 1);
      for (let i = 0; i < 3; i++) {
        const pos = i * 7 - 12;
        polygon(
          [
            [101, pos],
            [179 - 14 * i, pos - 3],
            [165 - 14 * i, pos + 1],
            [101, pos + 3],
          ],
          i ? gold : cream,
        );
      }
      end();
    }
    const trail = ctx.createLinearGradient(-152, 0, 152, 0);
    trail.addColorStop(0, '#edb56100');
    trail.addColorStop(0.5, '#ffe7ab');
    trail.addColorStop(1, '#edb56100');
    line(-152, 32, 152, 32, trail, 1.4);
    const p = reduced ? 0.5 : (now / 3.2) % 1;
    light(250 * p - 125, 32, 22, '#ffd181', sin(pi * p) * 0.65);
    end();
  }
  function glide(x, y, a) {
    move(x, y, 1, a);
    const p = progress;
    const pos = -159 + 318 * p;
    line(-172, 9, 172, 9, '#061420c9', 5);
    line(-172, 9, 172, 9, '#fce5b572', 1);
    line(-172, 9, pos, 9, '#ffd38a', 2);
    for (let i = 0; i <= 16; i++)
      line(-172 + 21.5 * i, 17, -172 + 21.5 * i, i % 4 === 0 ? 24 : 20, '#ffd490ba', 1.1);
    move(pos, 9, 1, 1, pi / 2);
    light(0, 0, 26, '#ffc462', 0.56);
    airMark(cream);
    end();
    ctx.shadowColor = '#081320';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    txt('正在加载', -117, -20, 18, cream, 2, 'sans');
    txt(Math.floor(100 * p) + '%', 140, -20, 20, cream, 1, 'sans');
    end();
  }
  function glyph(kind, size, colour = gold) {
    move(0, 0, size / 50);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (kind === 0) {
      path(
        'M0 -23 Q11 -17 20 -17L18 2Q16 14 0 23Q-16 14 -18 2L-20 -17Q-10 -18 0 -23Z',
        null,
        colour,
        2.5,
      );
      star(0, -2, 12, colour);
    }
    if (kind === 1) {
      dot(0, 0, 18, null, colour, 2.5);
      dot(0, 0, 3, colour);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(pi / 2);
        line(0, 10, 0, 25, colour, 3);
      }
    }
    if (kind === 2) {
      for (let i of [-1, 1]) {
        move();
        ctx.scale(i, 1);
        path('M2 9L2 -13Q7 -18 15 -15L23 7', null, colour, 2.5);
        line(6, -19, 13, -20, colour, 3);
        dot(13, 10, 10, null, colour, 2.5);
        path('M7 11 Q7 5 13 5', null, colour, 1.7);
        end();
      }
    }
    if (kind === 3) {
      dot(0, 0, 22, null, colour, 2);
      dot(0, 0, 14, null, colour, 1);
      dot(0, 0, 5, null, colour, 1);
      line(0, -20, 0, 20, colour);
      line(-20, 0, 20, 0, colour);
      path('M0 0 L3 -18 L9 -17 L13 -13 Z', colour + '55');
      line(0, 0, 16, -15, colour, 2.5);
      dot(-10, 6, 2.7, colour);
    }
    end();
  }
  function dial(i) {
    for (let m = 0; m < 48; m++) {
      ctx.rotate(pi / 24);
      line(0, 31, 0, m % 6 ? 34 : 37, '#efca84aa', 1.1);
    }
    dot(0, 0, 29, null, gold);
    glyph(i, 43, cream);
  }
  const cardColors = ['#13594f', '#942f1f', '#154360', '#896023'];
  const names = ['守卫', '十字', '侦察', '雷达'];
  function face(i, label = true) {
    const col = cardColors[i];
    ctx.shadowColor = '#02080bc0';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    panel(112, 148, 8, '#1e110a', gold, 2.3);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    panel(105, 141, 7, ramp(-70, 62, col, '#0c2024'), gold, 1);
    panel(98, 134, 8, null, '#efcd8d77', 0.8);
    move(0, -15);
    dial(i);
    end();
    line(-35, 25, 35, 25, '#cfb989');
    if (label) txt(names[i], 0, 43, 21, cream, 3);
  }
  function card(i) {
    let u = (t - dealAt - i * 0.115) / 0.64;
    if (u <= 0) return;
    const k = ease(u),
      a = (i - 1.5) * 0.202;
    move(
      454 + sin(a) * 528 * k,
      595 + (1 - cos(a)) * 528 + (1 - k) * 230,
      0.98,
      smooth(u * 3),
      a + (0.1 - 0.35 * i) * (1 - k),
    );
    face(i);
    let gl = (t - dealAt - 1.24 - i * 0.14) * 3;
    if (gl > 0 && gl < 1) {
      panel(106, 141, 6);
      ctx.clip();
      let a = gl * 240 - 120,
        b = ctx.createLinearGradient(a - 30, -10, a + 20, 12);
      b.addColorStop(0, '#fff0b100');
      b.addColorStop(0.6, '#ffeac15c');
      b.addColorStop(1, '#fff0b100');
      ctx.fillStyle = b;
      ctx.fillRect(-56, -74, 112, 148);
    }
    end();
  }

  // Sprites share one sheet. Each item's layout drives drawing and the touch area.
  const items = [
    ['start', '开始对战', 'Launch button', 1043, 152, 430, 176, [0, 0, 1536, 548], 426],
    ['learn', '新手训练', 'learn', 901, 349, 139, 176, [68, 552, 313, 469], 68],
    ['layout', '手动布阵', 'layout', 1043, 349, 139, 176, [416, 570, 628, 401], 129],
    ['guide', '玩法说明', 'guide', 1185, 349, 139, 176, [1062, 563, 412, 458], 88],
  ];
  const levels = ['入门', '普通', '困难', '王牌'];
  function menu() {
    items.forEach(([id, label, , x, y, , , rect, width], i) => {
      const q = ease((t - 6.08 - i * 0.095) / 0.52);
      if (!q) return;
      const h = state(id),
        [sx, sy, sw, sh] = rect;
      move(x, y + 34 * (1 - q) + (h < 0 ? 3 : h ? -4 : 0), h < 0 ? 0.95 : h ? 1.042 : 1, q);
      const dy = i ? -22 : 0;
      if (h > 0) light(0, dy, i ? 84 : 140, '#ffab46', 0.22);
      ctx.shadowColor = '#000c';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 6;
      const height = (width * sh) / sw;
      ctx.drawImage(
        instruments,
        sx * 0.75,
        sy * 0.75,
        sw * 0.75,
        sh * 0.75,
        -width / 2,
        dy - height / 2,
        width,
        height,
      );
      if (i) txt(label, 0, 56, 24, h ? gold : cream, 1.4);
      else {
        ctx.shadowColor = 'transparent';
        const a = reduced ? 0 : pow(max(0, cos(now * 1.82)), 9);
        if (a) light(-6, -29, 34, '#ffbb61', a * 0.42);
      }
      end();
    });
    let q = ease((t - 6.58) / 0.5);
    if (!q) return;
    move(1045, 548 + (1 - q) * 40, 1, q);
    txt('难度', -148, 0, 21, gold, 2);
    for (let i = 0; i < 4; i++) {
      move(-80 + i * 71, 0);
      const chosen = i === profile.level;
      if (chosen) panel(66, 42, 5, ramp(-21, 21, '#ffe3ad', '#cb924a'), gold);
      txt(levels[i], 0, -1, 20, chosen ? '#342016' : state('level' + i) ? gold : cream, 1);
      end();
    }
    line(-172, 36, 172, 36, '#ffcc7566');
    txt('飞行记录', 0, 80, 22, state('log') ? gold : cream, 3);
    for (let i of [-1, 1]) {
      move(i * 143, 80);
      dot(0, 0, 24, state(i < 0 ? 'sound' : 'vibrate') ? '#22535a' : '#05242a', '#e7ba7d', 1.3);
      if (i < 0) path('M-10 -5L-4 -5L3 -11L3 11L-4 5L-10 5Z M7 -6Q13 0 7 6', null, cream, 2);
      else path('M-8 -12H8V12H-8ZM-2 8H2 M-12 -6V6 M12 -6V6', null, cream, 2);
      if (i < 0 ? profile.muted : !profile.vibration) {
        line(-13, -13, 13, 13, ink, 6);
        line(-13, -13, 13, 13, '#ffae7d', 2.5);
      }
      end();
    }
    end();
  }
  function prop() {
    // Revolving highlights around the hub, integrated over part of the shutter.
    move(798, 345, 1, 1, -0.225);
    ctx.globalCompositeOperation = 'lighter';
    ctx.scale(0.46, 1);
    for (let j = 0; j < 3; j++)
      for (let m = 0; m < 9; m++) {
        const a = 2 * pi * (now * 1.37 + j / 3) - m * 0.066;
        move(0, 0, 1, 0.02 + 0.034 * (1 - m / 9), a);
        path('M-7 54 Q-14 114 -4 171 Q2 190 6 166 Q15 115 8 54Z', '#ebb376');
        end();
      }
    end();
  }
  function roomFrame(u) {
    let k = 1 + 1.84 * pow(1 - sat(u / 1.36), 3) + 0.035 * pow(1 - sat(u / 3.7), 2);
    move(640 + (1 - k) * -215, 360 + (1 - k) * -115, k);
    ctx.drawImage(room, -640, -360, 1280, 720);
    ctx.translate(-640, -360);
    light(420, 233, 125, '#ff9321', 0.16 + 0.04 * sin(t * 3.1));
    light(86, 108, 93, '#ffa138', 0.18 + 0.03 * sin(10 * t));
    for (let i = 0; i < 48; i++) {
      let x = 335 + 325 * sin(33.05 * i) + 15 * sin(t + 51 * i),
        y = 290 + 246 * cos(17 * i + t * 0.09);
      dot(
        x,
        y,
        0.48 + (0.64 * (i % 3)) / 2,
        'rgba(255,206,128,' + (0.25 + 0.22 * sin(t * 2 + i)) + ')',
      );
    }
    end();
    let a = time(5.65, 0.68);
    emblem(413, 60, 0.62, a);
    for (let i = 0; i < 4; i++) card(i);
    menu();
  }
  function opening() {
    const s = 1.048 - 0.043 * smooth(t / 5);
    move(640, 360, s);
    ctx.translate(-640, -360);
    ctx.drawImage(air, 0, 0, 1280, 720);
    prop();
    light(1110, 257, 163, '#ffb34a', 0.16 + 0.052 * sin(t * 2));
    end();
    ctx.fillStyle = ramp(510, 720, '#03101a00', '#03101aab');
    ctx.fillRect(0, 510, 1280, 210);
    const a = 1 - time(4.32, 0.31);
    emblem(305, 104 + 8 * (1 - time(0, 0.48)), 0.98, a * time(0, 0.45));
    if (retry.hidden) glide(1034, 604, time(0, 0.3) * (1 - time(2.83, 0.26)));
    let e = ease((t - 3.01) / 0.48);
    if (e) enter(1034, 608 + 24 * (1 - e), e * a, 0.94 - 0.045 * sin(pi * time(4.19, 0.24)));
    if (t > 4.4) {
      let u = time(4.4, 0.62);
      light(1107 - 610 * u, 259, 135 + u * 1850, '#ffdab0', u * 1.21);
    }
  }
  function setMode(next) {
    mode = next;
    front.dataset.mode = next;
    front.hidden = next === 'game';
    dirty = true;
    for (const [id, node] of controls)
      node.hidden = id === 'enter' ? next !== 'ready' : next !== 'home';
  }
  function syncSettings() {
    profile = captain.port.profile;
    levels.forEach((level, i) =>
      controls.get('level' + i).setAttribute('aria-pressed', String(profile.level === i)),
    );
    controls.get('sound').setAttribute('aria-pressed', String(!profile.muted));
    controls.get('vibrate').setAttribute('aria-pressed', String(profile.vibration));
  }
  // Reuse the game's actions by node name, independent of the old hit rectangles.
  function invoke(name) {
    if (mode !== 'home' || captain.page !== 'home') return;
    const action = captain.ui.actions.find((a) => a.node.name === name);
    if (!action) return;
    captain.port.cue();
    action.run();
    if (captain.page !== 'home') setMode('game');
    else syncSettings();
  }
  button('enter', '进入游戏', 1034, 608, 346, 90, () => {
    if (mode !== 'ready') return;
    enterAt = performance.now();
    setMode('transition');
    captain.port.cue();
  });
  items.forEach(([id, label, name, x, y, w, h]) => button(id, label, x, y, w, h, () => invoke(name)));
  levels.forEach((label, i) =>
    button('level' + i, label, 965 + 71 * i, 548, 71, 66, () => invoke('Difficulty ' + i)),
  );
  button('sound', '音效', 902, 628, 81, 80, () => invoke(profile.muted ? 'mute' : 'audio'));
  button('log', '飞行记录', 1045, 628, 192, 80, () => invoke('log'));
  button('vibrate', '振动', 1188, 628, 81, 80, () => invoke(profile.vibration ? 'buzz' : 'quiet'));
  button('cards', '重新发牌', 454, 603, 448, 178, () => {
    if (!reduced && t - dealAt > 1.1) {
      dealAt = t;
      captain.port.cue();
    }
  });
  // Register the lobby artwork with the live Cocos scene once. All movement, taps,
  // card selection, damage and reward timing stay in the Captain component.
  function fitOut(game) {
    const { SpriteFrame, Rect, Label } = window.cc;
    const art = game.port.art,
      ui = game.ui;
    function install(key, value) {
      // Keep the original atlas frames under the same port's lifecycle management.
      if (art.has(key)) art.set('stock-' + key, art.get(key));
      art.set(key, value);
    }
    function sheet(key, image, regions) {
      const src = SpriteFrame.createWithImage(image);
      install(key, src);
      for (const [name, rect] of Object.entries(regions)) {
        const tile = new SpriteFrame();
        tile.texture = src.texture;
        tile.rect = new Rect(...rect);
        install(name, tile);
      }
    }
    sheet('rivals', rivals, { hare: [0, 0, 520, rivals.height], pilot: [520, 0, 520, rivals.height] });
    sheet('flight-case', supply, {
      crate: [28, 18, 712, 445],
      lid: [28, 482, 712, 258],
      base: [28, 827, 712, 316],
    });
    install('logo', SpriteFrame.createWithImage(title));
    const ids = ['shield', 'cross', 'scan', 'radar'];
    function tile(key, w, h, draw) {
      const off = document.createElement('canvas');
      off.width = 3 * w;
      off.height = 3 * h;
      const screen = ctx;
      try {
        ctx = off.getContext('2d');
        ctx.setTransform(3, 0, 0, 3, 1.5 * w, 1.5 * h);
        draw();
        install(key, SpriteFrame.createWithImage(off));
      } finally {
        ctx = screen;
      }
    }
    ids.forEach((id, i) => {
      tile('fan' + i, 116, 152, () => face(i));
      tile('hand-' + id, 116, 152, () => face(i, false));
      tile(id, 116, 90, () => {
        panel(112, 86, 9, ramp(-43, 43, cardColors[i], '#0c2024'), gold, 2);
        panel(103, 77, 8, null, '#efcd8d77');
        dial(i);
      });
    });
    const picture = ui.pic.bind(ui),
      box = ui.box.bind(ui),
      label = ui.text.bind(ui);
    // Only the player's hand uses full card faces. Small status, drag and hint
    // sprites retain their own dimensions and the same four emblems.
    ui.pic = (id, x, y, w, h, angle) => {
      if (ids.includes(id) && w === 96 && h === 85)
        return picture('hand-' + id, x, y + 17, 106, 134, angle);
      if ((id === 'hare' || id === 'pilot') && h === 255) w = 254;
      return picture(id, x, y, w, h, angle);
    };
    ui.text = (x, y, str, size, col) => {
      // Leave clearance for the raised hand below the board.
      if (x === 640 && y === 517 && size === 19) y = 513;
      if (size === 19 && names.includes(str) && col === '#082E38') col = cream;
      const node = label(x, y, str, size, col === '#FFC657' ? gold : col);
      node.getComponent(Label).fontFamily = 'FlightSerif, "Noto Serif CJK SC", serif';
      return node;
    };
    ui.box = (x, y, w, h, col, r) => {
      if (col === '#FFFFFF55' && h === 3) return;
      if (col === '#713613' && w === 94 && h === 31) return;
      if (col === '#FFBC4166' && w === 112) return box(x, y - 3, 112, 139, '#edb66165', 11);
      if (col === '#FFE586' && w === 110) return box(x, y, 109, 135, '#ffda88', 10);
      if (col === '#092C39AB' && w === 97) return box(x, y + 17, 103, 130, '#06131ab5', 7);
      return box(x, y, w, h, col, r);
    };
    const enamel = {
      '#082E38': '#0a242b',
      '#136071': '#163f43',
      '#B8351D': '#912c1e',
      '#FFF2CF': '#f5e3bf',
    };
    ui.panel = (x, y, w, h, col = '#082E38') => {
      if (w === 102 && h === 129) return;
      const frame = (delta, color) => {
        const a = w / 2 + delta,
          b = h / 2 + delta,
          c = min(9, b / 3);
        ui.polygon(
          [
            [-a + c, -b],
            [a - c, -b],
            [a, -b + c],
            [a, b - c],
            [a - c, b],
            [-a + c, b],
            [-a, b - c],
            [-a, -b + c],
          ].map(([dx, dy]) => ({ x: x + dx, y: y + dy })),
          color,
        );
      };
      frame(2.5, '#160f0c');
      frame(1.25, '#d7a55c');
      frame(0, enamel[col] || col);
      if (w > 310 && h > 240 && col === '#FFF2CF') {
        frame(-8, '#bc9055');
        frame(-9, enamel[col]);
      }
    };
    const field = game.field.bind(game);
    const sea = { '#15505A': '#154650', '#185964': '#18505a', '#B0D4C9': '#adc6bc' };
    game.field = (bounds, color, symbol) =>
      field(
        bounds,
        (i) => {
          const original = color(i);
          return sea[original] || original;
        },
        symbol,
      );
  }

  function prepareHome() {
    // Each settings change rebuilds the native home node. Keep its actions,
    // but suspend its old artwork while our home scene is on screen.
    if (activePage !== captain.ui.page) {
      activePage = captain.ui.page;
      activePage.active = false;
      captain.lobbyTick = null;
      syncSettings();
    }
  }
  function poll(stamp) {
    captain ??= window.cc?.director?.getScene()?.getChildByName('Captain')?.getComponent('Captain');
    const count = assets.filter((key) => captain?.port?.art?.has(key)).length;
    const ready =
      air &&
      room &&
      title &&
      instruments &&
      rivals &&
      supply &&
      count === assets.length &&
      captain.lobbyTick;
    const target = ready
      ? 1
      : ((air?.width ? 1 : 0) +
          (room?.width ? 1 : 0) +
          (title?.width ? 1 : 0) +
          (instruments?.width ? 1 : 0) +
          (rivals?.width ? 1 : 0) +
          (supply?.width ? 1 : 0) +
          count +
          (captain?.port ? 1 : 0)) /
        17;
    const dt = Math.max(0, stamp - last) / 1000;
    const previous = Math.floor(progress * 100);
    progress = max(progress, min(target, progress + dt * (reduced ? 10 : 0.73)));
    if (previous !== Math.floor(progress * 100)) {
      meter.setAttribute('aria-valuenow', Math.floor(progress * 100));
      dirty = true;
    }
    if (ready && progress === 1) {
      clearTimeout(timeout);
      retry.hidden = meter.hidden = true;
      fitOut(captain);
      prepareHome();
      readyAt = stamp;
      setMode('revealing');
    }
  }
  function frame(stamp) {
    if (mode === 'loading') poll(stamp);
    last = stamp;
    if (mode === 'game') {
      if (captain.page !== 'home' || !captain.lobbyTick) {
        requestAnimationFrame(frame);
        return;
      }
      // On a return from gameplay the entry film should not replay.
      enterAt = stamp - 3400;
      dealAt = 5.86;
      setMode('home');
    }
    if (readyAt && captain.page === 'home') prepareHome();
    now = reduced ? 1 : (stamp - start) / 1000;
    if (mode === 'loading') t = reduced ? 2 : min(2.8, now);
    else if (mode === 'revealing' || mode === 'ready') {
      t = reduced ? 3.9 : min(4.16, 2.81 + (stamp - readyAt) / 1000);
      if (t >= 3.25 && mode === 'revealing') setMode('ready');
    } else {
      t = reduced ? 9 : 4.16 + (stamp - enterAt) / 1000;
      if (mode === 'transition' && t >= 6.55) setMode('home');
    }
    const moving =
      mode === 'transition' ||
      mode === 'revealing' ||
      (mode === 'home' && (t < 7.95 || t - dealAt < 2.1));
    if (
      air &&
      (dirty || (!reduced && stamp - lastPaint >= (moving ? 15 : mode === 'home' ? 64 : 32)))
    ) {
      dirty = false;
      lastPaint = stamp;
      ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
      if (t < 5.02) opening();
      else {
        roomFrame(t - 5.02);
        const f = 1 - time(5.02, 0.55);
        if (f) light(365, 245, 1910 * f + 105, '#ffdab0', 1.21 * f);
      }
    }
    requestAnimationFrame(frame);
  }
  dealAt = 5.86;
  setMode('loading');
  requestAnimationFrame(frame);
})();
