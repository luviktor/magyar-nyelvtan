/* Menük és egyéb képernyők: indítóképernyő, főmenü, szókészlet-választó, kitüntetések, beállítások, súgó. */
(function () {
  var C = HT.C, F = HT.Font, UI = HT.UI, W = HT.W, H = HT.H, GY = HT.GROUND_Y;
  var Audio = HT.Audio, Speech = HT.Speech, Store = HT.Store, Words = HT.Words, World = HT.World;
  var S = {};

  /* Közös futó háttér (a menük mögött Pamacs fut a réten) */
  function Runner() {
    this.hero = new HT.Hero(56);
    this.fx = new HT.Particles();
    this.hero.dust = this.fx;
    this.hero.vx = 62;
    this.decor = World.makeDecor(0, 2048, []);
    this.t = 0;
    this.solid = [{ x0: -1e9, x1: 1e9, top: GY }];
  }
  Runner.prototype.update = function (dt, run) {
    this.t += dt;
    this.hero.vx = run === false ? 0 : 62;
    this.hero.update(dt, this.solid);
    this.fx.update(dt);
  };
  Runner.prototype.draw = function (ctx, heroScreenX, dim) {
    var cam = Math.round(this.hero.x - (heroScreenX || 56));
    World.drawBackground(ctx, cam, this.t);
    var cd = ((cam % 2048) + 2048) % 2048;
    World.drawDecor(ctx, cd, this.decor, this.t, true);
    World.drawDecor(ctx, cd - 2048, this.decor, this.t, true);
    World.drawGround(ctx, cam, [], this.t);
    this.hero.draw(ctx, cam);
    World.drawDecor(ctx, cd, this.decor, this.t, false);
    World.drawDecor(ctx, cd - 2048, this.decor, this.t, false);
    this.fx.draw(ctx, cam);
    if (dim) { ctx.fillStyle = 'rgba(20,16,44,' + dim + ')'; ctx.fillRect(0, 0, W, H); }
  };
  var runner = null;
  function getRunner() { return runner || (runner = new Runner()); }

  /* A kiválasztott figura (beállítás) – a menük mögötti futó is azonnal átvált */
  HT.setCharacter = function (id) {
    if (!HT.Chars.unlocked(id)) return;      // még fel nem fedett figura nem választható
    Store.data.settings.character = id;
    Store.save();
    if (runner) runner.hero.setChar(id);
  };
  function hero() { return HT.Chars.current(); }

  /* Lista-navigáció segéd */
  function navKey(e, sel, n) {
    if (e.key === 'ArrowDown' || e.key === 's') { Audio.play('move'); return (sel + 1) % n; }
    if (e.key === 'ArrowUp' || e.key === 'w') { Audio.play('move'); return (sel - 1 + n) % n; }
    return sel;
  }

  /* Fejléc vissza-gombbal (érintőképernyőn nincs Esc). true, ha a vissza gombra kattintottak/koppintottak. */
  function header(ctx, title) {
    ctx.fillStyle = 'rgba(28,22,60,0.7)'; ctx.fillRect(0, 0, W, 16);
    F.draw(ctx, title, W / 2, 1, C.yellow, 1, { align: 'center', outline: C.ink });
    var lbl = HT.touchUI ? '← Vissza' : 'Esc: vissza', bw = F.measure(lbl, 1) + 10;
    if (UI.button(ctx, W - bw - 2, 1, bw, 13, lbl, {})) { Audio.play('back'); return true; }
    return false;
  }

  /* =====================================================================
     INDÍTÓKÉPERNYŐ (C64-es hangulat)
     ===================================================================== */
  S.boot = {
    enter: function () { this.t = 0; this.go = false; },
    update: function (dt) {
      this.t += dt;
      if (this.go) { this.gt += dt; if (this.gt > 1.1) { document.body.classList.remove('loading-stripes'); HT.go('title'); } }
    },
    activate: function () {
      if (this.go) return;
      HT.activate();
      this.go = true; this.gt = 0;
      document.body.classList.add('loading-stripes');
      Audio.play('select');
    },
    onKey: function (e) { if (e.key === 'Enter' || e.key === ' ') { this.activate(); return true; } return false; },
    draw: function (ctx) {
      ctx.fillStyle = '#6c5eb5'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#352879'; ctx.fillRect(12, 12, W - 24, H - 24);
      var c = '#a99cf0', y = 20;
      var set = Words.activeSet();
      var lines = [
        '**** BETŰFUTAM 64 ****',
        'HELYESÍRÁS-KALAND ERKELESEKNEK',
        '',
        'SZÓKÉSZLET: ' + (set ? set.cim.toUpperCase() : 'NINCS'),
        (set ? set.szavak.length : 0) + ' SZÓ BETÖLTVE.',
        'FELOLVASÓ: ' + (Speech.voices.length ? Speech.voiceName().toUpperCase() : 'NINCS MAGYAR HANG!'),
        '',
        'KÉSZ.'
      ];
      for (var i = 0; i < lines.length; i++) {
        // az indítóképernyő szándékosan mindig pixeles (C64-hangulat), a "Sima betűk" beállítástól függetlenül
        F.draw(ctx, lines[i], i < 2 ? W / 2 : 20, y + i * 12, c, 1, { align: i < 2 ? 'center' : 'left', pixel: true });
      }
      var cy = y + lines.length * 12;
      if (this.go) {
        F.draw(ctx, 'LOAD "BETUFUTAM",8,1', 20, cy, c, 1, { pixel: true });
        F.draw(ctx, 'TÖLTÉS...', 20, cy + 12, c, 1, { pixel: true });
      } else {
        if (Math.floor(this.t * 2.5) % 2 === 0) { ctx.fillStyle = c; ctx.fillRect(20, cy + 3, 6, 8); }
        if (Math.floor(this.t * 1.5) % 2 === 0) F.draw(ctx, HT.touchUI ? 'KOPPINTS A KEZDÉSHEZ!' : 'NYOMJ ENTERT VAGY KATTINTS!', W / 2, H - 34, C.yellow, 1, { align: 'center', pixel: true });
      }
      if (UI.mouse.clicked) this.activate();
    }
  };

  /* =====================================================================
     FŐMENÜ
     ===================================================================== */
  function scrollText() {
    var ch = hero();
    return '*** Szia! Én vagyok ' + ch.name + ', ' + ch.desc + '. *** Figyeld, milyen szót mond a gép, írd be helyesen, és segíts átjutni az akadályokon! ' +
      '*** Árok: egybe vagy külön? *** Pacni, a tintapaca: j vagy ly? *** Betűkocka-fal: hasonulás *** Dupla bokor: dupla mássalhangzó *** ' +
      (ch.fly ? 'Lufi és papírsárkány' : 'Cinege') + ': hosszú vagy rövid magánhangzó? ' +
      (HT.Obstacles.SPECIAL[ch.id] ? '*** ' + ch.name + ' különlegessége: ' + HT.Obstacles.SPECIAL[ch.id] + ' ' : '') +
      (unlockedChars().length > 1 ? '*** A Beállításokban másik figurát is választhatsz! ' : '*** Titkos barátok is várnak rád – egyszer majd előbújnak! ') +
      '*** Minden héten új szavak várnak! Jó játékot! ***      ';
  }
  function unlockedChars() { return HT.Chars.list.filter(function (c) { return HT.Chars.unlocked(c.id); }); }

  S.title = {
    enter: function () { this.sel = this.sel || 0; this.t = 0; this.scroll = 0; Audio.duck(0.6); },
    items: function () {
      var set = Words.activeSet();
      return [
        { label: 'Játék indítása', act: function () { HT.go('game'); } },
        { label: 'Szókészlet: ' + (set ? set.cim.split(' – ')[0] : '–'), act: function () { HT.go('sets'); } },
        { label: 'Kitüntetések', act: function () { HT.go('badges'); } },
        { label: 'Beállítások', act: function () { HT.go('settings'); } },
        { label: 'Hogyan játssz?', act: function () { HT.go('help'); } }
      ];
    },
    update: function (dt) { this.t += dt; this.scroll += dt * 34; getRunner().update(dt); },
    onKey: function (e) {
      var it = this.items();
      var ns = navKey(e, this.sel, it.length);
      if (ns !== this.sel) { this.sel = ns; return true; }
      if (e.key === 'Enter' || e.key === ' ') { Audio.play('select'); it[this.sel].act(); return true; }
      return false;
    },
    draw: function (ctx) {
      var r = getRunner();
      r.draw(ctx, 50, 0);
      var t = this.t;
      // logó – hullámzó, színátfutó betűk
      var logo = 'BETŰFUTAM', sc = 3;
      var lw = F.measure(logo, sc, true), lx = Math.round(W / 2 - lw / 2), ly = 8;   // a logó pixeles marad
      var cols = ['#ff7a7a', '#ffb347', '#ffe066', '#9be36b', '#5fd3e8', '#8fa0ff', '#d18cff'];
      var cx = lx;
      for (var i = 0; i < logo.length; i++) {
        var ch = logo[i];
        var yy = ly + Math.round(Math.sin(t * 3 + i * 0.6) * 2);
        var col = cols[(i + Math.floor(t * 6)) % cols.length];
        F.draw(ctx, ch, cx, yy, col, sc, { outline: C.ink, thick: true, pixel: true });
        cx += F.measure(ch, sc, true) + sc;
      }
      F.draw(ctx, 'helyesírás-kaland', W / 2, ly + 37, C.white, 1, { align: 'center', outline: C.ink });
      // menü
      var it = this.items();
      var mw = 150, mh = it.length * 15 + 8, mx = Math.round(W / 2 - mw / 2), my = 60;
      UI.panel(ctx, mx, my, mw, mh, 'glass');
      for (i = 0; i < it.length; i++) {
        var by = my + 5 + i * 15;
        if (UI.inside(mx + 4, by, mw - 8, 14) && UI.mouse.moved) { if (this.sel !== i) { this.sel = i; Audio.play('move'); } }
        if (UI.button(ctx, mx + 5, by, mw - 10, 13, it[i].label, { focus: this.sel === i, color: i === 0 ? '#3f9c4a' : '#5b4fc9', hi: i === 0 ? '#8fd463' : '#8a7fe0', sh: i === 0 ? '#256338' : '#3a2f8f' })) { Audio.play('select'); it[i].act(); }
      }
      // játékos adatai
      var L = Store.levelInfo(), P = Store.data.player;
      UI.panel(ctx, W - 86, 50, 82, 30, 'dark');
      F.draw(ctx, L.level + '. szint', W - 80, 51, C.yellow, 1);
      F.draw(ctx, L.title, W - 80, 60, C.white, 1);
      UI.bar(ctx, W - 80, 72, 70, 4, L.frac, C.greenL);
      UI.panel(ctx, 4, 50, 58, 30, 'dark');
      UI.star(ctx, 9, 55, C.gold);
      F.draw(ctx, String(P.stars), 18, 51, C.white, 1);
      UI.flame(ctx, 9, 64, t);
      F.draw(ctx, (P.dayStreak || 0) + ' nap', 18, 62, C.white, 1);
      // hiányzó magyar hang figyelmeztetés
      if (!Speech.hasHungarian() && Math.floor(t * 1.5) % 3 !== 0) {
        F.draw(ctx, '! Nincs magyar felolvasó hang – lásd: Hogyan játssz?', W / 2, 140, C.yellow, 1, { align: 'center', outline: C.ink });
      }
      // szinuszos szövegfolyam (demoscene-hangulat)
      var text = scrollText(), x0 = W - (this.scroll % (F.measure(text, 1) + W));
      var px = x0;
      for (i = 0; i < text.length; i++) {
        var cw = F.measure(text[i], 1) + 1;
        if (px > -8 && px < W + 8) {
          var sy = 160 + Math.round(Math.sin(px * 0.045 + t * 3) * 4);
          F.draw(ctx, text[i], px, sy, cols[Math.floor(i / 3 + t * 4) % cols.length], 1, { outline: C.ink });
        }
        px += cw;
      }
    }
  };

  /* =====================================================================
     SZÓKÉSZLET-VÁLASZTÓ
     ===================================================================== */
  S.sets = {
    enter: function () {
      this.list = Words.sets().slice().reverse();
      var act = Words.activeSet();
      this.sel = Math.max(0, this.list.indexOf(act));
      this.t = 0;
    },
    update: function (dt) { this.t += dt; getRunner().update(dt, false); },
    choose: function (i) {
      var set = this.list[i];
      Store.data.settings.setId = Words.isCurrent(set) ? null : set.id;
      Store.save();
      Audio.play('select');
      HT.go('title');
    },
    onKey: function (e) {
      if (e.key === 'Escape') { Audio.play('back'); HT.go('title'); return true; }
      var ns = navKey(e, this.sel, this.list.length);
      if (ns !== this.sel) { this.sel = ns; return true; }
      if (e.key === 'Enter' || e.key === ' ') { this.choose(this.sel); return true; }
      return false;
    },
    draw: function (ctx) {
      getRunner().draw(ctx, 50, 0.45);
      if (header(ctx, 'Szókészlet választása')) { HT.go('title'); return; }
      var act = Words.activeSet();
      var y = 22, rowH = 26;
      var start = Math.max(0, Math.min(this.sel - 2, this.list.length - 5));
      for (var i = start; i < Math.min(this.list.length, start + 5); i++) {
        var s = this.list[i], m = Words.mastery(s);
        var focus = i === this.sel;
        if (UI.inside(20, y, W - 40, rowH - 2)) { UI.cursor = 'pointer'; if (UI.mouse.moved) this.sel = i; if (UI.mouse.clicked) this.choose(i); }
        UI.panel(ctx, 20, y, W - 40, rowH - 2, focus ? 'paper' : 'dark');
        var tc = focus ? C.brownD : C.white;
        F.draw(ctx, s.cim, 28, y + 2, tc, 1);
        F.draw(ctx, (s.kezdet || '') + (s.veg ? ' – ' + s.veg : ''), 28, y + 11, focus ? '#a08a6a' : C.lilac, 1);
        var tag = Words.isCurrent(s) ? 'E HETI' : '';
        if (s === act) tag = tag ? tag + ' · AKTÍV' : 'AKTÍV';
        if (tag) F.draw(ctx, tag, W - 28, y + 2, focus ? C.green : C.greenL, 1, { align: 'right' });
        F.draw(ctx, m.done + '/' + m.total, W - 28, y + 11, tc, 1, { align: 'right' });
        UI.bar(ctx, W - 120, y + 14, 60, 5, m.total ? m.done / m.total : 0, C.gold);
        y += rowH;
      }
      F.draw(ctx, 'A "begyakorolt" szó: ' + Store.MASTER + '-szor egymás után helyesen beírva.', W / 2, H - 14, C.white, 1, { align: 'center', outline: C.ink });
    }
  };

  /* =====================================================================
     KITÜNTETÉSEK ÉS HALADÁS
     ===================================================================== */
  S.badges = {
    enter: function () { this.sel = 0; this.t = 0; },
    update: function (dt) { this.t += dt; getRunner().update(dt, false); },
    onKey: function (e) {
      if (e.key === 'Escape' || e.key === 'Enter') { Audio.play('back'); HT.go('title'); return true; }
      var n = Store.BADGES.length;
      if (e.key === 'ArrowRight') { this.sel = (this.sel + 1) % n; Audio.play('move'); return true; }
      if (e.key === 'ArrowLeft') { this.sel = (this.sel - 1 + n) % n; Audio.play('move'); return true; }
      if (e.key === 'ArrowDown') { this.sel = Math.min(n - 1, this.sel + 5); Audio.play('move'); return true; }
      if (e.key === 'ArrowUp') { this.sel = Math.max(0, this.sel - 5); Audio.play('move'); return true; }
      return false;
    },
    draw: function (ctx) {
      getRunner().draw(ctx, 50, 0.5);
      if (header(ctx, 'Kitüntetések és haladás')) { HT.go('title'); return; }
      var B = Store.BADGES, P = Store.data.player;
      UI.panel(ctx, 6, 20, 130, 98, 'dark');
      for (var i = 0; i < B.length; i++) {
        var gx = 12 + (i % 5) * 24, gy = 24 + Math.floor(i / 5) * 30;
        var owned = Store.hasBadge(B[i].id);
        if (UI.inside(gx - 2, gy - 1, 22, 26)) { this.sel = i; }
        if (i === this.sel) { ctx.fillStyle = 'rgba(246,185,59,0.35)'; ctx.fillRect(gx - 3, gy - 2, 22, 27); }
        UI.medal(ctx, gx, gy, B[i], owned, this.t);
      }
      var b = B[this.sel], own = Store.hasBadge(b.id);
      UI.panel(ctx, 6, 120, 130, 44, 'paper');
      F.draw(ctx, b.name, 12, 122, own ? C.green : C.brownD, 1);
      var lines = F.wrap(b.desc, 118, 1);
      for (i = 0; i < Math.min(2, lines.length); i++) F.draw(ctx, lines[i], 12, 133 + i * 10, '#7a6a50', 1);
      if (!own) F.draw(ctx, 'még nincs meg', 130, 122, '#b3a98f', 1, { align: 'right' });
      // statisztika
      var L = Store.levelInfo();
      UI.panel(ctx, 142, 20, 172, 144, 'dark');
      var x = 150, y = 24;
      F.draw(ctx, L.level + '. szint – ' + L.title, x, y, C.yellow, 1); y += 11;
      UI.bar(ctx, x, y, 156, 6, L.frac, C.greenL); y += 8;
      F.draw(ctx, L.cur + ' / ' + L.span + ' XP', x, y, C.lilac, 1);
      F.draw(ctx, Object.keys(P.badges).length + '/' + B.length + ' érem', x + 156, y, C.lilac, 1, { align: 'right' }); y += 12;
      var rows = [
        ['Csillagok', P.stars], ['Teljesített körök', P.rounds], ['Helyes szavak', P.totalCorrect],
        ['Leghosszabb sorozat', P.bestStreak], ['Napi sorozat', (P.dayStreak || 0) + ' nap']
      ];
      rows.forEach(function (r) { F.draw(ctx, r[0], x, y, C.white, 1); F.draw(ctx, String(r[1]), x + 156, y, C.yellow, 1, { align: 'right' }); y += 9; });
      // kategóriák az aktív készletben
      var set = Words.activeSet(), m = Words.mastery(set);
      y += 3;
      F.draw(ctx, 'E heti szavak: ' + m.done + '/' + m.total, x, y, C.yellow, 1); y += 11;
      var self = this;
      Object.keys(Words.CATS).forEach(function (cid) {
        var c = m.cats[cid];
        if (!c) return;
        F.draw(ctx, Words.CATS[cid].name, x, y, C.white, 1);
        UI.bar(ctx, x + 112, y + 3, 44, 5, c.done / c.total, C.gold);
        y += 9;
      });
    }
  };

  /* =====================================================================
     BEÁLLÍTÁSOK
     ===================================================================== */
  var RATES = [[0.7, 'lassú'], [0.85, 'nyugodt'], [1.0, 'normál']];
  var COUNTS = [5, 6, 8, 10, 12, 15];
  S.settings = {
    enter: function () { this.sel = 0; this.t = 0; this.confirmReset = 0; },
    rows: function () {
      var s = Store.data.settings, self = this;
      function onoff(v) { return v ? 'BE' : 'KI'; }
      var ch = hero(), L = unlockedChars();     // lapozni csak a felfedett figurák között lehet
      return [
        { l: 'Karakter', v: ch.name + ' (' + ch.species + ')',
          open: function () { HT.go('chars'); },
          ch: function (d) { var i = L.indexOf(ch); HT.setCharacter(L[(i + (d || 1) + L.length) % L.length].id); } },
        { l: 'Zene', v: onoff(s.music), ch: function () { s.music = !s.music; Audio.setMusic(s.music); } },
        { l: 'Hangeffektek', v: onoff(s.sfx), ch: function () { s.sfx = !s.sfx; Audio.setSfx(s.sfx); } },
        { l: 'Felolvasó hang', v: Speech.voiceName(), ch: function (d) { var v = Speech.cycleVoice(d || 1); if (v) { s.voiceURI = v.voiceURI; Speech.say('Szia! Én vagyok ' + hero().name + '.'); } } },
        { l: 'Beszéd tempója', v: (RATES.filter(function (r) { return r[0] === s.rate; })[0] || RATES[1])[1], ch: function (d) { var i = RATES.findIndex(function (r) { return r[0] === s.rate; }); i = (i + (d || 1) + RATES.length) % RATES.length; s.rate = RATES[i][0]; Speech.rate = s.rate; Speech.say('gólya'); } },
        { l: 'Példamondat is', v: onoff(s.sentence), ch: function () { s.sentence = !s.sentence; } },
        { l: 'Szavak körönként', v: String(s.wordsPerRound), ch: function (d) { var i = COUNTS.indexOf(s.wordsPerRound); i = (i + (d || 1) + COUNTS.length) % COUNTS.length; s.wordsPerRound = COUNTS[i]; } },
        { l: 'Kategória kiírása', v: onoff(s.showCategory), ch: function () { s.showCategory = !s.showCategory; } },
        { l: 'Javítás hiba után', v: onoff(s.requireCorrection), ch: function () { s.requireCorrection = !s.requireCorrection; } },
        { l: 'Képcső-effekt', v: onoff(s.crt), ch: function () { s.crt = !s.crt; HT.applyCRT(); } },
        { l: 'Sima betűk (nem pixeles)', v: onoff(s.smoothText), ch: function () { s.smoothText = !s.smoothText; HT.applyFont(); } },
        { l: 'Szó felvillantása (ha nincs hang)', v: onoff(s.showWord), ch: function () { s.showWord = !s.showWord; } },
        { l: 'Hangpróba', v: '♪', ch: function () { Speech.sayWord({ szo: 'hüvelykujj', mondat: 'A hüvelykujjamat feltartom, mert ügyes vagy!' }, true); } },
        { l: 'Haladás törlése', v: self.confirmReset ? 'BIZTOS? (Enter)' : '', danger: true, ch: function () { if (self.confirmReset) { Store.reset(); self.confirmReset = 0; Audio.play('wrong'); } else self.confirmReset = 1; } },
        { l: 'Vissza', v: '', ch: function () { HT.go('title'); } }
      ];
    },
    update: function (dt) { this.t += dt; getRunner().update(dt, false); },
    activate: function (i, d) {
      var r = this.rows();
      if (!r[i].danger) this.confirmReset = 0;
      r[i].ch(d);
      Store.save();
      Audio.play(i === r.length - 1 ? 'back' : 'select');
    },
    onKey: function (e) {
      var r = this.rows();
      if (e.key === 'Escape') { Audio.play('back'); HT.go('title'); return true; }
      var ns = navKey(e, this.sel, r.length);
      if (ns !== this.sel) { this.sel = ns; this.confirmReset = 0; return true; }
      if ((e.key === 'Enter' || e.key === ' ') && r[this.sel].open) { Audio.play('select'); r[this.sel].open(); return true; }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { this.activate(this.sel, 1); return true; }
      if (e.key === 'ArrowLeft') { this.activate(this.sel, -1); return true; }
      return false;
    },
    draw: function (ctx) {
      getRunner().draw(ctx, 50, 0.5);
      if (header(ctx, 'Beállítások')) { HT.go('title'); return; }
      var r = this.rows();
      var x = 34, w = W - 68, y = 18, rh = 10;
      UI.panel(ctx, x - 6, y - 2, w + 12, r.length * rh + 4, 'dark');
      for (var i = 0; i < r.length; i++) {
        var yy = y + 1 + i * rh;
        var over = UI.inside(x, yy, w, rh);
        if (over) {
          UI.cursor = 'pointer';
          if (UI.mouse.moved && this.sel !== i) { this.sel = i; this.confirmReset = 0; }
          if (UI.mouse.clicked) { if (r[i].open) { Audio.play('select'); r[i].open(); return; } this.activate(i, 1); }
        }
        if (i === this.sel) { ctx.fillStyle = 'rgba(246,185,59,0.3)'; ctx.fillRect(x - 2, yy - 1, w + 4, rh); }
        F.draw(ctx, r[i].l, x + 2, yy - 3, r[i].danger ? '#ff9a9a' : C.white, 1);
        if (r[i].v) F.draw(ctx, r[i].v, x + w - 4, yy - 3, i === this.sel ? C.yellow : C.lilac, 1, { align: 'right' });
      }
      var hint = HT.touchUI ? 'Koppints egy sorra a módosításhoz!' :
        r[this.sel] && r[this.sel].open ? '↑↓ választás · ←→: lapozás · Enter: figuraválasztó' : '↑↓ választás · ←→ / Enter: módosítás';
      F.draw(ctx, hint, W / 2, H - 12, C.white, 1, { align: 'center', outline: C.ink });
    }
  };

  /* =====================================================================
     FIGURAVÁLASZTÓ (Beállítások › Karakter)
     ===================================================================== */
  var GRID = { x: 6, y: 20, cw: 38, chh: 43, gap: 1, cols: 5 };
  // bemutató: a kiválasztott figura körbe-körbe fut, ugrik, lehajol, ujjong
  var DEMO = [['run', 1.6], ['jump', 0], ['run', 1.0], ['crouch', 0.9], ['run', 0.8], ['cheer', 1.7], ['idle', 1.2]];

  S.chars = {
    enter: function () {
      var L = HT.Chars.list;
      this.t = 0; this.shake = 0;
      this.sel = Math.max(0, L.indexOf(hero()));
      this.solid = [{ x0: -1e9, x1: 1e9, top: GY }];
      this.fx = new HT.Particles();
      this.cells = L.map(function (c, i) {
        var h = new HT.Hero(0, c.id);
        h.t = i * 0.41; h.blinkT = 0.4 + (i * 0.37) % 2.5; h.flapPh = i * 1.3;
        return h;
      });
      this.startDemo();
    },
    startDemo: function () {
      var h = new HT.Hero(0, HT.Chars.list[this.sel].id);
      h.dust = this.fx;
      this.fx.list.length = 0;
      this.demo = h; this.dStep = -1; this.nextStep();
    },
    nextStep: function () {
      var h = this.demo;
      this.dStep = (this.dStep + 1) % DEMO.length; this.dT = 0;
      var k = DEMO[this.dStep][0];
      h.mode = k === 'crouch' ? 'crouch' : k === 'cheer' ? 'cheer' : 'normal';
      h.vx = (k === 'run' || k === 'jump') ? 62 : 0;
      if (k === 'jump') h.jump(135, 62);
    },
    move: function (ns) {
      ns = HT.clamp(ns, 0, HT.Chars.list.length - 1);
      if (ns !== this.sel) { this.sel = ns; Audio.play('move'); this.startDemo(); }
    },
    choose: function (i) {
      var c = HT.Chars.list[i];
      if (i !== this.sel) { this.sel = i; this.startDemo(); }
      if (!HT.Chars.unlocked(c.id)) { Audio.play('erase'); this.shake = 0.3; return; }   // meglepetés: még nem választható
      HT.setCharacter(c.id);
      Audio.play('select');
      this.dStep = DEMO.findIndex(function (d) { return d[0] === 'cheer'; }) - 1; this.nextStep();   // örömében ujjong
      Speech.say('Szia! Én vagyok ' + c.name + '!');
    },
    update: function (dt) {
      this.t += dt;
      if (this.shake > 0) this.shake -= dt;
      getRunner().update(dt, false);
      for (var i = 0; i < this.cells.length; i++) this.cells[i].update(dt, this.solid);
      var h = this.demo, st = DEMO[this.dStep];
      this.dT += dt;
      if (st[0] === 'cheer' && h.onGround) h.jump(110, 0);
      var done = st[0] === 'jump' ? (this.dT > 0.1 && h.onGround) : (this.dT >= st[1] && (st[0] !== 'cheer' || h.onGround));
      if (done) this.nextStep();
      h.update(dt, this.solid);
      this.fx.update(dt);
    },
    onKey: function (e) {
      var n = HT.Chars.list.length, c = GRID.cols;
      if (e.key === 'Escape') { Audio.play('back'); HT.go('settings'); return true; }
      if (e.key === 'ArrowRight' || e.key === 'd') { this.move((this.sel + 1) % n); return true; }
      if (e.key === 'ArrowLeft' || e.key === 'a') { this.move((this.sel - 1 + n) % n); return true; }
      if (e.key === 'ArrowDown' || e.key === 's') { if (this.sel + c < n) this.move(this.sel + c); return true; }
      if (e.key === 'ArrowUp' || e.key === 'w') { if (this.sel - c >= 0) this.move(this.sel - c); return true; }
      if (e.key === 'Enter' || e.key === ' ') { this.choose(this.sel); return true; }
      return false;
    },
    draw: function (ctx) {
      getRunner().draw(ctx, 50, 0.5);
      if (header(ctx, 'Válassz figurát!')) { HT.go('settings'); return; }
      var L = HT.Chars.list, curId = HT.Chars.currentId(), G = GRID, t = this.t;
      // rács
      for (var i = 0; i < L.length; i++) {
        var x = G.x + (i % G.cols) * (G.cw + G.gap), y = G.y + Math.floor(i / G.cols) * (G.chh + G.gap);
        var chosen = L[i].id === curId, focus = i === this.sel, open = HT.Chars.unlocked(L[i].id);
        if (UI.inside(x, y, G.cw, G.chh)) {
          UI.cursor = 'pointer';
          if (UI.mouse.moved) this.move(i);
          if (UI.mouse.clicked) this.choose(i);
        }
        if (open) {
          UI.panel(ctx, x, y, G.cw, G.chh, chosen ? 'mint' : focus ? 'gold' : 'paper');
          var h = this.cells[i];
          h.drawAt(ctx, x + G.cw / 2, y + G.chh - 5, 1, L[i].fly ? y + G.chh - 5 : null);
        } else {
          // még titkos figura: csak egy kérdőjeles kártya, semmi nem árulja el, ki van mögötte
          var wob = focus && this.shake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
          UI.panel(ctx, x + wob, y, G.cw, G.chh, 'dark');
          F.draw(ctx, '?', x + wob + G.cw / 2, y + 6 + Math.round(Math.sin(t * 2.5 + i) * 1.5), focus ? C.yellow : C.lilac, 2, { align: 'center', outline: C.ink, pixel: true });
        }
        if (chosen) { ctx.fillStyle = C.green; ctx.fillRect(x + G.cw - 10, y + 2, 8, 8); F.draw(ctx, '✓', x + G.cw - 6, y - 1, C.white, 1, { align: 'center' }); }
        if (focus) {
          ctx.fillStyle = Math.floor(t * 4) % 2 ? C.yellow : C.gold;
          ctx.fillRect(x - 1, y - 1, G.cw + 2, 1); ctx.fillRect(x - 1, y + G.chh, G.cw + 2, 1);
          ctx.fillRect(x - 1, y - 1, 1, G.chh + 2); ctx.fillRect(x + G.cw, y - 1, 1, G.chh + 2);
        }
      }
      // bemutató panel
      var c = L[this.sel], px = 204, py = 20, pw = 110, ph = 146;
      UI.panel(ctx, px, py, pw, ph, 'dark');
      var wx = px + 4, wy = py + 4, ww = pw - 8, wh = 92, gy = wy + wh - 10;
      if (!HT.Chars.unlocked(c.id)) {
        // titkos figura: sötét ablak, nagy kérdőjel – se név, se leírás
        ctx.fillStyle = C.night; ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = '#3d3585'; ctx.fillRect(wx, gy, ww, 10);
        var qx = (this.shake > 0 ? Math.round(Math.sin(t * 60) * 3) : 0);
        F.draw(ctx, '?', wx + ww / 2 + qx, wy + 18 + Math.round(Math.sin(t * 2.5) * 3), C.yellow, 5, { align: 'center', outline: C.ink, pixel: true });
        F.draw(ctx, '???', px + pw / 2, wy + wh + 1, C.yellow, 2, { align: 'center', outline: C.ink });
        F.draw(ctx, 'Meglepetés!', px + pw / 2, wy + wh + 25, C.white, 1, { align: 'center' });
        F.draw(ctx, 'Egyszer majd előbújik.', px + pw / 2, wy + wh + 36, C.lilac, 1, { align: 'center' });
        if (UI.inside(px, py, pw, ph)) { UI.cursor = 'pointer'; if (UI.mouse.clicked) this.choose(this.sel); }
        F.draw(ctx, HT.touchUI ? 'Koppints arra, aki tetszik!' : '←→↑↓ választás · Enter: ez legyen!', G.x + (G.cols * (G.cw + G.gap)) / 2, H - 13, C.white, 1, { align: 'center', outline: C.ink });
        return;
      }
      ctx.save();
      ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
      ctx.fillStyle = C.skyL; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = C.haze; ctx.fillRect(wx, gy - 14, ww, 14);
      var d = this.demo, off = Math.floor(d.x * 2);
      ctx.fillStyle = C.cloud;
      for (var k = 0; k < 3; k++) {
        var cx = wx + ((k * 47 - Math.floor(off * 0.25)) % (ww + 30) + ww + 30) % (ww + 30) - 15;
        ctx.fillRect(cx, wy + 8 + k * 9, 14, 3); ctx.fillRect(cx + 3, wy + 6 + k * 9, 7, 2);
      }
      ctx.fillStyle = C.greenM; ctx.fillRect(wx, gy, ww, 10);
      ctx.fillStyle = C.greenL; ctx.fillRect(wx, gy, ww, 2);
      for (var g = -(off % 16); g < ww + 16; g += 16) {
        ctx.fillStyle = C.greenD; ctx.fillRect(wx + g, gy + 5, 2, 2); ctx.fillRect(wx + g + 9, gy + 7, 2, 1);
        ctx.fillStyle = C.pink; ctx.fillRect(wx + g + 5, gy - 1, 2, 2);
      }
      var footY = gy + 1 + Math.round((d.y - GY) * 2);
      var shadow = (!d.onGround || d.hoverK > 1.5) && d.mode !== 'sit' ? gy + 1 : null;
      d.drawAt(ctx, wx + ww / 2 - 4, footY, 2, shadow);
      ctx.restore();
      F.draw(ctx, c.name, px + pw / 2, wy + wh + 1, C.yellow, 2, { align: 'center', outline: C.ink });
      F.draw(ctx, c.desc, px + pw / 2, wy + wh + 25, C.white, 1, { align: 'center' });
      F.draw(ctx, c.trait, px + pw / 2, wy + wh + 36, c.fly ? C.greenL : C.lilac, 1, { align: 'center' });
      if (UI.inside(px, py, pw, ph)) { UI.cursor = 'pointer'; if (UI.mouse.clicked) this.choose(this.sel); }
      F.draw(ctx, HT.touchUI ? 'Koppints arra, aki tetszik!' : '←→↑↓ választás · Enter: ez legyen!', G.x + (G.cols * (G.cw + G.gap)) / 2, H - 13, C.white, 1, { align: 'center', outline: C.ink });
    }
  };

  /* =====================================================================
     SÚGÓ
     ===================================================================== */
  function paragraphs(ctx, list, x, y, maxW, col) {
    list.forEach(function (p) {
      if (!p) { y += 6; return; }
      var c = col;
      if (typeof p !== 'string') { c = p[1]; p = p[0]; }
      F.wrap(p, maxW, 1).forEach(function (l) { F.draw(ctx, l, x, y, c, 1); y += 10; });
    });
    return y;
  }

  S.help = {
    PAGES: 3,
    enter: function () { this.t = 0; this.page = 0; },
    update: function (dt) { this.t += dt; getRunner().update(dt, false); },
    next: function () {
      if (this.page < this.PAGES - 1) { this.page++; Audio.play('move'); }
      else { Audio.play('back'); HT.go('title'); }
    },
    onKey: function (e) {
      if (e.key === 'Escape') { Audio.play('back'); HT.go('title'); return true; }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { this.next(); return true; }
      if (e.key === 'ArrowLeft') { this.page = Math.max(0, this.page - 1); Audio.play('move'); return true; }
      return false;
    },
    draw: function (ctx) {
      getRunner().draw(ctx, 50, 0.55);
      if (header(ctx, 'Hogyan játssz? (' + (this.page + 1) + '/' + this.PAGES + ')')) { HT.go('title'); return; }
      UI.panel(ctx, 8, 20, W - 16, 146, 'paper');
      var x = 18, y = 25, t = this.t, mw = W - 36;
      if (this.page === 0) {
        var ch = hero();
        paragraphs(ctx, [
          [ch.name + ', ' + ch.desc + ' magától ' + ch.verb + ' a réten.', C.purpleD],
          'Ha akadályhoz ér, megáll, és a gép felolvas egy szót (utána egy példamondatot is).',
          'Írd be helyesen, és nyomj ' + (HT.touchUI ? 'a Kész gombra' : 'Entert') + '! Ha jó, ' + ch.name + ' átjut az akadályon.',
          'Ha hibázol, megmutatom a helyes alakot. Írd le helyesen – utána a kör újraindul, újrakevert szavakkal.',
          '',
          HT.touchUI ? ['Hangszóró gomb: a szó újrahallgatása · II gomb (jobbra fent): szünet', C.purpleD] :
            ['Tab: a szó újrahallgatása · Esc: szünet · M: zene', C.purpleD],
          HT.touchUI ? 'A játék saját billentyűzetén minden ékezetes betű megvan.' :
            'Ékezetes betűk: a billentyűzetről vagy a képernyőn lévő gombokkal.',
          '',
          'Minden helyes szóért csillag és pont jár. Gyűjts kitüntetéseket, és lépj szintet!'
        ], x, y, mw, C.brownD);
      } else if (this.page === 1) {
        F.draw(ctx, 'A szó fajtája adja az akadályt:', x, y, C.purpleD, 1);
        y += 13;
        var hc = hero(), fly = !!hc.fly;
        var rows = [
          ['gap', 'Árok – egybe vagy külön?', 'Különírásnál átugrod, egybeírásnál híd épül.'],
          ['pacni', 'Pacni, a tintapaca – j vagy ly?', 'Jó válasznál pillangóvá változik.'],
          ['wall', 'Betűkocka-fal – hasonulás', 'A kockák lépcsővé rendeződnek.'],
          ['hedge', 'Dupla bokor – dupla mássalhangzó', hc.id === 'robot' ? 'Rakétás dupla ugrás kell hozzá!' : fly ? 'Dupla szárnycsapás kell hozzá!' : 'Dupla ugrás kell hozzá!'],
          fly ? ['drift', 'Lufi, papírsárkány – hosszú vagy rövid?', 'Szállj le időben, hogy elsuhanjon fölötted!']
              : ['bird', 'Cinege – hosszú vagy rövid magánhangzó?', 'Hajolj le időben!']
        ];
        rows.forEach(function (r, i) {
          var cy = y + i * 24;
          UI.obstacleIcon(ctx, r[0], x, cy, t);
          F.draw(ctx, r[1], x + 28, cy - 1, C.brownD, 1);
          F.draw(ctx, r[2], x + 28, cy + 9, '#8a7458', 1);
        });
      } else {
        paragraphs(ctx, [
          ['Szülőknek, tanároknak', C.purpleD],
          'A felolvasáshoz a böngésző magyar hangját használjuk. Windows alatt a Microsoft Edge természetes hangjai (Noémi, Tamás) a legszebbek. Más böngészőben a Windows magyar nyelvi csomagja kell (Gépház > Idő és nyelv > Nyelv és régió).',
          '',
          'A heti szókészlet a data/szokeszletek.js fájlban van: minden héthez egy új blokk. A szavak mellé példamondat, tipp, sőt saját hangfelvétel is írható.',
          '',
          ['Jelenlegi hang: ' + Speech.voiceName(), Speech.hasHungarian() ? C.green : C.red]
        ], x, y, mw, C.brownD);
      }
      var more = this.page < this.PAGES - 1;
      F.draw(ctx, HT.touchUI ? (more ? 'Koppints: tovább' : 'Koppints: vissza a menübe') : (more ? 'Enter / → : tovább' : 'Enter: vissza a menübe'), W / 2, H - 12, C.white, 1, { align: 'center', outline: C.ink });
      if (UI.mouse.clicked) this.next();
    }
  };

  /* =====================================================================
     JÁTÉK (a game.js-ben)
     ===================================================================== */
  S.game = {
    enter: function () {
      if (!Words.activeSet()) { HT.go('title'); return; }
      this.g = new HT.Game(); this.g.enter();
    },
    leave: function () { if (this.g) this.g.leave(); },
    update: function (dt) { this.g.update(dt); },
    draw: function (ctx, dt) { this.g.draw(ctx, dt); },
    onKey: function (e) { return this.g.onKey(e); },
    onInput: function (p, v) { this.g.onInput(p, v); }
  };

  HT.Scenes = S;
})();
