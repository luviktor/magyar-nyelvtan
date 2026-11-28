/* A hős – procedurálisan "csontozott" pixel-karakter: fut, ugrik, dupla ugrik, lehajol, elesik, leül,
   ujjong. A csontváz, a pózok és a fizika közös, a kinézetet a kiválasztott figura adja
   (js/chars/*.js: fej, farok, test, színek). A repülő figurák lebegnek és szárnyat csapkodnak.
   Minden képkocka pixelenként készül, automatikus körvonallal. */
(function () {
  var C = HT.C, u32 = HT.u32;
  var BW = 60, BH = 60, AX = 30, AY = 56; // puffer mérete, talppont a pufferben

  /* =====================================================================
     RAJZOLÓ SEGÉDEK – a figurák is ezeket használják (HT.Draw)
     ===================================================================== */
  var D = HT.Draw = {};

  D.tri = function (pb, ax, ay, bx, by, cx, cy, col) {
    var minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx));
    var miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
    var c = u32(col);
    for (var y = miny; y <= maxy; y++) for (var x = minx; x <= maxx; x++) {
      var px = x + 0.5, py = y + 0.5;
      var d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
      var d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
      var d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
      var neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) pb.px(x, y, c);
    }
  };

  /* Kitöltött sokszög (pixelközéppontos páros-páratlan szabály). pts: [[x, y], ...] */
  D.poly = function (pb, pts, col) {
    var c = u32(col), n = pts.length, i, miny = Infinity, maxy = -Infinity, xs = [];
    for (i = 0; i < n; i++) { miny = Math.min(miny, pts[i][1]); maxy = Math.max(maxy, pts[i][1]); }
    for (var y = Math.floor(miny); y <= Math.ceil(maxy); y++) {
      var yc = y + 0.5;
      xs.length = 0;
      for (i = 0; i < n; i++) {
        var a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.ceil(xs[i] - 0.5); x + 0.5 < xs[i + 1]; x++) pb.px(x, y, c);
    }
  };

  /* Törött vonal (pontlista egymás utáni pontjai között) */
  D.path = function (pb, pts, from, to, col, th) {
    for (var i = from; i < to; i++) pb.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, th || 1);
  };

  /* Csak már kitöltött pixelre fest; ha only meg van adva, csak az ilyen színűre (mintázatokhoz) */
  D.over = function (pb, x, y, col, only) {
    x = Math.round(x); y = Math.round(y);
    var v = pb.get(x, y);
    if (!v || (only && v !== u32(only))) return;
    pb.px(x, y, col);
  };

  D.lerpPts = function (a, b, t) {
    var o = [];
    for (var i = 0; i < a.length; i++) o.push([a[i][0] + (b[i][0] - a[i][0]) * t, a[i][1] + (b[i][1] - a[i][1]) * t]);
    return o;
  };

  /* Lánc (farok, nyak, csáp): körök sora fokozatosan forduló iránnyal. ang: kezdőirány
     (0 = hátra, π/2 = fel), curl: fordulás szegmensenként. Visszaadja a pontokat: [x, y, r] */
  D.chain = function (x, y, ang, curl, radii, step) {
    var pts = [], a = ang;
    for (var i = 0; i < radii.length; i++) {
      pts.push([x, y, radii[i]]);
      x -= Math.cos(a) * step; y -= Math.sin(a) * step;
      a += curl;
    }
    return pts;
  };
  D.discs = function (pb, pts, col) { for (var i = 0; i < pts.length; i++) pb.disc(pts[i][0], pts[i][1], pts[i][2], col); };

  /* Közös szemek. ex, ey: a közelebbi szem bal felső sarka; fx: a távolabbi szem x-e (null: nem látszik).
     o: { col: pupilla, line: vonalas kifejezések színe, iris: szivárványhártya, sclera: szemfehérje, brow: szemöldök } */
  D.eyes = function (pb, ex, ey, fx, p, t, o) {
    o = o || {};
    var col = o.col || C.ink, ln = o.line || col, far = fx !== null && fx !== undefined;
    switch (p.eye) {
      case 'blink': pb.rect(ex, ey + 2, 2, 1, ln); break;
      case 'happy': pb.px(ex, ey + 2, ln); pb.px(ex + 1, ey + 1, ln); pb.px(ex + 2, ey + 2, ln); if (far) pb.px(fx, ey + 1, ln); break;
      case 'hurt': pb.px(ex, ey, ln); pb.px(ex + 1, ey + 1, ln); pb.px(ex, ey + 2, ln); if (far) pb.px(fx, ey + 1, ln); break;
      case 'dizzy':
        var f = Math.floor(t * 10) % 2;
        pb.px(ex + f, ey, ln); pb.px(ex + 1 - f, ey + 2, ln); pb.px(ex + 1, ey + 1, ln); pb.px(ex + (f ? 0 : 2), ey + 1, ln);
        break;
      case 'wide':
        if (o.sclera) { pb.rect(ex, ey - 1, 3, 4, o.sclera); pb.rect(ex + 1, ey, 1, 2, col); }
        else { pb.rect(ex, ey - 1, 3, 4, col); pb.px(ex + 1, ey - 1, C.white); pb.px(ex + 2, ey, C.white); }
        if (far) pb.rect(fx, ey, 1, 2, col);
        break;
      case 'focus':
        pb.rect(ex, ey + 1, 2, 2, o.sclera || col);
        pb.px(ex + 1, ey + 1, o.sclera ? col : C.white);
        if (o.brow) pb.rect(ex - 1, ey - 1, 3, 1, o.brow);
        if (far) pb.rect(fx, ey + 1, 1, 1, col);
        break;
      default:
        if (o.sclera) { pb.rect(ex, ey, 2, 3, o.sclera); pb.rect(ex + 1, ey + 1, 1, 2, col); }
        else if (o.iris) { pb.rect(ex, ey, 2, 3, o.iris); pb.rect(ex + 1, ey, 1, 3, col); pb.px(ex + 1, ey, C.white); }
        else { pb.rect(ex, ey, 2, 3, col); pb.px(ex + 1, ey, C.white); }
        if (far) pb.rect(fx, ey + 1, 1, 2, col);
    }
  };

  /* Közös száj: mx, my = a száj bal felső sarka */
  D.mouth = function (pb, mx, my, p) {
    if (p.mouth === 'open') { pb.rect(mx, my, 3, 2, C.ink); pb.px(mx + 1, my + 1, C.pink); }
    else if (p.mouth === 'smile') { pb.px(mx, my + 1, C.ink); pb.px(mx + 1, my + 1, C.ink); pb.px(mx + 2, my, C.ink); }
    else if (p.mouth === 'o') { pb.rect(mx + 1, my, 2, 2, C.ink); }
  };

  /* Lobogó sál (a nyakpont mögött) */
  D.scarf = function (pb, kx, ky, speed, t, wind, c1, c2) {
    var f = HT.clamp(speed / 80, 0, 1);
    for (var s = 0; s < 2; s++) {
      var x = kx, y = ky + s, col = s ? c2 : c1, n = s ? 4 : 5;
      for (var i = 1; i <= n; i++) {
        var hang = Math.PI / 2 - 0.35;                   // nyugalomban lóg
        var flow = 0.08 + Math.sin(t * 14 + i * 0.9 + s) * 0.28 * f + (wind || 0);
        var a = HT.lerp(hang, flow, f);
        var nx = x - Math.cos(a) * 1.7, ny = y + Math.sin(a) * 1.7;
        pb.line(x, y, nx, ny, col, 2);
        x = nx; y = ny;
      }
    }
  };

  /* Szárny: a vállhoz (x, y) képest megadott képkockák között. k: 0 = lent … 1 = fent, fold: 0..1 (összecsukva).
     fr: { down, up, fold } – azonos hosszú pontlisták. Visszaadja a kész pontokat. */
  D.wing = function (pb, x, y, k, fold, fr, col) {
    var pts = D.lerpPts(fr.down, fr.up, k);
    if (fold > 0) pts = D.lerpPts(pts, fr.fold, fold);
    for (var i = 0; i < pts.length; i++) { pts[i][0] += x; pts[i][1] += y; }
    D.poly(pb, pts, col);
    return pts;
  };

  /* =====================================================================
     FIGURÁK NYILVÁNTARTÁSA
     ===================================================================== */
  var DEF_RIG = {
    leg: [4, 3], arm: [3, 2.5], legW: 2, armW: 2,   // végtaghosszak és -vastagság
    sh: [1, -6], neck: [1, -7], tail: [-3, -2],    // váll, nyak, farok a csípőhöz képest
    body: [0.5, -3.2, 3.6, 4.3],                    // törzs: középpont (dx, dy) és sugarak
    belly: [2, -2.6, 1.9, 3.1],                     // has (null: nincs)
    sitY: 3, hover: 0                               // ülés magassága, lebegés magassága (repülők)
  };

  var Chars = HT.Chars = {
    list: [], byId: {},
    add: function (d) {
      d.rig = Object.assign({}, DEF_RIG, d.rig);
      if (d.rig.airY === undefined) d.rig.airY = Math.round(d.rig.leg[0] + d.rig.leg[1] + 2);
      var c = d.col = Object.assign({}, d.col);
      c.legU = c.legU || c.fur; c.legUB = c.legUB || c.furD;
      c.leg = c.leg || c.furD; c.legB = c.legB || c.leg;
      c.armU = c.armU || c.legU; c.armUB = c.armUB || c.legUB;
      c.arm = c.arm || c.leg; c.armB = c.armB || c.legB;
      c.foot = c.foot || c.leg; c.footB = c.footB || c.legB;
      d.drawBody = d.drawBody || D.body;
      d.verb = d.verb || (d.fly ? 'repül' : 'fut');
      if (!this.byId[d.id]) this.list.push(d);
      this.byId[d.id] = d;
      return d;
    },
    get: function (id) { return this.byId[id] || this.list[0]; },
    /* Felfedett figurák: az indulók (STARTERS) + amit a játékos már megnyitott (Store: player.chars).
       A többi meglepetés – a választóban csak "?" kártya. Felfedési szabály még nincs; ha lesz,
       az unlock(id) hívásával nyitható meg egy figura. */
    STARTERS: ['fox'],
    unlocked: function (id) {
      var p = HT.Store && HT.Store.data.player;
      return this.STARTERS.indexOf(id) >= 0 || !!(p && p.chars && p.chars[id]);
    },
    unlock: function (id) {
      var p = HT.Store && HT.Store.data.player;
      if (!p || !this.byId[id] || this.unlocked(id)) return false;
      p.chars = p.chars || {};
      p.chars[id] = Date.now();
      HT.Store.save();
      return true;
    },
    currentId: function () {
      var s = HT.Store && HT.Store.data.settings;
      if (s && this.byId[s.character] && this.unlocked(s.character)) return s.character;
      for (var i = 0; i < this.list.length; i++) if (this.unlocked(this.list[i].id)) return this.list[i].id;
      return this.list[0] && this.list[0].id;
    },
    current: function () { return this.get(this.currentId()); }
  };

  /* ---------------- alapértelmezett test és végtagok ---------------- */
  D.body = function (pb, J) {
    var R = J.R, b = R.body, c = J.c;
    pb.ellipse(J.hx + b[0] + J.hdx * 0.5, J.hy + b[1] + J.hdy * 0.5, b[2], b[3], c.fur);
    if (R.belly) pb.ellipseOver(J.hx + R.belly[0] + J.hdx * 0.5, J.hy + R.belly[1] + J.hdy * 0.5, R.belly[2], R.belly[3], c.belly || c.cream);
  };

  function legPoint(hx, hy, a1, a2, L) {
    var kx = hx + Math.sin(a1) * L[0], ky = hy + Math.cos(a1) * L[0];
    return { kx: kx, ky: ky, fx: kx + Math.sin(a2) * L[1], fy: ky + Math.cos(a2) * L[1] };
  }
  D.legPoint = legPoint;

  D.leg = function (pb, J, hx, hy, a1, a2, back) {
    var ch = J.ch, R = J.R, c = J.c;
    if (ch.drawLeg) return ch.drawLeg(pb, J, hx, hy, a1, a2, back);
    var L = legPoint(hx, hy, a1, a2, R.leg);
    pb.line(hx, hy, L.kx, L.ky, back ? c.legUB : c.legU, R.legW);
    pb.line(L.kx, L.ky, L.fx, L.fy, back ? c.legB : c.leg, R.legW2 || 2);
    var fx = Math.round(L.fx), fy = Math.round(L.fy);
    if (ch.drawFoot) ch.drawFoot(pb, J, fx, fy, back);
    else pb.rect(fx - 1, fy, 4, 2, back ? c.footB : c.foot);
  };

  D.arm = function (pb, J, sx, sy, a1, a2, back, len) {
    var ch = J.ch, R = J.R, c = J.c;
    if (ch.drawArm) return ch.drawArm(pb, J, sx, sy, a1, a2, back, len);
    len = len || 1;
    var ex = sx + Math.sin(a1) * R.arm[0] * len, ey = sy + Math.cos(a1) * R.arm[0] * len;
    var hx = ex + Math.sin(a2) * R.arm[1] * len, hy = ey + Math.cos(a2) * R.arm[1] * len;
    pb.line(sx, sy, ex, ey, back ? c.armUB : c.armU, R.armW);
    pb.line(ex, ey, hx, hy, back ? c.armB : c.arm, R.armW);
    if (ch.drawHand) ch.drawHand(pb, J, Math.round(hx), Math.round(hy), back, len);
    else if (len > 1) pb.rect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3, back ? c.armB : c.arm);
  };

  /* Alapértelmezett összeállítás (rétegek hátulról előre) */
  function defaultRender(pb, J) {
    var ch = J.ch, p = J.p, R = J.R;
    if (ch.drawBack) ch.drawBack(pb, J);                  // pl. hátsó szárny, tüskék
    if (ch.drawTail) ch.drawTail(pb, J.hx + R.tail[0], J.hy + R.tail[1] + (p.sit ? 1 : 0), J);
    D.leg(pb, J, J.hx, J.hy, p.l0h, p.l0k, true);
    if (ch.arms !== false) {
      D.arm(pb, J, J.sx - 1, J.sy + 1 + J.hdy, p.a0s, p.a0e, true, p.armLen);
      if (p.armsBehind) D.arm(pb, J, J.sx + 1 + J.hdx, J.sy + 1 + J.hdy, p.a1s, p.a1e, false, p.armLen);
    }
    ch.drawBody(pb, J);
    D.leg(pb, J, J.hx + 1, J.hy, p.l1h, p.l1k, false);
    if (ch.drawNeck) ch.drawNeck(pb, J);                  // pl. a sál lobogó vége
    if (ch.drawMid) ch.drawMid(pb, J);                    // pl. első szárny (a fej mögött)
    ch.drawHead(pb, J.nx, J.ny, J);
    if (ch.drawCollar) ch.drawCollar(pb, J);              // pl. sál, nyakörv
    if (ch.arms !== false && !p.armsBehind) D.arm(pb, J, J.sx + 1 + J.hdx, J.sy + 1 + J.hdy, p.a1s, p.a1e, false, p.armLen);
    if (ch.drawFront) ch.drawFront(pb, J);
  }

  /* ---------------- pózok ---------------- */
  function basePose() {
    return { l0h: -0.12, l0k: -0.12, l1h: 0.12, l1k: 0.12, a0s: -0.2, a0e: 0.1, a1s: 0.2, a1e: 0.5,
      tail: 0.5, curl: -0.25, lift: 0, headDX: 0, headDY: 0, earDrop: 0, eye: 'open', mouth: 'none', ground: 1, sit: 0,
      flap: 0.5, fold: 0 };
  }

  /* Repülők: a lábak lógnak lebegés közben */
  function flyLegs(p, h) {
    if (h.tuck > 0) return;
    var mv = Math.abs(h.vx) > 1 ? 1 : 0, sw = Math.sin(h.t * 3.1) * 0.1, air = h.onGround ? 0 : 0.25;
    p.l0h = -0.2 - 0.45 * mv + sw - air; p.l0k = p.l0h + 0.2;
    p.l1h = 0.05 - 0.45 * mv - sw - air; p.l1k = p.l1h + 0.25;
    if (h.onGround) p.lift = (h.hoverK > 2 && Math.sin(h.flapPh) > 0.35) ? 1 : 0;
  }
  /* Repülők: szárnycsapás (flap: 0 lent … 1 fent), összecsukás (fold) */
  function flyWings(p, h) {
    p.flap = 0.5 + 0.5 * Math.sin(h.flapPh);
    p.fold = 0;
    if (h.mode === 'sit') { p.fold = 1; p.flap = 0.2; }
    else if (h.mode === 'hurt') p.flap = 0.5 + 0.5 * Math.sin(h.t * 34);
    else if (h.mode === 'normal') {
      p.fold = h.crouchK > 0.05 ? h.crouchK : 0;
      if (!h.onGround && h.vy > 0 && !(h.tuck > 0)) p.flap = 0.78 + 0.06 * Math.sin(h.t * 9); // siklás
    }
    if (h.bigFlap > 0) { p.fold = 0; p.flap = HT.clamp(h.bigFlap / 0.22, 0, 1); }  // egyetlen nagy, lefelé csapó szárnymozdulat
  }

  /* =====================================================================
     HŐS
     ===================================================================== */
  function Hero(x, charId) {
    this.pb = new HT.PB(BW, BH);
    this.x = x || 40; this.y = HT.GROUND_Y;
    this.vx = 0; this.vy = 0; this.g = 820;
    this.onGround = true;
    this.mode = 'normal';     // normal | crouch | sit | hurt | cheer | hidden | sunk
    this.crouchK = 0;
    this.phase = 0; this.t = 0;
    this.blinkT = 2; this.blink = 0;
    this.tuck = 0;
    this.expr = null; this.mouth = null;
    this.ink = 0; this.flash = 0;
    this.landed = null;       // callback leérkezéskor
    this.lastLandSpeed = 0;
    this.dust = null;         // részecske-rendszer
    this.flapPh = 0;
    this.act = null;          // különleges mozdulat az akadályjelenetekben (pl. 'fire', 'howl', 'gnaw') – a figura pose/rajz kampói figyelik
    this.roll = 0;            // gurulás szöge ('ball' módban)
    this.bigFlap = 0;         // nagy szárnycsapás visszaszámlálója (repülők)
    this.spin = 0;            // a kirajzolt figura elforgatása (radián, + = az óramutató járása szerint)
    this.spinY = 0;           // a forgáspont magassága a talppont fölött
    this.setChar(charId);
  }

  Hero.prototype.setChar = function (id) {
    this.ch = id ? Chars.get(id) : Chars.current();
    this.hoverK = this.ch.fly ? this.ch.rig.hover : 0;
  };

  Hero.prototype.jump = function (vy, vx) {
    this.vy = -vy; if (vx !== undefined) this.vx = vx;
    this.onGround = false;
  };

  /* Ugrás pontosan egy célpontra (tx, ty = talaj ott), adott csúcsmagassággal (px) a kiinduló ponthoz képest */
  Hero.prototype.jumpTo = function (tx, peak, ty) {
    if (ty === undefined) ty = this.y;
    var g = this.g;
    var vy0 = Math.sqrt(2 * g * peak);
    var ta = vy0 / g;
    var drop = ty - (this.y - peak);
    var td = Math.sqrt(Math.max(0, 2 * drop / g));
    var T = ta + td;
    this.vy = -vy0;
    this.vx = (tx - this.x) / T;
    this.onGround = false;
    return T;
  };

  Hero.prototype.supportAt = function (x, solids, fromY, toY) {
    var best = null;
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (x >= s.x0 - 1 && x <= s.x1 + 1 && s.top >= fromY - 0.01 && s.top <= toY + 0.01) {
        if (best === null || s.top < best) best = s.top;
      }
    }
    return best;
  };

  Hero.prototype.update = function (dt, solids) {
    var ch = this.ch;
    this.t += dt;
    if (this.ink > 0) this.ink -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.tuck > 0) this.tuck -= dt;
    if (this.bigFlap > 0) this.bigFlap -= dt;
    // pislogás
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 0.12; this.blinkT = 2.2 + Math.random() * 2.5; }
    if (this.blink > 0) this.blink -= dt;
    // lehajlás
    var ct = this.mode === 'crouch' ? 1 : 0;
    this.crouchK += (ct - this.crouchK) * Math.min(1, dt * 18);
    // repülők: lebegés és szárnycsapás
    if (ch.fly) {
      var hov = ((this.mode === 'normal' && this.onGround && this.crouchK < 0.3) || this.mode === 'cheer') ? ch.rig.hover : 0;
      this.hoverK += (hov - this.hoverK) * Math.min(1, dt * (hov > this.hoverK ? 5 : 10));
      var rate = ch.flapRate || 18;
      if (!this.onGround) rate *= this.vy < 0 ? 1.6 : 0.7;
      if (this.mode === 'cheer') rate *= 1.3;
      this.flapPh += dt * rate;
    }

    if (this.mode === 'hidden' || this.mode === 'sunk' || this.frozen) return;

    var prevY = this.y;
    if (!this.onGround) this.vy += this.g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (!this.onGround) {
      if (this.vy >= 0) {
        var top = this.supportAt(this.x, solids, prevY, this.y);
        if (top !== null) {
          this.y = top; this.lastLandSpeed = this.vy; this.vy = 0; this.onGround = true;
          if (this.dust && this.lastLandSpeed > 120) {
            this.dust.burst(this.x - 3, this.y - 1, 3, 'dust', { angle: Math.PI, spread: 0.6, speed: 30, g: -10, life: 0.4 });
            this.dust.burst(this.x + 3, this.y - 1, 3, 'dust', { angle: 0, spread: 0.6, speed: 30, g: -10, life: 0.4 });
            HT.Audio.play('land');
          }
          var cb = this.landed; this.landed = null;
          if (cb) cb();
        }
      }
    } else {
      var sup = this.supportAt(this.x, solids, this.y - 3, this.y + 1);
      if (sup === null) { this.onGround = false; }
      else this.y = sup;
    }
    // futás fázisa
    if (this.onGround && Math.abs(this.vx) > 1) {
      var old = this.phase;
      this.phase = (this.phase + Math.abs(this.vx) * dt / 17) % 1;
      if (this.dust && !ch.fly && ((old < 0.5 && this.phase >= 0.5) || this.phase < old) && Math.abs(this.vx) > 30) {
        this.dust.add({ x: this.x - 4, y: this.y - 1, vx: -10 - Math.random() * 10, vy: -8, life: 0.35, kind: 'dust', size: 0 });
      }
    }
  };

  Hero.prototype.pose = function () {
    var p = basePose(), t = this.t, m = this.mode, ch = this.ch;
    if (m === 'sit') {
      p.l0h = 1.45; p.l0k = 1.6; p.l1h = 1.5; p.l1k = 1.62;
      p.a0s = -0.6; p.a0e = -0.2; p.a1s = -0.35; p.a1e = 0.1;
      p.tail = -0.05; p.curl = 0.15; p.sit = 1; p.eye = 'dizzy'; p.mouth = 'o';
    } else if (m === 'hurt') {
      p.l0h = 0.9; p.l0k = 0.4; p.l1h = 1.2; p.l1k = 0.8;
      p.a0s = 3.8; p.a0e = 4.1; p.a1s = 3.5 + Math.sin(t * 30) * 0.3; p.a1e = 3.9;
      p.tail = 0.9; p.curl = -0.1; p.eye = 'hurt'; p.mouth = 'open'; p.ground = 0;
    } else if (m === 'cheer') {
      var w = Math.sin(t * 14);
      p.a0s = 3.75 + w * 0.15; p.a0e = 3.6 + w * 0.2; p.a1s = 2.45 - w * 0.15; p.a1e = 2.6 - w * 0.2;
      p.armLen = 2.3; p.armsBehind = 1;
      p.eye = 'happy'; p.mouth = 'open'; p.blush = 1; p.tail = 0.8 + Math.sin(t * 16) * 0.3;
      if (!this.onGround) { p.l0h = -0.4; p.l0k = -0.9; p.l1h = 0.8; p.l1k = 0.1; p.ground = 0; }
    } else {
      if (!this.onGround) {
        p.ground = 0;
        if (this.tuck > 0) {
          p.l0h = 1.5; p.l0k = -0.7; p.l1h = 1.7; p.l1k = -0.4;
          p.a0s = 1.0; p.a0e = 2.0; p.a1s = 1.2; p.a1e = 2.2; p.tail = 0.2; p.curl = 0.4; p.eye = 'happy'; p.mouth = 'smile';
        } else if (this.vy < 0) {
          p.l0h = -0.55; p.l0k = -0.95; p.l1h = 1.15; p.l1k = -0.15;
          p.a0s = -0.9; p.a0e = -0.5; p.a1s = 1.35; p.a1e = 1.9;
          p.tail = 0.05; p.curl = -0.1; p.mouth = 'smile';
        } else {
          p.l0h = -0.25; p.l0k = 0.1; p.l1h = 0.55; p.l1k = 0.25;
          p.a0s = -1.6; p.a0e = -2.1; p.a1s = 1.1; p.a1e = 1.5;
          p.tail = 0.85; p.curl = -0.2; p.eye = 'wide';
        }
      } else if (Math.abs(this.vx) > 1) {
        var th = this.phase * Math.PI * 2;
        var amp = HT.clamp(Math.abs(this.vx) / 70, 0.45, 1);
        var dir = this.vx < 0 ? -1 : 1;
        p.l1h = 0.8 * amp * Math.sin(th) * dir; p.l1k = p.l1h - 1.15 * amp * Math.max(0, Math.cos(th));
        p.l0h = 0.8 * amp * Math.sin(th + Math.PI) * dir; p.l0k = p.l0h - 1.15 * amp * Math.max(0, Math.cos(th + Math.PI));
        p.a1s = -0.75 * amp * Math.sin(th) * dir; p.a1e = p.a1s + 1.1;
        p.a0s = 0.75 * amp * Math.sin(th) * dir; p.a0e = p.a0s + 1.1;
        p.tail = 0.3 + 0.18 * Math.sin(th * 2); p.curl = -0.18;
        p.headDX = 1; p.mouth = 'smile';
      } else {
        // állás / várakozás
        p.lift = Math.sin(t * 2.6) > 0.2 ? 1 : 0;
        p.tail = 0.55 + 0.3 * Math.sin(t * 3.2); p.curl = -0.3;
        p.a1s = 0.15 + Math.sin(t * 2.6) * 0.06;
      }
      if (ch.fly) flyLegs(p, this);
      if (this.crouchK > 0.01) {
        var c = { l0h: 1.35, l0k: -1.25, l1h: 1.5, l1k: -1.15, a0s: 0.4, a0e: 1.2, a1s: 0.9, a1e: 1.6, tail: -0.1, curl: 0.05, lift: 0, headDX: 2, headDY: 3, earDrop: 3 };
        for (var k in c) p[k] = p[k] + (c[k] - p[k]) * this.crouchK;
        if (this.crouchK > 0.5) { p.eye = 'focus'; p.mouth = 'none'; }
      }
      if (this.blink > 0 && p.eye === 'open') p.eye = 'blink';
      if (this.expr) p.eye = this.expr;
      if (this.mouth) p.mouth = this.mouth;
      // különleges mozdulatok az akadályjelenetekben (minden figurán működnek)
      switch (this.act) {
        case 'howl': p.headDY = -2; p.headDX = 0; p.eye = 'blink'; p.mouth = 'o'; p.tail = 0.95; break;
        case 'gnaw': p.headDX = 2; p.headDY = 2; p.mouth = Math.floor(t * 14) % 2 ? 'open' : 'none'; p.eye = 'focus'; break;
        case 'fire': p.headDX = 1; p.mouth = 'open'; p.eye = 'focus'; break;
        case 'smoke': p.headDX = 1; p.mouth = 'o'; p.eye = 'hurt'; break;
        case 'wave': p.a1s = 2.75 + Math.sin(t * 16) * 0.25; p.a1e = 3.0 + Math.sin(t * 16) * 0.3; p.mouth = 'open'; p.eye = 'happy'; break;
        case 'reach': p.a1s = 2.2; p.a1e = 2.5; p.mouth = 'o'; p.eye = 'wide'; break;
        case 'slide':   // szánkózás (a farkán ülve): lábak előre, kezek fent
          p.ground = 0; p.lift = 0; p.headDX = 0; p.headDY = 0;
          p.l0h = 1.45; p.l0k = 1.55; p.l1h = 1.55; p.l1k = 1.65;
          p.a0s = 3.6; p.a0e = 3.35; p.a1s = 2.55; p.a1e = 2.75;
          p.eye = 'happy'; p.mouth = 'open'; p.blush = 1;
          break;
      }
    }
    if (ch.fly) flyWings(p, this);
    if (ch.pose) ch.pose(p, this);
    return p;
  };

  Hero.prototype.render = function () {
    var pb = this.pb, p = this.pose(), ch = this.ch, R = ch.rig;
    pb.clear();
    var hx = AX - 1, hy;
    if (p.sit) hy = AY - R.sitY;
    else if (p.ground) {
      var d0 = legPoint(0, 0, p.l0h, p.l0k, R.leg).fy, d1 = legPoint(0, 0, p.l1h, p.l1k, R.leg).fy;
      hy = AY - 2 - Math.round(Math.max(d0, d1)) - (p.lift || 0);
    } else hy = AY - R.airY - (p.lift || 0);
    hy -= Math.round(this.hoverK);

    var J = this.J || (this.J = {});
    J.pb = pb; J.p = p; J.t = this.t; J.h = this; J.ch = ch; J.c = ch.col; J.R = R;
    J.hx = hx; J.hy = hy;
    J.hdx = Math.round(p.headDX || 0); J.hdy = Math.round(p.headDY || 0);
    J.sx = hx + R.sh[0]; J.sy = hy + R.sh[1];
    J.nx = hx + R.neck[0] + J.hdx; J.ny = hy + R.neck[1] + J.hdy;
    J.speed = Math.abs(this.vx) + (this.onGround ? 0 : 40) + this.crouchK * 50 + (p.sit ? 40 : 0);
    J.ax = AX - 1; J.ay = AY - Math.round(this.hoverK);    // talppont a pufferben
    if (this.mode === 'ball' && ch.drawBall) ch.drawBall(pb, J); // pl. golyóvá gömbölyödött sün
    else (ch.render || defaultRender)(pb, J);

    if (this.ink > 0) {
      // tintapacák a bundán
      for (var i = 0; i < 26; i++) {
        var ix = AX - 14 + Math.floor(HT.hash(i * 7) * 28), iy = AY - 33 - Math.round(this.hoverK) + Math.floor(HT.hash(i * 13) * 26);
        if (pb.get(ix, iy) && pb.get(ix, iy) !== u32(C.ink)) { pb.px(ix, iy, C.indigo); pb.px(ix + 1, iy, C.night); }
      }
    }
    pb.outline(C.ink);
    if (ch.post) ch.post(pb, J);                        // körvonal utáni finom részletek (bajusz…)
    if (this.flash > 0 && Math.floor(this.flash * 20) % 2) pb.fillAll(C.white);
    return pb.flush();
  };

  /* Kirajzolás: (x, y) = a talppont a képernyőn, sc = egész nagyítás, groundY = árnyék helye (null: nincs) */
  Hero.prototype.drawAt = function (ctx, x, y, sc, groundY) {
    sc = sc || 1;
    var cv = this.render();
    if (groundY !== undefined && groundY !== null) {
      var h = (groundY - y) / sc + this.hoverK;
      var w = Math.max(3, 9 - Math.floor(h / 8));
      ctx.fillStyle = 'rgba(28,22,51,0.35)';
      ctx.fillRect(Math.round(x - w * sc / 2), Math.round(groundY - sc), w * sc, 2 * sc);
    }
    if (this.spin) {
      // forgatva (bukfenc, lejtőn csúszás): a forgáspont spinY pixellel a talppont fölött van
      var py = (this.spinY || 0) * sc;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y - py));
      ctx.rotate(this.spin);
      ctx.drawImage(cv, -AX * sc, -AY * sc + py, BW * sc, BH * sc);
      ctx.restore();
      return;
    }
    ctx.drawImage(cv, Math.round(x - AX * sc), Math.round(y - AY * sc), BW * sc, BH * sc);
  };

  /* A pufferbeli (bx, by) pont helye a világban (a legutóbbi kirajzolás szerint) */
  Hero.prototype.local = function (bx, by) {
    return { x: this.x + bx - AX, y: this.y + by - AY };
  };
  /* Egy pont a fejhez (nyakponthoz) képest a világban – pl. a száj helye a tűzfújáshoz */
  Hero.prototype.headPos = function (dx, dy) {
    if (!this.J) this.render();
    return this.local(this.J.nx + dx, this.J.ny + dy);
  };
  /* A figura legfelső pixelének magassága a világban (a fej teteje, füllel, antennával) */
  Hero.prototype.topY = function () {
    var pb = this.pb, d = pb.data;
    this.render();
    for (var y = 0; y < BH; y++) for (var x = 0; x < BW; x++) if (d[y * BW + x]) return this.y + y - AY;
    return this.y;
  };

  Hero.prototype.draw = function (ctx, cam) {
    if (this.mode === 'hidden' || this.mode === 'sunk') return;
    var gy = this.shadowY;
    if ((gy === undefined || gy === null) && this.onGround && this.hoverK > 1.5) gy = this.y; // lebegő figura árnyéka
    this.drawAt(ctx, Math.round(this.x - cam), Math.round(this.y), 1, gy);
  };

  HT.Hero = Hero;
  Hero.AX = AX; Hero.AY = AY; Hero.BW = BW; Hero.BH = BH;
})();
