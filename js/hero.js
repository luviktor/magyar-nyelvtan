/* Pamacs, a kis róka – procedurálisan "csontozott" pixel-karakter: fut, ugrik, dupla ugrik, lehajol,
   elesik, leül, ujjong. Minden képkocka pixelenként készül, automatikus körvonallal. */
(function () {
  var C = HT.C, GY = HT.GROUND_Y;
  var BW = 44, BH = 46, AX = 22, AY = 43; // puffer mérete, talppont a pufferben

  var COL = {
    fur: C.orange, furD: C.orangeD, furL: '#ffa851', cream: C.cream, creamD: '#f0d4b0',
    leg: '#3a2329', legB: '#2a181d', ear: '#5a2a26', earIn: '#ff9e8a', eye: C.ink, nose: C.ink,
    scarf: C.teal, scarfD: C.tealD, scarfL: '#7fd3f5'
  };

  function tri(pb, ax, ay, bx, by, cx, cy, col) {
    var minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx));
    var miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
    var c = HT.u32(col);
    for (var y = miny; y <= maxy; y++) for (var x = minx; x <= maxx; x++) {
      var px = x + 0.5, py = y + 0.5;
      var d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
      var d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
      var d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
      var neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) pb.px(x, y, c);
    }
  }

  /* ---------------- fej (a nyakponthoz képest) ---------------- */
  function drawHead(pb, nx, ny, p, t) {
    var ox = nx - 6, oy = ny - 12; // a fej-rács bal felső sarka
    var earDrop = Math.round(p.earDrop || 0);
    // hátsó fül
    tri(pb, ox + 1, oy + 6, ox + 6, oy + 6, ox + 2.2, oy + earDrop * 0.8 - 0.3, COL.furD);
    tri(pb, ox + 1.6, oy + 2 + earDrop * 0.8, ox + 3.4, oy + 2 + earDrop * 0.8, ox + 2.2, oy + earDrop * 0.8 - 0.3, COL.ear);
    // koponya
    pb.ellipse(ox + 7, oy + 8.4, 6, 5, COL.fur);
    // első fül
    tri(pb, ox + 6, oy + 5.5, ox + 11.5, oy + 5.5, ox + 9.6, oy + earDrop - 0.6, COL.fur);
    tri(pb, ox + 7.6, oy + 5, ox + 10.3, oy + 5, ox + 9.4, oy + earDrop + 1.6, COL.earIn);
    tri(pb, ox + 8.4, oy + 1.6 + earDrop, ox + 10.6, oy + 1.6 + earDrop, ox + 9.6, oy + earDrop - 0.6, COL.ear);
    // homlok-fény
    pb.rect(ox + 3, oy + 5, 3, 1, COL.furL); pb.rect(ox + 2, oy + 6, 2, 1, COL.furL);
    // pofa (orr)
    pb.ellipse(ox + 11.6, oy + 9.4, 3.6, 2.2, COL.fur);
    pb.ellipse(ox + 11.2, oy + 10.6, 3.4, 1.5, COL.cream);
    // pofaszőr
    pb.ellipse(ox + 5.2, oy + 10.8, 3.2, 1.9, COL.cream);
    pb.px(ox + 2, oy + 11, COL.cream); pb.px(ox + 3, oy + 12, COL.creamD);
    // orr
    pb.rect(ox + 14, oy + 8, 1, 2, COL.nose); pb.px(ox + 13, oy + 8, COL.nose);
    // száj
    if (p.mouth === 'open') { pb.rect(ox + 11, oy + 10, 3, 2, C.ink); pb.px(ox + 12, oy + 11, C.pink); }
    else if (p.mouth === 'smile') { pb.px(ox + 11, oy + 11, C.ink); pb.px(ox + 12, oy + 11, C.ink); pb.px(ox + 13, oy + 10, C.ink); }
    else if (p.mouth === 'o') { pb.rect(ox + 12, oy + 10, 2, 2, C.ink); }
    // szemek
    var ex = ox + 9, ey = oy + 6;
    switch (p.eye) {
      case 'blink': pb.rect(ex, ey + 2, 2, 1, COL.eye); break;
      case 'happy': pb.px(ex, ey + 2, COL.eye); pb.px(ex + 1, ey + 1, COL.eye); pb.px(ex + 2, ey + 2, COL.eye); pb.px(ox + 12, ey + 1, COL.eye); break;
      case 'hurt': pb.px(ex, ey, COL.eye); pb.px(ex + 1, ey + 1, COL.eye); pb.px(ex, ey + 2, COL.eye); pb.px(ex + 3, ey + 1, COL.eye); break;
      case 'dizzy':
        var f = Math.floor(t * 10) % 2;
        pb.px(ex + f, ey, COL.eye); pb.px(ex + 1 - f, ey + 2, COL.eye); pb.px(ex + 1, ey + 1, COL.eye); pb.px(ex + (f ? 0 : 2), ey + 1, COL.eye);
        break;
      case 'wide': pb.rect(ex, ey - 1, 3, 4, COL.eye); pb.px(ex + 1, ey - 1, C.white); pb.px(ex + 2, ey, C.white); pb.rect(ox + 12, ey, 1, 2, COL.eye); break;
      case 'focus': pb.rect(ex, ey + 1, 2, 2, COL.eye); pb.px(ex + 1, ey + 1, C.white); pb.rect(ex - 1, ey - 1, 3, 1, COL.furD); pb.rect(ox + 12, ey + 1, 1, 1, COL.eye); break;
      default: pb.rect(ex, ey, 2, 3, COL.eye); pb.px(ex + 1, ey, C.white); pb.rect(ox + 12, ey + 1, 1, 2, COL.eye);
    }
    // pirospozsgás orca
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* ---------------- végtagok ---------------- */
  function legPoint(hx, hy, a1, a2) {
    var kx = hx + Math.sin(a1) * 4, ky = hy + Math.cos(a1) * 4;
    return { kx: kx, ky: ky, fx: kx + Math.sin(a2) * 3, fy: ky + Math.cos(a2) * 3 };
  }
  function drawLeg(pb, hx, hy, a1, a2, back) {
    var L = legPoint(hx, hy, a1, a2);
    pb.line(hx, hy, L.kx, L.ky, back ? COL.furD : COL.fur, 2);
    pb.line(L.kx, L.ky, L.fx, L.fy, back ? COL.legB : COL.leg, 2);
    var fx = Math.round(L.fx), fy = Math.round(L.fy);
    pb.rect(fx - 1, fy, 4, 2, back ? COL.legB : COL.leg);
  }
  function drawArm(pb, sx, sy, a1, a2, back, len) {
    len = len || 1;
    var ex = sx + Math.sin(a1) * 3 * len, ey = sy + Math.cos(a1) * 3 * len;
    var hx = ex + Math.sin(a2) * 2.5 * len, hy = ey + Math.cos(a2) * 2.5 * len;
    pb.line(sx, sy, ex, ey, back ? COL.furD : COL.fur, 2);
    pb.line(ex, ey, hx, hy, back ? COL.legB : COL.leg, 2);
    if (len > 1) pb.rect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3, back ? COL.legB : COL.leg);
  }

  function drawTail(pb, bx, by, ang, curl, t) {
    var rad = [1.7, 2.5, 3.0, 2.9, 2.4];
    var x = bx, y = by, a = ang;
    var pts = [];
    for (var i = 0; i < rad.length; i++) {
      pts.push([x, y, rad[i]]);
      x -= Math.cos(a) * 2.3; y -= Math.sin(a) * 2.3;
      a += curl;
    }
    for (i = 0; i < pts.length; i++) pb.disc(pts[i][0], pts[i][1], pts[i][2], i === pts.length - 1 ? COL.cream : COL.fur);
    // alsó árnyék
    for (i = 1; i < pts.length - 1; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, COL.furD);
    var tip = pts[pts.length - 1];
    pb.disc(tip[0] - 0.5, tip[1] - 0.3, tip[2] - 0.6, COL.cream);
  }

  function drawScarf(pb, kx, ky, speed, t, wind) {
    var f = HT.clamp(speed / 80, 0, 1);
    for (var s = 0; s < 2; s++) {
      var x = kx, y = ky + s;
      var col = s ? COL.scarfD : COL.scarf;
      var n = s ? 4 : 5;
      for (var i = 1; i <= n; i++) {
        var hang = Math.PI / 2 - 0.35;                   // nyugalomban lóg
        var flow = 0.08 + Math.sin(t * 14 + i * 0.9 + s) * 0.28 * f + (wind || 0);
        var a = HT.lerp(hang, flow, f);
        var nx = x - Math.cos(a) * 1.7, ny = y + Math.sin(a) * 1.7;
        pb.line(x, y, nx, ny, col, 2);
        x = nx; y = ny;
      }
    }
  }

  /* ---------------- pózok ---------------- */
  function lerpPose(a, b, t) {
    var o = {};
    for (var k in a) o[k] = (typeof a[k] === 'number' && typeof b[k] === 'number') ? a[k] + (b[k] - a[k]) * t : (t < 0.5 ? a[k] : b[k]);
    return o;
  }

  function basePose() {
    return { l0h: -0.12, l0k: -0.12, l1h: 0.12, l1k: 0.12, a0s: -0.2, a0e: 0.1, a1s: 0.2, a1e: 0.5,
      tail: 0.5, curl: -0.25, lift: 0, headDX: 0, headDY: 0, earDrop: 0, eye: 'open', mouth: 'none', ground: 1, sit: 0 };
  }

  /* ---------------- Hős ---------------- */
  function Hero(x) {
    this.pb = new HT.PB(BW, BH);
    this.x = x || 40; this.y = GY;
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
  }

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
    this.t += dt;
    if (this.ink > 0) this.ink -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.tuck > 0) this.tuck -= dt;
    // pislogás
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 0.12; this.blinkT = 2.2 + Math.random() * 2.5; }
    if (this.blink > 0) this.blink -= dt;
    // lehajlás
    var ct = this.mode === 'crouch' ? 1 : 0;
    this.crouchK += (ct - this.crouchK) * Math.min(1, dt * 18);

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
      if (this.dust && ((old < 0.5 && this.phase >= 0.5) || this.phase < old) && Math.abs(this.vx) > 30) {
        this.dust.add({ x: this.x - 4, y: this.y - 1, vx: -10 - Math.random() * 10, vy: -8, life: 0.35, kind: 'dust', size: 0 });
      }
    }
  };

  Hero.prototype.pose = function () {
    var p = basePose(), t = this.t;
    var m = this.mode;
    if (m === 'sit') {
      p.l0h = 1.45; p.l0k = 1.6; p.l1h = 1.5; p.l1k = 1.62;
      p.a0s = -0.6; p.a0e = -0.2; p.a1s = -0.35; p.a1e = 0.1;
      p.tail = -0.05; p.curl = 0.15; p.sit = 1; p.eye = 'dizzy'; p.mouth = 'o';
      return p;
    }
    if (m === 'hurt') {
      p.l0h = 0.9; p.l0k = 0.4; p.l1h = 1.2; p.l1k = 0.8;
      p.a0s = 3.8; p.a0e = 4.1; p.a1s = 3.5 + Math.sin(t * 30) * 0.3; p.a1e = 3.9;
      p.tail = 0.9; p.curl = -0.1; p.eye = 'hurt'; p.mouth = 'open'; p.ground = 0;
      return p;
    }
    if (m === 'cheer') {
      var w = Math.sin(t * 14);
      p.a0s = 3.75 + w * 0.15; p.a0e = 3.6 + w * 0.2; p.a1s = 2.45 - w * 0.15; p.a1e = 2.6 - w * 0.2;
      p.armLen = 2.3; p.armsBehind = 1;
      p.eye = 'happy'; p.mouth = 'open'; p.blush = 1; p.tail = 0.8 + Math.sin(t * 16) * 0.3;
      if (!this.onGround) { p.l0h = -0.4; p.l0k = -0.9; p.l1h = 0.8; p.l1k = 0.1; p.ground = 0; }
      return p;
    }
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
    if (this.crouchK > 0.01) {
      var c = { l0h: 1.35, l0k: -1.25, l1h: 1.5, l1k: -1.15, a0s: 0.4, a0e: 1.2, a1s: 0.9, a1e: 1.6, tail: -0.1, curl: 0.05, lift: 0, headDX: 2, headDY: 3, earDrop: 3 };
      for (var k in c) p[k] = p[k] + (c[k] - p[k]) * this.crouchK;
      if (this.crouchK > 0.5) { p.eye = 'focus'; p.mouth = 'none'; }
    }
    if (this.blink > 0 && p.eye === 'open') p.eye = 'blink';
    if (this.expr) p.eye = this.expr;
    if (this.mouth) p.mouth = this.mouth;
    return p;
  };

  Hero.prototype.render = function () {
    var pb = this.pb, p = this.pose(), t = this.t;
    pb.clear();
    var hx = AX - 1;
    var hy;
    if (p.sit) hy = AY - 3;
    else if (p.ground) {
      var d0 = legPoint(0, 0, p.l0h, p.l0k).fy, d1 = legPoint(0, 0, p.l1h, p.l1k).fy;
      hy = AY - 2 - Math.round(Math.max(d0, d1)) - (p.lift || 0);
    } else hy = AY - 9 - (p.lift || 0);
    var hdx = Math.round(p.headDX || 0), hdy = Math.round(p.headDY || 0);
    var sx = hx + 1, sy = hy - 6;           // váll
    var nx = hx + 1 + hdx, ny = hy - 7 + hdy; // nyak

    drawTail(pb, hx - 3, hy - 2 + (p.sit ? 1 : 0), p.tail, p.curl, t);
    drawLeg(pb, hx, hy, p.l0h, p.l0k, true);
    drawArm(pb, sx - 1, sy + 1 + hdy, p.a0s, p.a0e, true, p.armLen);
    if (p.armsBehind) drawArm(pb, sx + 1 + hdx, sy + 1 + hdy, p.a1s, p.a1e, false, p.armLen);
    // törzs
    pb.ellipse(hx + 0.5 + hdx * 0.5, hy - 3.2 + hdy * 0.5, 3.6, 4.3, COL.fur);
    pb.ellipseOver(hx + 2 + hdx * 0.5, hy - 2.6 + hdy * 0.5, 1.9, 3.1, COL.cream);
    drawLeg(pb, hx + 1, hy, p.l1h, p.l1k, false);
    drawScarf(pb, nx - 3, ny + 1, Math.abs(this.vx) + (this.onGround ? 0 : 40) + this.crouchK * 50 + (p.sit ? 40 : 0), t, this.onGround ? 0 : -0.2);
    drawHead(pb, nx, ny, p, t);
    // sál gallér
    pb.rect(nx - 3, ny, 6, 2, COL.scarf); pb.rect(nx - 3, ny + 1, 6, 1, COL.scarfD); pb.px(nx + 1, ny, COL.scarfL); pb.px(nx + 2, ny, COL.scarfL);
    if (!p.armsBehind) drawArm(pb, sx + 1 + hdx, sy + 1 + hdy, p.a1s, p.a1e, false);

    if (this.ink > 0) {
      // tintapacák a bundán
      for (var i = 0; i < 26; i++) {
        var ix = 8 + Math.floor(HT.hash(i * 7) * 28), iy = 10 + Math.floor(HT.hash(i * 13) * 26);
        if (pb.get(ix, iy) && pb.get(ix, iy) !== HT.u32(C.ink)) { pb.px(ix, iy, C.indigo); pb.px(ix + 1, iy, C.night); }
      }
    }
    pb.outline(C.ink);
    if (this.flash > 0 && Math.floor(this.flash * 20) % 2) pb.fillAll(C.white);
    return pb.flush();
  };

  Hero.prototype.draw = function (ctx, cam) {
    if (this.mode === 'hidden' || this.mode === 'sunk') return;
    var cv = this.render();
    // árnyék a talajon
    if (this.shadowY !== undefined && this.shadowY !== null) {
      var h = this.shadowY - this.y;
      var w = Math.max(3, 9 - Math.floor(h / 8));
      ctx.fillStyle = 'rgba(28,22,51,0.35)';
      ctx.fillRect(Math.round(this.x - cam - w / 2), this.shadowY - 1, w, 2);
    }
    ctx.drawImage(cv, Math.round(this.x - cam) - AX, Math.round(this.y) - AY);
  };

  HT.Hero = Hero;
  HT.Hero.COL = COL;
  HT.Hero.drawHeadIcon = function (pb, nx, ny, expr) { drawHead(pb, nx, ny, { eye: expr || 'open', mouth: 'smile' }, 0); };
})();
