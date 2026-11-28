/* Parázs, a kis sárkány – repül: denevérszárny, szarvak, tüskés farok; ha ujjong, tüzet fúj. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#47bf8b', furD: '#2b8b67', furL: '#86e3b6', cream: '#f8e8a8', creamD: '#e2c879', belly: '#f8e8a8',
    horn: '#ffe066', hornD: '#d49a1f', wing: '#e3579c', wingB: '#b03b78', wingD: '#8a2a5e', spike: '#e3579c', spikeD: '#a8336e',
    leg: '#47bf8b', legB: '#2b8b67', foot: '#2b8b67', footB: '#1f6a4e', iris: '#ffe066',
    fire1: '#fff1a6', fire2: '#ffb347', fire3: '#e04848'
  };
  // denevérszárny: tő, csukló, hegy, ujj, bevágás, ujj, tő (azonos pontszám)
  var WING = {
    down: [[1, 0], [0, 4], [-2, 10], [-5, 8], [-4.5, 5.5], [-7, 4], [-3, 0]],
    up: [[1, 0], [0, -7], [-2, -13], [-6, -10], [-5, -7], [-9, -6], [-3, 0]],
    fold: [[1, -1], [1, -5], [-1, -8], [-3, -6], [-2.5, -4], [-4.5, -2.5], [-2, 0]]
  };

  function wing(pb, J, front) {
    var p = J.p, x = J.hx - 1 + (front ? 0 : 2) + J.hdx * 0.5, y = J.hy - 7 + J.hdy * 0.5 + (front ? 0 : -1);
    var pts = D.wing(pb, x, y, p.flap, p.fold, WING, front ? c.wing : c.wingB);
    var bone = front ? c.furD : c.wingD;
    pb.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], bone);
    pb.line(pts[1][0], pts[1][1], pts[2][0], pts[2][1], bone);
    pb.line(pts[1][0], pts[1][1], pts[3][0], pts[3][1], bone);
    pb.line(pts[1][0], pts[1][1], pts[5][0], pts[5][1], bone);
    pb.px(Math.round(pts[1][0]), Math.round(pts[1][1]) - 1, c.horn);   // kis karom a csuklón
  }

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.5);
    // szarvak (hátrafelé hajlanak)
    D.tri(pb, ox + 2, oy + 5.5, ox + 4.6, oy + 4.4, ox - 0.4, oy + 0.6 + ed, c.hornD);
    D.tri(pb, ox + 5, oy + 4.6, ox + 7.6, oy + 4.2, ox + 3.4, oy - 0.8 + ed, c.horn);
    // sörény-tüskék a tarkón
    D.tri(pb, ox + 2.4, oy + 6, ox + 2.4, oy + 9, ox - 1.4, oy + 7.6, c.spike);
    D.tri(pb, ox + 2.6, oy + 9, ox + 3.4, oy + 12, ox - 0.8, oy + 11.4, c.spikeD);
    // koponya és orr
    pb.ellipse(ox + 7, oy + 8.2, 5.8, 4.8, c.fur);
    pb.ellipse(ox + 12, oy + 9.4, 3.8, 2.5, c.fur);
    pb.ellipse(ox + 11.6, oy + 10.8, 3.4, 1.4, c.cream);
    pb.rect(ox + 3, oy + 5, 3, 1, c.furL);
    // orrlyuk, pikkely-pöttyök
    pb.px(ox + 14, oy + 8, c.furD);
    D.over(pb, ox + 4, oy + 8, c.furD, c.fur); D.over(pb, ox + 3, oy + 10, c.furD, c.fur);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD, iris: c.iris });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Hosszú, elvékonyodó farok tüskékkel, a végén ásó alakú hegy */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, 0.15 + p.tail * 0.6, -0.04 + p.curl * 0.3, [2, 1.8, 1.6, 1.4, 1.2, 1, 0.9], 2.1);
    for (var i = 1; i < pts.length - 1; i += 2) D.tri(pb, pts[i][0] - 1.2, pts[i][1], pts[i][0] + 1.2, pts[i][1], pts[i][0], pts[i][1] - pts[i][2] - 2, c.spike);
    D.discs(pb, pts, c.fur);
    for (i = 0; i < pts.length; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, c.creamD);
    var a = pts[pts.length - 2], b = pts[pts.length - 1];
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= l; dy /= l;
    D.tri(pb, b[0] - dy * 2.4, b[1] + dx * 2.4, b[0] + dy * 2.4, b[1] - dx * 2.4, b[0] + dx * 3.6, b[1] + dy * 3.6, c.spike);
  }

  /* Hátsó tüskék a törzsön (a test mögött) */
  function backSpikes(pb, J) {
    var R = J.R, b = R.body, cx = J.hx + b[0] + J.hdx * 0.5, cy = J.hy + b[1] + J.hdy * 0.5;
    [-1.9, -2.5, -3.0].forEach(function (th, i) {
      var bx = cx + Math.cos(th) * b[2], by = cy + Math.sin(th) * b[3];
      var tx = cx + Math.cos(th - 0.25) * (b[2] + 2.6), ty = cy + Math.sin(th - 0.25) * (b[3] + 2.6);
      D.tri(pb, bx + Math.sin(th) * 1.3, by - Math.cos(th) * 1.3, bx - Math.sin(th) * 1.3, by + Math.cos(th) * 1.3, tx, ty, i % 2 ? c.spikeD : c.spike);
    });
  }

  HT.Chars.add({
    id: 'dragon', name: 'Parázs', species: 'sárkány', desc: 'a kis sárkány', trait: 'Repül és tüzet fúj',
    col: c, fly: true, flapRate: 15, drawHead: head, drawTail: tail,
    rig: { arm: [2.4, 2], body: [0.5, -3.6, 4, 4.8], belly: [2, -3, 2.2, 3.6], neck: [1, -8], hover: 6 },
    drawBack: function (pb, J) { wing(pb, J, false); backSpikes(pb, J); },
    drawMid: function (pb, J) { wing(pb, J, true); },
    drawBody: function (pb, J) {
      D.body(pb, J);
      var x = J.hx + 2 + J.hdx * 0.5, y = J.hy - 3 + J.hdy * 0.5;
      for (var k = -2; k <= 2; k += 2) { D.over(pb, x - 1, y + k, c.creamD, c.belly); D.over(pb, x, y + k, c.creamD, c.belly); D.over(pb, x + 1, y + k, c.creamD, c.belly); }
    },
    drawFront: function (pb, J) {
      var t = J.t, fx = J.nx + 9, fy = J.ny - 2, f = Math.floor(t * 18) % 3, act = J.h.act;
      if (act === 'fire') {
        // tűzfújás: hosszú, lobogó lángcsóva (a többi lángot az akadály szórja részecskékként)
        for (var i = 0; i < 4; i++) {
          var lx = fx + 1 + i * 3 + (f === i % 3 ? 1 : 0), r = 1.6 + i * 0.55, wy = Math.sin(t * 30 + i * 1.7) * 0.8;
          pb.disc(lx, fy + wy, r, c.fire3);
          pb.disc(lx - 0.4, fy + wy, r * 0.65, c.fire2);
          if (i < 3) pb.disc(lx - 0.8, fy + wy, r * 0.35, c.fire1);
        }
        return;
      }
      if (act === 'smoke') {
        // csak füst jön ki (nem sikerült tüzet fújni)
        pb.disc(fx + 1.5 + f * 0.5, fy - f * 0.5, 1.8 + f * 0.3, '#9a98b0');
        pb.disc(fx + 0.5, fy, 1.1, '#c9c7da');
        return;
      }
      // ujjongáskor kis tűzcsóva
      if (J.h.mode !== 'cheer') return;
      pb.disc(fx + 2 + f * 0.5, fy, 2.2 + f * 0.3, c.fire3);
      pb.disc(fx + 1.5, fy, 1.7, c.fire2);
      pb.disc(fx + 0.5, fy, 1, c.fire1);
      pb.px(fx + 5 + f, fy - 1 - (f & 1), c.fire2);
    }
  });
})();
