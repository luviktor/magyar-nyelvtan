/* Huhu, a bölcs bagoly – repül: lebeg a föld fölött és csapkod a szárnyával. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#a06e45', furD: '#714a30', furL: '#c8955f', cream: '#f6e2c0', creamD: '#dcbf92', belly: '#f0d6aa', chev: '#b8875a',
    beak: '#f6b93b', beakD: '#c98a1f', iris: '#ffd84a',
    legU: '#e8cfa4', legUB: '#c8a878', leg: '#f6b93b', legB: '#c98a1f',
    wing: '#7e5235', wingD: '#55361f', wingL: '#d3a06a', wingB: '#5e3d27'
  };
  // szárny-képkockák a vállhoz képest: lent, fent, összecsukva (azonos pontszám)
  var WING = {
    down: [[1, -1], [-1, 3], [-4, 7], [-8, 10], [-9, 5], [-5, 1]],
    up: [[1, -1], [-1, -5], [-4, -10], [-9, -14], [-10, -8], [-5, -1]],
    fold: [[2, -1], [1, 3], [0, 6], [-3, 8], [-4, 5], [-3, 0]]
  };

  function wing(pb, J, front) {
    var p = J.p, x = J.sx + (front ? 0 : 2), y = J.sy + J.hdy * 0.5 + (front ? 0 : -1);
    var pts = D.wing(pb, x, y, p.flap, p.fold, WING, front ? c.wing : c.wingB);
    if (front) {
      D.path(pb, pts, 0, 3, c.wingL);                      // világos elülső él
      D.path(pb, pts, 3, 5, c.wingD);                      // sötét evezőtollak
      // világos tollsávok
      for (var k = 1; k <= 2; k++) {
        var f = k / 3;
        var ax = HT.lerp(pts[1][0], pts[5][0], f), ay = HT.lerp(pts[1][1], pts[5][1], f);
        var bx = HT.lerp(pts[3][0], pts[4][0], f), by = HT.lerp(pts[3][1], pts[4][1], f);
        D.over(pb, HT.lerp(ax, bx, 0.45), HT.lerp(ay, by, 0.45), c.wingL, c.wing);
        D.over(pb, HT.lerp(ax, bx, 0.7), HT.lerp(ay, by, 0.7), c.wingL, c.wing);
      }
    }
  }

  /* Nagy, kerek bagolyszemek, saját kifejezésekkel */
  function eye(pb, x, y, r, p, t, far) {
    var e = p.eye, X = Math.round(x), Y = Math.round(y);
    switch (e) {
      case 'blink': pb.rect(X - 1, Y, far ? 2 : 3, 1, C.ink); return;
      case 'happy': pb.px(X - 1, Y + 1, C.ink); pb.px(X, Y, C.ink); pb.px(X + 1, Y + 1, C.ink); return;
      case 'hurt':
        if (far) { pb.px(X + 1, Y - 1, C.ink); pb.px(X, Y, C.ink); pb.px(X + 1, Y + 1, C.ink); }
        else { pb.px(X - 1, Y - 1, C.ink); pb.px(X, Y, C.ink); pb.px(X - 1, Y + 1, C.ink); }
        return;
      case 'dizzy':
        var f = Math.floor(t * 10) % 2;
        pb.px(X - 1 + f * 2, Y - 1, C.ink); pb.px(X + 1 - f * 2, Y + 1, C.ink); pb.px(X, Y, C.ink); pb.px(X + (f ? -1 : 1), Y, C.ink);
        return;
    }
    pb.disc(x, y, r + (e === 'wide' ? 0.4 : 0), c.iris);
    if (e === 'wide') pb.px(X, Y, C.ink);
    else { pb.rect(X, Y - 1, far ? 1 : 2, 2, C.ink); pb.px(X, Y - 1, C.white); }
    if (e === 'focus') pb.rect(Math.round(x - r), Math.round(y - r), Math.round(r * 2) + 1, Math.round(r), c.furD);
  }

  function head(pb, nx, ny, J) {
    var p = J.p, t = J.t, ox = nx - 6, oy = ny - 11;
    var ed = Math.round(p.earDrop || 0);
    // fültollak
    D.tri(pb, ox + 1.4, oy + 5, ox + 5, oy + 3.6, ox + 0.6, oy - 0.6 + ed, c.furD);
    pb.ellipse(ox + 7.4, oy + 7.8, 6.4, 5.6, c.fur);
    D.tri(pb, ox + 8, oy + 3.2, ox + 11.6, oy + 3.8, ox + 12, oy - 1.2 + ed, c.fur);
    pb.px(ox + 11, oy + 1 + ed, c.furD);
    // homlok-pöttyök
    D.over(pb, ox + 4, oy + 4, c.furL, c.fur); D.over(pb, ox + 6, oy + 3, c.furL, c.fur); D.over(pb, ox + 3, oy + 7, c.furL, c.fur);
    // arcfátyol (két lebeny)
    pb.ellipse(ox + 8.6, oy + 8.4, 3.2, 3.3, c.cream);
    pb.ellipse(ox + 12, oy + 8.4, 2.4, 3.1, c.cream);
    pb.ellipseOver(ox + 10.4, oy + 11.4, 3.6, 1, c.creamD);
    eye(pb, ox + 8.6, oy + 8, 2, p, t, false);
    eye(pb, ox + 12.2, oy + 8, 1.5, p, t, true);
    // csőr (nyitva: kis rés)
    if (p.mouth === 'open' || p.mouth === 'o') {
      D.tri(pb, ox + 9.6, oy + 9.6, ox + 11.6, oy + 9.6, ox + 10.8, oy + 11, c.beak);
      D.tri(pb, ox + 9.8, oy + 11.6, ox + 11.2, oy + 11.6, ox + 10.6, oy + 13, c.beakD);
      pb.px(ox + 10, oy + 11, C.pink);
    } else {
      D.tri(pb, ox + 9.6, oy + 9.6, ox + 11.6, oy + 9.6, ox + 10.6, oy + 12.6, c.beak);
      pb.px(ox + 11, oy + 10, c.beakD);
    }
    if (p.blush) { pb.px(ox + 7, oy + 11, C.pink); pb.px(ox + 13, oy + 11, C.pink); }
  }

  HT.Chars.add({
    id: 'owl', name: 'Huhu', species: 'bagoly', desc: 'a bölcs bagoly', trait: 'Repülni tud!',
    col: c, fly: true, arms: false, flapRate: 17, drawHead: head, feathers: [c.fur, c.wingL, c.cream],
    rig: { leg: [2.5, 1.5], body: [0.5, -4.6, 5, 6], belly: [1.8, -4, 3.2, 4.6], neck: [1, -9], sh: [0, -7], tail: [-4, -1], hover: 7 },
    drawBack: function (pb, J) { wing(pb, J, false); },
    drawFront: function (pb, J) { wing(pb, J, true); },
    drawTail: function (pb, bx, by) {
      D.tri(pb, bx + 1, by - 3, bx + 1, by + 1, bx - 4, by + 0.5, c.furD);
      D.tri(pb, bx + 1, by - 1, bx + 1, by + 2, bx - 3, by + 2.5, c.wingD);
    },
    drawBody: function (pb, J) {
      D.body(pb, J);
      // V alakú mintázat a hasán
      var x = J.hx + 1.8 + J.hdx * 0.5, y = J.hy - 4 + J.hdy * 0.5;
      [[-1, -3], [1, -2], [-1, 0], [1, 1], [0, 3]].forEach(function (q) {
        D.over(pb, x + q[0] - 1, y + q[1], c.chev, c.belly); D.over(pb, x + q[0], y + q[1] + 1, c.chev, c.belly); D.over(pb, x + q[0] + 1, y + q[1], c.chev, c.belly);
      });
    },
    drawFoot: function (pb, J, fx, fy, back) {
      var col = back ? c.legB : c.leg;
      pb.rect(fx - 1, fy, 3, 1, col); pb.px(fx - 1, fy + 1, col); pb.px(fx + 1, fy + 1, col);
    }
  });
})();
