/* Képernyő-billentyűzet érintőképernyőhöz (telefon, tablet).
   A rendszer-billentyűzet helyett ez jelenik meg gépeléskor, mert
   - fekvő telefonon a rendszer-billentyűzet a kép felét-kétharmadát eltakarná (és böngészőnként
     máshogy tolja-nyomja az oldalt),
   - a szójavaslatok és az automatikus javítás "kisegítené" a gyereket a helyesírásban,
   - így minden ékezetes betű egy koppintással elérhető.
   A billentyűzet a vászon alsó sávja (KB.H pixel); közben a játék a pályát feljebb tolja, hogy a
   figura és az akadály látszódjon. A billentyűk lenyomáskor reagálnak (több ujjal is lehet gépelni). */
(function () {
  var C = HT.C, F = HT.Font, UI = HT.UI, W = HT.W, H = HT.H;

  var KB = { H: 78 };
  KB.Y = H - KB.H;                 // a billentyűzet teteje, amikor teljesen kint van
  KB.shift = false;

  // magyar QWERTZ-kiosztás, rácsba rendezve (a felső számsor ö ü ó betűi a 3. sor végére kerültek)
  var ROWS = ['qwertzuiopőú', 'asdfghjkléáű', 'íyxcvbnmöüó'];
  var ACC = 'áéíóöőúüű';
  var X0 = 4, KW = 25, GAP = 1, KH = 17, VGAP = 2, PAD = 3;
  var STY = {
    key:   { color: '#fff6e0', hi: '#ffffff', sh: '#c9b48a', textColor: C.ink, labelDY: -1 },
    acc:   { color: '#f2d49b', hi: '#fff1d6', sh: '#c9a46a', textColor: C.ink, labelDY: -1 },
    space: { color: '#fff6e0', hi: '#ffffff', sh: '#c9b48a', textColor: '#a08a6a', labelDY: -1 },
    back:  { color: '#b84a5a', hi: '#e07a8a', sh: '#7a2a3a' },
    shift: { color: '#5b4fc9', hi: '#8a7fe0', sh: '#3a2f8f' },
    say:   { color: '#3fa7d6', hi: '#7fd3f5', sh: '#2a6fa8' },
    enter: { color: '#3f9c4a', hi: '#8fd463', sh: '#256338', labelDY: -1 }
  };

  var keys = [];
  ROWS.forEach(function (row, r) {
    for (var i = 0; i < row.length; i++) keys.push({ r: r, c: i, w: 1, ch: row[i], sty: ACC.indexOf(row[i]) >= 0 ? STY.acc : STY.key });
  });
  keys.push({ r: 2, c: 11, w: 1, act: 'back', sty: STY.back });
  keys.push({ r: 3, c: 0, w: 1, act: 'shift', sty: STY.shift });
  keys.push({ r: 3, c: 1, w: 2, act: 'say', sty: STY.say });
  keys.push({ r: 3, c: 3, w: 5, ch: ' ', label: 'szóköz', sty: STY.space });
  keys.push({ r: 3, c: 8, w: 1, ch: '-', sty: STY.key });
  keys.push({ r: 3, c: 9, w: 3, act: 'enter', label: 'Kész ↵', sty: STY.enter });

  function rect(k, y0) {
    return { x: X0 + k.c * (KW + GAP), y: y0 + PAD + k.r * (KH + VGAP), w: k.w * KW + (k.w - 1) * GAP, h: KH };
  }
  function hit(R, p) { return p.x >= R.x && p.y >= R.y && p.x < R.x + R.w && p.y < R.y + R.h; }

  // törlés-ikon (⌫)
  var BACK_ICON = ['...########','..#.......#', '.#..#...#.#', '#....#.#..#', '#.....#...#', '#....#.#..#', '.#..#...#.#', '..#.......#', '...########'];
  function backIcon(ctx, x, y, col) {
    ctx.fillStyle = col;
    for (var j = 0; j < BACK_ICON.length; j++) for (var i = 0; i < BACK_ICON[j].length; i++) if (BACK_ICON[j][i] === '#') ctx.fillRect(x + i, y + j, 1, 1);
  }

  var hold = null;   // nyomva tartott törlés: ismétlés

  KB.reset = function () { KB.shift = false; hold = null; };

  function fire(k, h) {
    if (k.act === 'back') { h.onBack(); return; }
    if (k.act === 'enter') { KB.shift = false; h.onEnter(); return; }
    if (k.act === 'say') { h.onReplay(); return; }
    if (k.act === 'shift') { KB.shift = !KB.shift; HT.Audio.play('move'); return; }
    var ch = k.ch;
    if (KB.shift && ch !== ' ' && ch !== '-') { ch = ch.toLocaleUpperCase('hu-HU'); KB.shift = false; }
    h.onChar(ch);
  }

  /* Kirajzolás és érintés-kezelés.
     k: 0..1 (becsúszás), h: { onChar(ch), onBack(), onEnter(), onReplay(), speaking: bool } */
  KB.draw = function (ctx, k, dt, h) {
    var y0 = Math.round(H - KB.H * k);
    var live = k > 0.97;       // csak teljesen kint lévő billentyűzet fogad koppintást
    // háttér
    ctx.fillStyle = C.ink; ctx.fillRect(0, y0, W, KB.H + 1);
    ctx.fillStyle = C.night; ctx.fillRect(0, y0 + 1, W, KB.H);
    ctx.fillStyle = '#4a4190'; ctx.fillRect(0, y0 + 1, W, 1);

    for (var i = 0; i < keys.length; i++) {
      var key = keys[i], R = rect(key, y0);
      if (live) {
        for (var t = 0; t < UI.taps.length; t++) {
          var tp = UI.taps[t];
          if (!tp.used && hit(R, tp)) {
            tp.used = true;
            fire(key, h);
            if (key.act === 'back') hold = { id: tp.id, t: 0, R: R };
          }
        }
      }
      var down = live && UI.pressedIn(R.x, R.y, R.w, R.h);
      var label = key.label || key.ch;
      if (key.ch && !key.label && KB.shift) label = key.ch.toLocaleUpperCase('hu-HU');
      var focus = down || (key.act === 'shift' && KB.shift) || (key.act === 'say' && h.speaking);
      UI.drawButton(ctx, R.x, R.y, R.w, R.h, key.act ? (key.label || '') : label, key.sty, focus, down);
      var oy = down ? 1 : 0, ic = focus ? C.ink : C.white;
      if (key.act === 'back') backIcon(ctx, R.x + Math.round(R.w / 2) - 5, R.y + 3 + oy, ic);
      else if (key.act === 'shift') F.draw(ctx, '↑', R.x + R.w / 2, R.y + 1 + oy, ic, 1, { align: 'center' });
      else if (key.act === 'say') UI.speaker(ctx, R.x + Math.round(R.w / 2) - 7, R.y + 3 + oy, ic, h.speaking ? 1 + Math.floor(UI.t * 6) % 3 : 3);
    }

    // nyomva tartott törlés: rövid várakozás után ismétel
    if (hold) {
      var p = UI.pointers[hold.id];
      if (!live || !p || !hit(hold.R, p)) hold = null;
      else {
        hold.t += dt;
        if (hold.t > 0.45) { hold.t -= 0.07; h.onBack(); }
      }
    }
  };

  HT.Keyboard = KB;
})();
