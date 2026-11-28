/* A játékmenet: automatikusan futó hős, akadályonként egy felolvasott szó. */
(function () {
  var C = HT.C, F = HT.Font, UI = HT.UI, W = HT.W, H = HT.H, GY = HT.GROUND_Y;
  var Audio = HT.Audio, Speech = HT.Speech, Store = HT.Store, Words = HT.Words, World = HT.World;
  var ACCENTS = ['á', 'é', 'í', 'ó', 'ö', 'ő', 'ú', 'ü', 'ű'];
  var PRAISE = ['Szuper!', 'Ügyes!', 'Remek!', 'Hibátlan!', 'Nagyszerű!', 'Bravó!', 'Pontos!', 'Klassz!'];

  function Game() {
    this.RUN = 78;
    this.set = Words.activeSet();
    this.fx = new HT.Particles();
    this.pop = new HT.Popups();
    this.hero = new HT.Hero(40);
    this.hero.dust = this.fx;
    this.roundNo = 1;
    this.t = 0;
    this.cam = 0;
    this.shakeT = 0; this.shakeA = 0;
    this.paused = false;
    this.pauseSel = 0;
    this.typer = document.getElementById('typer');
    this.sessionRounds = 0;
    this.kbK = 0;        // képernyő-billentyűzet becsúszása (0..1)
    this.worldOY = 0;    // a pálya függőleges eltolása, amíg a billentyűzet kint van
    var self = this;
    this.kb = {          // a képernyő-billentyűzet műveletei
      onChar: function (c) { self.insertText(c, 'type'); },
      onBack: function () { self.backspace(); },
      onEnter: function () { if (self.state === 'challenge') self.submit(); else if (self.state === 'feedback') self.confirmFeedback(); },
      onReplay: function () { if (self.state === 'challenge') self.replay(); else if (self.fail) Speech.sayWord(self.fail.item.w, false); },
      speaking: false
    };
    HT.game = this;
  }

  // ennyivel tolódik fel a pálya gépeléskor, hogy a talaj épp a billentyűzet fölött legyen
  var KB_SHIFT = GY - (HT.Keyboard.Y - 3);

  /* ------------------------------------------------------------ kör felépítése */
  Game.prototype.startRound = function (mustInclude, retry) {
    var s = Store.data.settings;
    this.deck = Words.buildDeck(this.set, s.wordsPerRound, mustInclude);
    this.obs = [];
    var x = 300;
    for (var i = 0; i < this.deck.length; i++) {
      var it = this.deck[i];
      var ob = HT.Obstacles.make(it.cat.obstacle, x, it, this.hero.ch);   // a figura dönti el, milyen jelenet (és repülőknél akadály) jár
      this.obs.push(ob);
      x = ob.right + 210 + Math.floor(Math.random() * 60);
    }
    this.finishX = this.obs.length ? this.obs[this.obs.length - 1].right + 200 : 400;
    this.gaps = this.obs.filter(function (o) { return o.type === 'gap'; }).map(function (o) { return o.gapRect(); });
    // alap talaj szakaszok
    this.ground = [];
    var cur = -2000;
    var gs = this.gaps.slice().sort(function (a, b) { return a.x - b.x; });
    for (i = 0; i < gs.length; i++) { this.ground.push({ x0: cur, x1: gs[i].x, top: GY }); cur = gs[i].x + gs[i].w; }
    this.ground.push({ x0: cur, x1: 1e7, top: GY });
    // díszletek
    var avoid = this.obs.map(function (o) { return [o.x - 50, o.right + 30]; });
    avoid.push([this.finishX - 45, this.finishX + 40]);
    avoid.push([56, 84]);
    this.decor = World.makeDecor(-40, this.finishX + 360, avoid);
    // állapot
    var h = this.hero;
    h.x = 40; h.y = GY; h.vx = 0; h.vy = 0; h.onGround = true; h.mode = 'normal';
    h.ink = 0; h.expr = null; h.mouth = null; h.crouchK = 0;
    h.act = null; h.frozen = false; h.roll = 0; h.g = 820; h.bigFlap = 0; h.spin = 0;
    this.fx.list.length = 0; this.pop.list.length = 0;
    this.idx = 0;
    this.score = 0;
    this.streak = 0;
    this.results = [];
    this.cam = 0;
    this.dizzy = 0;
    this.ch = null;
    this.fail = null;
    this.retry = !!retry;
    this.state = 'intro';
    this.stateT = 0;
    this.iris = { r: 0, to: 260, cx: 100, cy: GY - 14 };
    this.fireT = 0;
    Audio.duck(0.55);
    Store.touchDay();
  };

  Game.prototype.enter = function () {
    this.startRound(null, false);
  };

  Game.prototype.solids = function () {
    var out = this.ground.slice();
    for (var i = 0; i < this.obs.length; i++) {
      var s = this.obs[i].solids();
      for (var j = 0; j < s.length; j++) if (!s[j].wall) out.push(s[j]);
    }
    return out;
  };

  Game.prototype.shake = function (a, t) { this.shakeA = a; this.shakeT = t; };

  Game.prototype.praise = function (x, text) {
    this.pop.add(text, x, GY - 60, C.yellow, 1, 1.4);
  };

  Game.prototype.setState = function (s) { this.state = s; this.stateT = 0; };

  /* ------------------------------------------------------------ feladat */
  Game.prototype.beginChallenge = function () {
    var ob = this.obs[this.idx];
    this.ch = { ob: ob, item: ob.item, start: this.t, speechEnd: null, replays: 0, bad: 0, wobble: 0 };
    this.typer.value = '';
    HT.Keyboard.reset();
    this.focusTyper();
    this.setState('challenge');
    Audio.duck(0.12);
    this.hero.expr = null;
    this.speakCurrent();
  };

  Game.prototype.speakCurrent = function () {
    var ch = this.ch, self = this;
    if (!ch) return;
    ch.shownAt = this.t;
    Audio.play('speak');
    Speech.sayWord(ch.item.w, Store.data.settings.sentence, function () {
      if (self.ch === ch && ch.speechEnd === null) ch.speechEnd = self.t;
    });
  };

  Game.prototype.replay = function () {
    if (!this.ch) return;
    this.ch.replays++;
    this.ch.speechEnd = null;
    this.speakCurrent();
  };

  // Billentyűzettel a rejtett beviteli mező kapja a betűket; érintéses módban viszont nem kaphat
  // fókuszt (különben feljönne a rendszer-billentyűzet) – ott a képernyő-billentyűzet ír bele.
  Game.prototype.focusTyper = function () {
    var ty = this.typer;
    ty.disabled = false;
    if (HT.touchUI) { if (document.activeElement === ty) ty.blur(); return; }
    try { ty.focus({ preventScroll: true }); } catch (e) { ty.focus(); }
  };

  // gépel-e most a játékos (kell-e a beviteli mező / képernyő-billentyűzet)
  Game.prototype.typing = function () {
    return !this.paused && (this.state === 'challenge' || (this.state === 'feedback' && !!this.fail && this.fail.needType));
  };

  // váltás érintés <-> billentyűzet között (main.js hívja)
  Game.prototype.onInputMode = function () {
    if (this.typing()) this.focusTyper();
  };

  Game.prototype.insertText = function (s, sound) {
    var ty = this.typer;
    var a = ty.selectionStart || ty.value.length, b = ty.selectionEnd || a;
    ty.value = ty.value.slice(0, a) + s + ty.value.slice(b);
    ty.selectionStart = ty.selectionEnd = a + s.length;
    this.focusTyper();
    Audio.play(sound || 'accent');
  };

  Game.prototype.backspace = function () {
    var ty = this.typer, v = ty.value;
    var a = ty.selectionStart, b = ty.selectionEnd;
    if (a === null || a === undefined) a = b = v.length;
    if (a === b) { if (a === 0) return; a--; }
    ty.value = v.slice(0, a) + v.slice(b);
    ty.selectionStart = ty.selectionEnd = a;
    Audio.play('erase');
  };

  Game.prototype.submit = function () {
    var ch = this.ch;
    if (!ch) return;
    var typed = this.typer.value;
    if (!Words.normalize(typed)) { ch.wobble = 0.3; Audio.play('erase'); return; }
    Speech.cancel();
    var item = ch.item, P = Store.data.player;
    var ok = Words.check(typed, item.w);
    var since = ch.speechEnd === null ? 0 : this.t - ch.speechEnd;
    Store.recordWord(item.setId, item.w.szo, ok);
    this.typer.blur();
    if (ok) {
      this.streak++;
      P.streak = (P.streak || 0) + 1;
      P.bestStreak = Math.max(P.bestStreak, P.streak);
      P.totalCorrect++;
      var speedFrac = HT.clamp(1 - since / 15, 0, 1);
      var base = 100 + Math.round(100 * speedFrac) + (ch.replays === 0 ? 25 : 0);
      var mult = 1 + Math.min(this.streak - 1, 10) * 0.1;
      var pts = Math.round(base * mult);
      this.score += pts;
      this.results.push({ ok: true, speed: speedFrac, pts: pts });
      Audio.play('correct');
      setTimeout(function () { Audio.play('coin'); }, 220);
      this.pop.add('+' + pts, this.hero.x, GY - 44, C.white, 1, 1.2);
      this.pop.add(item.w.szo, ch.ob.x + ch.ob.w / 2, GY - 84, C.lime, 2, 1.8);
      this.fx.burst(this.hero.x, GY - 30, 10, 'spark', { cols: [C.yellow, C.white], speed: 60, g: 0, life: 0.6 });
      this.flyStar = { t: 0, x: this.hero.x - this.cam, y: GY - 30 + this.worldOY };
      if (this.streak >= 3 && this.streak % 3 === 0) this.pop.add(this.streak + ' egymás után! ' + HT.pick(PRAISE), this.hero.x + 20, GY - 100, C.orange, 1, 1.6);
      this.newBadges = (this.newBadges || []).concat(Store.checkBadges({ fast: since > 0 && since < 4 && ch.replays === 0 }));
      this.script = ch.ob.success(this);
    } else {
      this.streak = 0;
      P.streak = 0;
      P.totalWrong++;
      this.fail = { item: item, typed: typed, ob: ch.ob };
      Audio.play('wrong');
      this.hero.expr = 'wide';
      this.script = ch.ob.fail(this);
    }
    Store.save();
    this.lastOk = ok;
    this.ch = null;
    this.setState('resolve');
    this.script.next();
  };

  /* ------------------------------------------------------------ frissítés */
  Game.prototype.update = function (dt) {
    if (this.paused) return;
    this.t += dt;
    this.stateT += dt;
    var h = this.hero;
    var solids = this.solids();
    h.update(dt, solids);
    for (var i = 0; i < this.obs.length; i++) this.obs[i].update(dt, this);
    this.fx.update(dt);
    this.pop.update(dt);
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.dizzy > 0) this.dizzy -= dt;
    if (this.flyStar) { this.flyStar.t += dt; if (this.flyStar.t > 0.7) { this.flyStar = null; } }

    // vízbe esés
    if (h.mode !== 'sunk' && h.mode !== 'swim' && h.y > HT.WATER_Y + 3) {   // a vidra úszik, nem süllyed el
      for (var g = 0; g < this.gaps.length; g++) {
        var gp = this.gaps[g];
        if (h.x > gp.x - 4 && h.x < gp.x + gp.w + 4) {
          h.mode = 'sunk'; h.vx = 0; h.vy = 0;
          Audio.play('splash');
          this.fx.burst(h.x, HT.WATER_Y, 22, 'pixel', { cols: [C.waterL, C.white, C.water], angle: -Math.PI / 2, spread: 1.6, speed: 110, g: 380, life: 0.9 });
          for (var b = 0; b < 6; b++) this.fx.add({ x: h.x + HT.rand(-4, 4), y: HT.WATER_Y + 10 + b * 2, vy: -14, life: 0.6 + b * 0.15, kind: 'bubble', ph: b });
          this.shake(2, 0.2);
          break;
        }
      }
    }

    // kamera
    var target = Math.max(0, h.x - 100);
    if (this.state === 'finish' || this.state === 'results') target = Math.max(0, this.finishX - 62);
    this.cam += (target - this.cam) * Math.min(1, dt * 7);

    if (this.iris) {
      this.iris.r += (this.iris.to - this.iris.r) * Math.min(1, dt * 5);
      this.iris.cx = h.x - this.cam; this.iris.cy = h.y - 14;
      if (this.iris.to > 0 && this.iris.r > 240) this.iris = null;
    }

    switch (this.state) {
      case 'intro':
        if (this.stateT > 1.3) { h.vx = this.RUN; this.setState('run'); }
        break;
      case 'run':
        var next = this.obs[this.idx];
        if (h.onGround && h.mode === 'normal') h.vx = this.RUN;
        if (next) {
          if (h.x >= next.stopX - 46 && h.onGround) this.setState('approach');
        } else if (h.x >= this.finishX + 30) {
          this.beginFinish();
        }
        break;
      case 'approach':
        var ob = this.obs[this.idx];
        var rem = ob.stopX - h.x;
        h.vx = Math.max(10, Math.min(this.RUN, rem * 3.2));
        if (rem <= 0.6) { h.x = ob.stopX; h.vx = 0; this.beginChallenge(); }
        break;
      case 'challenge':
        if (this.ch.wobble > 0) this.ch.wobble -= dt;
        if (document.activeElement !== this.typer && !this.paused) this.focusTyper();
        break;
      case 'resolve':
        if (this.script) {
          var r = this.script.next(dt);
          if (r.done) {
            this.script = null;
            if (this.lastOk) {
              this.idx++;
              h.mode = 'normal'; h.expr = null; h.act = null; h.frozen = false; h.spin = 0;
              if (h.onGround) h.vx = this.RUN;
              this.setState('run');
              Audio.duck(0.55);
              this.showBadges();
            } else this.beginFeedback();
          }
        }
        break;
      case 'feedback':
        if (this.fail && this.fail.wobble > 0) this.fail.wobble -= dt;
        if (this.fail && this.fail.needType && document.activeElement !== this.typer) this.focusTyper();
        break;
      case 'restart':
        if (this.stateT > 0.75) this.startRound(this.fail.item, true);
        break;
      case 'finish':
        if (h.mode !== 'cheer' && h.x >= this.finishX + 34) {
          h.vx = 0; h.mode = 'cheer';
        }
        if (h.mode === 'cheer' && h.onGround) h.jump(150, 0);
        this.fireT -= dt;
        if (this.fireT <= 0 && this.stateT < 6) {
          this.fireT = 0.35 + Math.random() * 0.4;
          var fx = this.cam + HT.rand(40, 280), fy = HT.rand(20, 70);
          this.fx.burst(fx, fy, 26, 'spark', { cols: [HT.pick([C.yellow, C.pink, C.cyan, C.greenL, C.orange, C.white]), C.white], speed: 70, g: 40, drag: 1.2, life: 1.1 });
          Audio.play('firework');
        }
        if (Math.random() < dt * 30) this.fx.add({ x: this.cam + Math.random() * W, y: -4, vx: HT.rand(-10, 10), vy: HT.rand(10, 30), g: 20, life: 4, kind: 'confetti', col: HT.pick([C.red, C.yellow, C.teal, C.pink, C.greenL, C.purple]), ph: Math.random() * 6 });
        if (this.stateT > 1.6 && !this.summary) this.makeSummary();
        break;
      case 'results':
        if (h.mode === 'cheer' && h.onGround) h.jump(130, 0);
        if (Math.random() < dt * 12) this.fx.add({ x: this.cam + Math.random() * W, y: -4, vx: HT.rand(-10, 10), vy: HT.rand(10, 30), g: 20, life: 4, kind: 'confetti', col: HT.pick([C.red, C.yellow, C.teal, C.pink, C.greenL, C.purple]), ph: Math.random() * 6 });
        break;
    }
  };

  Game.prototype.showBadges = function () {
    var nb = (this.newBadges || []).concat(Store.checkBadges({}));
    Store.save();
    this.newBadges = [];
    nb.forEach(function (b) { UI.toast('Új kitüntetés!', b.name, b); Audio.play('badge'); });
  };

  /* ------------------------------------------------------------ hiba után */
  Game.prototype.beginFeedback = function () {
    var f = this.fail;
    f.diff = Words.diff(f.typed, f.item.w.szo);
    f.needType = Store.data.settings.requireCorrection;
    f.wobble = 0;
    f.tip = f.item.w.tipp || f.item.cat.tip;
    this.typer.value = '';
    HT.Keyboard.reset();
    if (f.needType) this.focusTyper();
    this.setState('feedback');
    Audio.duck(0.12);
    var self = this;
    setTimeout(function () { if (self.state === 'feedback') Speech.sayWord(f.item.w, false); }, 350);
    this.showBadges();
  };

  Game.prototype.confirmFeedback = function () {
    var f = this.fail;
    if (f.needType) {
      if (!Words.check(this.typer.value, f.item.w)) {
        f.wobble = 0.35; Audio.play('erase');
        if (Words.normalize(this.typer.value)) Speech.sayWord(f.item.w, false);
        return;
      }
      Audio.play('correct');
    } else Audio.play('select');
    Speech.cancel();
    this.typer.blur();
    this.iris = { r: 260, to: 0, cx: this.hero.x - this.cam, cy: this.hero.y - 14 };
    this.setState('restart');
  };

  /* ------------------------------------------------------------ cél */
  Game.prototype.beginFinish = function () {
    this.setState('finish');
    this.summary = null;
    Audio.play('fanfare');
    Audio.duck(0.25);
    this.fx.burst(this.finishX, GY - 50, 40, 'confetti', { cols: [C.red, C.yellow, C.teal, C.pink, C.greenL, C.purple], speed: 90, g: 60, life: 2.5 });
  };

  Game.prototype.makeSummary = function () {
    var P = Store.data.player, n = this.results.length || 1;
    var avgSpeed = this.results.reduce(function (a, r) { return a + r.speed; }, 0) / n;
    var stars = avgSpeed >= 0.6 ? 3 : avgSpeed >= 0.3 ? 2 : 1;
    var before = Store.levelInfo();
    var xp = Math.round(this.score / 10) + 20;
    var starGain = this.results.length + stars;
    P.xp += xp; P.stars += starGain; P.rounds++;
    var prevBest = P.best[this.set.id] || 0;
    var record = this.score > prevBest;
    if (record) P.best[this.set.id] = this.score;
    var mast = Words.mastery(this.set);
    var after = Store.levelInfo();
    var badges = Store.checkBadges({ setMastered: mast.total > 0 && mast.done === mast.total });
    Store.save();
    this.summary = { stars: stars, xp: xp, starGain: starGain, record: record, prevBest: prevBest, before: before, after: after, levelUp: after.level > before.level, badges: badges, mast: mast, t: 0 };
    if (this.summary.levelUp) setTimeout(function () { Audio.play('levelup'); }, 900);
    var self = this;
    badges.forEach(function (b, i) { setTimeout(function () { UI.toast('Új kitüntetés!', b.name, b); Audio.play('badge'); }, 1400 + i * 900); });
    this.setState('results');
    this.sessionRounds++;
  };

  Game.prototype.nextRound = function () {
    Audio.play('select');
    this.roundNo++;
    this.iris = { r: 260, to: 0, cx: this.hero.x - this.cam, cy: this.hero.y - 14 };
    var self = this;
    this.setState('leaving');
    setTimeout(function () { self.startRound(null, false); }, 650);
  };

  /* ------------------------------------------------------------ billentyűk */
  Game.prototype.onKey = function (e) {
    var k = e.key;
    if (this.paused) {
      if (k === 'Escape') { this.resume(); return true; }
      if (k === 'ArrowUp' || k === 'ArrowDown') { this.pauseSel = 1 - this.pauseSel; Audio.play('move'); return true; }
      if (k === 'Enter') { if (this.pauseSel === 0) this.resume(); else this.quit(); return true; }
      return true;
    }
    if (k === 'Escape' && this.state === 'results') { this.quit(); return true; }
    if (k === 'Escape') { this.pause(); return true; }
    if (this.state === 'challenge') {
      if (k === 'Enter') { this.submit(); return true; }
      if (k === 'Tab' || k === 'F2') { this.replay(); return true; }
      return false;
    }
    if (this.state === 'feedback') {
      if (k === 'Enter') { this.confirmFeedback(); return true; }
      if (k === 'Tab' || k === 'F2') { Speech.sayWord(this.fail.item.w, false); return true; }
      return false;
    }
    if (this.state === 'results' && this.summary && this.summary.t > 1) {
      if (k === 'Enter' || k === ' ') { this.nextRound(); return true; }
    }
    return false;
  };

  Game.prototype.onInput = function (prev, val) {
    if (val.length > prev.length) Audio.play('type'); else Audio.play('erase');
  };

  Game.prototype.pause = function () {
    if (this.state === 'leaving' || this.state === 'restart') return;
    this.paused = true; this.pauseSel = 0;
    Speech.cancel();
    this.typer.blur();
    Audio.play('back');
  };
  Game.prototype.resume = function () {
    this.paused = false;
    Audio.play('select');
    if (this.state === 'challenge') { this.focusTyper(); this.speakCurrent(); }
    if (this.state === 'feedback' && this.fail.needType) this.focusTyper();
  };
  Game.prototype.quit = function () {
    Speech.cancel();
    this.typer.blur();
    Audio.duck(0.55);
    HT.go('title');
  };

  Game.prototype.leave = function () { Speech.cancel(); this.typer.blur(); };

  /* ------------------------------------------------------------ rajzolás */
  Game.prototype.draw = function (ctx, dt) {
    var t = this.t, h = this.hero;
    var cam = Math.round(this.cam);
    var sx = 0, sy = 0;
    if (this.shakeT > 0) { sx = Math.round((Math.random() - .5) * 2 * this.shakeA); sy = Math.round((Math.random() - .5) * 2 * this.shakeA); }
    // képernyő-billentyűzet: becsúszik alulról, a pálya közben feljebb tolódik
    var kbOn = HT.touchUI && this.typing();
    this.kbK = kbOn ? Math.min(1, this.kbK + dt / 0.22) : Math.max(0, this.kbK - dt / 0.22);
    var kbE = HT.easeInOut(this.kbK);
    this.worldOY = -Math.round(KB_SHIFT * kbE);
    ctx.save();
    ctx.translate(sx, sy + this.worldOY);
    World.drawBackground(ctx, cam, t);
    World.drawDecor(ctx, cam, this.decor, t, true);
    World.drawGround(ctx, cam, this.gaps, t);
    World.drawSign(ctx, 70 - cam, 'RAJT', C.brownD);
    if (this.finishX - cam < W + 40) World.drawFinish(ctx, this.finishX - cam, t);
    for (var i = 0; i < this.obs.length; i++) {
      var o = this.obs[i];
      if (o.x - cam > W + 60 || o.right - cam < -80) continue;
      o.drawBack(ctx, cam, t);
    }
    h.shadowY = h.onGround ? null : this.shadowAt(h.x);
    h.draw(ctx, cam);
    World.drawWater(ctx, cam, this.gaps, t);
    for (i = 0; i < this.obs.length; i++) this.obs[i].drawFront(ctx, cam, t);
    World.drawDecor(ctx, cam, this.decor, t, false);
    this.fx.draw(ctx, cam);
    // szédülés csillagai
    if (this.dizzy > 0 && h.mode === 'sit') {
      for (var s = 0; s < 3; s++) {
        var a = t * 5 + s * 2.1;
        var stx = Math.round(h.x - cam + 2 + Math.cos(a) * 7), sty = Math.round(h.y - 28 + Math.sin(a) * 2);
        ctx.fillStyle = s === 1 ? C.white : C.yellow;
        ctx.fillRect(stx - 1, sty, 3, 1); ctx.fillRect(stx, sty - 1, 1, 3);
      }
    }
    this.pop.draw(ctx, cam);
    ctx.restore();

    this.drawHUD(ctx);
    if (this.state === 'intro') this.drawBanner(ctx);
    if (this.state === 'challenge') this.drawChallenge(ctx);
    if (this.state === 'feedback') this.drawFeedback(ctx);
    if (this.kbK > 0) {
      this.kb.speaking = Speech.speaking;
      HT.Keyboard.draw(ctx, kbE, dt, this.kb);
    }
    if (this.state === 'results' && this.summary) this.drawResults(ctx, dt);
    if (this.iris) UI.iris(ctx, this.iris.cx, this.iris.cy, this.iris.r);
    if (this.state === 'restart' || this.state === 'leaving') {
      ctx.fillStyle = C.black; ctx.fillRect(0, 0, W, H);
      if (this.state === 'restart') F.draw(ctx, 'Újrakeverés...', W / 2, H / 2 - 6, C.lilac, 1, { align: 'center' });
    }
    if (this.paused) this.drawPause(ctx);
  };

  Game.prototype.shadowAt = function (x) {
    var best = null, s = this.solids();
    for (var i = 0; i < s.length; i++) if (x >= s[i].x0 && x <= s[i].x1 && s[i].top >= this.hero.y - 1 && (best === null || s[i].top < best)) best = s[i].top;
    return best;
  };

  Game.prototype.drawHUD = function (ctx) {
    // felső sáv
    ctx.fillStyle = 'rgba(28,22,60,0.55)'; ctx.fillRect(0, 0, W, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 13, W, 1);
    // haladás: pöttyök
    var n = this.deck.length;
    for (var i = 0; i < n; i++) {
      var x = 5 + i * 9, y = 3;
      if (i < this.idx) UI.star(ctx, x, y + 1, C.gold);
      else if (i === this.idx && this.state !== 'finish' && this.state !== 'results') {
        var pul = Math.floor(this.t * 4) % 2;
        ctx.fillStyle = C.ink; ctx.fillRect(x, y + 1, 5, 5);
        ctx.fillStyle = pul ? C.white : C.cyan; ctx.fillRect(x + 1, y + 2, 3, 3);
      } else { ctx.fillStyle = C.ink; ctx.fillRect(x, y + 1, 5, 5); ctx.fillStyle = '#5a557a'; ctx.fillRect(x + 1, y + 2, 3, 3); }
    }
    // kör száma
    var label = this.roundNo + '. kör' + (this.retry ? ' – újra' : '');
    F.draw(ctx, label, 5 + n * 9 + 4, 0, C.lilac, 1);
    // pontszám
    F.draw(ctx, String(this.score), W - 52, 0, C.white, 1, { align: 'right' });
    F.draw(ctx, 'pont', W - 49, 0, C.lilac, 1);
    // szünet gomb – csak érintéses módban (ott nincs Esc); billentyűzettel az Esc a szünet
    var canPause = HT.touchUI && !this.paused && ['intro', 'run', 'approach', 'challenge', 'resolve', 'feedback'].indexOf(this.state) >= 0;
    if (canPause && UI.button(ctx, W - 16, 1, 14, 11, '', {
      icon: function (c, x, y, f) { c.fillStyle = f ? C.ink : C.white; c.fillRect(x + 4, y + 3, 2, 5); c.fillRect(x + 8, y + 3, 2, 5); }
    })) this.pause();
    // szorzó
    if (this.streak >= 2) {
      var mult = (1 + Math.min(this.streak - 1, 10) * 0.1).toFixed(1).replace('.', ',');
      F.draw(ctx, '×' + mult, W - 52, 14, C.orange, 1, { align: 'right', outline: C.ink });
      UI.flame(ctx, W - 50, 15, this.t);
    }
    // repülő csillag a HUD felé
    if (this.flyStar) {
      var k = this.flyStar.t / 0.7;
      var fx = HT.lerp(this.flyStar.x, 5 + (this.idx - 1) * 9, k), fy = HT.lerp(this.flyStar.y, 4, k) - Math.sin(k * Math.PI) * 30;
      UI.star(ctx, fx, fy, C.yellow, true);
    }
  };

  Game.prototype.drawBanner = function (ctx) {
    var k = Math.min(1, this.stateT / 0.35);
    var y = Math.round(HT.lerp(-30, 46, HT.easeOutBack(k)));
    var t1 = this.retry ? 'Próbáld újra!' : this.roundNo + '. kör';
    var t2 = this.retry ? 'Újrakevertem a szavakat.' : (this.set ? this.set.cim : '');
    var w = Math.max(F.measure(t1, 2), F.measure(t2, 1)) + 24;
    UI.panel(ctx, W / 2 - w / 2, y, w, 40, 'dark');
    F.draw(ctx, t1, W / 2, y + 3, C.yellow, 2, { align: 'center', shadow: C.night });
    F.draw(ctx, t2, W / 2, y + 26, C.white, 1, { align: 'center' });
    if (this.stateT > 0.9) F.draw(ctx, 'Rajt!', W / 2, y + 44, C.greenL, 1, { align: 'center', outline: C.ink });
  };

  /* A feladat panel: hangszóró, beviteli mező, ékezetek */
  Game.prototype.drawChallenge = function (ctx) {
    if (HT.touchUI) { this.drawChallengeTouch(ctx); return; }
    var ch = this.ch, s = Store.data.settings;
    var wob = ch.wobble > 0 ? Math.round(Math.sin(this.t * 60) * 3) : 0;
    var px = 46 + wob, py = 17, pw = 228, ph = 70;
    var k = Math.min(1, this.stateT / 0.25);
    py = Math.round(HT.lerp(-ph, 17, HT.easeOutBack(k)));
    UI.panel(ctx, px, py, pw, ph, 'paper');
    // hangszóró gomb
    var speaking = Speech.speaking;
    var waves = speaking ? 1 + Math.floor(this.t * 6) % 3 : 3;
    var self = this;
    if (UI.button(ctx, px + 6, py + 5, 22, 15, '', {
      color: '#3fa7d6', hi: '#7fd3f5', sh: '#2a6fa8', focus: speaking,
      icon: function (c, x, y, f) { UI.speaker(c, x + 4, y + 2, f ? C.ink : C.white, waves); }
    })) this.replay();
    var title = s.showCategory ? ch.item.cat.name : 'Írd le a szót!';
    F.draw(ctx, title, px + 34, py + 1, C.brownD, 1);
    if (s.showWord && this.t - ch.shownAt < 1.6) F.draw(ctx, ch.item.w.szo, px + pw - 8, py + 1, C.purple, 2, { align: 'right' });
    F.draw(ctx, speaking ? 'Figyelj...' : 'Tab = újra meghallgatom', px + 34, py + 12, '#a08a6a', 1);
    // beviteli mező
    var val = this.typer.value;
    UI.textField(ctx, px + 6, py + 24, pw - 12, 24, val, this.typer.selectionStart, { scale: 2, placeholder: 'Írd ide, amit hallasz...' });
    // ékezet-gombok
    var bx = px + 6, by = py + 52;
    for (var i = 0; i < ACCENTS.length; i++) {
      if (UI.button(ctx, bx + i * 15, by, 14, 13, ACCENTS[i], { color: '#8f5a2b', hi: '#b77b3e', sh: '#5c3a1e' })) this.insertText(ACCENTS[i]);
    }
    if (UI.button(ctx, px + pw - 56, by, 50, 13, 'Kész ↵', { color: '#3f9c4a', hi: '#8fd463', sh: '#256338' })) this.submit();
  };

  /* Érintéses változat: lapos panel felül (a képernyő-billentyűzet alul van, rajta az ékezetek és a Kész) */
  Game.prototype.drawChallengeTouch = function (ctx) {
    var ch = this.ch, s = Store.data.settings;
    var wob = ch.wobble > 0 ? Math.round(Math.sin(this.t * 60) * 3) : 0;
    var px = 24 + wob, pw = 272, ph = 40;
    var py = Math.round(HT.lerp(-ph, 15, HT.easeOutBack(Math.min(1, this.stateT / 0.25))));
    UI.panel(ctx, px, py, pw, ph, 'paper');
    var speaking = Speech.speaking;
    var waves = speaking ? 1 + Math.floor(this.t * 6) % 3 : 3;
    F.draw(ctx, s.showCategory ? ch.item.cat.name : 'Írd le a szót!', px + 8, py + 1, C.brownD, 1);
    if (s.showWord && this.t - ch.shownAt < 1.6) F.draw(ctx, ch.item.w.szo, px + pw - 8, py + 1, C.purple, 1, { align: 'right' });
    else F.draw(ctx, speaking ? 'Figyelj...' : 'Újra hallanád? Koppints a hangszóróra!', px + pw - 8, py + 1, '#a08a6a', 1, { align: 'right' });
    if (UI.button(ctx, px + 6, py + 14, 24, 22, '', {
      color: '#3fa7d6', hi: '#7fd3f5', sh: '#2a6fa8', focus: speaking,
      icon: function (c, x, y, f) { UI.speaker(c, x + 5, y + 5, f ? C.ink : C.white, waves); }
    })) this.replay();
    UI.textField(ctx, px + 34, py + 14, pw - 40, 22, this.typer.value, this.typer.selectionStart, { scale: 2, placeholder: 'Írd be, amit hallasz...' });
  };

  Game.prototype.drawFeedback = function (ctx) {
    var f = this.fail, s = Store.data.settings;
    if (HT.touchUI && f.needType) { this.drawFeedbackTouch(ctx); return; }
    var wob = f.wobble > 0 ? Math.round(Math.sin(this.t * 60) * 3) : 0;
    var k = Math.min(1, this.stateT / 0.3);
    var px = 24 + wob, pw = 272;
    var lines = F.wrap(f.tip, pw - 16, 1);
    var nl = Math.min(3, lines.length);
    var ph = 54 + nl * 10 + 3 + (f.needType ? 40 : 22);
    var py = Math.round(HT.lerp(-ph, 6, HT.easeOutBack(k)));
    UI.panel(ctx, px, py, pw, ph, 'paper');
    F.draw(ctx, 'Hoppá! Ez most nem sikerült.', px + 8, py + 3, C.redD, 1);
    // amit írt
    F.draw(ctx, 'Te ezt írtad:', px + 8, py + 17, '#a08a6a', 1);
    if (f.diff.typed.length) UI.diffText(ctx, f.diff.typed, px + 80, py + 17, 1, C.brownD, C.red, '#ffd0d0', true);
    else F.draw(ctx, '(semmit)', px + 80, py + 17, C.red, 1);
    // helyesen
    F.draw(ctx, 'Helyesen:', px + 8, py + 34, '#a08a6a', 1);
    var sc = F.measure(f.item.w.szo, 2) > pw - 90 ? 1 : 2;
    UI.diffText(ctx, f.diff.correct, px + 80, py + 28, sc, C.green, C.green, '#c9f5c2', true);
    // tipp
    for (var i = 0; i < nl; i++) F.draw(ctx, lines[i], px + 8, py + 54 + i * 10, C.brownD, 1);
    var by = py + 54 + nl * 10 + 3;
    if (f.needType) {
      F.draw(ctx, 'Írd le helyesen:', px + 8, by + 7, C.purpleD, 1);
      UI.textField(ctx, px + 96, by, pw - 104, 22, this.typer.value, this.typer.selectionStart, { scale: 2, bad: f.wobble > 0 });
      by += 26;
      F.draw(ctx, 'Enter: tovább · Tab: meghallgatom', px + pw / 2, by - 1, '#a08a6a', 1, { align: 'center' });
    } else {
      if (UI.button(ctx, px + pw / 2 - 50, by + 2, 100, 14, HT.touchUI ? 'Újra!' : 'Újra! (Enter)', { color: '#3f9c4a', hi: '#8fd463', sh: '#256338' })) this.confirmFeedback();
    }
    if (f.needType) {
      // ékezetek a javításhoz
      var ax = px + pw + 4;
      if (ax + 15 < W) for (var a = 0; a < ACCENTS.length; a++) if (UI.button(ctx, ax, py + 4 + a * 12, 14, 11, ACCENTS[a], { color: '#8f5a2b', hi: '#b77b3e', sh: '#5c3a1e' })) this.insertText(ACCENTS[a]);
    }
  };

  /* Érintéses változat (javítás beírása): tömörebb panel, hogy a billentyűzet fölött elférjen */
  Game.prototype.drawFeedbackTouch = function (ctx) {
    var f = this.fail;
    var wob = f.wobble > 0 ? Math.round(Math.sin(this.t * 60) * 3) : 0;
    var px = 24 + wob, pw = 272;
    var lines = F.wrap(f.tip, pw - 16, 1);
    var nl = Math.min(3, lines.length);
    var ph = 39 + nl * 10 + 28;
    var py = Math.round(HT.lerp(-ph, 3, HT.easeOutBack(Math.min(1, this.stateT / 0.3))));
    UI.panel(ctx, px, py, pw, ph, 'paper');
    // amit írt
    F.draw(ctx, 'Te ezt írtad:', px + 8, py + 1, '#a08a6a', 1);
    var tw = f.diff.typed.length ? UI.diffText(ctx, f.diff.typed, px + 80, py + 1, 1, C.brownD, C.red, '#ffd0d0', true) : F.draw(ctx, '(semmit)', px + 80, py + 1, C.red, 1);
    if (px + 80 + tw + 12 < px + pw - 8 - F.measure('Hoppá!', 1)) F.draw(ctx, 'Hoppá!', px + pw - 8, py + 1, C.redD, 1, { align: 'right' });
    // helyesen
    F.draw(ctx, 'Helyesen:', px + 8, py + 19, '#a08a6a', 1);
    var sc = F.measure(f.item.w.szo, 2) > pw - 90 ? 1 : 2;
    UI.diffText(ctx, f.diff.correct, px + 80, sc === 2 ? py + 12 : py + 19, sc, C.green, C.green, '#c9f5c2', true);
    // tipp
    for (var i = 0; i < nl; i++) F.draw(ctx, lines[i], px + 8, py + 37 + i * 10, C.brownD, 1);
    // javítás
    var by = py + 39 + nl * 10 + 2;
    F.draw(ctx, 'Írd le helyesen:', px + 8, by + 5, C.purpleD, 1);
    UI.textField(ctx, px + 96, by, pw - 104, 22, this.typer.value, this.typer.selectionStart, { scale: 2, bad: f.wobble > 0 });
  };

  Game.prototype.drawResults = function (ctx, dt) {
    var S = this.summary;
    S.t += dt;
    var k = Math.min(1, S.t / 0.4);
    var pw = 192, ph = 118, px = W - pw - 8;
    var py = Math.round(HT.lerp(-ph, 8, HT.easeOutBack(k)));
    UI.panel(ctx, px, py, pw, ph, 'dark');
    var mx = px + pw / 2;
    F.draw(ctx, 'Hibátlan kör!', mx, py + 3, C.yellow, 2, { align: 'center', shadow: C.night });
    // csillagok egyenként
    for (var i = 0; i < 3; i++) {
      var appear = S.t > 0.5 + i * 0.35;
      if (appear && !S['s' + i] && i < S.stars) { S['s' + i] = 1; HT.Audio.play('coin'); }
      UI.star(ctx, mx - 22 + i * 15, py + 29, (appear && i < S.stars) ? C.gold : 'off', true);
    }
    var y = py + 44;
    F.draw(ctx, 'Pontszám:', px + 12, y, C.lilac, 1);
    F.draw(ctx, String(this.score), px + 80, y, C.white, 1);
    if (S.record && S.prevBest > 0 && Math.floor(S.t * 3) % 2) F.draw(ctx, 'ÚJ REKORD!', px + pw - 12, y, C.orange, 1, { align: 'right' });
    else if (!S.record) F.draw(ctx, 'legjobb: ' + S.prevBest, px + pw - 12, y, C.greyL, 1, { align: 'right' });
    y += 11;
    F.draw(ctx, 'Csillagok:', px + 12, y, C.lilac, 1);
    F.draw(ctx, '+' + S.starGain, px + 80, y, C.yellow, 1);
    F.draw(ctx, 'XP:', px + 116, y, C.lilac, 1);
    F.draw(ctx, '+' + S.xp, px + 136, y, C.greenL, 1);
    y += 12;
    var L = S.after;
    F.draw(ctx, L.level + '. szint – ' + L.title, px + 12, y, S.levelUp && Math.floor(S.t * 4) % 2 ? C.yellow : C.white, 1);
    y += 11;
    var fr = S.levelUp ? Math.min(L.frac, (S.t - 0.8) / 1.2) : HT.lerp(S.before.frac, L.frac, Math.min(1, S.t / 1.2));
    UI.bar(ctx, px + 12, y, pw - 24, 6, fr, C.greenL);
    y += 10;
    F.draw(ctx, 'Heti szavak:', px + 12, y, C.lilac, 1);
    F.draw(ctx, S.mast.done + '/' + S.mast.total + ' begyakorolva', px + 80, y, C.white, 1);
    y += 14;
    if (S.t > 1) {
      if (UI.button(ctx, px + 10, y, 92, 14, HT.touchUI ? 'Új kör' : 'Új kör (Enter)', { color: '#3f9c4a', hi: '#8fd463', sh: '#256338' })) this.nextRound();
      if (UI.button(ctx, px + pw - 84, y, 74, 14, HT.touchUI ? 'Menü' : 'Menü (Esc)', {})) this.quit();
    }
  };

  Game.prototype.drawPause = function (ctx) {
    ctx.fillStyle = 'rgba(13,11,26,0.6)'; ctx.fillRect(0, 0, W, H);
    var pw = 140, ph = 70, px = W / 2 - pw / 2, py = 50;
    UI.panel(ctx, px, py, pw, ph, 'dark');
    F.draw(ctx, 'Szünet', W / 2, py + 4, C.yellow, 2, { align: 'center' });
    if (UI.button(ctx, px + 16, py + 30, pw - 32, 14, 'Folytatás', { focus: this.pauseSel === 0 })) this.resume();
    if (UI.button(ctx, px + 16, py + 48, pw - 32, 14, 'Kilépés a menübe', { focus: this.pauseSel === 1 })) this.quit();
    if (UI.inside(px + 16, py + 30, pw - 32, 14)) this.pauseSel = 0;
    if (UI.inside(px + 16, py + 48, pw - 32, 14)) this.pauseSel = 1;
  };

  HT.Game = Game;
})();
