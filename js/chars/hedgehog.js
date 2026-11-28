/* Tüske, a kis sün – tüskés hát, hegyes orr, rövid lábak. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#f2cc95', furD: '#d6a66a', cream: '#fbe6c2', creamD: '#e3c08e',
    spine: '#7a5236', spineD: '#553722', spineL: '#a87c50', spineT: '#e8cfa6',
    leg: '#5c3a26', legB: '#45291a', legU: '#e9bf86', legUB: '#c99c64', arm: '#d6a66a', armB: '#b98a52',
    nose: '#2a1a22', earIn: '#d98a7a'
  };

  /* A tüskés "bunda": ellipszis, körben hátrafelé álló tüskékkel (a fej és a test mögött) */
  function spines(pb, J) {
    var p = J.p, sit = p.sit ? 1 : 0;
    var cx = J.hx - 0.5 + J.hdx * 0.4, cy = J.hy - 7.6 + J.hdy * 0.6 + sit, rx = 7.2, ry = 7.4;
    var bob = J.h.onGround && Math.abs(J.h.vx) > 1 ? Math.sin(J.h.phase * Math.PI * 4) * 0.12 : 0;
    var n = 11;
    for (var i = 0; i < n; i++) {
      var th = -0.75 - i * (3.5 / (n - 1)) + bob;           // elöl-fent → fent → hátul → hátul-lent
      var sw = th + (-Math.PI - th) * 0.32;                 // a tüskék hátrafelé hajlanak
      var len = 3.6 + (i % 2) * 0.8;
      var b1x = cx + Math.cos(th - 0.2) * (rx - 1), b1y = cy + Math.sin(th - 0.2) * (ry - 1);
      var b2x = cx + Math.cos(th + 0.2) * (rx - 1), b2y = cy + Math.sin(th + 0.2) * (ry - 1);
      var tx = cx + Math.cos(sw) * (rx + len), ty = cy + Math.sin(sw) * (ry + len);
      D.tri(pb, b1x, b1y, b2x, b2y, tx, ty, i % 2 ? c.spineD : c.spine);
      pb.px(Math.round(tx - Math.cos(sw) * 0.8), Math.round(ty - Math.sin(sw) * 0.8), c.spineT);
    }
    pb.ellipse(cx, cy, rx, ry, c.spine);
    // tüske-mintázat (rövid, hátrafelé dőlő vonalkák)
    for (var k = 0; k < 16; k++) {
      var a = HT.hash(k * 17 + 3) * Math.PI * 2, r = Math.sqrt(HT.hash(k * 29 + 5)) * 0.8;
      var x = Math.round(cx + Math.cos(a) * rx * r), y = Math.round(cy + Math.sin(a) * ry * r);
      D.over(pb, x, y, k % 3 ? c.spineL : c.spineD, c.spine);
      D.over(pb, x - 1, y - 1, k % 3 ? c.spineT : c.spineD, c.spine);
    }
  }

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.5);
    // kis kerek fül
    pb.disc(ox + 7, oy + 5.4 + ed, 1.7, c.furD);
    pb.px(ox + 7, oy + 5 + ed, c.earIn);
    // arc
    pb.ellipse(ox + 9.4, oy + 9.2, 4.4, 3.7, c.fur);
    pb.ellipse(ox + 12.8, oy + 10.3, 3.2, 1.8, c.fur);              // hegyes orr
    pb.ellipseOver(ox + 9.6, oy + 11.6, 4.2, 1.4, c.cream);
    // nagy fekete orrhegy
    pb.rect(ox + 15, oy + 9, 2, 2, c.nose); pb.px(ox + 15, oy + 9, '#6a5060');
    D.mouth(pb, ox + 12, oy + 11, p);
    D.eyes(pb, ox + 10, oy + 7, ox + 13, p, J.t, { brow: c.spineD });
    if (p.blush) { pb.px(ox + 9, oy + 10, C.pink); pb.px(ox + 10, oy + 10, C.pinkL); }
  }

  /* Golyóvá gömbölyödve (a dupla bokornál): forgó tüskés gombóc, a behúzott orr körbe-körbe jár */
  function ball(pb, J) {
    var a = J.h.roll || 0, r = 6, cx = J.ax + 0.5, cy = J.ay - r - 2.5, n = 12;
    for (var i = 0; i < n; i++) {
      var th = a + i * Math.PI * 2 / n, len = 2.8 + (i % 2) * 0.9;
      var tx = cx + Math.cos(th) * (r + len), ty = cy + Math.sin(th) * (r + len);
      D.tri(pb, cx + Math.cos(th - 0.26) * (r - 0.5), cy + Math.sin(th - 0.26) * (r - 0.5),
        cx + Math.cos(th + 0.26) * (r - 0.5), cy + Math.sin(th + 0.26) * (r - 0.5), tx, ty, i % 2 ? c.spineD : c.spine);
      pb.px(Math.round(tx - Math.cos(th) * 0.8), Math.round(ty - Math.sin(th) * 0.8), c.spineT);
    }
    pb.disc(cx, cy, r, c.spine);
    for (var k = 0; k < 9; k++) {
      var b = a + k * 2.4, rr = r * (0.3 + 0.5 * HT.hash(k * 7 + 1));
      var x = Math.round(cx + Math.cos(b) * rr), y = Math.round(cy + Math.sin(b) * rr);
      D.over(pb, x, y, k % 3 ? c.spineL : c.spineD, c.spine);
      D.over(pb, x - 1, y - 1, k % 3 ? c.spineT : c.spineD, c.spine);
    }
    // behúzott pofi: bundás folt, orrhegy és csukott szem
    var fa = a + 0.6, fx = cx + Math.cos(fa) * (r - 2.6), fy = cy + Math.sin(fa) * (r - 2.6);
    pb.disc(fx, fy, 2.3, c.fur);
    pb.px(Math.round(fx + Math.cos(fa) * 1.8), Math.round(fy + Math.sin(fa) * 1.8), c.nose);
    pb.px(Math.round(fx - Math.sin(fa) * 1.2), Math.round(fy + Math.cos(fa) * 1.2), C.ink);
  }

  HT.Chars.add({
    id: 'hedgehog', name: 'Tüske', species: 'sün', desc: 'a tüskés sün', trait: 'Tüskés, de kedves',
    col: c, drawHead: head, drawBack: spines, drawBall: ball,
    rig: { leg: [3, 2.5], arm: [2.5, 2], body: [1.6, -3, 3.4, 4], belly: [2.2, -2.6, 2.4, 3.2] }
  });
})();
