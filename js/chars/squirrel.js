/* Mogyoró, a fürge mókus – vörös bunda, pamacsos fül, hatalmas kunkori farok. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#cf6a2f', furD: '#96461c', furL: '#ef8f4f', cream: '#fde8c8', creamD: '#efcfa4',
    leg: '#5c2e1c', legB: '#43200f', earIn: '#ffad8f', tooth: '#ffffff'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round(p.earDrop || 0);
    // hátsó fül, pamaccsal
    D.tri(pb, ox + 1.6, oy + 6, ox + 5.4, oy + 5.4, ox + 2.6, oy + 0.6 + ed * 0.8, c.furD);
    pb.line(ox + 2.6, oy + 0.6 + ed * 0.8, ox + 1.6, oy - 1.4 + ed * 0.8, c.furD);
    // koponya
    pb.ellipse(ox + 7, oy + 8.6, 5.8, 4.9, c.fur);
    // első fül, pamaccsal
    D.tri(pb, ox + 6.4, oy + 5.2, ox + 10.6, oy + 5.2, ox + 9, oy - 0.4 + ed, c.fur);
    D.tri(pb, ox + 7.8, oy + 5, ox + 9.8, oy + 5, ox + 9, oy + 1.6 + ed, c.earIn);
    pb.line(ox + 9, oy - 0.4 + ed, ox + 8.4, oy - 2.6 + ed, c.furD);
    pb.px(ox + 9, oy - 2 + ed, c.furD);
    // pufók pofa
    pb.ellipse(ox + 9.6, oy + 10.6, 3.6, 2.4, c.cream);
    pb.ellipse(ox + 12, oy + 9.4, 2.8, 2, c.fur);
    pb.ellipse(ox + 12.3, oy + 10.4, 2.4, 1.3, c.cream);
    // orr
    pb.rect(ox + 14, oy + 8, 1, 2, C.ink);
    // nagy metszőfogak
    if (p.mouth !== 'open') pb.rect(ox + 12, oy + 12, 2, 1, c.tooth);
    D.mouth(pb, ox + 11, oy + 10, p);
    // világos szemgyűrű
    for (var ry = 5; ry <= 9; ry++) for (var rx = 8; rx <= 11; rx++) D.over(pb, ox + rx, oy + ry, c.furL, c.fur);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Hatalmas, a hát fölé kunkorodó, bolyhos farok */
  function tail(pb, bx, by, J) {
    var p = J.p, pts;
    if (J.h.act === 'slide') {
      // szánkó: a farok a test alatt laposan előrefut, a vége felkunkorodik, mint a szánkó orra
      pts = [[bx, by + 1, 1.8], [bx + 0.6, by + 3, 2.5], [bx + 2.6, by + 4.6, 3], [bx + 5.4, by + 5.2, 3.2],
        [bx + 8.4, by + 5.2, 3.2], [bx + 11.2, by + 4.6, 3], [bx + 13.6, by + 3, 2.6], [bx + 14.8, by + 0.6, 2.1]];
    } else {
      var a = 0.72 + p.tail * 0.45, curl = 0.27 + p.curl * 0.25;
      pts = D.chain(bx, by + 1, a, curl, [1.8, 2.5, 3.1, 3.5, 3.7, 3.7, 3.4, 2.8], 2.5);
    }
    D.discs(pb, pts, c.fur);
    // bolyhos szél
    for (var i = 2; i < pts.length; i++) {
      var q = pts[i];
      pb.disc(q[0] - q[2] * 0.75, q[1] + q[2] * 0.2, q[2] * 0.45, c.fur);
    }
    for (i = 1; i < pts.length; i++) pb.ellipseOver(pts[i][0] + 0.6, pts[i][1] - 0.6, pts[i][2] * 0.55, pts[i][2] * 0.45, c.furL);
    for (i = 2; i < pts.length; i++) pb.ellipseOver(pts[i][0] - pts[i][2] * 0.5, pts[i][1] + pts[i][2] * 0.4, pts[i][2] * 0.6, pts[i][2] * 0.35, c.furD);
  }

  HT.Chars.add({
    id: 'squirrel', name: 'Mogyoró', species: 'mókus', desc: 'a fürge mókus', trait: 'Imádja a mogyorót',
    col: c, drawHead: head, drawTail: tail,
    rig: { tail: [-3, -3] },
    pose: function (p, h) { if (h.act === 'slide') p.lift = -3; }   // szánkózáskor a farkán ül: az ér a földhöz
  });
})();
