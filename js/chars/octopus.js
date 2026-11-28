/* Tapi, a nyolckarú polip – a csápjain tipeg (a csápok a lábak és a karok mozgását követik). */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#ff8aa6', furD: '#d85b80', furL: '#ffc0d0', suck: '#ffe3ea', cheek: '#ff5f8a', spot: '#e8708f'
  };
  var LEG = [3.8, 3.4], ARM = [3.2, 3];

  /* Egy csáp: a köpeny aljától (rx, ry) a "csípőn" (x, y) át a térdig és a hegyéig; a hegye felkunkorodik */
  function tentacle(pb, rx, ry, x, y, a1, a2, L, col, curl) {
    var P = D.legPoint(x, y, a1, a2, L);
    pb.line(rx, ry, x, y, col, 3);
    pb.line(x, y, P.kx, P.ky, col, 3);
    pb.line(P.kx, P.ky, P.fx, P.fy, col, 2);
    var ca = a2 + curl;
    pb.line(P.fx, P.fy, P.fx + Math.sin(ca) * 1.8, P.fy + Math.cos(ca) * 1.8, col, 1);
    if (col === c.fur) {
      D.over(pb, (x + P.kx) / 2 + 1, (y + P.ky) / 2, c.suck, col);
      D.over(pb, P.kx + 1, P.ky + 1, c.suck, col);
      D.over(pb, (P.kx + P.fx) / 2 + 1, (P.ky + P.fy) / 2, c.suck, col);
    }
  }

  function render(pb, J) {
    var p = J.p, t = J.t, hx = J.hx, hy = J.hy, h = J.h;
    var wv = Math.sin(t * 5) * 0.25, sq = h.crouchK;
    var cx = hx + 1 + J.hdx * 0.6, cy = hy - 11 + J.hdy * 0.8 + sq * 1.5 + (p.sit ? 2 : 0);
    var by = cy + 4;                                        // a csápok töve a köpeny alján
    // hátsó csápok (sötétebbek)
    tentacle(pb, cx - 4, by, hx - 3, hy, p.l0h - 0.6 + wv, p.l0k - 0.8 + wv, LEG, c.furD, -1.6);
    tentacle(pb, cx - 1, by, hx, hy, p.l0h, p.l0k, LEG, c.furD, -1.4);
    tentacle(pb, cx - 5, cy + 1, J.sx - 5, J.sy + 2 + J.hdy, p.a0s - 0.3, p.a0e - 0.3, ARM, c.furD, -1.6);
    // fej-test (köpeny)
    pb.ellipse(cx, cy, 6.4 + sq * 0.6, 6.4 - sq, c.fur);
    pb.ellipse(cx - 0.5, cy + 3.6, 5.6, 2.6, c.fur);
    pb.ellipseOver(cx - 2.2, cy - 3, 2.8, 2.2, c.furL);
    pb.px(Math.round(cx - 3), Math.round(cy - 4), C.white);
    D.over(pb, cx - 4, cy, c.spot, c.fur); D.over(pb, cx - 3, cy + 2, c.spot, c.fur); D.over(pb, cx - 1, cy - 5, c.spot, c.fur);
    D.over(pb, cx + 2, cy - 4, c.spot, c.fur);
    // arc
    var ex = Math.round(cx), ey = Math.round(cy - 1);
    D.eyes(pb, ex, ey, ex + 3, p, t, { sclera: C.white, brow: c.furD });
    D.mouth(pb, ex + 1, ey + 4, p);
    pb.px(ex - 1, ey + 3, c.cheek); pb.px(ex + 4, ey + 3, c.cheek);
    // első csápok
    tentacle(pb, cx + 1, by + 1, hx + 1, hy, p.l1h, p.l1k, LEG, c.fur, 1.5);
    tentacle(pb, cx + 4, by, hx + 4, hy, p.l0h * 0.6 + 0.45 - wv, p.l0k * 0.6 + 0.35 - wv, LEG, c.fur, 1.6);
    if (h.act === 'wave') {
      // integet / pacsizik: a csáp a köpeny mellett magasra nyúlik
      var w = Math.sin(t * 16) * 0.25;
      tentacle(pb, cx + 5, cy + 2, cx + 9, cy - 2, Math.PI - 0.55 + w, Math.PI - 0.15 + w * 1.4, ARM, c.fur, 1.5);
    } else tentacle(pb, cx + 4, cy + 3, J.sx + 4 + J.hdx, J.sy + 3 + J.hdy, p.a1s, p.a1e, ARM, c.fur, 1.5);
  }

  HT.Chars.add({
    id: 'octopus', name: 'Tapi', species: 'polip', desc: 'a nyolckarú polip', verb: 'tipeg', trait: 'Nyolc karja van',
    col: c, render: render,
    rig: { leg: LEG, arm: ARM, sh: [1, -6], neck: [1, -11], sitY: 3 }
  });
})();
