/* Akadályok – a szó kategóriája határozza meg az akadály típusát.
   Mindegyiknek van "sikeres" és "hibás" forgatókönyve (generátor-függvény = kis jelenet).
   Egyes figuráknak saját jelenetük van (pl. a hód maga rágja ki a deszkákat, a sün átgurul a bokron),
   a repülőknek pedig részben más akadályuk (cinege helyett lufi vagy papírsárkány) – lásd SPECIAL lent. */
(function () {
  var C = HT.C, GY = HT.GROUND_Y, Audio = HT.Audio, D = HT.Draw;

  /* ---------- forgatókönyv-segédek: a generátor minden yield-nél dt-t kap vissza ---------- */
  function* wait(t) { while (t > 0) { t -= (yield); } }
  function* until(fn, maxT) { var t = 0; while (!fn()) { t += (yield); if (maxT && t > maxT) break; } }
  HT.wait = wait; HT.until = until;

  /* A hőst a forgatókönyv vezeti egy pályán (fizika nélkül). path(k) -> {x, y}, k: 0..1.
     opt.roll: gurulás sugara (a 'ball' mód forgatásához), opt.each(k, t, dt): minden képkockán */
  function* drive(g, dur, path, opt) {
    var h = g.hero, t = 0;
    opt = opt || {};
    h.frozen = true;
    while (t < dur) {
      var dt = (yield);
      t += dt;
      var k = Math.min(1, t / dur), p = path(k), dx = p.x - h.x, dy = p.y - h.y;
      if (opt.roll) h.roll += Math.sqrt(dx * dx + dy * dy) * (dx >= 0 ? 1 : -1) / opt.roll;
      h.x = p.x; h.y = p.y;
      if (opt.each) opt.each(k, t, dt);
    }
    h.frozen = false;
  }

  /* Forgatókönyv szerinti szökkenés (a képkockaidőtől független): parabola a mostani helyről (tx, ty)-ba,
     kb. H pixellel a magasabbik pont fölött. A fizikás ugrás kis dobogókra lassú gépen (nagy dt) mellé is érkezhet. */
  function* hopTo(g, tx, ty, H, dur) {
    var h = g.hero, x0 = h.x, y0 = h.y, A = H + Math.abs(ty - y0) / 2;
    h.onGround = false;
    yield* drive(g, dur, function (k) { return { x: HT.lerp(x0, tx, k), y: HT.lerp(y0, ty, k) - 4 * A * k * (1 - k) }; }, {
      each: function (k) { h.vx = (tx - x0) / dur; h.vy = ((ty - y0) - 4 * A * (1 - 2 * k)) / dur; }   // a pózhoz (emelkedik / esik)
    });
    h.x = tx; h.y = ty; h.vx = 0; h.vy = 0; h.onGround = true;
  }

  function count(name) { HT.Store.data.player.counters[name]++; }

  /* Közös "elesés + leülés" (kudarc után) */
  function* knockSit(g, vx, vy) {
    var h = g.hero;
    h.mode = 'hurt'; h.expr = null; h.mouth = null; h.act = null; h.frozen = false; h.spin = 0;
    h.jump(vy || 140, vx || -60);
    g.shake(3, 0.25);
    yield* until(function () { return h.onGround; }, 2);
    h.vx = 0; h.mode = 'sit';
    g.fx.burst(h.x, h.y - 2, 5, 'dust', { angle: -Math.PI / 2, spread: 2.5, speed: 25, g: -10, life: 0.5 });
    Audio.play('land');
    g.dizzy = 2.5;
    yield* wait(0.6);
  }

  /* =====================================================================
     ÁROK – egybe- vagy különírás
     Különírás: átugorja (a vidra átússza, a panda rúddal ugrik át, a tigris nagyot szökken).
     Egybeírás: deszkákból híd épül (a hód maga rágja ki őket egy farönkből, a pandának bambuszhíd jár).
     ===================================================================== */
  var plankCache = {};
  function plank(bamboo) {
    var key = bamboo ? 'b' : 'w';
    if (plankCache[key]) return plankCache[key];
    var pb = new HT.PB(7, 5);
    if (bamboo) {
      pb.rect(0, 0, 7, 4, '#7fc95a'); pb.rect(0, 0, 7, 1, '#b5e68a'); pb.rect(0, 3, 7, 1, '#4f9a3c');
      pb.rect(3, 0, 1, 4, '#3f7d30'); pb.px(3, 0, '#7fc95a');
      pb.rect(0, 4, 7, 1, '#2f6a28');
    } else {
      pb.rect(0, 0, 7, 4, C.tan); pb.rect(0, 0, 7, 1, C.sand); pb.rect(0, 3, 7, 1, C.brownL);
      pb.px(1, 1, C.brownD); pb.px(5, 1, C.brownD);
      pb.rect(0, 4, 7, 1, C.brownD);
    }
    plankCache[key] = pb.toCanvas();
    return plankCache[key];
  }

  /* Farönk a hód számára (a földön fekszik, jobb végén évgyűrűkkel) */
  function drawLog(ctx, lg, cam) {
    var x0 = Math.round(lg.x0 - cam), x1 = Math.round(lg.x1 - cam), w = x1 - x0, y = GY - 6;
    if (w < 3) return;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x0 - 1, y, w + 1, 6); ctx.fillRect(x0, y - 1, w, 8);
    ctx.fillStyle = C.brown; ctx.fillRect(x0, y, w - 1, 6);
    ctx.fillStyle = C.brownL; ctx.fillRect(x0, y, w - 1, 1);
    ctx.fillStyle = C.brownD; ctx.fillRect(x0, y + 5, w - 1, 1);
    for (var i = 1; i < w - 5; i += 3) ctx.fillRect(x0 + i, y + 2 + (i % 2), 2, 1);
    if (lg.bit) { ctx.fillStyle = C.sand; ctx.fillRect(x0, y + 1, 1, 4); ctx.fillStyle = C.tan; ctx.fillRect(x0 + 1, y + 2, 1, 2); }
    // a vágott vég: évgyűrűk
    ctx.fillStyle = C.ink; ctx.fillRect(x1 - 3, y - 1, 5, 8); ctx.fillRect(x1 - 4, y, 7, 6);
    ctx.fillStyle = C.sand; ctx.fillRect(x1 - 2, y, 3, 6); ctx.fillRect(x1 - 3, y + 1, 5, 4);
    ctx.fillStyle = C.tan; ctx.fillRect(x1 - 2, y + 1, 3, 1); ctx.fillRect(x1 - 2, y + 4, 3, 1); ctx.fillRect(x1 - 3, y + 2, 1, 2); ctx.fillRect(x1 + 1, y + 2, 1, 2);
    ctx.fillStyle = C.brownL; ctx.fillRect(x1 - 1, y + 2, 1, 2);
  }

  /* Bambuszrúd (a panda rúdugrásához): (x, y) a letűzés helye, L a hossza. Amíg a panda tartja,
     a vége a kezében van, és előre hajlik (ahogy a rúdugrásnál); elengedve egyenes, ang irányszöggel. */
  function drawPole(ctx, pl, cam) {
    var ex, ey;
    if (pl.held) { ex = pl.hx; ey = pl.hy; } else { ex = pl.x + Math.cos(pl.ang) * pl.L; ey = pl.y + Math.sin(pl.ang) * pl.L; }
    var dx = ex - pl.x, dy = ey - pl.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var b = pl.held ? Math.sqrt(Math.max(0, pl.L * pl.L - d * d)) * 0.3 : 0;
    var nx = -dy / d, ny = dx / d;
    if (nx < 0) { nx = -nx; ny = -ny; }                    // előre (a menetirányba) hajlik
    var qx = (pl.x + ex) / 2 + nx * b * 2, qy = (pl.y + ey) / 2 + ny * b * 2;
    var n = Math.ceil(pl.L * 1.3), pass, i;
    for (pass = 0; pass < 2; pass++) {
      for (i = 0; i <= n; i++) {
        var s = i / n, a = (1 - s) * (1 - s), m = 2 * (1 - s) * s, c = s * s;
        var x = Math.round(a * pl.x + m * qx + c * ex - cam), y = Math.round(a * pl.y + m * qy + c * ey);
        if (pass === 0) { ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, 3, 3); }
        else {
          var k = Math.round(s * pl.L) % 8;
          ctx.fillStyle = k === 0 ? '#3f7d30' : (k < 4 ? '#8fd463' : '#6db84a');
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function Gap(x, item, ch) {
    this.type = 'gap'; this.item = item;
    this.x = x; this.w = 36; this.right = x + this.w;
    this.stopX = x - 9;
    this.planks = [];     // {x, y, ty, v, landed} – repülő deszkánál: fly, sx, sy, tx, ft, T, arc
    this.broken = null;   // {a: szög, v}
    this.extra = [];
    this.sep = item.w.szo.indexOf(' ') >= 0; // különírás?
    var id = ch && ch.id;
    this.bamboo = id === 'panda';
    // a hódnak mindig ott a farönk (különírásnál is, hogy ne árulja el a választ)
    if (id === 'beaver') { this.log = { x0: x - 17, x1: x - 3, bit: false }; this.stopX = x - 27; }
    this.pole = null;
  }
  Gap.prototype.gapRect = function () { return { x: this.x, w: this.w }; };
  Gap.prototype.update = function (dt, g) {
    for (var i = 0; i < this.planks.length; i++) {
      var p = this.planks[i];
      if (p.landed) continue;
      if (p.fly) {
        // kirágott deszka: ívben repül a helyére
        p.ft += dt;
        var k = Math.min(1, p.ft / p.T);
        p.x = HT.lerp(p.sx, p.tx, k); p.y = HT.lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * p.arc;
        if (k < 1) continue;
      } else {
        p.v += 900 * dt; p.y += p.v * dt;
        if (p.y < p.ty) continue;
      }
      p.y = p.ty; p.landed = true;
      Audio.play('plank', p.i);
      g.fx.burst(p.x + 3, p.ty + 2, 3, 'dust', { angle: -Math.PI / 2, spread: 2, speed: 18, g: 0, life: 0.35 });
    }
    if (this.broken) {
      var b = this.broken;
      b.v += 7 * dt; b.a += b.v * dt;
      if (b.a > 1.25) { b.a = 1.25; b.v = -b.v * 0.35; if (Math.abs(b.v) < 0.2) b.v = 0; }
    }
    var pl = this.pole;
    if (pl) {
      if (pl.held && g.hero) {
        pl.hx = g.hero.x + 5; pl.hy = g.hero.y - 13;           // a panda keze
        pl.ang = Math.atan2(pl.hy - pl.y, pl.hx - pl.x);
      } else if (!pl.held) {
        // elengedve visszadől, és nekidől az innenső partnak
        pl.ang += (pl.rest - pl.ang) * Math.min(1, dt * 7);
        if (!pl.clack && Math.abs(pl.rest - pl.ang) < 0.05) { pl.clack = true; Audio.play('plank', 0); }
      }
    }
  };
  Gap.prototype.drawBack = function (ctx, cam, t) {
    var x0 = Math.round(this.x - cam);
    var pk = plank(this.bamboo);
    var anyBridge = this.planks.length > 0;
    if (this.log) drawLog(ctx, this.log, cam);
    if (this.pole) drawPole(ctx, this.pole, cam);
    if (anyBridge) {
      // korlát oszlopok
      ctx.fillStyle = C.ink;
      ctx.fillRect(x0 - 5, GY - 13, 4, 14); ctx.fillRect(x0 + this.w + 1, GY - 13, 4, 14);
      ctx.fillStyle = this.bamboo ? '#6db84a' : C.brown;
      ctx.fillRect(x0 - 4, GY - 12, 2, 12); ctx.fillRect(x0 + this.w + 2, GY - 12, 2, 12);
      if (this.bamboo) { ctx.fillStyle = '#3f7d30'; ctx.fillRect(x0 - 4, GY - 7, 2, 1); ctx.fillRect(x0 + this.w + 2, GY - 7, 2, 1); }
    }
    if (this.broken) {
      var a = this.broken.a, half = this.planks.length / 2;
      for (var i = 0; i < this.planks.length; i++) {
        var left = i < half;
        var k = left ? i : this.planks.length - 1 - i;
        var d = k * 6 + 3;
        var px = left ? this.x + Math.cos(a) * d : this.right - Math.cos(a) * d;
        var py = GY + Math.sin(a) * d;
        ctx.drawImage(pk, Math.round(px - cam - 3), Math.round(py));
      }
      // lógó kötél
      ctx.fillStyle = C.brownD;
      for (var s = 0; s < 18; s++) {
        var aa = a * 0.9;
        ctx.fillRect(Math.round(this.x - cam + Math.cos(aa) * s), Math.round(GY - 9 + Math.sin(aa) * s + 9 * (s / 18)), 1, 1);
        ctx.fillRect(Math.round(this.right - cam - Math.cos(aa) * s), Math.round(GY - 9 + Math.sin(aa) * s + 9 * (s / 18)), 1, 1);
      }
    } else {
      for (i = 0; i < this.planks.length; i++) {
        var p = this.planks[i];
        ctx.drawImage(pk, Math.round(p.x - cam), Math.round(p.y));
      }
      if (anyBridge && this.planks.every(function (q) { return q.landed; })) {
        ctx.fillStyle = this.bamboo ? '#3f7d30' : C.brownD;
        for (var r = 0; r <= this.w + 6; r++) {
          var sag = Math.sin(r / (this.w + 6) * Math.PI) * 3;
          ctx.fillRect(x0 - 3 + r, Math.round(GY - 10 + sag), 1, 1);
        }
      }
    }
  };
  Gap.prototype.drawFront = function () { };
  Gap.prototype.solids = function () { return this.extra; };

  Gap.prototype.buildPlanks = function (fast) {
    var n = 6;
    for (var i = 0; i < n; i++) {
      this.planks.push({ i: i, x: this.x + i * 6, y: GY - 40 - i * (fast ? 4 : 14), ty: GY, v: 0, landed: false });
    }
  };
  Gap.prototype.planksDone = function () { return this.planks.every(function (p) { return p.landed; }); };

  /* A hód a farönkből rágja ki a deszkákat, egyenként a helyükre röpíti őket */
  Gap.prototype.gnaw = function* (g, fast) {
    var h = g.hero, lg = this.log, n = 6;
    var per = (lg.x1 - lg.x0) / n;
    for (var i = 0; i < n; i++) {
      h.act = 'gnaw';
      for (var b = 0; b < (fast ? 2 : 3); b++) {
        Audio.play('gnaw');
        var m = h.headPos(8, 1);
        g.fx.burst(m.x, m.y, 4, 'pixel', { cols: [C.tan, C.sand, C.brownL], angle: -Math.PI / 2 - 0.5, spread: 1.8, speed: 55, g: 320, life: 0.5 });
        yield* wait(fast ? 0.06 : 0.1);
      }
      lg.x0 += per; lg.bit = true;
      this.planks.push({ i: i, fly: true, sx: lg.x0 - 2, sy: GY - 9, x: lg.x0 - 2, y: GY - 9, tx: this.x + i * 6, ty: GY,
        ft: 0, T: fast ? 0.28 : 0.4, arc: 16 + i * 2, landed: false });
      // utánalép a rönknek
      var tx = Math.min(h.x + per, this.x - 12);
      h.act = null; h.vx = 30;
      yield* until(function () { return h.x >= tx; }, 0.5);
      h.vx = 0;
    }
    h.act = null;
    var self = this;
    yield* until(function () { return self.planksDone(); }, 3);
  };

  /* A vidra beugrik, átússza az árkot, kimászik és megrázza magát */
  Gap.prototype.swim = function* (g) {
    var h = g.hero, self = this, WY = HT.WATER_Y;
    h.mode = 'swim';                      // így a játék nem kezeli "elsüllyedésként"
    Audio.play('jump');
    h.jumpTo(this.x + 10, 12, WY + 9);
    yield* until(function () { return h.vy > 0 && h.y >= WY + 2; }, 2);
    Audio.play('splash');
    g.fx.burst(h.x, WY, 14, 'pixel', { cols: [C.waterL, C.white, C.water], angle: -Math.PI / 2, spread: 1.4, speed: 90, g: 380, life: 0.7 });
    var x0 = h.x, y0 = h.y, x1 = this.right - 9, sy = WY + 9, sp = 0;
    h.vy = 0; h.onGround = true; h.vx = 45;
    // a merülésből fokozatosan ér le az úszási mélységbe (nem ugrik oda egy képkocka alatt)
    yield* drive(g, 1.4, function (k) { return { x: HT.lerp(x0, x1, k), y: HT.lerp(y0, sy, HT.easeInOut(Math.min(1, k * 5))) + Math.sin(k * 16) * 0.7 }; }, {
      each: function (k, t, dt) {
        h.phase = (t * 2.4) % 1;
        if (Math.random() < 0.3) g.fx.add({ x: h.x - 5, y: WY + 1, vx: -14, vy: -6, g: 30, life: 0.35, kind: 'pixel', col: C.white });
        sp -= dt; if (sp <= 0) { sp = 0.32; Audio.play('swim'); }
      }
    });
    // kimászik a túlsó partra
    h.onGround = false;
    Audio.play('jump');
    g.fx.burst(h.x, WY, 8, 'pixel', { cols: [C.waterL, C.white], angle: -Math.PI / 2, spread: 1.2, speed: 70, g: 380, life: 0.6 });
    h.jumpTo(this.right + 12, 34, GY);
    yield* until(function () { return h.onGround; }, 2);
    h.mode = 'normal'; h.vx = 0;
    // megrázza magát
    Audio.play('drip');
    g.fx.burst(h.x, h.y - 10, 16, 'pixel', { cols: [C.waterL, C.white, C.water], speed: 65, g: 260, life: 0.6 });
    count('jump');
    g.praise(this.right + 10, 'Átúsztad!');
    yield* wait(0.35);
  };

  /* A panda bambuszrúddal ugrik át: a rúd az árok közepére támaszkodik, a végén visszadől */
  Gap.prototype.vault = function* (g) {
    var h = g.hero, self = this;
    var P = { x: this.x + 15, y: HT.WATER_Y + 2 }, L = 58;
    this.pole = { x: P.x, y: P.y, L: L, ang: -2, held: true, rest: Math.atan2(GY - P.y, this.x - 1 - P.x), clack: false };
    this.update(0, g);
    Audio.play('magic');
    g.fx.burst(h.x + 5, h.y - 14, 8, 'spark', { cols: [C.greenL, C.white, C.yellow], speed: 35, g: 0, life: 0.5 });
    yield* wait(0.4);
    Audio.play('jump');
    h.jumpTo(this.right + 16, 46, GY);
    g.fx.burst(h.x, GY - 1, 4, 'dust', { angle: Math.PI, spread: 1, speed: 30, g: 0, life: 0.4 });
    // amíg a rúd elér a kezéig, tartja; utána elengedi
    yield* until(function () {
      var dx = h.x + 5 - P.x, dy = h.y - 13 - P.y;
      return dx * dx + dy * dy > L * L || h.vy > 0;
    }, 2);
    this.pole.held = false;
    g.fx.burst(h.x, h.y - 14, 6, 'spark', { cols: [C.yellow, C.white], speed: 30, g: 0, life: 0.6 });
    yield* until(function () { return h.onGround; }, 3);
    count('jump');
    g.praise(this.right + 10, 'Rúdugrás!');
  };

  /* A tigris nekikészül, morog, aztán bukfencet vetve ugrik át az árkon */
  Gap.prototype.tigerFlip = function* (g) {
    var h = g.hero;
    h.mode = 'crouch'; Audio.play('roar');
    yield* wait(0.55);
    h.mode = 'normal';
    Audio.play('jump');
    var T = h.jumpTo(this.right + 30, 46, GY), t = 0;
    g.fx.burst(h.x, h.y - 1, 8, 'dust', { angle: Math.PI, spread: 1, speed: 30, g: 0, life: 0.4 });
    h.spinY = 11;                                            // a test közepe körül fordul
    while (!h.onGround && t < 3) {
      t += (yield);
      var k = Math.min(1, t / (T * 0.8));
      h.spin = HT.easeInOut(k) * Math.PI * 2;
      h.tuck = k < 1 ? 0.1 : 0;                               // összegömbölyödve pörög
      if (k < 1 && Math.random() < 0.4) g.fx.add({ x: h.x + HT.rand(-6, 6), y: h.y - 11 + HT.rand(-6, 6), vx: 0, vy: 0, life: 0.4, kind: 'spark', col: HT.pick([C.yellow, C.orange, C.white]) });
    }
    h.spin = 0; h.tuck = 0;
    count('jump');
    g.praise(this.right + 10, 'Tigrisbukfenc!');
  };

  Gap.prototype.success = function* (g) {
    var h = g.hero, self = this, id = h.ch.id;
    if (this.sep) {
      // különírás: nagy ugrás az árok fölött
      if (id === 'otter') return yield* this.swim(g);
      if (id === 'panda') return yield* this.vault(g);
      if (id === 'tiger') return yield* this.tigerFlip(g);
      var peak = 32, tx = this.right + 16, text = h.ch.fly ? 'Átrepülted!' : 'Átugrottad!';
      if (this.log) {
        // a hód felugrik a rönkre, onnan rugaszkodik el
        this.extra.push({ x0: this.log.x0, x1: this.log.x1, top: GY - 6 });
        Audio.play('jump');
        h.jumpTo((this.log.x0 + this.log.x1) / 2 + 2, 10, GY - 6);
        yield* until(function () { return h.onGround; }, 2);
        yield* wait(0.08);
      } else yield* wait(0.15);
      Audio.play('jump');
      h.jumpTo(tx, peak, GY);
      this.extra.length = 0;
      g.fx.burst(h.x, h.y - 1, 4, 'dust', { angle: Math.PI, spread: 1, speed: 30, g: 0, life: 0.4 });
      yield* until(function () { return h.vy > 0; }, 2);
      g.fx.burst(h.x, h.y - 14, 6, 'spark', { cols: [C.yellow, C.white], speed: 30, g: 0, life: 0.6 });
      yield* until(function () { return h.onGround; }, 2);
      count('jump');
      g.praise(this.right + 10, text);
    } else {
      // egybeírás: híd épül (a hód maga rágja ki a deszkákat)
      if (this.log) yield* this.gnaw(g, false);
      else {
        this.buildPlanks(false);
        yield* until(function () { return self.planksDone(); }, 3);
      }
      this.extra.push({ x0: this.x - 1, x1: this.right + 1, top: GY });
      Audio.play('magic');
      g.fx.burst(this.x + this.w / 2, GY - 4, 14, 'spark', { cols: [C.yellow, C.white, C.cyan], speed: 50, g: 0, life: 0.8, jx: this.w });
      count('bridge');
      g.praise(this.x + this.w / 2, this.log ? 'Hódhíd épült!' : this.bamboo ? 'Bambuszhíd épült!' : 'Híd épült!');
      yield* wait(0.25);
    }
  };

  Gap.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    if (this.sep) {
      // nem elég nagy ugrás
      Audio.play('jump');
      h.jumpTo(this.x + this.w * 0.55, 14, GY + 30);
    } else {
      // elkezd épülni a híd (a hód kapkodva rágja), de középen leszakad
      if (this.log) yield* this.gnaw(g, true);
      else {
        this.buildPlanks(true);
        yield* until(function () { return self.planksDone(); }, 3);
      }
      this.extra.push({ x0: this.x - 1, x1: this.right + 1, top: GY });
      h.vx = 55;
      yield* until(function () { return h.x >= self.x + 8; }, 3);
      this.extra.length = 0;
      this.broken = { a: 0, v: 0 };
      Audio.play('crack');
      g.shake(2, 0.3);
      var cols = this.bamboo ? ['#7fc95a', '#4f9a3c', '#b5e68a'] : [C.tan, C.brownL, C.brownD];
      g.fx.burst(this.x + this.w / 2, GY, 10, 'pixel', { cols: cols, speed: 60, g: 300, life: 0.8 });
      h.vx = 20;
    }
    h.mode = 'normal';
    yield* until(function () { return h.y > HT.WATER_Y + 2; }, 3);
    h.vx = 0;
    // a csobbanást a játék kezeli (közös minden vízbe eséshez)
    yield* until(function () { return h.mode === 'sunk'; }, 2);
    yield* wait(0.9);
  };

  /* =====================================================================
     PACNI – j vagy ly (a tintapaca, aki pillangóvá változik)
     A polippal nem bír: a tintája lepereg róla – inkább összebarátkoznak.
     ===================================================================== */
  var PC = { body: '#3d3fa3', light: '#5d63d8', hi: '#a6acff', dark: '#2a2a78' };
  function drawPacniPB(pb, sq, look, mood, t) {
    pb.clear();
    var cx = pb.w / 2, base = pb.h - 2;
    var rx = 7.5 * (1 + sq * 0.35), ry = 6.5 * (1 - sq * 0.45);
    var cy = base - ry;
    pb.ellipse(cx, cy, rx, ry, PC.body);
    pb.rect(Math.round(cx - rx + 1), Math.round(base - 2), Math.round(rx * 2 - 2), 2, PC.body);
    // csöppek (lábak)
    pb.rect(Math.round(cx - 5), base, 2, 1, PC.body); pb.rect(Math.round(cx + 3), base, 2, 1, PC.body); pb.px(Math.round(cx), base, PC.body);
    // fény
    pb.ellipseOver(cx - rx * 0.3, cy - ry * 0.35, rx * 0.55, ry * 0.45, PC.light);
    pb.px(Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.55), PC.hi);
    pb.px(Math.round(cx - rx * 0.5) + 1, Math.round(cy - ry * 0.65), PC.hi);
    pb.px(Math.round(cx - rx * 0.6), Math.round(cy - ry * 0.3), C.white);
    // szemek
    if (sq < 0.7) {
      var ey = Math.round(cy - ry * 0.25), lx = Math.round(look);
      for (var e = 0; e < 2; e++) {
        var ex = Math.round(cx - 4 + e * 5);
        pb.rect(ex, ey - 1, 3, 4, C.white);
        if (mood === 'laugh') { pb.rect(ex, ey + 1, 3, 1, C.ink); pb.px(ex + 1, ey, C.ink); pb.rect(ex, ey - 1, 3, 2, PC.body); pb.px(ex, ey + 1, PC.body); pb.px(ex + 2, ey + 1, PC.body); pb.px(ex + 1, ey, C.white); pb.px(ex + 1, ey + 1, C.ink); }
        else if (mood === 'love') { pb.rect(ex, ey - 1, 3, 4, PC.body); pb.px(ex, ey + 1, C.white); pb.px(ex + 1, ey, C.white); pb.px(ex + 2, ey + 1, C.white); }
        else pb.rect(ex + (lx < 0 ? 0 : 1), ey + 1, 2, 2, C.ink);
      }
      // száj
      var my = ey + 4;
      if (mood === 'laugh') { pb.rect(Math.round(cx - 2), my, 4, 2, C.ink); pb.px(Math.round(cx), my + 1, C.pink); }
      else if (mood === 'worry') { pb.px(Math.round(cx - 1), my + 1, C.ink); pb.px(Math.round(cx), my, C.ink); pb.px(Math.round(cx + 1), my + 1, C.ink); }
      else { pb.px(Math.round(cx - 2), my, C.ink); pb.rect(Math.round(cx - 1), my + 1, 2, 1, C.ink); pb.px(Math.round(cx + 1), my, C.ink); }
      if (mood === 'love') { pb.px(Math.round(cx - 5), my - 1, C.pink); pb.px(Math.round(cx + 4), my - 1, C.pink); }
    }
    pb.outline(C.ink);
    return pb.flush();
  }

  function drawButterfly(ctx, x, y, t, col) {
    var f = Math.floor(t * 12) % 2;
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = C.ink;
    ctx.fillRect(x, y - 1, 1, 5);
    if (f) {
      ctx.fillStyle = col; ctx.fillRect(x - 3, y - 2, 3, 3); ctx.fillRect(x + 1, y - 2, 3, 3);
      ctx.fillStyle = C.yellow; ctx.fillRect(x - 2, y + 1, 2, 2); ctx.fillRect(x + 1, y + 1, 2, 2);
      ctx.fillStyle = C.white; ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1);
    } else {
      ctx.fillStyle = col; ctx.fillRect(x - 1, y - 3, 1, 4); ctx.fillRect(x + 1, y - 3, 1, 4);
      ctx.fillStyle = C.yellow; ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  HT.drawButterfly = drawButterfly;

  function Pacni(x, item) {
    this.type = 'pacni'; this.item = item;
    this.x = x; this.w = 18; this.right = x + this.w;
    this.stopX = x - 34;
    this.pb = new HT.PB(26, 20);
    this.px = x + 9; this.py = GY; this.vy = 0; this.vx = 0; this.air = false;
    this.sq = 0; this.mood = 'idle'; this.gone = false; this.t = Math.random() * 3;
    this.fly = null; this.extra = [];
  }
  Pacni.prototype.update = function (dt, g) {
    this.t += dt;
    if (this.air) {
      this.vy += 700 * dt; this.px += this.vx * dt; this.py += this.vy * dt;
      if (this.py >= GY) { this.py = GY; this.air = false; this.vx = 0; this.vy = 0; this.sq = 0.6; }
    }
    if (!this.air && !this.squashed) {
      var target = this.mood === 'laugh' ? 0.25 + Math.sin(this.t * 22) * 0.25 : Math.max(0, Math.sin(this.t * 5)) * 0.18;
      this.sq += (target - this.sq) * Math.min(1, dt * 12);
    }
    if (this.fly) {
      var f = this.fly;
      f.t += dt; f.x += 26 * dt; f.y = f.y0 - f.t * 22 + Math.sin(f.t * 5) * 6;
    }
  };
  Pacni.prototype.drawBack = function (ctx, cam, t) {
    if (!this.gone) {
      var look = (HT.game && HT.game.hero.x < this.px) ? -1 : 1;
      var cv = drawPacniPB(this.pb, this.squashed ? 0.95 : this.sq, look, this.mood, this.t);
      ctx.drawImage(cv, Math.round(this.px - cam - 13), Math.round(this.py - 20));
    }
  };
  Pacni.prototype.drawFront = function (ctx, cam, t) {
    if (this.fly) drawButterfly(ctx, this.fly.x - cam, this.fly.y, this.fly.t, C.pink);
  };
  Pacni.prototype.solids = function () { return this.extra; };

  /* Pacni pillangóvá változik */
  Pacni.prototype.toButterfly = function (g) {
    this.gone = true;
    Audio.play('magic');
    g.fx.burst(this.px, GY - 6, 16, 'spark', { cols: [C.pink, C.yellow, C.white, C.lilac], speed: 50, g: 0, life: 0.9 });
    this.fly = { x: this.px, y0: GY - 8, y: GY - 8, t: 0 };
    count('pacni');
  };

  Pacni.prototype.success = function* (g) {
    var h = g.hero, self = this, id = h.ch.id;
    if (id === 'octopus') return yield* this.befriend(g);
    this.mood = 'worry';
    if (id === 'cat') {
      // a cica lelapul, riszál, aztán lecsap (csilingel a csengője)
      h.mode = 'crouch'; Audio.play('bell');
      yield* wait(0.55);
      h.mode = 'normal';
    } else yield* wait(0.15);
    Audio.play('jump');
    this.extra.push({ x0: this.px - 6, x1: this.px + 6, top: GY - 11 });
    h.jumpTo(this.px, id === 'cat' ? 34 : 26, GY - 11);
    yield* until(function () { return h.onGround; }, 2);
    // taposás
    this.extra.length = 0;
    this.squashed = true;
    Audio.play('stomp');
    g.fx.burst(this.px, GY - 4, 12, 'pixel', { cols: [PC.body, PC.light, C.indigo], speed: 70, g: 300, life: 0.6 });
    h.jump(210, 70);
    yield* wait(0.18);
    this.toButterfly(g);
    g.praise(this.px, 'Pillangó lett!');
    yield* until(function () { return h.onGround; }, 2);
    if (id === 'cat') {
      // ...és még utánakap a pillangónak
      h.act = 'reach'; Audio.play('bell');
      h.jump(170, 25);
      g.pop.add('Csiling!', h.x + 6, h.y - 30, C.yellow, 1, 0.9);
      yield* until(function () { return h.onGround; }, 2);
      h.act = null;
    }
  };

  /* Polip: a tinta lepereg róla, visszaküld egy tinta-szívecskét, pacsi, és Pacni örömében pillangó lesz */
  Pacni.prototype.befriend = function* (g) {
    var h = g.hero, self = this;
    this.mood = 'laugh';
    yield* wait(0.35);
    this.mood = 'idle';
    this.air = true; this.vy = -200; this.vx = (h.x + 17 - this.px) / 0.57;
    Audio.play('boing');
    yield* until(function () { return !self.air; }, 2);
    Audio.play('ink');
    g.fx.burst(h.x + 6, h.y - 14, 16, 'pixel', { cols: [PC.body, PC.dark, PC.light], angle: -Math.PI / 2, spread: 2.4, speed: 70, g: 320, life: 0.8 });
    h.expr = 'happy'; h.mouth = 'open';
    this.mood = 'worry';
    g.pop.add('Rajtam nem fog a tinta!', h.x + 2, h.y - 38, C.white, 1, 1.2);
    yield* wait(0.65);
    Audio.play('squirt');
    g.fx.add({ x: h.x + 8, y: h.y - 14, vx: 22, vy: -8, g: 0, life: 0.6, kind: 'heart', col: PC.body });
    yield* wait(0.45);
    this.mood = 'love';
    Audio.play('magic');
    g.fx.burst(this.px, GY - 18, 6, 'heart', { cols: [C.pink, C.pinkL, '#ff5f8a'], angle: -Math.PI / 2, spread: 1.6, speed: 25, g: -15, life: 1.3 });
    yield* wait(0.45);
    // pacsi!
    h.act = 'wave'; h.expr = null; h.mouth = null;
    this.air = true; this.vy = -175; this.vx = -6;
    Audio.play('boing');
    yield* until(function () { return self.vy > -25; }, 1);
    Audio.play('coin');
    g.fx.burst(this.px - 5, this.py - 15, 8, 'star', { cols: [C.yellow, C.white], speed: 40, g: 0, life: 0.5 });
    g.pop.add('Pacsi!', this.px - 4, GY - 48, C.yellow, 1, 1);
    yield* until(function () { return !self.air; }, 1);
    h.act = null;
    yield* wait(0.25);
    this.toButterfly(g);
    g.praise(this.px, 'Barátok lettetek!');
    yield* wait(0.4);
  };

  Pacni.prototype.fail = function* (g) {
    var h = g.hero, self = this, octo = h.ch.id === 'octopus';
    this.mood = 'laugh';
    yield* wait(0.35);
    this.mood = 'idle';
    // ráugrik a hősre
    this.air = true; this.vy = -230; this.vx = (h.x + 4 - this.px) / 0.6;
    Audio.play('boing');
    yield* until(function () { return self.px <= h.x + 8 && self.py > GY - 30; }, 2);
    Audio.play('ink');
    this.vx = 70; this.vy = -160;
    if (octo) {
      // a tinta lepereg róla, de a polip megijed, és a saját tintafelhőjébe gabalyodik
      g.fx.burst(h.x + 4, h.y - 16, 12, 'pixel', { cols: [PC.body, PC.dark], angle: -Math.PI / 2, spread: 2.4, speed: 70, g: 300, life: 0.7 });
      h.expr = 'wide'; h.mouth = 'o';
      yield* wait(0.25);
      Audio.play('squirt');
      for (var i = 0; i < 16; i++) {
        g.fx.add({ x: h.x + HT.rand(-9, 9), y: h.y - HT.rand(3, 22), vx: HT.rand(-16, 16), vy: HT.rand(-12, 4), g: -6, drag: 1.5,
          life: HT.rand(0.9, 1.7), kind: 'smoke', size: HT.randi(1, 3), col: HT.pick([PC.dark, PC.body, C.night]) });
      }
      h.ink = 6;
      yield* knockSit(g, -40, 100);
    } else {
      h.ink = 6;
      g.fx.burst(h.x, h.y - 16, 22, 'pixel', { cols: [PC.body, PC.dark, PC.light], speed: 80, g: 260, life: 0.8 });
      yield* knockSit(g, -55, 120);
    }
    this.mood = 'laugh';
    yield* wait(0.5);
  };

  /* =====================================================================
     CINEGE – hosszú vagy rövid magánhangzó (le kell hajolni)
     ===================================================================== */
  function drawBirdPB(pb, flap, mood) {
    pb.clear();
    var cx = 9, cy = 8;
    // farok
    pb.rect(cx + 4, cy - 1, 4, 2, '#5f7aa8'); pb.px(cx + 8, cy - 2, '#5f7aa8');
    // test
    pb.ellipse(cx, cy, 5.5, 4.2, '#a7c25a');
    pb.ellipseOver(cx - 0.5, cy + 1.6, 4.5, 2.6, '#ffd84a');
    pb.rect(cx - 2, cy - 1, 1, 4, C.ink); // fekete nyakkendő-csík
    // fej
    pb.disc(cx - 4, cy - 2.5, 3.2, C.ink);
    pb.ellipse(cx - 4.2, cy - 1.6, 1.8, 1.2, C.white);
    pb.px(cx - 5, cy - 4, C.white); // szem fénye
    // csőr
    pb.rect(cx - 8, cy - 2, 2, 1, '#6b6b7a');
    // szárny
    var wc = '#6f8ec4';
    if (flap === 0) { pb.rect(cx - 1, cy - 6, 5, 4, wc); pb.rect(cx, cy - 8, 3, 2, wc); pb.px(cx + 1, cy - 8, '#9fb8e6'); }
    else if (flap === 1) { pb.rect(cx - 1, cy - 2, 6, 3, wc); pb.px(cx, cy - 2, '#9fb8e6'); }
    else { pb.rect(cx - 1, cy, 5, 3, wc); pb.rect(cx, cy + 3, 3, 2, wc); }
    if (mood === 'dizzy') { pb.px(cx - 5, cy - 4, C.ink); pb.px(cx - 4, cy - 3, C.white); }
    pb.outline(C.ink);
    return pb.flush();
  }

  function Bird(x, item) {
    this.type = 'bird'; this.item = item;
    this.x = x; this.w = 18; this.right = x + 18;
    this.stopX = x - 52;
    this.bx = x + 9; this.by = GY - 28; this.t = Math.random() * 3;
    this.vx = 0; this.vy = 0; this.mood = 'idle'; this.spin = 0;
    this.pb = new HT.PB(22, 18); this.extra = [];
  }
  Bird.prototype.update = function (dt) {
    this.t += dt;
    this.bx += this.vx * dt; this.by += this.vy * dt;
    if (this.mood === 'idle') this.by = GY - 28 + Math.sin(this.t * 3) * 1.5;
    if (this.mood === 'swoop') this.by += (GY - 28 - this.by) * Math.min(1, dt * 8);
  };
  Bird.prototype.drawBack = function () { };
  Bird.prototype.drawFront = function (ctx, cam) {
    var fr = Math.floor(this.t * (this.mood === 'swoop' ? 22 : 14)) % 4;
    var flap = [0, 1, 2, 1][fr];
    if (this.mood === 'swoop') flap = fr % 2 ? 1 : 2;
    var cv = drawBirdPB(this.pb, flap, this.mood);
    var x = Math.round(this.bx - cam - 11), y = Math.round(this.by - 9);
    if (this.mood === 'dizzy' && Math.floor(this.t * 8) % 2) { ctx.save(); ctx.translate(x + 22, y); ctx.scale(-1, 1); ctx.drawImage(cv, 0, 0); ctx.restore(); }
    else ctx.drawImage(cv, x, y);
  };
  Bird.prototype.solids = function () { return this.extra; };

  Bird.prototype.success = function* (g) {
    var h = g.hero, self = this;
    h.mode = 'crouch';
    Audio.play('crouch');
    if (h.ch.id === 'cat') Audio.play('bell');
    yield* wait(0.3);
    this.mood = 'swoop'; this.vx = -150;
    Audio.play('chirp');
    yield* until(function () { return self.bx < h.x + 20; }, 2);
    Audio.play('whoosh');
    yield* until(function () { return self.bx < h.x - 10; }, 2);
    g.fx.burst(h.x, h.y - 26, 3, 'feather', { cols: [C.white, '#a7c25a'], speed: 20, g: 30, life: 1.2 });
    yield* wait(0.2);
    h.mode = 'normal';
    count('bird');
    g.praise(h.x + 10, 'Ügyes bújás!');
    yield* wait(0.1);
  };

  Bird.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    this.mood = 'swoop'; this.vx = -140;
    Audio.play('chirp');
    yield* until(function () { return self.bx < h.x + 9; }, 2);
    Audio.play('bonk'); Audio.play('feather');
    g.fx.burst(h.x + 4, h.y - 24, 10, 'feather', { cols: [C.white, '#a7c25a', '#ffd84a', '#6f8ec4'], speed: 50, g: 40, life: 1.5 });
    this.mood = 'dizzy'; this.vx = 50; this.vy = -40;
    yield* knockSit(g, -60, 130);
    yield* wait(0.3);
  };

  /* =====================================================================
     LUFI / PAPÍRSÁRKÁNY – a repülők "cinegéje" (hosszú vagy rövid magánhangzó).
     A szél sodorja feléjük: le kell szállni (le kell hajolni) előle.
     Hibánál a lufi kidurran a csőrön, a papírsárkány zsinórja rátekeredik.
     ===================================================================== */
  var DRIFT_COLS = [['#ff6b6b', '#ffb3b3', '#c94f5f'], ['#5fd3e8', '#c2f2fa', '#3fa7d6'], ['#ffd866', '#fff3b0', '#d49a1f'],
    ['#c7a3ff', '#ecdfff', '#8559c9'], ['#8fe08a', '#d6f7d2', '#4f9e55']];

  function drawBalloonPB(pb, col) {
    pb.clear();
    pb.ellipse(6, 6.5, 5, 6, col[0]);
    pb.ellipseOver(4.4, 4.4, 2, 2.4, col[1]);
    pb.px(4, 3, C.white);
    pb.ellipseOver(7.6, 9.6, 2.6, 1.6, col[2]);
    D.tri(pb, 4.6, 13.8, 7.4, 13.8, 6, 11.6, col[2]);
    pb.outline(C.ink);
    return pb.flush();
  }
  function drawKitePB(pb, col) {
    pb.clear();
    var top = [10, 1], rgt = [18, 8], bot = [10, 21], lft = [2, 8], mid = [10, 8];
    var alt = col[0] === DRIFT_COLS[2][0] ? C.teal : C.yellow;
    D.poly(pb, [top, rgt, mid], col[0]); D.poly(pb, [rgt, bot, mid], alt);
    D.poly(pb, [bot, lft, mid], col[0]); D.poly(pb, [lft, top, mid], alt);
    pb.line(10, 2, 10, 20, C.brownD); pb.line(3, 8, 17, 8, C.brownD);
    pb.outline(C.ink);
    return pb.flush();
  }

  function Drift(x, item) {
    this.type = 'drift'; this.item = item;
    this.kind = Math.random() < 0.5 ? 'kite' : 'balloon';
    this.x = x; this.w = 18; this.right = x + 18;
    this.stopX = x - 52;
    this.bx = x + 9; this.by0 = GY - 34; this.by = this.by0; this.t = Math.random() * 3;
    this.vx = 0; this.vy = 0; this.mode = 'idle';     // idle | go | popped | fall
    this.targetY = null; this.tangle = false; this.str = null;
    this.col = HT.pick(DRIFT_COLS);
    this.setKind(this.kind);
    this.extra = [];
  }
  Drift.prototype.setKind = function (kind) {
    this.kind = kind;
    var pb = kind === 'kite' ? new HT.PB(21, 23) : new HT.PB(13, 16);
    this.sprite = kind === 'kite' ? drawKitePB(pb, this.col) : drawBalloonPB(pb, this.col);   // saját puffer: nem rajzolódik felül
  };
  Drift.prototype.update = function (dt) {
    this.t += dt;
    this.bx += this.vx * dt;
    if (this.mode === 'idle') this.by = this.by0 + Math.sin(this.t * 2.2) * 2;
    else if (this.mode === 'go' && this.targetY !== null) this.by += (this.targetY - this.by) * Math.min(1, dt * 7);
    else if (this.mode === 'fall') {
      this.vy += 260 * dt; this.by += this.vy * dt;
      var floor = GY - 13;
      if (this.by > floor) { this.by = floor; this.vy = 0; this.vx = 0; }
    }
    if (this.str && this.str.y + 12 < GY) { this.str.y += 24 * dt; this.str.x -= 6 * dt; }
  };
  Drift.prototype.drawBack = function () { };
  Drift.prototype.drawFront = function (ctx, cam, t) {
    var x = Math.round(this.bx - cam), y = Math.round(this.by), i, lean = this.mode === 'go' ? 0.65 : 0.12;
    ctx.fillStyle = C.ink;
    if (this.mode === 'popped') {
      // a kidurrant lufi zsinórja lassan lehullik
      var s = this.str;
      if (s) for (i = 0; i < 12; i++) ctx.fillRect(Math.round(s.x - cam + Math.sin(this.t * 4 + i * 0.5) * 1.5), Math.round(s.y + i), 1, 1);
    } else if (this.kind === 'balloon') {
      for (i = 0; i < 13; i++) ctx.fillRect(Math.round(x + i * lean + Math.sin(this.t * 3 + i * 0.45) * 1.2), y + 8 + i, 1, 1);
      ctx.drawImage(this.sprite, x - 6, y - 7);
    } else {
      // a farok masnikkal és a szabadon lógó zsinór
      for (i = 0; i < 14; i++) ctx.fillRect(Math.round(x + 1 + i * 0.8 + Math.sin(this.t * 3 + i * 0.4) * 0.8), Math.round(y + 2 + i * 0.9), 1, 1);
      for (i = 0; i < 16; i++) {
        var tx = Math.round(x + 1 + i * 1.1), ty = Math.round(y + 13 + i * 0.5 + Math.sin(this.t * 9 - i * 0.7) * 1.6);
        ctx.fillStyle = C.ink; ctx.fillRect(tx, ty, 1, 1);
        if (i % 5 === 4) { ctx.fillStyle = this.col[0]; ctx.fillRect(tx - 1, ty - 1, 3, 2); ctx.fillStyle = this.col[2]; ctx.fillRect(tx, ty - 1, 1, 2); }
      }
      ctx.drawImage(this.sprite, x - 10, y - 8);
    }
    if (this.tangle && HT.game) {
      // a zsinór a hősre tekeredik
      var h = HT.game.hero, hx = Math.round(h.x - cam), hy = Math.round(h.y - Math.round(h.hoverK));
      ctx.fillStyle = this.col[2];                              // színes zsinór, hogy a figurán is látsszon
      for (var j = 0; j < 3; j++) {
        var cy = hy - 5 - j * 4, rx = 7 - j;
        for (var a = 0; a < 22; a++) { var an = a / 22 * Math.PI * 2; ctx.fillRect(Math.round(hx + 1 + Math.cos(an) * rx), Math.round(cy + Math.sin(an) * 2.2 + Math.cos(an) * 0.8), 1, 1); }
      }
      var ex = hx - 6, ey = hy - 6, n = 14;
      for (i = 0; i <= n; i++) ctx.fillRect(Math.round(HT.lerp(ex, x, i / n)), Math.round(HT.lerp(ey, y + 2, i / n) + Math.sin(i / n * Math.PI) * 3), 1, 1);
    }
  };
  Drift.prototype.solids = function () { return this.extra; };

  Drift.prototype.success = function* (g) {
    var h = g.hero, self = this;
    h.mode = 'crouch';
    Audio.play('crouch');
    yield* wait(0.35);
    // a lehajolt (leszállt) hős fölött, a zsinórjával együtt elsuhan
    this.targetY = Math.min(this.by0, h.topY() - 17);
    this.mode = 'go'; this.vx = this.kind === 'kite' ? -150 : -115;
    Audio.play('whoosh');
    yield* until(function () { return self.bx < h.x - 16; }, 3);
    yield* wait(0.15);
    h.mode = 'normal';
    count('bird');
    g.praise(h.x + 10, this.kind === 'kite' ? 'Elsuhant fölötted!' : 'Elszállt fölötted!');
    yield* wait(0.1);
  };

  Drift.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    this.targetY = h.topY() + (this.kind === 'kite' ? 3 : 6);
    this.mode = 'go'; this.vx = -140;
    Audio.play('whoosh');
    yield* until(function () { return self.bx < h.x + 10; }, 2);
    h.expr = 'wide';
    if (this.kind === 'balloon') {
      // PUKK! – kidurran
      Audio.play('pop');
      this.mode = 'popped'; this.vx = 0;
      g.fx.burst(this.bx, this.by, 14, 'pixel', { cols: [this.col[0], this.col[2], this.col[1]], speed: 90, g: 200, life: 0.6 });
      g.fx.add({ x: this.bx, y: this.by, kind: 'ring', life: 0.3, col: C.white });
      g.pop.add('PUKK!', this.bx, this.by - 16, C.white, 1, 0.9);
      this.str = { x: this.bx, y: this.by + 8 };
      g.shake(2, 0.2);
      yield* knockSit(g, -70, 140);
    } else {
      // a papírsárkány zsinórja rátekeredik, a sárkány a földre pottyan
      Audio.play('bonk'); Audio.play('whoosh');
      this.mode = 'fall'; this.vx = 40; this.vy = -70;          // visszapattan, a hős elé pottyan
      this.tangle = true;
      if (h.ch.feathers) g.fx.burst(h.x + 2, h.y - 18, 6, 'feather', { cols: h.ch.feathers, speed: 40, g: 40, life: 1.4 });
      yield* knockSit(g, -50, 120);
    }
    yield* wait(0.3);
  };

  /* =====================================================================
     BETŰKOCKA-FAL – hasonulás (a kockák lépcsővé rendeződnek)
     A T-Rex dobbantására, a farkas üvöltésére rendeződnek; a sárkány tűzzel megolvasztja a falat.
     ===================================================================== */
  var BLOCK_COLS = [['#ff8a8a', '#ffc2c2', '#c94f5f'], ['#7fb8ff', '#c2deff', '#4b74c9'], ['#ffd866', '#fff0b3', '#d49a1f'], ['#8fe08a', '#c9f5c2', '#4f9e55'], ['#c7a3ff', '#e6d6ff', '#8559c9']];
  var blockCache = {};
  function blockSprite(letter, ci) {
    var key = letter + ci;
    if (blockCache[key]) return blockCache[key];
    var c = HT.makeCanvas(10, 10), x = c.getContext('2d');
    var col = BLOCK_COLS[ci];
    x.fillStyle = C.ink; x.fillRect(0, 0, 10, 10);
    x.fillStyle = col[0]; x.fillRect(1, 1, 8, 8);
    x.fillStyle = col[1]; x.fillRect(1, 1, 8, 1); x.fillRect(1, 1, 1, 8);
    x.fillStyle = col[2]; x.fillRect(1, 8, 8, 1); x.fillRect(8, 1, 1, 8);
    x.fillStyle = C.white; x.fillRect(2, 2, 6, 6);
    HT.Font.draw(x, letter, 5, -2, col[2], 1, { align: 'center' });
    blockCache[key] = c;
    return c;
  }

  function Wall(x, item) {
    this.type = 'wall'; this.item = item;
    this.x = x; this.w = 20; this.right = x + 20;
    this.stopX = x - 30;
    var L = 'ABCDEFGHIJKLMNOPRSTUVZ';
    this.blocks = [];
    this.cols = [[], []];
    for (var c = 0; c < 2; c++) for (var r = 0; r < 4; r++) {
      var bx = x + c * 10, by = GY - 10 - r * 10;
      var b = { x: bx, y: by, sx: bx, sy: by, tx: bx, ty: by, t: 1, d: 0, letter: L[Math.floor(Math.random() * L.length)], ci: (c + r * 2) % 5, shake: 0,
        c: c, r: r, heat: 0, m: 0 };
      this.blocks.push(b); this.cols[c].push(b);
    }
    this.extra = [{ x0: x, x1: x + 20, top: GY - 40, wall: true }];
    this.wobble = 0;
    this.melting = false; this.puddle = null;
  }
  Wall.prototype.update = function (dt, g) {
    if (this.wobble > 0) this.wobble -= dt;
    for (var i = 0; i < this.blocks.length; i++) {
      var b = this.blocks[i];
      if (b.t < 1) {
        if (b.d > 0) { b.d -= dt; continue; }
        var was = b.t;
        b.t = Math.min(1, b.t + dt / 0.38);
        var e = HT.easeInOut(b.t);
        b.x = HT.lerp(b.sx, b.tx, e);
        b.y = HT.lerp(b.sy, b.ty, e) - Math.sin(e * Math.PI) * 18;
        if (was < 1 && b.t >= 1) {
          Audio.play('block', i);
          g.fx.burst(b.x + 5, b.y + 5, 4, 'spark', { cols: [C.white, C.yellow], speed: 30, g: 0, life: 0.4 });
        }
      }
    }
  };
  Wall.prototype.drawBack = function (ctx, cam, t) {
    if (this.melting) return this.drawMelt(ctx, cam, t);
    for (var i = 0; i < this.blocks.length; i++) {
      var b = this.blocks[i];
      var sh = this.wobble > 0 ? Math.round(Math.sin(t * 50 + i) * this.wobble * 2) : 0;
      ctx.drawImage(blockSprite(b.letter, b.ci), Math.round(b.x - cam + sh), Math.round(b.y));
    }
  };
  /* Olvadó fal: oszloponként egymásra roskadó, izzó, ellapuló kockák és egy színes tócsa */
  Wall.prototype.drawMelt = function (ctx, cam, t) {
    var pd = this.puddle;
    if (pd && pd.w >= 1) {
      var pw = Math.round(pd.w), px = Math.round(this.x + 10 - cam - pw / 2);
      ctx.fillStyle = C.ink; ctx.fillRect(px - 1, GY - 2, pw + 2, 2); ctx.fillRect(px, GY - 3, pw, 1);
      for (var i = 0; i < pw; i++) {
        ctx.fillStyle = BLOCK_COLS[(Math.floor(i / 4) + pd.seed) % 5][0];
        ctx.fillRect(px + i, GY - 2, 1, 2);
      }
      ctx.fillStyle = C.white; ctx.fillRect(px + 2, GY - 2, Math.max(1, Math.round(pw / 4)), 1);
    }
    for (var c = 0; c < 2; c++) {
      var y = GY;
      for (var r = 0; r < 4; r++) {
        var b = this.cols[c][r];
        if (b.m >= 1) continue;
        var hgt = Math.max(1, Math.round(10 * (1 - b.m))), wid = 10 + Math.round(b.m * 4);
        var bx = Math.round(b.x - cam - (wid - 10) / 2);
        y -= hgt;
        ctx.drawImage(blockSprite(b.letter, b.ci), 0, 0, 10, 10, bx, y, wid, hgt);
        if (b.heat > 0) {
          ctx.globalAlpha = Math.min(0.7, b.heat * 0.7);
          ctx.fillStyle = b.heat > 0.75 ? '#ffd866' : b.heat > 0.4 ? '#ffb347' : '#e04848';
          ctx.fillRect(bx + 1, y + 1, wid - 2, Math.max(1, hgt - 2));
          ctx.globalAlpha = 1;
        }
        if (b.m > 0.1) {
          // csöpögés
          ctx.fillStyle = BLOCK_COLS[b.ci][0];
          var dl = 1 + Math.round(b.m * 2 + Math.sin(t * 6 + r + c * 3));
          ctx.fillRect(bx + 2 + ((r * 3 + c * 5) % 6), y + hgt, 1, Math.max(1, dl));
        }
      }
    }
  };
  Wall.prototype.drawFront = function () { };
  Wall.prototype.solids = function () { return this.extra; };

  /* Lépcsővé rendeződés (az alap sikerjelenet) */
  Wall.prototype.stairs = function* (g) {
    var h = g.hero, self = this;
    // piramis: oszlopmagasságok 1,2,2,2,1
    var heights = [1, 2, 2, 2, 1], targets = [];
    var x0 = this.x - 15;
    heights.forEach(function (hh, c) { for (var r = 0; r < hh; r++) targets.push({ x: x0 + c * 10, y: GY - 10 - r * 10 }); });
    // a kockák a legközelebbi célhoz
    var order = this.blocks.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    targets.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    for (var i = 0; i < order.length; i++) {
      var b = order[i];
      b.sx = b.x; b.sy = b.y; b.tx = targets[i].x; b.ty = targets[i].y; b.t = 0; b.d = i * 0.09;
    }
    this.extra = [];
    Audio.play('magic');
    yield* until(function () { return self.blocks.every(function (q) { return q.t >= 1; }); }, 4);
    heights.forEach(function (hh, c) { self.extra.push({ x0: x0 + c * 10, x1: x0 + c * 10 + 10, top: GY - hh * 10 }); });
    count('wall');
    g.praise(this.x + 10, 'Lépcső lett!');
    yield* wait(0.15);
    Audio.play('jump');
    h.jumpTo(x0 + 13, 30, GY - 20);
    yield* until(function () { return h.onGround; }, 2);
    h.vx = g.RUN;
    yield* until(function () { return h.x > x0 + 50; }, 3);
  };

  /* A sárkány tűzzel megolvasztja a falat; a betűk elszállnak, a tócsa elpárolog */
  Wall.prototype.melt = function* (g) {
    var h = g.hero, self = this;
    this.melting = true;
    this.puddle = { w: 0, seed: Math.floor(Math.random() * 5) };
    this.extra = [];
    this.blocks.forEach(function (b) { b.delay = b.c * 0.25 + (3 - b.r) * 0.06 + Math.random() * 0.3; });
    h.act = 'fire';
    var t = 0, sfx = 0, done = false;
    while (!done && t < 6) {
      var dt = (yield);
      t += dt;
      if (t < 1.9) {
        var m = h.headPos(13, -2);
        for (var i = 0; i < 3; i++) {
          g.fx.add({ x: m.x + HT.rand(0, 3), y: m.y + HT.rand(-1.5, 1.5), vx: HT.rand(115, 160), vy: HT.rand(-22, 22), g: -40, drag: 1,
            life: HT.rand(0.14, 0.26), kind: 'flame' });
        }
        sfx -= dt; if (sfx <= 0) { sfx = 0.6; Audio.play('fire'); }
      } else if (h.act === 'fire') h.act = null;
      done = true;
      for (var j = 0; j < self.blocks.length; j++) {
        var b = self.blocks[j];
        if (t > b.delay) b.heat = Math.min(1, b.heat + dt * 1.6);
        if (b.heat >= 0.6 && b.m < 1) {
          var was = b.m;
          b.m = Math.min(1, b.m + dt * 1.25);
          if (Math.random() < dt * 3) g.fx.add({ x: b.x + HT.rand(1, 9), y: GY - HT.rand(4, 24), vx: HT.rand(-4, 4), vy: -18, g: -10, drag: 1, life: 0.7, kind: 'smoke', size: 0, col: '#f4f4ff' });
          if (was < 1 && b.m >= 1) {
            // a betű kiszabadul és elszáll
            g.pop.add(b.letter, b.x + 5, GY - 22 - b.r * 3, BLOCK_COLS[b.ci][0], 1, 0.9);
            Audio.play('sizzle');
            self.puddle.w = Math.min(34, self.puddle.w + 4);
          }
        }
        if (b.m < 1) done = false;
      }
    }
    h.act = null;
    count('wall');
    g.praise(this.x + 10, 'Elolvadt!');
    // a tócsa elpárolog
    var pd = this.puddle;
    while (pd.w > 0.5) {
      var dt2 = (yield);
      pd.w = Math.max(0, pd.w - dt2 * 30);
      if (Math.random() < dt2 * 12) g.fx.add({ x: this.x + 10 + HT.rand(-pd.w / 2, pd.w / 2), y: GY - 3, vx: 0, vy: -20, g: -12, drag: 1, life: 0.8, kind: 'smoke', size: 0, col: '#f4f4ff' });
    }
  };

  Wall.prototype.success = function* (g) {
    var h = g.hero, id = h.ch.id, i;
    if (id === 'dragon') return yield* this.melt(g);
    if (id === 'trex') {
      // Rexi nagyot dobbant – a kockák megugranak, és lépcsővé rendeződnek
      Audio.play('jump');
      h.jump(120, 0);
      yield* until(function () { return h.onGround; }, 2);
      Audio.play('stompBig');
      g.shake(4, 0.4);
      g.fx.burst(h.x - 4, GY - 1, 5, 'dust', { angle: Math.PI, spread: 0.8, speed: 40, g: -10, life: 0.5 });
      g.fx.burst(h.x + 4, GY - 1, 5, 'dust', { angle: 0, spread: 0.8, speed: 40, g: -10, life: 0.5 });
      g.pop.add('DÜBB!', h.x + 2, GY - 36, C.orange, 1, 0.9);
      this.wobble = 0.5;
      yield* wait(0.4);
    } else if (id === 'wolf') {
      // Vadóc felüvölt – a hanghullámoktól megremegnek, és lépcsővé rendeződnek
      h.act = 'howl';
      Audio.play('howl');
      g.pop.add('Aúúú!', h.x + 4, GY - 44, C.lilac, 1, 1.1);
      for (i = 0; i < 5; i++) {
        var m = h.headPos(6, -5);
        g.fx.add({ x: m.x + 4, y: m.y, vx: 55, vy: -4, g: 0, life: 0.7, kind: 'ring', col: C.white });
        if (i === 3) this.wobble = 0.6;
        yield* wait(0.2);
      }
      h.act = null;
    }
    yield* this.stairs(g);
  };

  Wall.prototype.fail = function* (g) {
    var h = g.hero, self = this;
    if (h.ch.id === 'dragon') {
      // tűz helyett csak füst jön ki
      h.act = 'smoke';
      Audio.play('cough');
      for (var i = 0; i < 6; i++) {
        var m = h.headPos(10, -2);
        g.fx.add({ x: m.x, y: m.y, vx: HT.rand(10, 35), vy: HT.rand(-16, -4), g: -10, drag: 1.5, life: HT.rand(0.6, 1), kind: 'smoke', size: HT.randi(1, 2) });
        yield* wait(0.1);
      }
      yield* wait(0.2);
      h.act = null;
    }
    h.vx = 70;
    yield* until(function () { return h.x + 6 >= self.x; }, 3);
    Audio.play('bonk');
    this.wobble = 0.6;
    g.fx.burst(h.x + 6, h.y - 18, 6, 'star', { cols: [C.yellow, C.white], speed: 50, g: 0, life: 0.6 });
    yield* knockSit(g, -50, 110);
  };

  /* =====================================================================
     DUPLA BOKOR – dupla mássalhangzó (dupla ugrás kell!)
     Repülők: dupla szárnycsapás; robot: rakétás dupla ugrás; sün: golyóvá gömbölyödve átgurul;
     mókus: két szökkenés a bokor tetejéig, aztán a farkával siklik le.
     ===================================================================== */
  function drawHedgePB(pb, sq, t) {
    pb.clear();
    var cx = pb.w / 2, base = pb.h - 1;
    pb.rect(cx - 2, base - 6, 4, 6, '#7a4b2a'); pb.rect(cx - 1, base - 6, 1, 6, '#9a6a3a');
    var r1 = 11 * (1 + sq * 0.12), ry1 = 10.5 * (1 - sq * 0.1);
    var r2 = 9 * (1 - sq * 0.08), ry2 = 8.8 * (1 + sq * 0.1);
    var c1 = base - 4 - ry1, c2 = c1 - ry1 - ry2 + 4;
    var sw = Math.sin(t * 2) * 0.6;
    [[cx, c1, r1, ry1], [cx + sw, c2, r2, ry2]].forEach(function (b, k) {
      pb.ellipse(b[0], b[1], b[2], b[3], C.greenD);
      pb.ellipse(b[0] - 0.8, b[1] - 0.8, b[2] - 1, b[3] - 1, C.green);
      pb.ellipseOver(b[0] - b[2] * 0.35, b[1] - b[3] * 0.4, b[2] * 0.5, b[3] * 0.38, C.greenM);
      // levél-textúra és virágok
      for (var i = 0; i < 18; i++) {
        var lx = Math.round(b[0] + (HT.hash(i * 31 + k * 7) - .5) * b[2] * 1.6);
        var ly = Math.round(b[1] + (HT.hash(i * 17 + k * 3) - .5) * b[3] * 1.6);
        if (pb.get(lx, ly)) pb.px(lx, ly, i % 3 === 0 ? C.greenL : C.greenD);
      }
      for (var f = 0; f < 4; f++) {
        var fx = Math.round(b[0] + (HT.hash(f * 13 + k * 11 + 1) - .5) * b[2] * 1.3);
        var fy = Math.round(b[1] + (HT.hash(f * 19 + k * 5 + 2) - .5) * b[3] * 1.3);
        if (pb.get(fx, fy) && pb.get(fx + 1, fy + 1)) { pb.px(fx, fy, C.pink); pb.px(fx + 1, fy, C.pinkL); pb.px(fx, fy + 1, C.pinkL); pb.px(fx + 1, fy + 1, C.pink); }
      }
    });
    pb.outline(C.ink);
    return pb.flush();
  }

  function Hedge(x, item) {
    this.type = 'hedge'; this.item = item;
    this.x = x; this.w = 24; this.right = x + 24;
    this.stopX = x - 36;
    this.pb = new HT.PB(30, 46);
    this.sq = 0; this.sqv = 0; this.t = 0;
    this.extra = [];
  }
  Hedge.prototype.update = function (dt) {
    this.t += dt;
    // rugós rezgés
    this.sqv += (-this.sq * 160 - this.sqv * 6) * dt;
    this.sq += this.sqv * dt;
  };
  Hedge.prototype.drawBack = function (ctx, cam, t) {
    var cv = drawHedgePB(this.pb, this.sq, this.t);
    ctx.drawImage(cv, Math.round(this.x + this.w / 2 - cam - 15), GY - 46 + 1);
  };
  Hedge.prototype.drawFront = function () { };
  Hedge.prototype.solids = function () { return this.extra; };
  Hedge.prototype.leaves = function (g, n, y) {
    g.fx.burst(this.x + 12, y || GY - 30, n, 'leaf', { cols: [C.greenL, C.green, C.pink], speed: 40, g: 60, life: 1.2, jx: 14 });
  };

  /* Dupla ugrás (alap); a robot a második ugrásnál begyújtja a rakétát */
  Hedge.prototype.doubleJump = function* (g) {
    var h = g.hero, robot = h.ch.id === 'robot';
    var gr = h.g, v1 = Math.sqrt(2 * gr * 26), v2 = Math.sqrt(2 * gr * 30);
    var ta = v1 / gr, t2 = v2 / gr, td = Math.sqrt(2 * 56 / gr);
    var T = ta + t2 + td;
    var tx = this.right + 18;
    Audio.play('jump');
    h.jump(v1, (tx - h.x) / T);
    yield* until(function () { return h.vy >= -8; }, 2);
    h.vy = -v2;
    g.fx.add({ x: h.x, y: h.y + 1, kind: 'ring', life: 0.4, col: C.white });
    this.sqv = 1.5;
    if (robot) {
      h.act = 'boost';
      Audio.play('rocket');
      var bt = 0;
      while (!h.onGround && bt < 3) {
        var dt = (yield);
        bt += dt;
        if (bt < 0.45) {
          g.fx.add({ x: h.x + 1 + HT.rand(-1.5, 1.5), y: h.y + 2, vx: HT.rand(-8, 8), vy: HT.rand(60, 100), g: 0, drag: 2, life: HT.rand(0.15, 0.3), kind: 'flame' });
          if (Math.random() < 0.5) g.fx.add({ x: h.x + 1, y: h.y + 6, vx: HT.rand(-12, 12), vy: HT.rand(10, 30), g: -20, drag: 1.5, life: HT.rand(0.5, 0.8), kind: 'smoke', size: 1 });
        } else h.act = null;
      }
      h.act = null;
      count('hedge');
      g.praise(this.right, 'Rakétaugrás!');
      return;
    }
    Audio.play('djump');
    h.tuck = 0.32;
    g.fx.burst(h.x, h.y, 8, 'spark', { cols: [C.yellow, C.white, C.cyan], speed: 40, g: 40, life: 0.6 });
    yield* until(function () { return h.onGround; }, 3);
    count('hedge');
    g.praise(this.right, 'Dupla ugrás!');
  };

  /* Repülők: két nagy szárnycsapás (a légáramlat megborzolja a bokrot) */
  Hedge.prototype.flapFx = function (g, power) {
    var h = g.hero, ch = h.ch;
    Audio.play('flap');
    h.bigFlap = 0.22;
    g.fx.add({ x: h.x - 2, y: h.y + 2, kind: 'ring', life: 0.4, col: C.white });
    if (ch.feathers) g.fx.burst(h.x - 4, h.y - 12, 2 + power, 'feather', { cols: ch.feathers, speed: 30, g: 30, life: 1.4 });
    else g.fx.burst(h.x - 4, h.y - 8, 3 + power, 'spark', { cols: [C.white, C.cyan], speed: 30, g: 0, life: 0.5 });
    this.sqv += 1 + power * 0.8;
    this.leaves(g, 1 + power);
  };
  Hedge.prototype.flapOver = function* (g) {
    var h = g.hero;
    var gr = h.g, v1 = Math.sqrt(2 * gr * 26), v2 = Math.sqrt(2 * gr * 30);
    var T = v1 / gr + v2 / gr + Math.sqrt(2 * 56 / gr);
    var tx = this.right + 18;
    this.flapFx(g, 1);
    h.jump(v1, (tx - h.x) / T);
    yield* until(function () { return h.vy >= -8; }, 2);
    this.flapFx(g, 2);
    Audio.play('djump');
    h.vy = -v2;
    yield* until(function () { return h.onGround; }, 3);
    count('hedge');
    g.praise(this.right, 'Dupla szárnycsapás!');
  };

  /* Sün: golyóvá gömbölyödik és átgurul a bokron (hibánál beleakad) */
  Hedge.prototype.rollOver = function* (g, ok) {
    var h = g.hero, self = this, R = 7, dustT = 0;
    h.mode = 'ball'; h.roll = 0;
    Audio.play('curl');
    g.fx.add({ x: h.x, y: h.y - 8, kind: 'ring', life: 0.35, col: C.white });
    yield* wait(0.3);
    var x0 = h.x, xa = this.x - 5, xb = this.right + 5, H = 40;
    function dust(k, t, dt) {
      dustT -= dt;
      if (dustT <= 0) { dustT = 0.08; g.fx.add({ x: h.x - 5, y: GY - 1, vx: -18, vy: -6, life: 0.35, kind: 'dust', size: 0 }); Audio.play('roll'); }
    }
    // nekifut
    yield* drive(g, 0.4, function (k) { return { x: HT.lerp(x0, xa, k * k), y: GY }; }, { roll: R, each: dust });
    // fel a bokorra (és át rajta)
    h.onGround = false;
    Audio.play('whoosh');
    var kEnd = ok ? 1 : 0.17, hit1 = false, hit2 = false;
    yield* drive(g, ok ? 0.95 : 0.25, function (k) {
      var u = k * kEnd, uu = u + 0.1 * Math.sin(2 * Math.PI * u);
      return { x: HT.lerp(xa, xb, uu), y: GY - H * Math.sin(Math.PI * uu) };   // sima szinusz: a fel- és lefutás nem rántja meg
    }, { roll: R, each: function (k) {
      var u = k * kEnd;
      if (!hit1 && u > (ok ? 0.18 : 0.15)) { hit1 = true; self.sqv -= 2.5; self.leaves(g, 3, GY - 26); Audio.play('roll'); }
      if (ok && !hit2 && u > 0.5) { hit2 = true; self.sqv += 2; self.leaves(g, 2, GY - 38); Audio.play('boing'); }
    } });
    if (!ok) {
      // beleakad a bokorba, kapálózik, aztán kipottyan
      Audio.play('boing');
      this.sqv += 5;
      var sx = h.x;
      yield* drive(g, 0.7, function (k) { return { x: sx + Math.sin(k * 40) * 1.2, y: h.y }; }, { each: function () {
        h.roll += 0.12 * Math.sin(h.t * 30);
        if (Math.random() < 0.12) self.leaves(g, 1, h.y - 8);
      } });
      yield* knockSit(g, -55, 70);
      return;
    }
    // legurul a túloldalon
    h.y = GY; h.onGround = true;
    var x2 = h.x, xe = this.right + 24;
    yield* drive(g, 0.45, function (k) { return { x: HT.lerp(x2, xe, 1 - (1 - k) * (1 - k)), y: GY }; }, { roll: R, each: dust });
    // kigömbölyödik
    Audio.play('curl');
    h.mode = 'normal';
    g.fx.burst(h.x, h.y - 10, 8, 'spark', { cols: [C.yellow, C.white, '#a87c50'], speed: 45, g: 0, life: 0.5 });
    h.jump(130, 0);
    yield* until(function () { return h.onGround; }, 2);
    count('hedge');
    g.praise(this.right + 6, 'Átgurultál!');
  };

  /* Mókus: két szökkenés a bokor tetejéig, ott ráül a farkára, és mint egy szánkón, lecsúszik.
     A csúszás egyetlen sima ív (köbös Bézier-görbe) a bokor tetejéről az oldalán át a földig: a sebesség
     végig folytonos (nincs ugrás, megtorpanás), a figura a görbe érintője szerint dől meg. */
  Hedge.prototype.squirrelHop = function* (g) {
    var h = g.hero, self = this, cx = this.x + this.w / 2;
    var s1 = { x0: cx - 12, x1: cx - 6, top: GY - 21 }, s2 = { x0: cx - 3, x1: cx + 3, top: GY - 38 };
    this.extra.push(s1, s2);                                // ezeken áll a szökkenések között
    Audio.play('jump');
    yield* hopTo(g, cx - 9, s1.top, 8, 0.45);
    this.sqv -= 2; this.leaves(g, 2, GY - 22); Audio.play('land');
    yield* wait(0.14);
    Audio.play('djump');
    yield* hopTo(g, cx, s2.top, 6, 0.36);
    this.sqv -= 1.6; this.leaves(g, 2, GY - 38); Audio.play('land');
    yield* wait(0.14);
    // ráül a farkára (még a bokor tetején, nem esik le közben)
    h.act = 'slide'; h.spinY = 0;
    g.pop.add('Juhúú!', h.x + 4, h.y - 30, C.white, 1, 0.9);
    yield* wait(0.3);
    // lecsúszik
    this.extra.length = 0;
    h.onGround = false;
    Audio.play('whoosh');
    var P = [[h.x, h.y], [h.x + 7, h.y], [cx + 9, GY - 10], [this.right + 18, GY]], sfx = 0;
    function bez(t, i) { var u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; }
    function dbez(t, i) { var u = 1 - t; return 3 * u * u * (P[1][i] - P[0][i]) + 6 * u * t * (P[2][i] - P[1][i]) + 3 * t * t * (P[3][i] - P[2][i]); }
    function ease(k) { return Math.pow(k, 1.5); }           // álló helyzetből gyorsul
    yield* drive(g, 0.85, function (k) { var t = ease(k); return { x: bez(t, 0), y: bez(t, 1) }; }, { each: function (k, tt, dt) {
      var t = ease(k), ang = Math.atan2(dbez(t, 1), dbez(t, 0));
      var fade = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;        // a földet érés előtt kiegyenesedik
      h.spin = HT.clamp(ang * 0.8, 0, 0.9) * fade;
      if (t < 0.4) {                                        // amíg a bokron csúszik (utána már repül)
        sfx -= dt;
        if (sfx <= 0) { sfx = 0.1; Audio.play('roll'); self.sqv -= 0.5; }
        if (Math.random() < 0.4) g.fx.add({ x: h.x + 2, y: h.y - 1, vx: HT.rand(-25, -5), vy: HT.rand(-30, -10), g: 60, life: 0.9, kind: 'leaf', col: HT.pick([C.greenL, C.green, C.pink]) });
      }
    } });
    h.y = GY; h.onGround = true; h.vy = 0; h.spin = 0; h.act = null;
    g.fx.burst(h.x, GY - 1, 6, 'dust', { angle: -Math.PI / 2, spread: 2.6, speed: 30, g: -10, life: 0.5 });
    Audio.play('land');
    count('hedge');
    g.praise(this.right + 10, 'Mókuscsúszda!');
  };

  Hedge.prototype.success = function* (g) {
    var ch = g.hero.ch;
    if (ch.id === 'hedgehog') return yield* this.rollOver(g, true);
    if (ch.id === 'squirrel') return yield* this.squirrelHop(g);
    if (ch.fly && ch.id !== 'robot') return yield* this.flapOver(g);
    yield* this.doubleJump(g);
  };

  Hedge.prototype.fail = function* (g) {
    var h = g.hero, self = this, ch = h.ch;
    if (ch.id === 'hedgehog') return yield* this.rollOver(g, false);
    if (ch.fly && ch.id !== 'robot') this.flapFx(g, 0);           // csak egy erőtlen szárnycsapás
    else Audio.play('jump');
    h.jumpTo(this.x + 12, 22);
    if (ch.id === 'robot') {
      // a rakéta akadozik, csak pöfög
      h.act = 'sputter';
      Audio.play('fizzle');
      for (var i = 0; i < 5; i++) g.fx.add({ x: h.x + HT.rand(-2, 3), y: h.y + 2, vx: HT.rand(-15, 5), vy: HT.rand(-10, 10), g: -15, drag: 1.5, life: HT.rand(0.5, 0.9), kind: 'smoke', size: HT.randi(1, 2) });
    }
    yield* until(function () { return h.x + 5 >= self.x + 2; }, 2);
    h.act = null;
    Audio.play('boing');
    this.sqv = 6;
    this.leaves(g, 8, h.y - 14);
    if (ch.feathers) g.fx.burst(h.x + 4, h.y - 16, 5, 'feather', { cols: ch.feathers, speed: 40, g: 40, life: 1.4 });
    yield* knockSit(g, -70, 150);
  };

  /* Figuránként különleges jelenetek (a súgóhoz és a dokumentációhoz) */
  var SPECIAL = {
    beaver: 'A hídhoz maga rágja ki a deszkákat egy farönkből.',
    hedgehog: 'Golyóvá gömbölyödve gurul át a dupla bokron.',
    dragon: 'Tűzzel olvasztja meg a betűkocka-falat.',
    robot: 'Rakétával ugrik duplát.',
    octopus: 'Pacni nem tudja összefröcskölni – inkább összebarátkoznak.',
    otter: 'Átússza az árkot (különírásnál).',
    panda: 'Bambuszhidat épít, és bambuszrúddal ugrik.',
    squirrel: 'Felszökken a bokor tetejére, és a farkán ülve lecsúszik, mint egy szánkón.',
    trex: 'Egy dobbantással lépcsővé ugrasztja a kockákat.',
    wolf: 'Felüvölt, és a kockák lépcsővé rendeződnek.',
    tiger: 'Nekikészül, és bukfencet vetve ugrik át az árkon.',
    cat: 'Lelapul, lecsap Pacnira, és még a pillangónak is utánakap.',
    goose: 'Repülő: lufi és papírsárkány elől száll le, a bokron dupla szárnycsapással jut át.',
    owl: 'Repülő: lufi és papírsárkány elől száll le, a bokron dupla szárnycsapással jut át.'
  };

  HT.Obstacles = {
    make: function (kind, x, item, ch) {
      switch (kind) {
        case 'gap': return new Gap(x, item, ch);
        case 'pacni': return new Pacni(x, item);
        case 'bird': return (ch && ch.fly) ? new Drift(x, item) : new Bird(x, item);
        case 'wall': return new Wall(x, item);
        case 'hedge': return new Hedge(x, item);
      }
      return new Pacni(x, item);
    },
    SPECIAL: SPECIAL,
    drawPacniPB: drawPacniPB, drawBirdPB: drawBirdPB, drawHedgePB: drawHedgePB, blockSprite: blockSprite,
    drawBalloonPB: drawBalloonPB, drawKitePB: drawKitePB, DRIFT_COLS: DRIFT_COLS
  };
})();
