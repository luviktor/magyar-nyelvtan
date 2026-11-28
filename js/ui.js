/* Felület: panelek, gombok (egér + billentyű), beviteli mező, ikonok, felugró értesítések. */
(function () {
  var C = HT.C, F = HT.Font, W = HT.W, H = HT.H;

  var UI = {
    // "egér": az utoljára lenyomott mutató (egér vagy ujj). Gombok erre reagálnak (felengedéskor).
    // lift: érintésnél a kattintás feldolgozása után a pozíció törlődik (nincs "lebegő" ujj).
    mouse: { x: -1, y: -1, down: false, clicked: false, moved: false, id: null, lift: false },
    pointers: {},   // minden épp lenyomott mutató (több ujj is): id -> {x, y}
    taps: [],       // az ebben a képkockában történt lenyomások – a képernyő-billentyűzet ezekre reagál
    hot: null,
    toasts: [],
    t: 0
  };

  UI.beginFrame = function (dt) { UI.t += dt; UI.cursor = 'default'; };
  UI.endFrame = function () {
    UI.mouse.clicked = false;
    UI.taps.length = 0;
    if (UI.mouse.lift && !UI.mouse.down) { UI.mouse.x = -1; UI.mouse.y = -1; UI.mouse.lift = false; }
    var cv = document.getElementById('screen');
    if (cv && cv.style.cursor !== UI.cursor) cv.style.cursor = UI.cursor;
  };

  UI.inside = function (x, y, w, h) {
    var m = UI.mouse;
    return m.x >= x && m.y >= y && m.x < x + w && m.y < y + h;
  };

  /* Van-e épp lenyomott mutató (ujj) a téglalapon belül? */
  UI.pressedIn = function (x, y, w, h) {
    for (var id in UI.pointers) {
      var p = UI.pointers[id];
      if (p.x >= x && p.y >= y && p.x < x + w && p.y < y + h) return true;
    }
    return false;
  };

  /* ---------------- panelek ---------------- */
  var STY = {
    paper: { bg: '#fff6e0', hi: '#ffffff', sh: '#e8d3a8', bd: '#8f5a2b' },
    dark:  { bg: '#262056', hi: '#3d3585', sh: '#1a1540', bd: '#8a7fe0' },
    glass: { bg: 'rgba(28,22,60,0.82)', hi: 'rgba(120,110,220,0.5)', sh: 'rgba(0,0,0,0.3)', bd: '#a6acff' },
    wood:  { bg: '#c98a4b', hi: '#e2a96a', sh: '#9a6432', bd: '#5c3a1e' },
    mint:  { bg: '#dcf5e2', hi: '#ffffff', sh: '#a9dcb8', bd: '#3f9c4a' },
    gold:  { bg: '#ffeab0', hi: '#fff8dc', sh: '#e8c66a', bd: '#f6b93b' }
  };
  UI.panel = function (ctx, x, y, w, h, style) {
    var s = STY[style || 'paper'];
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = 'rgba(13,11,26,0.35)'; ctx.fillRect(x + 2, y + 2, w, h);   // vetett árnyék
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = s.bd;
    ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = s.bg;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = s.hi; ctx.fillRect(x + 3, y + 2, w - 6, 1);
    ctx.fillStyle = s.sh; ctx.fillRect(x + 3, y + h - 3, w - 6, 1);
  };

  /* ---------------- gomb ---------------- */
  // Visszatérési érték: true, ha erre a gombra kattintottak ebben a képkockában.
  UI.button = function (ctx, x, y, w, h, label, opts) {
    opts = opts || {};
    var over = UI.inside(x, y, w, h) && !opts.disabled;
    var focus = opts.focus === undefined ? over : opts.focus;
    var pressed = over && UI.mouse.down;
    if (over) UI.cursor = 'pointer';
    UI.drawButton(ctx, x, y, w, h, label, opts, focus, pressed);
    return over && UI.mouse.clicked;
  };

  /* Csak a gomb rajza (a képernyő-billentyűzet is ezt használja, saját érintéskezeléssel) */
  UI.drawButton = function (ctx, x, y, w, h, label, opts, focus, pressed) {
    opts = opts || {};
    var base = opts.color || '#5b4fc9', hi = opts.hi || '#8a7fe0', sh = opts.sh || '#3a2f8f';
    if (opts.disabled) { base = '#77738f'; hi = '#99a'; sh = '#555'; }
    var oy = pressed ? 1 : 0;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + 1, y + oy, w - 2, h); ctx.fillRect(x, y + 1 + oy, w, h - 2);
    if (!pressed) { ctx.fillStyle = sh; ctx.fillRect(x + 1, y + h - 2, w - 2, 1); }
    ctx.fillStyle = focus ? (opts.focusColor || '#f6b93b') : base;
    ctx.fillRect(x + 1, y + 1 + oy, w - 2, h - 3);
    ctx.fillStyle = focus ? '#ffe28a' : hi;
    ctx.fillRect(x + 2, y + 1 + oy, w - 4, 1);
    var col = focus ? C.ink : (opts.textColor || C.white);
    var sc = opts.scale || 1;
    if (opts.icon) opts.icon(ctx, x, y + oy, focus);
    if (label) F.draw(ctx, label, x + w / 2 + (opts.labelDX || 0), y + Math.round(h / 2) - 7 * sc + oy + (opts.labelDY || 0), col, sc, { align: 'center' });
  };

  /* ---------------- beviteli mező ---------------- */
  UI.textField = function (ctx, x, y, w, h, text, caret, opts) {
    opts = opts || {};
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = opts.bad ? '#ffe3e3' : '#fffdf6'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = '#e9e1cf'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
    var sc = opts.scale || 2;
    while (sc > 1 && F.measure(text + 'W', sc) > w - 10) sc--;
    var tx = x + 6, ty = y + Math.round(h / 2) - 6 * sc - 1;
    if (!text && opts.placeholder) F.draw(ctx, opts.placeholder, tx, y + Math.round(h / 2) - 7, '#b3a98f', 1);
    F.draw(ctx, text, tx, ty, opts.color || C.ink, sc);
    if (opts.active !== false && Math.floor(UI.t * 2.5) % 2 === 0) {
      var cx = tx + (caret > 0 ? F.measure(text.substr(0, caret), sc) + (F.smooth ? sc * 0.3 : sc) : 0);
      ctx.fillStyle = opts.caretColor || '#e04848';
      ctx.fillRect(cx, ty + 3 * sc - 1, Math.max(1, sc), 9 * sc);
    }
    return sc;
  };

  /* Szöveg betűnkénti kiemeléssel (eltérések) */
  UI.diffText = function (ctx, parts, x, y, sc, okCol, badCol, badBg, showSpace) {
    var cx = x;
    // a pixeles betűk között 1 egység hézag van; a sima betűk szélessége már tartalmazza a hézagot
    var gap = F.smooth ? 0 : sc, pad = F.smooth ? sc * 0.5 : sc;
    for (var i = 0; i < parts.length; i++) {
      var ch = parts[i].ch;
      var shown = (ch === ' ' && !parts[i].ok && showSpace) ? '␣' : ch;
      var w = F.measure(shown, sc);
      if (!parts[i].ok && badBg) { ctx.fillStyle = badBg; ctx.fillRect(cx - pad, y + 1 * sc, w + 2 * pad, 11 * sc); }
      F.draw(ctx, shown, cx, y, parts[i].ok ? okCol : badCol, sc);
      cx += w + gap;
    }
    return cx - x;
  };

  /* ---------------- ikonok ---------------- */
  UI.star = function (ctx, x, y, col, big) {
    x = Math.round(x); y = Math.round(y);
    var map = big ? ['....#....', '...###...', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'] :
      ['..#..', '.###.', '#####', '.###.', '.#.#.'];
    ctx.fillStyle = C.ink;
    for (var j = 0; j < map.length; j++) for (var i = 0; i < map[j].length; i++) if (map[j][i] === '#') {
      ctx.fillRect(x + i - 1, y + j, 1, 1); ctx.fillRect(x + i + 1, y + j, 1, 1); ctx.fillRect(x + i, y + j - 1, 1, 1); ctx.fillRect(x + i, y + j + 1, 1, 1);
    }
    for (j = 0; j < map.length; j++) for (i = 0; i < map[j].length; i++) if (map[j][i] === '#') {
      ctx.fillStyle = (col === 'off') ? '#5a557a' : (j < map.length / 2 && i < map[j].length / 2 + 1 ? '#fff0a0' : (col || C.gold));
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  };

  UI.speaker = function (ctx, x, y, col, waves) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y + 3, 3, 4); ctx.fillRect(x + 3, y + 2, 1, 6); ctx.fillRect(x + 4, y + 1, 1, 8); ctx.fillRect(x + 5, y, 1, 10);
    if (waves > 0) { ctx.fillRect(x + 7, y + 3, 1, 4); }
    if (waves > 1) { ctx.fillRect(x + 9, y + 2, 1, 1); ctx.fillRect(x + 10, y + 3, 1, 4); ctx.fillRect(x + 9, y + 7, 1, 1); }
    if (waves > 2) { ctx.fillRect(x + 11, y, 1, 2); ctx.fillRect(x + 12, y + 2, 1, 6); ctx.fillRect(x + 11, y + 8, 1, 2); }
  };

  UI.flame = function (ctx, x, y, t) {
    var f = Math.floor(t * 8) % 2;
    var map = f ? ['..#...', '..##..', '.###..', '.####.', '######', '##oo##', '#oyyo#', '.oyyo.', '..oo..'] :
      ['...#..', '..##..', '..###.', '.####.', '######', '##oo##', '#oyyo#', '.oyyo.', '..oo..'];
    for (var j = 0; j < map.length; j++) for (var i = 0; i < map[j].length; i++) {
      var c = map[j][i];
      if (c === '.') continue;
      ctx.fillStyle = c === '#' ? C.red : c === 'o' ? C.orange : C.yellow;
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  };

  /* Kitüntetés-érem (ikon + szín) */
  var ICONS = {
    star: ['..#..', '.###.', '#####', '.###.', '.#.#.'],
    flag: ['#....', '###..', '####.', '###..', '#....'],
    ten: ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.###'],
    flame: ['..#..', '.##..', '.###.', '#####', '.###.'],
    flame2: ['#.#.#', '.###.', '#####', '#####', '.###.'],
    bridge: ['.....', '#####', '#.#.#', '#...#', '#...#'],
    jump: ['..##.', '.#..#', '#....', '#....', '#.##.'],
    fly: ['#...#', '##.##', '.###.', '##.##', '#...#'],
    block: ['#####', '#...#', '#.#.#', '#...#', '#####'],
    bush: ['.###.', '#####', '.###.', '#####', '.###.'],
    bird: ['.##..', '####.', '.####', '..###', '...#.'],
    bolt: ['..##.', '.##..', '####.', '..##.', '.##..'],
    crown: ['#.#.#', '#####', '#####', '#...#', '#####'],
    sun: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
    sun2: ['.###.', '#####', '##.##', '#####', '.###.']
  };
  UI.medal = function (ctx, x, y, badge, owned, t) {
    x = Math.round(x); y = Math.round(y);
    var col = owned ? (C[badge.col] || C.gold) : '#5a557a';
    // szalag
    ctx.fillStyle = C.ink; ctx.fillRect(x + 3, y, 10, 7);
    ctx.fillStyle = owned ? C.red : '#444060'; ctx.fillRect(x + 4, y, 3, 6);
    ctx.fillStyle = owned ? C.teal : '#444060'; ctx.fillRect(x + 9, y, 3, 6);
    // korong
    var pb = UI._medalPB || (UI._medalPB = new HT.PB(16, 16));
    pb.clear();
    pb.disc(8, 8, 7, owned ? '#c98a1f' : '#3d3a55');
    pb.disc(7.6, 7.6, 6, col);
    pb.ellipseOver(6, 5.5, 3, 2, owned ? HT.mix(col, '#ffffff', 0.45) : '#6a6590');
    var ic = ICONS[badge.icon] || ICONS.star;
    for (var j = 0; j < 5; j++) for (var i = 0; i < 5; i++) if (ic[j][i] === '#') pb.px(5 + i, 5 + j, owned ? C.ink : '#2b2840');
    pb.outline(C.ink);
    ctx.drawImage(pb.flush(), x, y + 4);
    if (owned && t !== undefined && Math.floor(t * 3 + x) % 7 === 0) {
      ctx.fillStyle = C.white; ctx.fillRect(x + 4, y + 8, 1, 1);
    }
  };

  /* Akadály-ikon a súgóhoz és a kategóriákhoz */
  UI.obstacleIcon = function (ctx, kind, x, y, t) {
    var O = HT.Obstacles;
    switch (kind) {
      case 'pacni':
        var pb = UI._pacPB || (UI._pacPB = new HT.PB(26, 20));
        ctx.drawImage(O.drawPacniPB(pb, Math.max(0, Math.sin(t * 5)) * 0.18, -1, 'idle', t), x - 4, y - 4);
        break;
      case 'bird':
        var bb = UI._birdPB || (UI._birdPB = new HT.PB(22, 18));
        ctx.drawImage(O.drawBirdPB(bb, [0, 1, 2, 1][Math.floor(t * 10) % 4], 'idle'), x - 2, y - 2);
        break;
      case 'wall':
        ctx.drawImage(O.blockSprite('A', 0), x + 1, y + 6); ctx.drawImage(O.blockSprite('B', 1), x + 9, y + 6);
        ctx.drawImage(O.blockSprite('C', 2), x + 5, y - 3);
        break;
      case 'hedge':
        var hb = UI._hedgePB || (UI._hedgePB = new HT.PB(30, 46));
        var cv = O.drawHedgePB(hb, 0, t);
        ctx.drawImage(cv, 0, 0, 30, 46, x + 2, y - 4, 15, 23);
        break;
      case 'drift':
        // lufi (a repülők "cinegéje")
        var lb = UI._balloonPB || (UI._balloonPB = new HT.PB(13, 16));
        var bcv = O.drawBalloonPB(lb, O.DRIFT_COLS[0]);
        var by = y - 3 + Math.round(Math.sin(t * 2.2));
        ctx.fillStyle = C.ink;
        for (var i = 0; i < 6; i++) ctx.fillRect(Math.round(x + 9 + Math.sin(t * 3 + i * 0.6)), by + 15 + i, 1, 1);
        ctx.drawImage(bcv, x + 3, by);
        break;
      case 'gap':
        ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y + 5, 22, 12);
        ctx.fillStyle = C.greenM; ctx.fillRect(x, y + 6, 6, 3); ctx.fillRect(x + 14, y + 6, 6, 3);
        ctx.fillStyle = C.brown; ctx.fillRect(x, y + 9, 6, 7); ctx.fillRect(x + 14, y + 9, 6, 7);
        ctx.fillStyle = '#2a1a10'; ctx.fillRect(x + 6, y + 6, 8, 6);
        ctx.fillStyle = C.water; ctx.fillRect(x + 6, y + 12, 8, 4);
        ctx.fillStyle = C.waterL; ctx.fillRect(x + 6 + Math.floor(t * 4) % 6, y + 12, 2, 1);
        break;
    }
  };

  /* ---------------- értesítések (pl. új kitüntetés) ---------------- */
  UI.toast = function (title, sub, badge) {
    UI.toasts.push({ title: title, sub: sub || '', badge: badge || null, t: 0, life: 3.4 });
  };
  UI.drawToasts = function (ctx, dt) {
    if (!UI.toasts.length) return;
    var tt = UI.toasts[0];
    tt.t += dt;
    var k = tt.t < 0.3 ? tt.t / 0.3 : tt.t > tt.life - 0.3 ? (tt.life - tt.t) / 0.3 : 1;
    var y = Math.round(-30 + 34 * HT.easeOutBack(Math.max(0, k)));
    var w = Math.max(F.measure(tt.title, 1), F.measure(tt.sub, 1)) + (tt.badge ? 32 : 16);
    var x = Math.round(W / 2 - w / 2);
    UI.panel(ctx, x, y, w, 28, 'dark');
    var tx = x + 8;
    if (tt.badge) { UI.medal(ctx, x + 6, y + 2, tt.badge, true, UI.t); tx = x + 26; }
    F.draw(ctx, tt.title, tx, y + 2, C.yellow, 1);
    F.draw(ctx, tt.sub, tx, y + 13, C.white, 1);
    if (tt.t >= tt.life) UI.toasts.shift();
  };

  /* ---------------- iris-áttűnés (pixel-pontos kör) ---------------- */
  UI.iris = function (ctx, cx, cy, r) {
    ctx.fillStyle = C.black;
    if (r <= 0) { ctx.fillRect(0, 0, W, H); return; }
    for (var y = 0; y < H; y++) {
      var dy = y + 0.5 - cy;
      if (Math.abs(dy) >= r) { ctx.fillRect(0, y, W, 1); continue; }
      var dx = Math.sqrt(r * r - dy * dy);
      var l = Math.round(cx - dx), rr = Math.round(cx + dx);
      if (l > 0) ctx.fillRect(0, y, l, 1);
      if (rr < W) ctx.fillRect(rr, y, W - rr, 1);
    }
  };

  /* Egyszerű vízszintes sáv (pl. XP) */
  UI.bar = function (ctx, x, y, w, h, frac, col, bg) {
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = bg || '#3d3585'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    var fw = Math.round((w - 2) * HT.clamp(frac, 0, 1));
    if (fw > 0) {
      ctx.fillStyle = col || C.greenL; ctx.fillRect(x + 1, y + 1, fw, h - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 1, y + 1, fw, 1);
    }
  };

  HT.UI = UI;
})();
